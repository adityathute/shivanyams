/* File Location: shivanyams/src/lib/contact-message-moderation.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2).
 * Repository Commit: 4cd4e0998059ef967e75a61d078ea7453fb7b976
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Reuse shared matcher; preserve contact tokenization, normalization and matching policy; regression pending. UI/SDK/custom/CSS: 0.
 */
import moderationWords from "../config/comment-moderation-words.json";
import { createModerationMatcher } from "./moderation-matcher";

function normalizeWord(value: string): string {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[\u200b-\u200d\ufeff]/gu, "")
    .replace(/[^\w\u0900-\u097f]/gu, "")
    .replace(/(.)\1+/gu, "$1");
}

const matchesBlockedTokens = createModerationMatcher(
  [...Object.values(moderationWords.languages), ...Object.values(moderationWords.categories)].flat(),
  normalizeWord,
);

export function containsAbusiveLanguage(value: string): boolean {
  const normalizedText = value
    .normalize("NFKC")
    .replace(/[\u200b-\u200d\ufeff]/gu, "")
    .toLocaleLowerCase();
  const tokens = normalizedText.match(/[\w\u0900-\u097f]+/gu) ?? [];

  return matchesBlockedTokens(tokens);
}
