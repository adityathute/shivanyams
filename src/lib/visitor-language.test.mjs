// File Location: shivanyams/src/lib/visitor-language.test.mjs
// Cleanup Status: Clean. Language preference and signup compatibility checks.
import assert from "node:assert/strict";
import { test, afterEach } from "node:test";
import { getRegistrationLanguage, persistLanguage, readSavedLanguage, browserLanguage } from "./visitor-language.ts";

afterEach(() => {
  delete globalThis.document;
  delete globalThis.localStorage;
  delete globalThis.location;
});

test("a saved cookie wins over storage and changes reach the signup client", () => {
  globalThis.document = { cookie: "shivanya-language=mr", documentElement: {} };
  globalThis.localStorage = { getItem: () => "hi" };
  assert.equal(getRegistrationLanguage(), "mr");
  document.cookie = "shivanya-language=unsupported";
  assert.equal(readSavedLanguage(), "hi");
  assert.equal(browserLanguage(["fr", "mr-IN", "en"]), "mr");
  assert.equal(browserLanguage(["de"]), "en");
});

test("blocked local storage does not prevent the production signup cookie", () => {
  const cookies = [];
  globalThis.document = { documentElement: {}, set cookie(value) { cookies.push(value); } };
  globalThis.location = new URL("https://www.shivanyams.com/");
  globalThis.localStorage = { setItem() { throw new Error("blocked"); } };
  persistLanguage("hi");
  assert.match(cookies[0], /^shivanya-language=hi;/);
  assert.doesNotMatch(cookies[0], /Domain=/);
  assert.match(cookies[1], /^shivanya-signup-language=hi;.*Domain=shivanyams.com; Secure$/);
  location.hostname = "localhost";
  persistLanguage("mr");
  assert.doesNotMatch(cookies[3], /Domain=/);
});
