/*
 * File Location: shivanyams/src/components/portal/post/comment-moderation.ts
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 4cd4e0998059ef967e75a61d078ea7453fb7b976
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Reuse bounded dictionary matcher, preserve Unicode tokenization and URL policy; regression pending. UI/SDK/custom/CSS: 0.
 */
import moderationWords from "../../../config/comment-moderation-words.json";
import { createModerationMatcher } from "../../../lib/moderation-matcher";

const ALLOWED_HOST = "shivanyams.com";

function normalizeWord(value: string) {
  return value
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]/gu, "")
    .replace(/(.)\1+/gu, "$1");
}

const matchesBlockedTokens = createModerationMatcher(
  [...Object.values(moderationWords.languages), ...Object.values(moderationWords.categories || {})].flat(),
  normalizeWord,
);

const URL_PATTERN =
  /(?<![\w@])(?:https?:\/\/|ftp:\/\/|www\.)[^\s<>]+|(?<![\w@])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(?:\b[^\s<>]*)?/gi;

function normalize(value: string) {
  let normalized = value
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[。．｡]/g, ".")
    .toLowerCase()
    .replace(/\[\s*(?:dot|\.)\s*\]|\(\s*(?:dot|\.)\s*\)|\{\s*(?:dot|\.)\s*\}/g, ".")
    .replace(/\s+dot\s+/g, ".")
    .replace(/\bhxxps?\b/g, "https")
    .replace(/\s*\.\s*/g, ".");
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try { normalized = decodeURIComponent(normalized); } catch { break; }
  }
  return normalized.replace(/&period;|&#0*46;|&#x0*2e;/gi, ".");
}

function isAllowedHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return host === ALLOWED_HOST || host.endsWith("." + ALLOWED_HOST);
}

function containsBlockedLanguage(value: string) {
  const tokens = value.match(/[\p{L}\p{M}\p{N}]+/gu) || [];
  return matchesBlockedTokens(tokens);
}

export function getCommentModerationIssue(value: string): string | null {
  const normalized = normalize(value);
  const candidates = normalized.match(URL_PATTERN) || [];

  for (const candidate of candidates) {
    const cleaned = candidate.replace(/[.,!?;:)}\]"']+$/, "");
    try {
      const url = new URL(cleaned.includes("://") ? cleaned : "https://" + cleaned);
      if (!url.hostname || !isAllowedHost(url.hostname)) {
        return "Only SHIVANYAMS links (shivanyams.com) are allowed.";
      }
    } catch {
      return "Please remove the invalid or external website link.";
    }
  }

  if (containsBlockedLanguage(normalized)) {
    return "Please remove abusive or insulting language.";
  }

  return null;
}
