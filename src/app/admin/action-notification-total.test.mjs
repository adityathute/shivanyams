import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { actionNotificationTotal } from "./action-notification-total.ts";

const page = readFileSync(new URL("./CommandActionCenter.tsx", import.meta.url), "utf8");
const backend = readFileSync(new URL("../../../backend/apps/portal/admin_notification_counts.py", import.meta.url), "utf8").split("class StaffNotificationCounts")[0];
const keys = [...page.matchAll(/count: "([^"]+)"/g)].map(match => match[1]);

test("every independent admin API notification source has an Action Center link", () => {
  const api = [...backend.matchAll(/^\s*"([^"]+)":/gm)].map(match => match[1]);
  assert.deepEqual([...new Set(keys)].sort(), api.filter(key => !key.startsWith("achievement_")).sort());
  assert.equal(keys.length, 8);
  assert.match(page, /notificationKeys = actionGroups\.flatMap/);
  assert.match(page, /actionNotificationTotal\(counts, notificationKeys\)/);
  assert.doesNotMatch(page, /Excludes unread achievements/);
});

test("sum includes unread achievements once, without counting breakdown fields", () => {
  const counts = { content: 2, seo: 1, contact: 3, comments: 2, questions: 1, reports: 1, staff: 2, achievements: 5, achievement_website: 2, achievement_team: 1, achievement_personal: 2 };
  assert.equal(actionNotificationTotal(counts, keys), 17);
  assert.equal(actionNotificationTotal(counts, [...keys, "achievements"]), 17);
  assert.equal(actionNotificationTotal({...counts, achievements: 0}, keys), 12);
  assert.equal(actionNotificationTotal(Object.fromEntries(keys.map(key => [key, 0])), keys), 0);
});

test("unavailable or invalid counts are not silently treated as zero", () => {
  const counts = Object.fromEntries(keys.map(key => [key, 1]));
  for (const value of [undefined, null, NaN, -1, 1.5, "5", Infinity]) {
    assert.equal(actionNotificationTotal({...counts, achievements: value}, keys), null);
  }
  assert.equal(actionNotificationTotal({ ...counts, achievements: Number.MAX_SAFE_INTEGER }, keys), null);
});
