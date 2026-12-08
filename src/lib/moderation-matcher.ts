/* File Location: shivanyams/src/lib/moderation-matcher.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2).
 * Repository Commit: 4cd4e0998059ef967e75a61d078ea7453fb7b976
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared bounded dictionary matching; consumer-specific normalization retained; regression pending. UI/SDK/custom/CSS: 0.
 */
export function createModerationMatcher(
  words: Iterable<string>,
  normalizeWord: (value: string) => string,
): (tokens: readonly string[]) => boolean {
  const terms = new Set<string>();
  const prefixes = new Set<string>();
  for (const word of words) {
    const normalized = normalizeWord(word);
    if (!normalized) continue;
    terms.add(normalized);
    for (let length = 1; length <= normalized.length; length += 1) {
      prefixes.add(normalized.slice(0, length));
    }
  }
  return (tokens) => {
    for (let start = 0; start < tokens.length; start += 1) {
      let combined = "";
      for (const token of tokens.slice(start, start + 8)) {
        combined += normalizeWord(token);
        if (terms.has(combined)) return true;
        if (!prefixes.has(combined)) break;
      }
    }
    return false;
  };
}
