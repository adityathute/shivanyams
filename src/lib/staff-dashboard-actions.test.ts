import assert from "node:assert/strict";
import { test } from "node:test";
import { staffDashboardActions, staffFirstName, staffGreeting } from "./staff-dashboard-actions";

test("staff features contain only usable navigation and granted actions", () => {
  const minimal = staffDashboardActions([], true);
  assert.equal(minimal.statistics.href, "/staff/statistics");
  assert.equal(minimal.features.length, 1);
  assert.equal(minimal.create, false);
  assert.equal(minimal.import, false);
  const editor = staffDashboardActions(["posts.create", "posts.import", "posts.edit_own", "statistics.website"], true);
  assert.equal(editor.statistics.href, "/staff/website-statistics");
  assert.deepEqual(editor.features.map(item => item.kind), ["submissions", "statistics", "revision"]);
  assert.equal(editor.create, true);
  assert.equal(editor.import, true);
  assert.equal(staffDashboardActions(["posts.create"], false).create, false);
});

test("welcome uses the first name and preserves remaining letters", () => {
  assert.equal(staffFirstName("  aditya thute "), "Aditya");
  assert.equal(staffFirstName(""), "");
});

test("greeting changes at noon and 5 pm", () => {
  assert.equal(staffGreeting(0), "Good morning");
  assert.equal(staffGreeting(11), "Good morning");
  assert.equal(staffGreeting(12), "Good afternoon");
  assert.equal(staffGreeting(16), "Good afternoon");
  assert.equal(staffGreeting(17), "Good evening");
  assert.equal(staffGreeting(23), "Good evening");
});
