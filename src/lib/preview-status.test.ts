import assert from "node:assert/strict";
import { test } from "node:test";
import { latestPendingPreviewVersion, previewStatusBadges } from "./preview-status";

test("preview badges distinguish live, pending and historical content", () => {
  assert.deepEqual(previewStatusBadges("draft").map(row => row.label), ["Draft"]);
  assert.deepEqual(previewStatusBadges("edited").map(row => row.label), ["Edited"]);
  assert.deepEqual(previewStatusBadges("approved").map(row => row.label), ["Approved"]);
  assert.deepEqual(previewStatusBadges("published", true).map(row => row.label), ["Published", "Unpublished Changes"]);
  assert.deepEqual(previewStatusBadges("published", false, true).map(row => row.label), ["Saved Version", "Published"]);
  assert.equal(previewStatusBadges("not-a-status")[0].label, "Unknown Status");
});
test("only a newer pending revision is eligible for publication", () => {
  const versions = [
    {id:1,version_number:1,is_published:false},
    {id:2,version_number:2,is_published:true},
    {id:3,version_number:3,is_published:false},
    {id:4,version_number:4,is_published:false},
  ];
  assert.equal(latestPendingPreviewVersion(versions)?.id,4);
  assert.equal(latestPendingPreviewVersion(versions.slice(0,2)),undefined);
});
