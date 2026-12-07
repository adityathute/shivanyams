<!--
File Location: shivanyams/src/styles/organized/AI-GUIDE.md
Reference Repositories:
  shivanya-sdk v1.0.0 (branch sdk-v2)
  shivanya-auth v1.0.0 (branch auth-v2)

Repository Commit: d32c12ac14a495001bbde2fcd1ce13e568fd2054
Both repositories are read-only references.
Cleanup Status: Cleanup Pending
Cleanup Info: Corrected staged CSS mode and token ownership guidance; SDK UI 1.1.1 development source eadf099 reviewed read-only. UI/CSS: 0. Browser verification pending.
-->
# CSS Organization Guide (AI)

Read this file before creating or changing CSS.

## CSS mode switch

Use only `src/styles/css.config.ts`:

- `USE_ORGANIZED_CSS = false` — sets `data-css-mode="legacy"`.
- `USE_ORGANIZED_CSS = true` — sets `data-css-mode="organized"` (current committed setting).

Both modes load the same stylesheet entry points; this is not an organized-only loader.

Do not add separate mode flags in components, pages, or stylesheets.

The root layout imports both legacy global entry points and `organized/index.css`, plus SDK styles. The intended global-mode boundaries are `data-css-mode`; feature-local legacy imports remain active in existing components and must be checked before migration. Do not assume organized mode means all legacy component CSS has been eliminated. The shared `shivanya-ui/styles` stylesheet remains available in both modes because it belongs to the shared UI SDK.

## Current foundation ownership

- `legacy/app/globals.css` owns the active compatibility reset and 18 organized baseline custom properties. Its import precedes SDK styles; do not move it after the SDK without a cascade regression test.
- `legacy/app/portal-base.css` owns active Portal base styles, Hind font faces and touch feedback.
- `foundations/tokens.css` contains only staged dark-theme overrides; `reset.css` and `typography.css` are also staged and unimported. Do not activate them merely to complete the migration.
- SDK `html[data-theme="dark"]` and Portal `html[data-css-mode="organized"]` have equal specificity. Their order matters for shared properties; the staged combined dark selector has higher specificity. Preserve current theme behavior until a browser comparison authorizes changes.

## Rules

- Put all new or reorganized CSS in `src/styles/organized/`.
- Keep existing CSS in `src/styles/legacy/`.
- Do not move, rename, or delete legacy files until their replacements are implemented and tested.
- Check `shivanya-ui` for an existing component before creating a replacement.
- Prefer shared components and use local overrides only when necessary.
- Keep global foundations in `foundations/`.
- Keep reusable component styles in `components/`.
- Keep page-specific styles in `pages/`.
- Keep portal section and layout styles in `portal/`.
- Keep admin dashboard styles in `admin/`.
- Add organized global foundation imports through `organized/index.css`.
- Scope organized global selectors to `html[data-css-mode="organized"]`.
- Keep legacy global rules scoped to legacy mode.
- Respect Next.js global-CSS import constraints.
- Preserve SDK versions, application behavior, responsive behavior, and CSS module boundaries.

## CSS quality

- Use design tokens instead of repeating colors, spacing, radii, and shadows.
- Avoid broad global selectors when a component or page scope is sufficient.
- Avoid duplicate resets and competing typography rules.
- Avoid `!important` unless a documented third-party override requires it.
- Keep selectors shallow and predictable.
- Test light and dark themes and the project's common desktop and mobile viewport sizes.

## Safe workflow

1. Inspect the component, imports, and related stylesheets.
2. Check the shared UI SDK before creating a component.
3. Add or migrate only the CSS required by the current task.
4. Preserve appearance and behavior unless a redesign is requested.
5. Search all references before removing legacy CSS.
6. Test the page in organized-only mode before declaring migration complete.
7. Report changed files and whether build/tests were run.

## Legacy compatibility entry points

- A legacy stylesheet that only imports other legacy stylesheets is still a legacy dependency, not an organized stylesheet.
- Do not import legacy compatibility entry points from `organized/index.css`.
- Before removing an import-only legacy file, search all imports and consumers, then verify the replacement in organized-only mode.
- Do not add foundation imports to `organized/index.css` until each foundation stylesheet has been checked for correct `data-css-mode="organized"` scoping and import-order dependencies.

## Completion rule

A page is not considered migrated until it works with `USE_ORGANIZED_CSS = true`, has been checked in the browser, and no longer depends on legacy global styling for its appearance.
