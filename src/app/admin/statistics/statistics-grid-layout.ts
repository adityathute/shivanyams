/** Balance cards against the actual workspace width, not the viewport. */
export function statisticsGridRows(count: number, width: number, gap: number): number[] {
  if (count <= 0) return [];
  if (width <= 0) return [count];
  if (width <= 600) {
    const columns = width < 280 ? 1 : 2;
    return Array.from({ length: Math.ceil(count / columns) }, (_, i) => Math.min(columns, count - i * columns));
  }
  const preferred = Math.max(1, Math.floor((width + gap) / (190 + gap)));
  const compact = Math.max(preferred, Math.floor((width + gap) / (150 + gap)));
  let rowCount = Math.ceil(count / preferred);
  // Avoid a nearly empty final row when modestly narrower cards fit.
  if (rowCount > 1 && count - (rowCount - 1) * preferred <= 2 &&
      Math.ceil(count / (rowCount - 1)) <= compact) rowCount--;
  const base = Math.floor(count / rowCount);
  const extra = count % rowCount;
  return Array.from({ length: rowCount }, (_, i) => base + (i < extra ? 1 : 0));
}
