/* File Location: shivanyams/src/lib/admin-post-derivations.test.ts
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: 054ca371592eea5f50bc9ba5966e5c480a543db9
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Verify exact dashboard filtering and summary equivalence. UI/SDK/CSS: 0. Local verification pending.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { createAdminPostFilter, summarizeAdminPosts } from "./admin-post-derivations";

const rows = [
  { id: 1, category: { slug: "jobs" }, status: "published", slug: "job-one", title_en: "First Job", title_mr: "नोकरी", is_active: true, updated: 100000000, views_count: 5 },
  { id: 2, category: { slug: "jobs" }, status: "draft", slug: "draft", title_en: "Second", is_active: false, updated: 0, views_count: 0 },
  { id: 3, category: { slug: "tools" }, status: "pending_review", slug: "tool", title_en: "Tool", updated: 200000000, views_count: 7 },
  { id: 4, category: { slug: "tools" }, status: "archived", slug: "old", title_en: "Old", updated: 1 },
];
const defaults = { category: "all", status: "all", active: "all", updatedWithin: "all", search: "", now: 200000000 };

test("admin filters preserve category, status, active, search and date boundaries", () => {
  for (const category of ["all", "jobs", "tools"]) for (const status of ["all", "published", "draft", "pending_review"]) for (const active of ["all", "active", "inactive"]) for (const updatedWithin of ["all", "1", "7", "invalid"]) for (const search of ["", " JOB ", "नोकरी", "missing"]) {
    const f = { ...defaults, category, status, active, updatedWithin, search };
    const expected = rows.filter(post =>
      (category === "all" || post.category.slug === category) &&
      (status === "all" || post.status === status) &&
      (active === "all" || (active === "active" ? post.is_active !== false : post.is_active === false)) &&
      (updatedWithin === "all" || (post.updated > 0 && f.now - post.updated <= Number(updatedWithin) * 86400000)) &&
      (!search.trim() || [post.title_en, post.title_mr, post.slug].some(value => value?.toLowerCase().includes(search.trim().toLowerCase())))
    );
    assert.deepEqual(rows.filter(createAdminPostFilter(f, (post: typeof rows[number]) => post.updated)), expected);
  }
});

test("admin filter skips timestamps for unrestricted dates and rejected rows", () => {
  let calls = 0;
  const timestamp = (post: typeof rows[number]) => { calls++; return post.updated; };
  assert.equal(rows.filter(createAdminPostFilter(defaults, timestamp)).length, 4);
  assert.equal(calls, 0);
  rows.filter(createAdminPostFilter({ ...defaults, category: "jobs", status: "published", updatedWithin: "1" }, timestamp));
  assert.equal(calls, 1);
});

test("admin summaries retain status counts and views independently of activity", () => {
  assert.deepEqual(summarizeAdminPosts(rows), { published: 1, drafts: 1, review: 1, views: 12 });
  assert.deepEqual(summarizeAdminPosts([]), { published: 0, drafts: 0, review: 0, views: 0 });
});

 test("post ID search accepts plain and prefixed IDs and preserves filters and numeric text search", () => {
  const timestamp = (post: typeof rows[number]) => post.updated;
  for (const search of ["2", "#2", " 002 ", "#002"]) {
    assert.deepEqual(rows.filter(createAdminPostFilter({...defaults,search},timestamp)).map(post=>post.id),[2]);
    assert.equal(rows.filter(createAdminPostFilter({...defaults,search,status:"published"},timestamp)).length,0);
  }
  const numbered = {...rows[0],title_en:"Recruitment 2026"};
  assert.equal(createAdminPostFilter({...defaults,search:"2026"},timestamp)(numbered),true);
  assert.equal(rows.filter(createAdminPostFilter({...defaults,search:"999999"},timestamp)).length,0);
});
