/* File Location: shivanyams/src/lib/moderation-matcher.test.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2).
 * Repository Commit: 4cd4e0998059ef967e75a61d078ea7453fb7b976
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Regression tests for shared matcher and unchanged contact/comment policies. UI/SDK/custom/CSS: 0.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { createModerationMatcher } from "./moderation-matcher";
import { containsAbusiveLanguage } from "./contact-message-moderation";
import { getCommentModerationIssue } from "../components/portal/post/comment-moderation";

test("matches whole normalized tokens and split phrases without substring matching", () => {
  const match = createModerationMatcher(["bad word", "test", ""], (value) => value.toLowerCase().replace(/ /g, ""));
  assert.equal(match(["BAD", "WORD"]), true);
  assert.equal(match(["prefix", "test"]), true);
  assert.equal(match(["testing"]), false);
  assert.equal(match(["bad", "other", "word"]), false);
  assert.equal(match([]), false);
});
test("keeps the eight-token matching bound", () => {
  const match = createModerationMatcher(["abcdefgh", "ijklmnopq"], (value) => value);
  assert.equal(match("abcdefgh".split("")), true);
  assert.equal(match("ijklmnopq".split("")), false);
});
test("preserves separate contact and comment normalization and safe text", () => {
  for (const value of ["", "Thank you for the information", "नमस्कार"]) {
    assert.equal(containsAbusiveLanguage(value), false);
    assert.equal(getCommentModerationIssue(value), null);
  }
  for (const value of ["FUCK", "f u c k", "f\u200buck"]) {
    assert.equal(containsAbusiveLanguage(value), true);
    assert.equal(getCommentModerationIssue(value), "Please remove abusive or insulting language.");
  }
  assert.equal(containsAbusiveLanguage("f_uck"), false);
  assert.equal(getCommentModerationIssue("f_uck"), "Please remove abusive or insulting language.");
});
test("preserves comment-only external URL policy", () => {
  assert.equal(containsAbusiveLanguage("https://example.org"), false);
  assert.equal(getCommentModerationIssue("https://example.org"), "Only SHIVANYAMS links (shivanyams.com) are allowed.");
  assert.equal(getCommentModerationIssue("https://shivanyams.com/jobs"), null);
  assert.equal(getCommentModerationIssue("https://shivanyams.com.example.org"), "Only SHIVANYAMS links (shivanyams.com) are allowed.");
});
