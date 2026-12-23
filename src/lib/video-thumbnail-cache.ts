// Node-only cache. Public requests never fetch upstream or write cache files.
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
import { open, readdir, stat, unlink, mkdir, writeFile, rename } from "node:fs/promises";

export const VIDEO_CACHE_LIMIT = 128;
export const VIDEO_CACHE_MAX_BYTES = 256 * 1024;
export const VIDEO_CACHE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export function videoThumbnailCacheDirectory(): string {
  const configured = process.env.VIDEO_THUMBNAIL_CACHE_DIR?.trim();
  if (configured && !isAbsolute(configured)) throw new Error("VIDEO_THUMBNAIL_CACHE_DIR must be absolute");
  return configured || join(homedir(), ".cache", "shivanyams", "video-thumbnails");
}

export function isVideoThumbnailFile(file: string): boolean {
  return /^[A-Za-z0-9_-]{11}\.jpg$/.test(file);
}

export function isCachedVideoJpeg(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes.length <= VIDEO_CACHE_MAX_BYTES
    && bytes[0] === 0xff && bytes[1] === 0xd8
    && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
}

export async function readCachedVideoThumbnail(directory: string, file: string, now = Date.now()): Promise<Uint8Array | null> {
  if (!isVideoThumbnailFile(file)) return null;
  try {
    const handle = await open(join(directory, file), "r");
    try {
      const info = await handle.stat();
      if (!info.isFile() || info.size < 4 || info.size > VIDEO_CACHE_MAX_BYTES
        || now - info.mtimeMs > VIDEO_CACHE_MAX_AGE) return null;
      const bytes = new Uint8Array(info.size);
      const { bytesRead } = await handle.read(bytes, 0, bytes.length, 0);
      return bytesRead === bytes.length && isCachedVideoJpeg(bytes) ? bytes : null;
    } finally {
      await handle.close();
    }
  } catch {
    return null;
  }
}

export async function pruneVideoThumbnailCache(directory: string, keep: ReadonlySet<string>, now = Date.now()): Promise<void> {
  const allowed = new Set([...keep].filter(isVideoThumbnailFile).slice(0, VIDEO_CACHE_LIMIT));
  for (const file of await readdir(directory)) {
    // Only files owned by this cache; never remove arbitrary directory contents.
    if (/^[A-Za-z0-9_-]{11}\.jpg\.tmp$/.test(file)) {
      await unlink(join(directory, file));
      continue;
    }
    if (!isVideoThumbnailFile(file)) continue;
    const info = await stat(join(directory, file));
    if (!allowed.has(file) || !info.isFile() || info.size > VIDEO_CACHE_MAX_BYTES
      || now - info.mtimeMs > VIDEO_CACHE_MAX_AGE) await unlink(join(directory, file));
  }
}

export async function refreshVideoThumbnailCache(directory: string, files: readonly string[], fetchImage: typeof fetch = fetch): Promise<{ cached: number; downloaded: number; failed: number }> {
  const selected = [...new Set(files.filter(isVideoThumbnailFile))].slice(0, VIDEO_CACHE_LIMIT);
  await mkdir(directory, { recursive: true });
  // Exclusive maintenance lock. The route itself performs read-only work.
  const lockPath = join(directory, ".refresh-lock");
  const lock = await open(lockPath, "wx");
  let cached = 0, downloaded = 0, failed = 0;
  try {
    await pruneVideoThumbnailCache(directory, new Set(selected));
    for (const file of selected) {
      if (await readCachedVideoThumbnail(directory, file)) { cached++; continue; }
      const temp = join(directory, file + ".tmp");
      try {
        const id = file.slice(0, -4);
        const response = await fetchImage(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`, {
          redirect: "error", signal: AbortSignal.timeout(5000), credentials: "omit",
        });
        if (!response.ok || response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "image/jpeg"
          || Number(response.headers.get("content-length")) > VIDEO_CACHE_MAX_BYTES || !response.body) {
          await response.body?.cancel();
          failed++;
          continue;
        }
        const reader = response.body.getReader();
        const chunks: Uint8Array[] = [];
        let length = 0;
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            length += value.length;
            if (length > VIDEO_CACHE_MAX_BYTES) { await reader.cancel(); throw new Error("Thumbnail too large"); }
            chunks.push(value);
          }
        } finally { reader.releaseLock(); }
        const bytes = new Uint8Array(length);
        let offset = 0;
        for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
        if (!isCachedVideoJpeg(bytes)) throw new Error("Invalid thumbnail JPEG");
        await writeFile(temp, bytes, { flag: "wx", mode: 0o600 });
        await rename(temp, join(directory, file));
        downloaded++;
      } catch {
        await unlink(temp).catch(() => {});
        failed++;
      }
    }
    return { cached, downloaded, failed };
  } finally {
    await lock.close();
    await unlink(lockPath);
  }
}
