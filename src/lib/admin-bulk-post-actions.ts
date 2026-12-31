export type BulkPostAction = "publish" | "delete";
export type BulkPostRow = { id: number; status: string; has_unpublished_changes?: boolean; latest_version_number?: number | null };
export function selectBulkPostRows(rows: readonly BulkPostRow[], action: BulkPostAction): BulkPostRow[] {
  const seen = new Set<number>();
  return rows.filter(row => {
    if (seen.has(row.id) || (action === "publish" && row.status === "published" && !row.has_unpublished_changes)) return false;
    seen.add(row.id);
    return true;
  });
}
export function bulkPostRequest(row: BulkPostRow, action: BulkPostAction) {
  if (!Number.isSafeInteger(row.id) || row.id <= 0) throw new Error("Invalid selected post ID.");
  if (action === "publish" && row.status === "published" && (!row.has_unpublished_changes || !Number.isSafeInteger(row.latest_version_number) || (row.latest_version_number ?? 0) <= 0)) throw new Error("Selected edited post has no valid revision. Refresh the table.");
  return action === "publish" ? {
    path: "/admin/content/" + row.id + "/review/",
    init: { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(row.status === "published" ? { status: "published", expected_pending_version_number: row.latest_version_number } : { status: "published", only_unpublished: true }) } satisfies RequestInit,
  } : {
    path: "/admin/content/" + row.id + "/delete/",
    init: { method: "DELETE" } satisfies RequestInit,
  };
}
/** Explicit ID selection; one request at a time; stop on failure. */
export async function runBulkPostAction(
  rows: readonly BulkPostRow[],
  action: BulkPostAction,
  execute: (row: BulkPostRow, request: ReturnType<typeof bulkPostRequest>) => Promise<void>,
  onProgress: (completed: number) => void,
  signal?: AbortSignal,
) {
  const targets = selectBulkPostRows(rows, action);
  const requests = targets.map(row => bulkPostRequest(row, action));
  const completed: number[] = [];
  for (let index = 0; index < targets.length; index++) {
    const row = targets[index];
    try {
      signal?.throwIfAborted();
      await execute(row, requests[index]);
      completed.push(row.id);
      onProgress(completed.length);
    } catch (error) {
      return { completed, failed: { id: row.id, message: error instanceof Error ? error.message : "Request failed." } };
    }
  }
  return { completed, failed: null };
}
