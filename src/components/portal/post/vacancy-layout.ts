// File Location: shivanyams/src/components/portal/post/vacancy-layout.ts
// Cleanup Status: Clean. Presentation only, original department indexes stay intact.
type VacancyRow = {
  identity: string;
  department: string;
  sourceNumber: string;
  vacancies: number | null;
};

export function vacancyGroups(rows: VacancyRow[]) {
  const groups: { start: number; size: number; number: string; subtotal: number | null }[] = [];
  for (let start = 0; start < rows.length;) {
    const first = rows[start];
    let end = start + 1;
    while (end < rows.length && first.identity && first.identity === rows[end].identity) end++;
    const departments = rows.slice(start, end).map(row => row.department.trim());
    // A repeated title alone cannot identify separate posts in the same department.
    const merge = departments.every(Boolean) && new Set(departments).size === departments.length;
    for (let i = start; i < end;) {
      const size = merge ? end - start : 1;
      const members = rows.slice(i, i + size);
      const subtotal = size > 1 && members.every(row => row.vacancies != null)
        ? members.reduce((sum, row) => sum + Number(row.vacancies), 0) : null;
      groups.push({ start: i, size, number: rows[i].sourceNumber, subtotal });
      i += size;
    }
    start = end;
  }
  if (groups.length < rows.length) {
    groups.forEach((group, index) => { group.number = String(index + 1).padStart(2, "0"); });
  }
  return groups;
}

export function splitRequirement(values: string[], fallback = "") {
  const byValue = new Map<string, number[]>();
  values.forEach((raw, index) => {
    const value = raw.trim();
    if (!value || value === "—" || value === "-") return;
    const indexes = byValue.get(value) ?? [];
    indexes.push(index);
    byValue.set(value, indexes);
  });
  const entries = Array.from(byValue, ([value, indexes]) => ({ value, indexes }));
  if (entries.length === 0) return { common: fallback, entries: [] };
  if (entries.length === 1 && entries[0].indexes.length === values.length) {
    return { common: entries[0].value, entries: [] };
  }
  return { common: "", entries };
}
