import assert from "node:assert/strict";
import { test } from "node:test";
import { missingRelationIds } from "./missing-post-relations";
test("only deleted related post IDs are identified from nested validation errors", () => {
  const missing = 'Invalid pk "309" - object does not exist.';
  assert.deepEqual(missingRelationIds({related_posts: {"0":{target_post_id:[missing]}, "1":{target_post_id:[missing]}, "2":{target_post_id:["Invalid value."]}}}),[309]);
  assert.deepEqual(missingRelationIds({related_posts:[{}, {target_post_id:[missing]}]}),[309]);
  assert.deepEqual(missingRelationIds({other:{target_post_id:[missing]}}),[]);
  assert.deepEqual(missingRelationIds({related_posts:"Only active published targets are allowed."}),[]);
});
