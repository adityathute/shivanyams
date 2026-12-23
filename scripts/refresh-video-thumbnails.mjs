// Run explicitly or from a single scheduled maintenance job. Never from a page request.
import { getCanonicalYouTubeThumbnail, getVideoThumbnail, isPublicVideoAvailable } from "../src/lib/video-availability.ts";
import { refreshVideoThumbnailCache, videoThumbnailCacheDirectory, VIDEO_CACHE_LIMIT } from "../src/lib/video-thumbnail-cache.ts";

const api = (process.env.PORTAL_API_URL || process.env.NEXT_PUBLIC_PORTAL_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001/api/v1/portal").trim().replace(/\/+$/, "");
const endpoint = new URL(api + "/content/videos/?compact=1&page_size=50");
if (!["http:", "https:"].includes(endpoint.protocol) || endpoint.username || endpoint.password) throw new Error("Invalid portal API");
const files = new Set();
const visited = new Set();
let next = endpoint;
while (next && files.size < VIDEO_CACHE_LIMIT) {
  if (visited.has(next.href) || visited.size >= 100) throw new Error("Invalid video catalogue pagination");
  visited.add(next.href);
  const response = await fetch(next, { credentials: "omit", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Video catalogue request failed: " + response.status);
  const payload = await response.json();
  const rows = Array.isArray(payload) ? payload : payload?.results;
  if (!Array.isArray(rows) || rows.some(post => !post || typeof post !== "object")) throw new Error("Invalid video catalogue");
  for (const post of rows) {
    if (!isPublicVideoAvailable(post)) continue;
    const url = getCanonicalYouTubeThumbnail(getVideoThumbnail(post));
    if (url) files.add(new URL(url).pathname.split("/")[2] + ".jpg");
    if (files.size === VIDEO_CACHE_LIMIT) break;
  }
  if (Array.isArray(payload) || !payload.next || files.size === VIDEO_CACHE_LIMIT) break;
  if (typeof payload.next !== "string") throw new Error("Invalid video pagination");
  const resolved = new URL(payload.next, next);
  if (!["http:", "https:"].includes(resolved.protocol) || resolved.username || resolved.password || resolved.hash || resolved.pathname !== endpoint.pathname) throw new Error("Invalid video pagination path");
  next = new URL(endpoint);
  next.search = resolved.search;
}
const directory = videoThumbnailCacheDirectory();
const result = await refreshVideoThumbnailCache(directory, [...files]);
console.log("Video thumbnail cache:", directory, { selected: files.size, ...result });
if (result.failed) process.exitCode = 1;
