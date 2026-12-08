/* File Location: shivanyams/src/lib/portal-refresh.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2); read-only.
 * Repository Commit: 6ecd7790fa13c6ad3f30ca343c999c25cc443240
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Coalesce concurrent public-data refreshes and preserve one trailing mutation refresh per active pass. UI/SDK/CSS: 0. Local verification pending.
 */
export function createPortalRefreshCoordinator(check: (allowFallback: boolean) => Promise<void>) {
  let active: Promise<void> | null = null;
  let invalidated = false;

  function refresh(allowFallback = true): Promise<void> {
    if (active) return active;

    async function drain() {
      try {
        await check(allowFallback);
        while (invalidated) {
          invalidated = false;
          await check(true);
        }
      } finally {
        invalidated = false;
        active = null;
      }
    }

    // Set the shared promise before invoking even a synchronously throwing check.
    active = Promise.resolve().then(drain);
    return active;
  }

  function invalidate(): Promise<void> {
    if (active) {
      invalidated = true;
      return active;
    }
    return refresh();
  }

  return { refresh, invalidate };
}

export function reuseUnchangedRows<T>(current: T[], next: T[], key: (row: T) => string): T[] {
  if (current === next) return current;
  const previous = new Map(current.map((row) => [key(row), row]));
  const resolved = next.map((row) => {
    const old = previous.get(key(row));
    return old && (old === row || JSON.stringify(old) === JSON.stringify(row)) ? old : row;
  });
  return current.length === resolved.length && resolved.every((row, index) => row === current[index]) ? current : resolved;
}
