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

// Use source indexes, since multiple departments can share one displayed post number.
export function requirementsByPost<K extends string>(
  count: number,
  fields: readonly { key: K; field: ReturnType<typeof splitRequirement> }[],
) {
  const details = Array.from({ length: count }, (): { key: K; value: string }[] => []);
  for (const { key, field } of fields) {
    for (const { value, indexes } of field.entries) {
      for (const index of indexes) details[index].push({ key, value });
    }
  }
  return details;
}

export function compactPostNumbers(numbers: string[]) {
  const labels: string[] = [];
  for (let i = 0; i < numbers.length;) {
    let last = i;
    while (last + 1 < numbers.length && /^\d+$/.test(numbers[last]) &&
      /^\d+$/.test(numbers[last + 1]) && Number.isSafeInteger(Number(numbers[last + 1])) &&
      Number(numbers[last + 1]) === Number(numbers[last]) + 1) last++;
    if (last - i >= 2) labels.push(`${numbers[i]}–${numbers[last]}`);
    else labels.push(...numbers.slice(i, last + 1));
    i = last + 1;
  }
  return labels.length < 2 ? labels.join("") : labels.slice(0, -1).join(", ") + " & " + labels[labels.length - 1];
}

type Detail<K> = { key: K; value: string };
type EducationRow<K> = VacancyRow & {
  educationItems: string[];
  details: Detail<K>[];
};

// Common requirements have already been removed by splitRequirement.
// Never regroup the remaining values: each source post owns its details.
export function qualificationLayout<K extends string>(
  rows: EducationRow<K>[],
  groups: ReturnType<typeof vacancyGroups>,
) {
  const targets = new Map<number, string>();
  const groupTargets = new Map<number, string>();
  const cards = rows.flatMap((row, index) => {
    if (!row.educationItems.length && !row.details.length) return [];
    const id = `portal-education-post-${index}`;
    targets.set(index, id);
    return [{ index, id, items: row.educationItems, details: row.details }];
  });
  // A merged table title jumps to its first applicable source card.
  for (const { start, size } of groups) {
    if (size < 2) continue;
    for (let index = start; index < start + size; index++) {
      const target = targets.get(index);
      if (target) {
        groupTargets.set(start, target);
        break;
      }
    }
  }
  return { cards, targets, groupTargets };
}
