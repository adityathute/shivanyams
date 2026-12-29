import assert from "node:assert/strict";
import { test } from "node:test";
import { bulkPostRequest, runBulkPostAction, selectBulkPostRows, type BulkPostRow } from "./admin-bulk-post-actions";
const rows: BulkPostRow[] = [{ id: 1, status: "draft" }, { id: 2, status: "published" }, { id: 3, status: "draft" }];
test("bulk publication excludes published rows; deletion targets explicit IDs across statuses", () => {
  assert.deepEqual(selectBulkPostRows([...rows, rows[0]], "publish").map(row => row.id), [1, 3]);
  assert.deepEqual(selectBulkPostRows([...rows, rows[0]], "delete").map(row => row.id), [1, 2, 3]);
  assert.equal(bulkPostRequest(rows[1], "delete").path, "/admin/content/2/delete/");
  assert.equal(bulkPostRequest(rows[0], "publish").path, "/admin/content/1/review/");
  assert.equal(bulkPostRequest(rows[0], "publish").init.method, "POST");
});
test("edited published rows use the selected revision and unchanged live rows remain excluded", () => {
  const edited = { id: 4, status: "published", has_unpublished_changes: true, latest_version_number: 7 };
  assert.deepEqual(selectBulkPostRows([...rows, edited], "publish").map(row => row.id), [1, 3, 4]);
  assert.deepEqual(JSON.parse(String(bulkPostRequest(edited, "publish").init.body)), { status: "published", expected_pending_version_number: 7 });
  assert.throws(() => bulkPostRequest({...edited, latest_version_number: null}, "publish"));
});
test("sequential mutations stop on first failure with completed IDs", async () => {
  let active = 0;
  const attempted: number[] = [], progress: number[] = [];
  const result = await runBulkPostAction(rows, "delete", async row => {
    assert.equal(active++, 0);
    attempted.push(row.id);
    await Promise.resolve();
    active--;
    if (row.id === 2) throw new Error("Denied");
  }, value => progress.push(value));
  assert.deepEqual(attempted, [1, 2]);
  assert.deepEqual(progress, [1]);
  assert.deepEqual(result, { completed: [1], failed: { id: 2, message: "Denied" } });
});
test("invalid IDs fail before mutation; abort stops remaining requests", async () => {
  let calls = 0;
  await assert.rejects(runBulkPostAction([...rows, { id: -4, status: "draft" }], "delete", async () => { calls++; }, () => {}));
  assert.equal(calls, 0);
  const controller = new AbortController();
  const result = await runBulkPostAction(rows, "delete", async () => { calls++; controller.abort(); }, () => {}, controller.signal);
  assert.equal(calls, 1);
  assert.deepEqual(result.completed, [1]);
  assert.equal(result.failed?.id, 2);
});
