import assert from "node:assert/strict";
import { test } from "node:test";
import { getOptimizableYouTubeThumbnail } from "./video-availability";

test("only known YouTube standard thumbnail URLs are optimized", () => {
  const path = "/vi/5vCIi6bg4JQ/hqdefault.jpg";
  assert.equal(getOptimizableYouTubeThumbnail("https://i.ytimg.com" + path), "https://i.ytimg.com" + path);
  assert.equal(getOptimizableYouTubeThumbnail("https://img.youtube.com" + path), "https://i.ytimg.com" + path);
  for (const url of [
    "http://i.ytimg.com" + path, "https://example.com" + path,
    "https://i.ytimg.com.evil.example" + path, "https://i.ytimg.com:8443" + path,
    "https://i.ytimg.com" + path + "?custom=1", "https://user@i.ytimg.com" + path,
    "https://i.ytimg.com/vi/invalid/hqdefault.jpg",
    "https://i.ytimg.com/vi/5vCIi6bg4JQ/custom.jpg",
    "https://127.0.0.1" + path,
  ]) assert.equal(getOptimizableYouTubeThumbnail(url), null, url);
});
