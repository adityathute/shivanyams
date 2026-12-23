import assert from "node:assert/strict";
import test from "node:test";
import { buildVideoStructuredData, getVideoPublicationDate, getVideoPublicationTimestamp, isVerifiedVideoDate, isVerifiedVideoTimestamp, getInlineYouTubePlayerUrl } from "./video-availability.ts";

const base = {
  name: "Example tutorial",
  description: "Verified video description",
  thumbnailUrl: "https://example.com/thumbnail.jpg",
  uploadDate: "2020-02-29T12:30:00+05:30",
  embedUrl: "https://www.youtube-nocookie.com/embed/abcdefghijk",
  pageUrl: "https://www.shivanyams.com/videos/example",
};

test("verified original timezone timestamp emits complete VideoObject", () => {
  const data = buildVideoStructuredData(base);
  assert.equal(data["@type"], "VideoObject");
  assert.equal(data.uploadDate, base.uploadDate);
  assert.deepEqual(data.thumbnailUrl, [base.thumbnailUrl]);
  assert.equal(data.embedUrl, base.embedUrl);
  assert.equal(buildVideoStructuredData({...base, uploadDate:"2020-02-29T07:00:00Z"}).uploadDate,"2020-02-29T07:00:00Z");
});

test("unknown, date-only, malformed, future and impossible timestamps do not emit VideoObject", () => {
  for (const uploadDate of [undefined, null, "", "2020-02-29", "2023-02-29T12:00:00Z", "2020-02-29T24:00:00Z", "2020-02-29T12:00:00", "2020-02-29T12:00:00-00:00", "2020-02-29T12:00:00+14:30", "2999-01-01T00:00:00Z"]) {
    assert.equal(isVerifiedVideoTimestamp(uploadDate), false);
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

test("known day stays visible; schema requires matching verified provider timestamp", () => {
  const date = getVideoPublicationDate("videos", "2020-02-29");
  assert.equal(date, "2020-02-29");
  assert.equal(getVideoPublicationTimestamp("videos",date,base.uploadDate),base.uploadDate);
  assert.equal(getVideoPublicationTimestamp("videos",date,""),null);
  assert.equal(getVideoPublicationTimestamp("videos","2020-02-28",base.uploadDate),null);
  for (const category of ["jobs", "schemes", "exams", "admit-cards", "results", "guides", "tools"]) {
    assert.equal(getVideoPublicationDate(category, date), null);
    assert.equal(getVideoPublicationTimestamp(category,date,base.uploadDate),null);
  }
  for (const value of [undefined, null, "", "2023-02-29", "2020-02-29T00:00:00Z"]) {
    assert.equal(isVerifiedVideoDate(value),false);
    assert.equal(getVideoPublicationDate("videos", value), null);
  }
});

test("inline player uses no autoplay, preserves privacy-enhanced source and supports consented API measurement",()=>{
  const url=new URL(getInlineYouTubePlayerUrl(base.embedUrl+"?rel=0&autoplay=1&mute=1","https://www.shivanyams.com"));
  assert.equal(url.hostname,"www.youtube-nocookie.com");
  assert.equal(url.searchParams.has("autoplay"),false);
  assert.equal(url.searchParams.has("mute"),false);
  assert.equal(url.searchParams.get("enablejsapi"),"1");
  assert.equal(url.searchParams.get("origin"),"https://www.shivanyams.com");
});
