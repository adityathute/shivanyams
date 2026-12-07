/* File Location: shivanyams/src/lib/slugify.ts
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: e9f4ced68452c243530aaeeb64f917566cc76682
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared existing NFKD slug algorithm for admin and public tag/related links. UI/SDK/CSS: 0. URL behavior unchanged; local regression pending.
 */
export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}
