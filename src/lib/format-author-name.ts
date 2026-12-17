/** Display-only title casing; stored identity and ownership are unchanged. */
export function formatAuthorName(name?: string | null, fallback = "Unknown"): string {
  return (name?.trim() || fallback).replace(/\p{L}[\p{L}\p{M}]*/gu, word => {
    const lower = word.toLocaleLowerCase();
    return lower.charAt(0).toLocaleUpperCase() + lower.slice(1);
  });
}
