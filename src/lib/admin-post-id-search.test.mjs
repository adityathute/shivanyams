import assert from "node:assert/strict";
import test from "node:test";
import { createAdminPostFilter } from "./admin-post-derivations.ts";

test("exact #ID search respects all existing filters", () => {
  const posts = [
    { id: 12, category: { slug: "jobs" }, status: "published", slug: "job", title_en: "First" },
    { id: 123, category: { slug: "jobs" }, status: "published", slug: "other", title_en: "Second" },
    { id: 124, category: { slug: "guides" }, status: "draft", slug: "guide", title_en: "Number 12" },
  ];
  const filter = (search, category = "all") => createAdminPostFilter(
    { category, status: "all", active: "all", updatedWithin: "all", search, now: 0 }, () => 0,
  );
  assert.deepEqual(posts.filter(filter("#12")).map(post => post.id), [12]);
  assert.deepEqual(posts.filter(filter("#12", "guides")), []);
  assert.deepEqual(posts.filter(filter("12")).map(post => post.id), [12, 124]);
});
