import assert from "node:assert/strict";
import { test } from "node:test";
import { staffRouteAccess, allowPublicAccountAnalytics } from "./staff-route-access";

const access = { accountId: "staff-1", checkKey: "/staff:0", available: true };

test("public pages are never blocked by staff access checks", () => {
  for (const path of [null, "/", "/jobs", "/admin", "/staffing"]) {
    assert.equal(staffRouteAccess(path, false, null, "", null), "public");
  }
});

test("every staff route waits for auth then redirects guests and excluded accounts", () => {
  for (const path of ["/staff", "/staff/", "/staff/submissions", "/staff/revisions", "/staff/statistics"]) {
    assert.equal(staffRouteAccess(path, true, null, "", null), "checking");
    assert.equal(staffRouteAccess(path, false, null, "", access), "redirect");
  }
});

test("staff pages require fresh verification for the same account and route", () => {
  assert.equal(staffRouteAccess("/staff", false, "staff-1", "/staff:0", null), "checking");
  assert.equal(staffRouteAccess("/staff", false, "staff-2", "/staff:0", access), "checking");
  assert.equal(staffRouteAccess("/staff/submissions", false, "staff-1", "/staff/submissions:0", access), "checking");
  assert.equal(staffRouteAccess("/staff", false, "staff-1", "/staff:1", access), "checking");
  assert.equal(staffRouteAccess("/staff", false, "staff-1", "/staff:0", access), "allowed");
  assert.equal(staffRouteAccess("/staff", false, "staff-1", "/staff:0", { ...access, available: false }), "redirect");
});

test("direct feature routes require effective grants", () => {
  for (const [path, permission] of [
    ["/staff/website-statistics", "statistics.website"],
    ["/staff/post-statistics/12", "posts.statistics"],
    ["/staff/revisions", "posts.edit_own"],
    ["/staff/editor", "posts.create"],
  ]) {
    const key = path + ":0";
    const checked = {...access, checkKey:key, permissions:[]};
    assert.equal(staffRouteAccess(path,false,"staff-1",key,checked),"redirect");
    assert.equal(staffRouteAccess(path,false,"staff-1",key,{...checked,permissions:[permission]}),"allowed");
  }
});


test("GA4 eligibility waits for authentication and excludes administrators and verified staff", () => {
  const check = { ...access, verified: true };
  assert.equal(allowPublicAccountAnalytics(true, false, false, null, "", null), false);
  assert.equal(allowPublicAccountAnalytics(false, false, false, null, "", null), true);
  assert.equal(allowPublicAccountAnalytics(false, true, true, null, "", null), false);
  assert.equal(allowPublicAccountAnalytics(false, true, false, "staff-1", check.checkKey, check), false);
  assert.equal(allowPublicAccountAnalytics(false, true, false, "staff-1", check.checkKey, { ...check, available: false }), true);
});

test("GA4 eligibility fails closed on failed, pending or mismatched staff checks", () => {
  const check = { ...access, available: false, verified: true };
  for (const result of [null, { ...check, verified: false }, { ...check, verified: undefined }, { ...check, accountId: "other" }, { ...check, checkKey: "old" }]) {
    assert.equal(allowPublicAccountAnalytics(false, true, false, "staff-1", check.checkKey, result), false);
  }
  assert.equal(allowPublicAccountAnalytics(false, true, false, null, "", null), false);
});
