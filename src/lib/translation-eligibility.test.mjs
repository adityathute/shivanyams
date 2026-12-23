import { test } from "node:test";
import assert from "node:assert/strict";
import { translationIssues, localizedIndexingAllowed } from "./translation-eligibility.ts";

const en = { title_en: "PAN Card", summary_en: "Apply online", body_en: "Use the official service." };
test("missing translations are flagged without modifying English", () => {
  assert.deepEqual(translationIssues(en, "mr"), ["missing-title", "missing-main-text"]);
});
test("translated title alone does not qualify", () => {
  assert.ok(translationIssues({ ...en, title_mr: "PAN कार्ड" }, "mr").includes("missing-main-text"));
});
test("copied English body and summary are detected", () => {
  const issues = translationIssues({ ...en, title_hi: "PAN कार्ड", body_hi: en.body_en, summary_hi: en.summary_en }, "hi");
  assert.ok(issues.includes("english-fallback"));
  assert.ok(issues.includes("missing-local-script"));
});
test("Marathi and Hindi may contain common English technical terms", () => {
  assert.deepEqual(translationIssues({ ...en, title_mr: "PAN कार्ड", summary_mr: "ऑनलाइन अर्ज करा", body_mr: "OTP वापरून अधिकृत सेवा निवडा." }, "mr"), []);
  assert.deepEqual(translationIssues({ ...en, title_hi: "PAN कार्ड", summary_hi: "ऑनलाइन आवेदन करें", body_hi: "OTP से आधिकारिक सेवा चुनें।" }, "hi"), []);
});
test("short notices do not require an arbitrary word count or empty English body translation", () => {
  assert.deepEqual(translationIssues({ title_en: "Results", summary_en: "Result released", title_mr: "निकाल", summary_mr: "निकाल जाहीर झाला" }, "mr"), []);
});
test("localized indexing is disabled even when preliminary checks pass", () => {
  assert.equal(localizedIndexingAllowed(), false);
});
