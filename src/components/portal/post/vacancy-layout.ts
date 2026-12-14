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
  postName: string;
  educationItems: string[];
  educationIdentity: string;
  details: Detail<K>[];
};

export function qualificationLayout<K extends string>(
  rows: EducationRow<K>[],
  groups: ReturnType<typeof vacancyGroups>,
  designation: string,
) {
  type Section = { title: string; kind: "title" | "rank" | "designation" | "single"; indexes: number[] };
  const sections: Section[] = [];
  const singles: Section = { title: "", kind: "single", indexes: [] };
  const sameDepartment = rows.length > 1 && rows[0].department &&
    rows.every(row => row.department === rows[0].department);
  if (sameDepartment && designation.trim() && groups.length === rows.length) {
    sections.push({ title: designation.trim(), kind: "designation", indexes: rows.map((_, i) => i) });
  } else {
    for (const { start, size } of groups) {
      const row = rows[start];
      if (size > 1) {
        sections.push({ title: row.postName, kind: "title", indexes: Array.from({ length: size }, (_, i) => start + i) });
        continue;
      }
      // Only split an explicit designation — specialty pair, never a hyphenated job name.
      const parts = row.department ? [] : row.postName.split(" — ");
      if (parts.length === 2 && parts.every(part => part.trim())) {
        const previous = sections[sections.length - 1];
        if (previous?.kind === "rank" && previous.title === parts[0] &&
          previous.indexes[previous.indexes.length - 1] === start - 1) previous.indexes.push(start);
        else sections.push({ title: parts[0], kind: "rank", indexes: [start] });
      } else singles.indexes.push(start);
    }
  }
  for (const section of sections) {
    if (section.indexes.length === 1) singles.indexes.push(section.indexes[0]);
  }
  singles.indexes.sort((a, b) => a - b);
  const targets = new Map<number, string>();
  const groupTargets = new Map<number, string>();
  const summaries: { indexes: number[]; details: Detail<K>[] }[] = [];
  const cards = [];
  for (const section of [...sections.filter(item => item.indexes.length > 1), singles]) {
    const { indexes, kind } = section;
    if (!indexes.some(i => rows[i].educationItems.length || rows[i].details.length)) continue;
    const shared = new Map<string, number[]>();
    for (const index of indexes) {
      for (const detail of rows[index].details) {
        const key = JSON.stringify(detail);
        const list = shared.get(key) ?? [];
        list.push(index);
        shared.set(key, list);
      }
    }
    const common: Detail<K>[] = [];
    const partial = new Map<string, typeof summaries[number]>();
    const matches = new Map<string, { members: number[]; details: Detail<K>[] }>();
    for (const index of indexes) {
      const row = rows[index];
      const remaining = row.details.filter(detail => {
        const members = shared.get(JSON.stringify(detail))!;
        if (members.length < 2) return true;
        if (members[0] === index) {
          if (members.length === indexes.length && kind !== "single") common.push(detail);
          else {
            const key = members.join(",");
            const summary = partial.get(key) ?? { indexes: members, details: [] as Detail<K>[] };
            summary.details.push(detail);
            partial.set(key, summary);
          }
        }
        return false;
      });
      // Notice references can point at different eligibility rules for each post.
      const mergeable = row.educationItems.length && row.educationIdentity &&
        !/notification|notice|section\s*\d|advertisement|जाहिरात|अधिसूचना|विज्ञापन/i.test(row.educationIdentity);
      const key = mergeable ? JSON.stringify([row.educationIdentity, row.details]) : String(index);
      const bucket = matches.get(key) ?? { members: [] as number[], details: remaining };
      bucket.members.push(index);
      matches.set(key, bucket);
    }
    const blocks = Array.from(matches.values(), ({ members, details }) => {
      const first = members[0];
      return { members, details, items: rows[first].educationItems, id: `portal-education-post-${first}` };
    });
    if (kind === "single") summaries.push(...partial.values());
    const visible = kind === "single" ? blocks.filter(block => block.items.length || block.details.length) : blocks;
    for (const block of visible) for (const index of block.members) targets.set(index, block.id);
    if (kind === "single") {
      for (const block of visible) cards.push({ ...section, indexes: block.members, blocks: [block], common, partial: [], id: block.id, total: null });
    } else {
      const id = `portal-education-group-${indexes[0]}`;
      if (kind === "title") groupTargets.set(indexes[0], id);
      const total = indexes.every(i => rows[i].vacancies != null)
        ? indexes.reduce((sum, i) => sum + Number(rows[i].vacancies), 0) : null;
      cards.push({ ...section, blocks: visible, common, partial: [...partial.values()], id, total });
    }
  }
  summaries.forEach((summary, i) => {
    for (const index of summary.indexes) if (!targets.has(index)) targets.set(index, `portal-education-summary-${i}`);
  });
  cards.sort((a, b) => a.indexes[0] - b.indexes[0]);
  return { cards, summaries, targets, groupTargets };
}
