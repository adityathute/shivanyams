import assert from "node:assert/strict";
import test from "node:test";
import { buildVideoStructuredData, getVideoPublicationDate, isVerifiedVideoDate } from "./video-availability.ts";

const base = {
  name: "Example tutorial",
  description: "Verified video description",
  thumbnailUrl: "https://example.com/thumbnail.jpg",
  uploadDate: "2020-02-29",
  embedUrl: "https://www.youtube-nocookie.com/embed/abcdefghijk",
  pageUrl: "https://www.shivanyams.com/videos/example",
};

test("valid original publication date emits complete VideoObject", () => {
  const data = buildVideoStructuredData(base);
  assert.equal(data["@type"], "VideoObject");
  assert.equal(data.uploadDate, "2020-02-29");
  assert.deepEqual(data.thumbnailUrl, [base.thumbnailUrl]);
  assert.equal(data.embedUrl, base.embedUrl);
});

test("unknown, malformed and impossible dates never emit VideoObject", () => {
  for (const uploadDate of [undefined, null, "", "2023-02-29", "2020-13-01", "2020-01-32", "29/02/2020", "2020-02-29T00:00:00Z"]) {
    assert.equal(isVerifiedVideoDate(uploadDate), false);
    assert.equal(buildVideoStructuredData({ ...base, uploadDate }), null);
  }
});

test("no schema for missing title, description, thumbnail or playable URL", () => {
  for (const change of [{ name: " " }, { description: "" }, { thumbnailUrl: "javascript:alert(1)" }, { embedUrl: "" }, { pageUrl: "" }]) {
    assert.equal(buildVideoStructuredData({ ...base, ...change }), null);
  }
});

test("native video uses contentUrl instead of an invented embed", () => {
  const data = buildVideoStructuredData({ ...base, embedUrl: "", contentUrl: "https://example.com/tutorial.mp4" });
  assert.equal(data.contentUrl, "https://example.com/tutorial.mp4");
  assert.equal(Object.hasOwn(data, "embedUrl"), false);
});

test("visible publication date is limited to videos and uses the original date in schema", () => {
  const date = getVideoPublicationDate("videos", base.uploadDate);
  assert.equal(date, base.uploadDate);
  assert.equal(buildVideoStructuredData({ ...base, uploadDate: date }).uploadDate, date);
  for (const category of ["jobs", "schemes", "exams", "admit-cards", "results", "guides", "tools"]) {
    assert.equal(getVideoPublicationDate(category, base.uploadDate), null);
  }
  for (const value of [undefined, null, "", "2023-02-29", "2020-02-29T00:00:00Z"]) {
    assert.equal(getVideoPublicationDate("videos", value), null);
  }
});
