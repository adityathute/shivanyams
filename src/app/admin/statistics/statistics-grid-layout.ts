/** Balance cards against the actual workspace width, not the viewport. */
export function statisticsGridRows(count: number, width: number, gap: number): number[] {
  if (count <= 0) return [];
  if (width <= 0) return [count];
  if (width <= 600) {
    const columns = width < 280 ? 1 : 2;
    return Array.from({ length: Math.ceil(count / columns) }, (_, i) => Math.min(columns, count - i * columns));
  }
  // Use the fewest rows that fit without making cards narrower than 150px.
  // Split them evenly so no desktop row is left with one or two orphan cards.
  const capacity = Math.max(1, Math.floor((width + gap) / (150 + gap)));
  const rowCount = Math.ceil(count / capacity);
  const base = Math.floor(count / rowCount);
  const extra = count % rowCount;
  return Array.from({ length: rowCount }, (_, i) => base + (i < extra ? 1 : 0));
}
