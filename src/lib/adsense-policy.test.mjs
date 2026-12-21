import assert from "node:assert/strict";
import test from "node:test";
import { getAdSenseConfig, isAdSenseArticlePath, isAdSenseEligibleLocation } from "./adsense-policy.ts";

const slotId = "1234567890"; // Synthetic test value, never a deployment default.
const on = { enabled: "true", cmpReady: "true", slotId };

test("advertising fails closed unless both switches and a valid slot are configured", () => {
  for (const value of [{}, { ...on, enabled: "false" }, { ...on, cmpReady: "false" },
    { ...on, cmpReady: undefined }, { ...on, slotId: "" }, { ...on, slotId: "bad" },
    { ...on, enabled: "TRUE" }]) assert.equal(getAdSenseConfig(value), null);
  assert.deepEqual(getAdSenseConfig(on), { slotId });
});

test("only canonical article routes are eligible", () => {
  for (const path of ["/jobs/example", "/schemes/example", "/exams/example",
    "/admit-cards/example", "/results/example", "/guides/example",
    "/guides/%E0%A4%86%E0%A4%A7%E0%A4%BE%E0%A4%B0"]) assert.equal(isAdSenseArticlePath(path), true, path);
  for (const path of ["/", "/admin", "/admin/preview/jobs/example", "/staff/editor",
    "/ledger/accounts", "/saved", "/search", "/auth/login", "/login", "/account",
    "/privacy", "/tags/example", "/videos/example", "/tools/example",
    "/jobs", "/jobs/", "/jobs/related", "/jobs/related/filter/example",
    "/examination/example", "/guides/a%2Fb", "/guides/%ZZ", "/guides/..",
    "/guides/example/extra"]) assert.equal(isAdSenseArticlePath(path), false, path);
});

test("real ad loading excludes local, preview and query-bearing URLs", () => {
  const live = { origin: "https://www.shivanyams.com", pathname: "/guides/example", search: "" };
  assert.equal(isAdSenseEligibleLocation(live), true);
  for (const origin of ["http://localhost:3000", "https://shivanyams.com", "https://preview.shivanyams.com"]) {
    assert.equal(isAdSenseEligibleLocation({ ...live, origin }), false);
  }
  assert.equal(isAdSenseEligibleLocation({ ...live, search: "?token=example" }), false);
  assert.equal(isAdSenseEligibleLocation({ ...live, pathname: "/admin" }), false);
});
