import { isVideoThumbnailFile, readCachedVideoThumbnail, videoThumbnailCacheDirectory } from "../../../lib/video-thumbnail-cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!isVideoThumbnailFile(file)) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  let bytes: Uint8Array | null = null;
  try { bytes = await readCachedVideoThumbnail(videoThumbnailCacheDirectory(), file); } catch { /* misconfigured cache falls back */ }
  if (!bytes) {
    // Fixed provider host and validated identifier; no upstream fetch on the server.
    return new Response(null, { status: 307, headers: {
      Location: `https://i.ytimg.com/vi/${file.slice(0, -4)}/hqdefault.jpg`,
      "Cache-Control": "no-store",
    } });
  }
  return new Response(new Uint8Array(bytes), { headers: {
    "Content-Type": "image/jpeg", "Content-Length": String(bytes.length),
    "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff",
  } });
}
