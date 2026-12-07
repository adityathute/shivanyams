/* File Location: shivanyams/src/app/admin/admin-utils.ts
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 3304b26d87229cee9ed1ca8ee69a50fda522d525
 * Both repositories are read-only references.
 */
// Cleanup Status: Clean
// Cleanup Info: Re-export shared admin number formatter with original coercion behavior; slugify and authenticated fetch unchanged. UI/CSS: 0.

// UI Components: 0
// SDK UI Components: 0
// Custom UI Components: 0
// CSS Selectors: 0
// Cleanup: Utility-only file; shared authenticated fetch and formatting helpers retained.

export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

export { authenticatedFetch as adminFetch } from "../../lib/authenticated-fetch";

export { formatAdminCompactNumber as formatCompactNumber } from "../../lib/format-number";
