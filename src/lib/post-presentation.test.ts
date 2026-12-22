/* File Location: shivanyams/src/lib/post-presentation.test.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2).
 * Repository Commit: 6d7d9a7a81e7bc4315c91f8229aa0969e1a7d212
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Regression tests for date and URL policies. UI/SDK/custom/CSS: 0. React E: stable selected-detail identity and ordered category grouping; regression verification pending.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { formatPublicPostDate, getPublicPostHref, selectPostDetailItem, groupPostRows } from "./post-presentation";

test("preserves all public post category routes with explicit slugs", () => {
  for (const [type, route] of [["job","jobs"],["scheme","schemes"],["admit","admit-cards"],["result","results"],["guide","guides"],["video","videos"],["tool","tools"]]) {
    const item = { type, slug: "existing", title: "Title", id: "42" };
    assert.equal(getPublicPostHref(item, "updates"), `/${route}/existing`);
    assert.equal(getPublicPostHref(item, "saved"), `/${route}/existing`);
  }
});
test("retains exam aliases, slug fallback and unknown-type behavior", () => {
  for (const type of ["exam", "examination"]) {
    const item = { type, title: "Exam Notice", id: "42" };
    assert.equal(getPublicPostHref(item, "updates"), "/exams/exam-notice");
    assert.equal(getPublicPostHref(item, "saved"), "/examination/42");
  }
  const item = { type: "unknown", title: "Title", id: "42" };
  assert.equal(getPublicPostHref(item, "updates"), "#");
  assert.equal(getPublicPostHref(item, "saved"), "/");
});
test("retains short and long localized date output", () => {
  for (const [language, locale] of [["en","en-IN"],["mr","mr-IN"],["hi","hi-IN"]] as const) {
    for (const month of ["short","long"] as const) {
      const expected = new Date("2026-12-08T12:00:00").toLocaleDateString(locale, { day: "numeric", month, year: "numeric" });
      assert.equal(formatPublicPostDate("2026-12-08T23:59:00Z", language, month), expected);
    }
  }
});
test("preserves empty and invalid date fallbacks", () => {
  for (const value of ["", "invalid"]) {
    assert.equal(formatPublicPostDate(value, "en", "long"), "");
    assert.equal(formatPublicPostDate(value, "mr", "short", "नवीन"), "नवीन");
  }
});

test("verified detail and preview override newer public listing, including authoritative 404", () => {
  const current = { updated_at: "2026-12-01", title: "detail" };
  const listed = { updated_at: "2026-12-08", title: "list" };
  const preview = { updated_at: "2026-11-01", title: "preview" };
  assert.equal(selectPostDetailItem(preview, true, null, listed), preview);
  assert.equal(selectPostDetailItem(null, true, current, listed), current);
  assert.equal(selectPostDetailItem(null, true, null, listed), null);
  assert.equal(selectPostDetailItem(null, false, current, listed), listed);
  assert.equal(selectPostDetailItem(null, false, listed, current), listed);
});

test("unverified detail preserves equal timestamps, publication fallback and missing items", () => {
  type Row = { updated_at?: string; published_at?: string; title: string };
  const initial: Row = { published_at: "2026-12-01", title: "initial" };
  const equal: Row = { updated_at: "2026-12-01", title: "equal" };
  const invalid: Row = { updated_at: "invalid", title: "invalid" };
  assert.equal(selectPostDetailItem(null, false, initial, equal), initial);
  assert.equal(selectPostDetailItem(null, false, initial, invalid), initial);
  assert.equal(selectPostDetailItem(null, false, undefined, equal), equal);
  assert.equal(selectPostDetailItem(null, false, initial, undefined), initial);
  assert.equal(selectPostDetailItem<Row>(null, false, undefined, undefined), undefined);
});

test("post grouping retains original order, exact types and object references", () => {
  const rows = [{ type: "job", id: "1" }, { type: "exam", id: "2" }, { type: "job", id: "3" }, { type: "examination", id: "4" }];
  const groups = groupPostRows(rows);
  assert.deepEqual([...groups.keys()], ["job", "exam", "examination"]);
  assert.deepEqual(groups.get("job"), [rows[0], rows[2]]);
  assert.equal(groups.get("job")?.[0], rows[0]);
  assert.equal(groups.get("examination")?.[0], rows[3]);
  assert.equal(groups.get("missing"), undefined);
  assert.equal(groupPostRows([]).size, 0);
});

test("compact listing rows never replace full or verified post details", () => {
  type Row = { updated_at: string; title: string; listingOnly?: boolean };
  const detail: Row = { updated_at: "2026-12-01", title: "full" };
  const compact: Row = { updated_at: "2026-12-08", title: "listing", listingOnly: true };
  const full: Row = { updated_at: "2026-12-08", title: "full newer" };
  assert.equal(selectPostDetailItem(null, false, detail, compact), detail);
  assert.equal(selectPostDetailItem<Row>(null, false, undefined, compact), undefined);
  assert.equal(selectPostDetailItem(null, true, null, compact), null);
  assert.equal(selectPostDetailItem(null, false, detail, full), full);
});
