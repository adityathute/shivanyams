/*
 * File Location: shivanyams/src/styles/css.config.ts
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: d32c12ac14a495001bbde2fcd1ce13e568fd2054
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Clarified actual mode semantics without changing constants. UI components: 0; CSS selectors: 0. Both global entry points and SDK styles remain loaded; organized-only migration pending.
 */
/**
 * Global CSS mode switch.
 *
 * false = use the legacy data-css-mode attribute.
 * true  = enable organized-mode scoped rules (current staged migration).
 *
 * Both modes load the legacy global styles, SDK styles and organized index.
 * This flag does not select or unload stylesheets.
 */
export const USE_ORGANIZED_CSS: boolean = true;

export const CSS_MODE = USE_ORGANIZED_CSS ? "organized" : "legacy";
