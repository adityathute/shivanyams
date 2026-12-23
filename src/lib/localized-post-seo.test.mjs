import { test } from "node:test";
import assert from "node:assert/strict";
import { localizedPostText, localizedPreviewPolicy } from "./localized-post-seo.ts";
const post = { title_en: "Recruitment", title_mr: "भरती", title_hi: "भर्ती", meta_title_mr: "सरकारी भरती", summary_mr: "अर्ज करा", summary_hi: "आवेदन करें", meta_description_hi: "ऑनलाइन आवेदन करें" };
test("localized SEO fields take precedence over localized display fields", () => {
  assert.deepEqual(localizedPostText(post, "mr"), { title: "सरकारी भरती", description: "अर्ज करा" });
  assert.deepEqual(localizedPostText(post, "hi"), { title: "भर्ती", description: "ऑनलाइन आवेदन करें" });
});
test("empty localized metadata falls back to localized display text only", () => {
  assert.deepEqual(localizedPostText({ title_hi: "भर्ती", meta_title_hi: " ", summary_en: "Apply" }, "hi"), { title: "भर्ती", description: undefined });
});
test("inactive and English metadata keep existing canonical and indexing policy", () => {
  for (const locale of [null, "en"]) assert.deepEqual(localizedPreviewPolicy("/jobs/example", locale), { canonical: "/jobs/example", noindex: false });
});
test("localized previews retain English canonical and stay noindex", () => {
  for (const locale of ["mr", "hi"]) assert.deepEqual(localizedPreviewPolicy("/jobs/example", locale), { canonical: "/jobs/example", noindex: true });
});
