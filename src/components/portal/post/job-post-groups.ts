// File Location: shivanyams/src/components/portal/post/job-post-groups.ts
// Cleanup Status: Clean. Pure grouping for the job details view.
export function postNumbers(numbers: string[]) {
  const parts: string[] = [];
  for (let start = 0; start < numbers.length;) {
    let end = start;
    while (end + 1 < numbers.length && /^\d+$/.test(numbers[end]) &&
      /^\d+$/.test(numbers[end + 1]) && Number.isSafeInteger(Number(numbers[end + 1])) &&
      Number(numbers[end + 1]) === Number(numbers[end]) + 1) end++;
    if (end - start >= 2) parts.push(`${numbers[start]}–${numbers[end]}`);
    else parts.push(...numbers.slice(start, end + 1));
    start = end + 1;
  }
  return parts.length < 2 ? parts.join("") : parts.slice(0, -1).join(", ") + " & " + parts[parts.length - 1];
}

// Keep original indexes for qualification links. An absent value never applies to every post.
export function groupPosts(values: string[][]) {
  const groups = new Map<string, { items: string[]; indexes: number[] }>();
  values.forEach((value, index) => {
    const items = value.map(item => item.trim()).filter(item => item && item !== "-" && item !== "—");
    if (!items.length) return;
    const key = JSON.stringify(items);
    const group = groups.get(key) ?? { items, indexes: [] as number[] };
    group.indexes.push(index);
    groups.set(key, group);
  });
  return [...groups.values()];
}

export function detailField(label: string, className: string, values: string[]) {
  const groups = groupPosts(values.map(value => [value]));
  const inTable = values.length > 1 && groups.length === values.length &&
    values.every(value => value.length <= 40 && !value.includes("\n"));
  return { label, className, values, groups, inTable };
}
