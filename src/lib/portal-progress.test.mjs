import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

const source = await readFile(new URL("./portal-progress.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { bindPortalProgress, beginPortalProgress, clearPortalProgress, getPortalProgress, needsListingProgress, setPortalProgressRoute, subscribePortalProgress } = await import(
  "data:text/javascript;base64," + Buffer.from(outputText).toString("base64")
);

test("only essential listing readiness activates progress", () => {
  assert.equal(needsListingProgress("/jobs", true), true);
  assert.equal(needsListingProgress("/jobs", false, false), true);
  assert.equal(needsListingProgress("/jobs", false, false, true), false);
  assert.equal(needsListingProgress("/jobs", false, true), false);
  assert.equal(needsListingProgress("/jobs/example", true), false);
  assert.equal(needsListingProgress("/admin", true), false);
  assert.equal(needsListingProgress("/", true), true);
});

test("overlapping current-page operations settle independently", () => {
  clearPortalProgress();
  setPortalProgressRoute("/jobs");
  const first = beginPortalProgress("/jobs");
  const second = beginPortalProgress("/jobs");
  assert.equal(getPortalProgress(), true);
  first();
  first();
  assert.equal(getPortalProgress(), true);
  second();
  assert.equal(getPortalProgress(), false);
});

test("navigation handoff discards abandoned requests and retains navigation token", () => {
  clearPortalProgress();
  setPortalProgressRoute("/jobs");
  const abandoned = beginPortalProgress("/jobs");
  const navigation = beginPortalProgress("*");
  setPortalProgressRoute("/schemes");
  const essential = beginPortalProgress("/schemes");
  navigation();
  abandoned();
  assert.equal(getPortalProgress(), true);
  essential();
  assert.equal(getPortalProgress(), false);
});

test("offline cleanup clears all tokens and stale completions cannot affect new work", () => {
  setPortalProgressRoute("/jobs");
  const old = beginPortalProgress("/jobs");
  clearPortalProgress();
  assert.equal(getPortalProgress(), false);
  const current = beginPortalProgress("/jobs");
  old();
  assert.equal(getPortalProgress(), true);
  current();
});

test("orphaned progress expires and notifies subscribers", async () => {
  clearPortalProgress();
  setPortalProgressRoute("/jobs");
  const states = [];
  const unsubscribe = subscribePortalProgress(() => states.push(getPortalProgress()));
  try {
    beginPortalProgress("/jobs", 5);
    await new Promise(resolve => setTimeout(resolve, 30));
    assert.equal(getPortalProgress(), false);
    assert.deepEqual(states, [true, false]);
  } finally {
    unsubscribe();
    clearPortalProgress();
  }
});

test("page skeletons outlive navigation, ignore hidden content and settle independently", t => {
  const target = new EventTarget();
  let active;
  globalThis.document = { readyState: "loading" };
  let nextFrame;
  let mutated;
  const markers = [];
  const main = { querySelectorAll: () => markers };
  const shell = {
    querySelector: selector => selector === ".shivanya-shell-main" ? main : null,
  };
  const marker = visible => ({ closest: () => null, getClientRects: () => visible ? [{}] : [] });
  globalThis.window = Object.assign(target, {
    clearTimeout, setTimeout, getComputedStyle: () => ({ visibility: "visible" }),
    requestAnimationFrame: callback => { nextFrame = callback; return 1; },
    cancelAnimationFrame: () => {},
  });
  globalThis.MutationObserver = class {
    constructor(callback) { mutated = callback; }
    observe(node) { assert.equal(node, main); }
    disconnect() {}
  };
  t.after(() => {
    delete globalThis.document;
    delete globalThis.window;
    delete globalThis.MutationObserver;
    clearPortalProgress();
  });
  setPortalProgressRoute("/results");
  const finish = beginPortalProgress("*");
  markers.push(marker(true), marker(true), marker(false));
  const unbind = bindPortalProgress(shell, value => { active = value; });
  assert.equal(active, true);
  finish();
  nextFrame();
  assert.equal(active, true);
  markers.shift();
  mutated([]);
  nextFrame();
  assert.equal(active, true);
  markers.shift();
  mutated([]);
  nextFrame();
  assert.equal(active, true, "initial document still loading");
  document.readyState = "complete";
  window.dispatchEvent(new Event("load"));
  nextFrame();
  assert.equal(active, false);
  markers.push(marker(true));
  mutated([{ type: "attributes", target: { matches: () => true } }]);
  nextFrame();
  assert.equal(active, true);
  unbind();
  nextFrame = undefined;
  window.dispatchEvent(new Event("load"));
  assert.equal(nextFrame, undefined);
});
