import assert from "node:assert/strict";
import { test } from "node:test";
import { getVisibleVideoKeywordBadges } from "./video-keyword-fit";

test("video keywords fit complete desktop badges including exact gap boundaries", () => {
  assert.deepEqual(getVisibleVideoKeywordBadges([40, 55, 10], 100, 5, 1), [true, true, false]);
  assert.deepEqual(getVisibleVideoKeywordBadges([120, 40, 35, 10], 100, 5, 1), [false, true, true, true]);
});

test("mobile video keywords preserve two whole rows and skip oversized labels", () => {
  assert.deepEqual(getVisibleVideoKeywordBadges([60, 40, 200, 50, 5, 10], 100, 5, 2), [true, true, false, true, false, false]);
  assert.deepEqual(getVisibleVideoKeywordBadges([40, 55, 40, 55, 1], 100, 5, 2), [true, true, true, true, false]);
  assert.deepEqual(getVisibleVideoKeywordBadges([], 100, 5, 2), []);
});
