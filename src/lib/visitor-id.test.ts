import assert from "node:assert/strict";
import test from "node:test";
import { resolveVisitorId } from "./visitor-id.ts";

function storage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return { getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => { map.set(key, value); } };
}

test("fresh browser uses a single persistent identity", () => {
  const s = storage();
  assert.equal(resolveVisitorId(s, () => "new"), "new");
  assert.equal(resolveVisitorId(s, () => "different"), "new");
});
test("existing website identity wins without destroying historical post identity", () => {
  const s = storage({ "shivanyams-visitor-id": "web", shivanyams_visitor_id: "post" });
  assert.equal(resolveVisitorId(s, () => "new"), "web");
  assert.equal(s.getItem("shivanyams_visitor_id"), "post");
});
test("post-only legacy identity is adopted", () => {
  const s = storage({ shivanyams_visitor_id: "post" });
  assert.equal(resolveVisitorId(s, () => "new"), "post");
  assert.equal(s.getItem("shivanyams-visitor-id"), "post");
});
test("blocked storage does not invent unstable visitor IDs", () => {
  assert.equal(resolveVisitorId({ getItem() { throw Error("blocked"); }, setItem() {} }, () => "new"), "");
});
