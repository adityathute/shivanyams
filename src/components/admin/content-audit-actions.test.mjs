import test from "node:test";
import assert from "node:assert/strict";
import { auditCorrection, auditAnchor, auditEditLink } from "./content-audit-actions.ts";

test("corrections target concrete editor sections and numbered recruitment rows",()=>{
  assert.equal(auditCorrection("Missing title (mr)").target,"title");
  assert.match(auditCorrection("Missing title (mr)").field,/MR/);
  assert.equal(auditCorrection("Review missing fee evidence for job post 02; confirm whether common fee applies").target,"job:02");
  assert.equal(auditAnchor("job:02"),"audit-job-02");
  assert.equal(auditCorrection("Review missing online application URL").target,"references");
  assert.equal(auditCorrection("Review incomplete FAQ 1 (hi)").target,"faqs");
  assert.equal(auditCorrection("Review expired application deadline while applications are marked open").target,"dates");
  assert.equal(auditCorrection("Review portal tags; see tag_issues").target,"tags");
  assert.equal(auditEditLink("/staff/editor?target=643","job:02"),"/staff/editor?target=643#audit-job-02");
});
