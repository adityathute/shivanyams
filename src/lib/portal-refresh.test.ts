/* File Location: shivanyams/src/lib/portal-refresh.test.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2); read-only.
 * Repository Commit: 6ecd7790fa13c6ad3f30ca343c999c25cc443240
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Deterministic refresh coordination and unchanged-row identity regression tests. UI/SDK/CSS: 0. Local verification pending.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { createPortalRefreshCoordinator, reuseUnchangedRows } from "./portal-refresh";

function deferred() {
  let finish!: () => void;
  const promise = new Promise<void>((resolve) => { finish = resolve; });
  return { promise, finish };
}

test("concurrent ordinary refreshes share one request", async () => {
  const gate = deferred();
  const calls: boolean[] = [];
  const coordinator = createPortalRefreshCoordinator(async (fallback) => {
    calls.push(fallback);
    await gate.promise;
  });
  const first = coordinator.refresh(false);
  assert.equal(coordinator.refresh(), first);
  assert.equal(coordinator.refresh(false), first);
  await Promise.resolve();
  assert.deepEqual(calls, [false]);
  gate.finish();
  await first;
  assert.deepEqual(calls, [false]);
});

test("mutation bursts during a refresh coalesce into one trailing foreground pass", async () => {
  const gate = deferred();
  const calls: boolean[] = [];
  const coordinator = createPortalRefreshCoordinator(async (fallback) => {
    calls.push(fallback);
    if (calls.length === 1) await gate.promise;
  });
  const first = coordinator.refresh(false);
  await Promise.resolve();
  for (let index = 0; index < 10; index++) assert.equal(coordinator.invalidate(), first);
  gate.finish();
  await first;
  assert.deepEqual(calls, [false, true]);
});

test("mutation during a trailing pass is not lost", async () => {
  const firstGate = deferred();
  const secondGate = deferred();
  const secondStarted = deferred();
  let calls = 0;
  const coordinator = createPortalRefreshCoordinator(async () => {
    calls++;
    if (calls === 1) await firstGate.promise;
    if (calls === 2) {
      secondStarted.finish();
      await secondGate.promise;
    }
  });
  const first = coordinator.refresh();
  coordinator.invalidate();
  firstGate.finish();
  await secondStarted.promise;
  coordinator.invalidate();
  secondGate.finish();
  await first;
  assert.equal(calls, 3);
});

test("idle mutation starts foreground refresh and rejected work releases the lock", async () => {
  let calls = 0;
  const coordinator = createPortalRefreshCoordinator(async (fallback) => {
    assert.equal(fallback, true);
    if (++calls === 1) throw new Error("failed");
  });
  await assert.rejects(coordinator.invalidate(), /failed/);
  await coordinator.invalidate();
  assert.equal(calls, 2);
});

test("unchanged rows and arrays retain identity while changed or reordered rows update", () => {
  const current = [{ id: "1", count: 2 }, { id: "2", count: 3 }];
  const key = (row: { id: string }) => row.id;
  assert.equal(reuseUnchangedRows(current, current, key), current);
  assert.equal(reuseUnchangedRows(current, current.map(row => ({ ...row })), key), current);
  const changed = { id: "2", count: 4 };
  const next = reuseUnchangedRows(current, [current[0], changed], key);
  assert.notEqual(next, current);
  assert.equal(next[0], current[0]);
  assert.equal(next[1], changed);
  const reversed = reuseUnchangedRows(current, [current[1], current[0]], key);
  assert.notEqual(reversed, current);
  assert.equal(reversed[0], current[1]);
  assert.equal(reversed[1], current[0]);
});
