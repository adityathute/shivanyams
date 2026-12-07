/* File Location: shivanyams/src/app/admin/admin-utils.ts
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: e9f4ced68452c243530aaeeb64f917566cc76682
 * Both repositories are read-only references.
 */
// Cleanup Status: Clean
// Cleanup Info: Re-export shared slugify and admin number formatter; original normalization and coercion retained. UI/CSS: 0.

// UI Components: 0
// SDK UI Components: 0
// Custom UI Components: 0
// CSS Selectors: 0
// Cleanup: Utility-only file; shared authenticated fetch and formatting helpers retained.

export { slugify } from "../../lib/slugify";

export { authenticatedFetch as adminFetch } from "../../lib/authenticated-fetch";

export { formatAdminCompactNumber as formatCompactNumber } from "../../lib/format-number";
