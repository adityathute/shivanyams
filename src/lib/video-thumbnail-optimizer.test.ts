import assert from "node:assert/strict";
import { test } from "node:test";
import { getCanonicalYouTubeThumbnail, getVideoCardThumbnail } from "./video-availability";

test("only known YouTube standard thumbnail URLs are normalized", () => {
  const path = "/vi/5vCIi6bg4JQ/hqdefault.jpg";
  assert.equal(getCanonicalYouTubeThumbnail("https://i.ytimg.com" + path), "https://i.ytimg.com" + path);
  assert.equal(getCanonicalYouTubeThumbnail("https://img.youtube.com" + path), "https://i.ytimg.com" + path);
  for (const url of [
    "http://i.ytimg.com" + path, "https://example.com" + path,
    "https://i.ytimg.com.evil.example" + path, "https://i.ytimg.com:8443" + path,
    "https://i.ytimg.com" + path + "?custom=1", "https://user@i.ytimg.com" + path,
    "https://i.ytimg.com/vi/invalid/hqdefault.jpg",
    "https://i.ytimg.com/vi/5vCIi6bg4JQ/custom.jpg",
    "https://127.0.0.1" + path,
  ]) assert.equal(getCanonicalYouTubeThumbnail(url), null, url);
});

test("video cards use direct CDN images and preserve explicit custom sources", () => {
  const watch = "https://www.youtube.com/watch?v=5vCIi6bg4JQ";
  const expected = "https://i.ytimg.com/vi/5vCIi6bg4JQ/hqdefault.jpg";
  assert.equal(getVideoCardThumbnail(undefined, watch), expected);
  assert.equal(getVideoCardThumbnail("https://img.youtube.com/vi/5vCIi6bg4JQ/hqdefault.jpg", watch), expected);
  assert.equal(getVideoCardThumbnail("https://example.com/custom.webp", watch), "https://example.com/custom.webp");
  assert.equal(getVideoCardThumbnail("javascript:alert(1)", watch), expected);
  assert.equal(getVideoCardThumbnail(undefined, undefined, "https://www.youtube.com/embed/5vCIi6bg4JQ"), expected);
  assert.equal(getVideoCardThumbnail(undefined, "https://example.com/watch"), null);
});
