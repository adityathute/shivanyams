import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, readdir, rm, writeFile, utimes } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GET } from "../app/video-thumbnails/[file]/route";
import {
  isVideoThumbnailFile, isCachedVideoJpeg, readCachedVideoThumbnail,
  refreshVideoThumbnailCache, pruneVideoThumbnailCache,
  VIDEO_CACHE_LIMIT, VIDEO_CACHE_MAX_BYTES, VIDEO_CACHE_MAX_AGE,
} from "./video-thumbnail-cache";

const first = "5vCIi6bg4JQ.jpg";
const second = "AbCdEf12345.jpg";
const jpeg = new Uint8Array([255, 216, 0, 1, 255, 217]);
function imageResponse() { return new Response(jpeg, { headers: { "Content-Type": "image/jpeg" } }); }

test("thumbnail file names and JPEG bytes are strictly bounded", () => {
  assert.equal(isVideoThumbnailFile(first), true);
  for (const invalid of ["../" + first, "https://i.ytimg.com/" + first, "short.jpg", first + "?x", "abcdefghijk.png", "abcdefghijk.jpg/"]) {
    assert.equal(isVideoThumbnailFile(invalid), false);
  }
  assert.equal(isCachedVideoJpeg(jpeg), true);
  assert.equal(isCachedVideoJpeg(new Uint8Array(VIDEO_CACHE_MAX_BYTES + 1)), false);
  assert.equal(isCachedVideoJpeg(new Uint8Array([1, 2, 3, 4])), false);
});

test("prewarm deduplicates requests and uses existing valid cached images", async () => {
  const directory = await mkdtemp(join(tmpdir(), "shiv-video-"));
  const calls: string[] = [];
  const mock: typeof fetch = async (input, init) => {
    calls.push(String(input));
    assert.equal(init?.redirect, "error");
    assert.equal(init?.credentials, "omit");
    return imageResponse();
  };
  try {
    assert.deepEqual(await refreshVideoThumbnailCache(directory, [first, first, "../" + second], mock),
      { cached: 0, downloaded: 1, failed: 0 });
    assert.deepEqual(await refreshVideoThumbnailCache(directory, [first], mock),
      { cached: 1, downloaded: 0, failed: 0 });
    assert.deepEqual(calls, ["https://i.ytimg.com/vi/5vCIi6bg4JQ/hqdefault.jpg"]);
    assert.deepEqual(await readCachedVideoThumbnail(directory, first), jpeg);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("prewarm rejects invalid MIME, oversized bodies and upstream errors", async () => {
  const directory = await mkdtemp(join(tmpdir(), "shiv-video-"));
  try {
    for (const mock of [
      async () => new Response(jpeg, { headers: { "Content-Type": "text/html" } }),
      async () => new Response(new Uint8Array(VIDEO_CACHE_MAX_BYTES + 1), { headers: { "Content-Type": "image/jpeg" } }),
      async () => new Response(null, { status: 404 }),
    ]) {
      assert.deepEqual(await refreshVideoThumbnailCache(directory, [first], mock),
        { cached: 0, downloaded: 0, failed: 1 });
      assert.equal(await readCachedVideoThumbnail(directory, first), null);
      assert.deepEqual(await readdir(directory), []);
    }
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("maintenance caps entries and removes expired files without touching unrelated data", async () => {
  const directory = await mkdtemp(join(tmpdir(), "shiv-video-"));
  try {
    const names = Array.from({ length: VIDEO_CACHE_LIMIT + 2 }, (_, index) => String(index).padStart(11, "0") + ".jpg");
    for (const name of names) await writeFile(join(directory, name), jpeg);
    await writeFile(join(directory, "keep.txt"), "unrelated");
    await writeFile(join(directory, first + ".tmp"), jpeg);
    const old = new Date(Date.now() - VIDEO_CACHE_MAX_AGE - 1000);
    await utimes(join(directory, names[0]), old, old);
    assert.equal(await readCachedVideoThumbnail(directory, names[0]), null);
    await pruneVideoThumbnailCache(directory, new Set(names));
    const remaining = await readdir(directory);
    assert.equal(remaining.filter(isVideoThumbnailFile).length, VIDEO_CACHE_LIMIT - 1);
    assert.ok(remaining.includes("keep.txt"));
    assert.ok(!remaining.includes(first + ".tmp"));
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("public cache route serves JPEGs and redirects misses without fetching or writing", async () => {
  const directory = await mkdtemp(join(tmpdir(), "shiv-video-"));
  const previous = process.env.VIDEO_THUMBNAIL_CACHE_DIR;
  process.env.VIDEO_THUMBNAIL_CACHE_DIR = directory;
  const request = new Request("http://localhost/video-thumbnails/" + first);
  const call = (file: string) => GET(request, { params: Promise.resolve({ file }) });
  try {
    await writeFile(join(directory, first), jpeg);
    const hit = await call(first);
    assert.equal(hit.status, 200);
    assert.equal(hit.headers.get("content-type"), "image/jpeg");
    assert.deepEqual(new Uint8Array(await hit.arrayBuffer()), jpeg);
    const miss = await call(second);
    assert.equal(miss.status, 307);
    assert.equal(miss.headers.get("location"), "https://i.ytimg.com/vi/AbCdEf12345/hqdefault.jpg");
    assert.equal(miss.headers.get("cache-control"), "no-store");
    assert.equal((await call("../" + first)).status, 404);
    assert.deepEqual(await readdir(directory), [first]);
  } finally {
    if (previous === undefined) delete process.env.VIDEO_THUMBNAIL_CACHE_DIR;
    else process.env.VIDEO_THUMBNAIL_CACHE_DIR = previous;
    await rm(directory, { recursive: true, force: true });
  }
});
