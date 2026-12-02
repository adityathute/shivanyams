<!--
File Location: shivanyams/PROJECT_REPORTS.md
Reference Repositories:
  shivanya-sdk v1.0.0 (branch sdk-v2)
  shivanya-auth v1.0.0 (branch auth-v2)

Repository Commit: 416268d73b58e4605be06c2ba7f2176f1dcf3c8f
Both repositories are read-only references.
Cleanup Status: Clean
Cleanup Info: Concise project identity, exact live inventory metrics, review-phase progress, reference versions, pending priorities and latest three implementation commits. Full file register is maintained in PROJECT_STRUCTURE.md.
-->
# SHIVANYAMS V2 — Project Reports

## Project identity and versions

| Field | Value |
|---|---|
| Project | SHIVANYAMS |
| Project Version | **V2** |
| Repository | `adityathute/shivanyams` |
| Branch | `shiv-v2` |
| Package name | `shivanyams` |
| package.json version | `0.1.0` |
| Framework | Next.js `16.3.8` |
| React | `19.2.8` |
| Last audited branch snapshot | `416268d73b58e4605be06c2ba7f2176f1dcf3c8f` (with structured tool instructions applied) |

Product/repository identity is SHIVANYAMS V2. The npm package metadata remains `0.1.0`; it is not the product major version.

## Current repository metrics

| Metric | Count |
|---|---:|
| Total tracked files | 389 |
| Clean | 86 |
| Cleanup Pending | 234 |
| Not Reviewed | 69 |
| Reviewed files | 320 |
| Review completion | 82.3% |
| Organized | 86 |
| Legacy | 303 |

## Reference metadata standardization

| Batch | Files updated |
|---|---:|
| Batch 1 | 50 |
| Batch 2 | 55 |
| Batch 3 | 55 |
| Batch 4 | 71 |
| **Total completed** | **231 / 231** |

All 231 eligible source, stylesheet, configuration and project-document files now use the standard read-only reference metadata for `shivanya-sdk v1.0.0 (branch sdk-v2)` and `shivanya-auth v1.0.0 (branch auth-v2)`. No application behavior was changed by this header-only work. Cleanup Status and Organized/Legacy classifications remain independent and unchanged. The final batch used source snapshot `45e88a56ae164b802a064be8047a61e70116600f`.

## Review phase

- Review batches completed: **47**.
- Maximum target: 10 files per review batch.
- Review-phase batch totals will not be estimated or increased from projected cleanup work. Finish reviewing every tracked file first.
- After the review phase, implementation/cleanup work will start as a separate phase with its own batch numbering. No implementation-batch estimate is recorded before that phase begins.
- Complete per-file status and structure classifications are maintained in `PROJECT_STRUCTURE.md`.

## Recent review updates

**Batch 47:** Reviewed the five zero-byte `.gitkeep` markers under `src/styles/organized/`. The directory categories match the CSS organization guide (admin, components, globals, pages and portal); these placeholders preserve the planned directory structure in Git and do not affect runtime. Marked Clean / Organized; no removal was made. Reviewed the four remaining category image assets through their consuming Next.js components: each is actively referenced with descriptive alt text and explicit intrinsic dimensions. The repository connector could not return the binary image pixels for visual inspection, so image appearance, format optimization and accessibility contrast remain Cleanup Pending / Legacy rather than being marked Clean. All 311 tracked files now have a review status. No application code or image assets were modified.

**Batch 46:** Audited the four Hind font binaries by parsing their OpenType name and glyph tables: all identify the Hind family with the expected Regular, Medium, SemiBold and Bold styles (1,006 glyphs each). Confirmed the four weights are declared through `@font-face` in `src/app/portal-base.css`, with `font-display: swap`; Regular and Bold are preloaded by the root layout. The included `OFL-Hind.txt` provides the SIL Open Font License 1.1 notice. These four font assets are Clean / Organized. Reviewed the two logo assets and their repository references: `/shiv-logo.png` is used by the Portal layout, About page and footer; `shivanya-logo-light.png` has no code references. Both remain Cleanup Pending / Legacy pending a broader branding, asset optimization and removal/retention decision. Four other unreviewed category images could not be retrieved as binary image data through the available GitHub connector and remain Not Reviewed; no unsupported visual-quality claim was made. No application code or binary assets were modified.

**Batch 45:** Reviewed the Portal migration package marker, migrations `0044`–`0050`, and the root npm lockfile. The empty migration `__init__.py` is a normal package marker. Migrations `0044`–`0050` form a sequential PostQuestion/ToolDetails schema chain; the visibility data migration maps existing false visibility values to private before removing the interim boolean field. The helpful-vote migrations add visitor uniqueness and a conditional per-user uniqueness constraint. Their field definitions align with the current `models.py`. The lockfile root metadata and dependency/devDependency declarations exactly match `package.json`. No static inconsistency justified editing generated migrations or the lockfile. Migration execution, rollback, fresh/existing database compatibility and `npm ci` were not run. Seven migrations remain Cleanup Pending / Legacy; `__init__.py` and `package-lock.json` are Clean / Organized.

**Batch 44:** Audited Portal migrations `0033`–`0041` and `0043`. Several operations remove legacy columns, including dynamic schema cleanup in `0041`; some operations are intentionally irreversible. No safe migration edit was justified without representative database verification. All ten files remain Cleanup Pending / Legacy.

**Batch 43:** Audited Portal migrations `0024`–`0032`, including duplicate-number branches, merge points and guarded legacy-column cleanup. No further safe source edit was justified from static inspection alone. All ten files remain Cleanup Pending / Legacy.

## Recent implementation update

**Structured tool instructions:** Existing admin repeat cards, SDK inputs and translation toggle reused; no admin stylesheet changes. Tool configuration stores multilingual steps, guidelines and a separate optional note without a migration. Existing text remains editable and visible until cleared. Public cards use the light-mode amber and peach palette, automatic numbering and centered 32px SDK information icon. Added API validation and draft/public/revision regression tests; static source checks completed, runtime tests pending.

**Fresh public details:** Individual post fetches bypass the five-minute persistent data cache so a newly loaded page reads the latest published linked tools and other relations; listing cache, metadata request deduplication, publication and active-tool checks remain intact. Local runtime verification pending.

**Linked Tools:** Multi-select admin picker reuses the Videos design; tool relation choice and migration use the existing PostRelation table. Public relations expose active published tools only; saved version reads enrich linked tools for previews and editing without altering stored snapshots. New AgeCalculatorIcon and shared Quick Use dialog support the listing, standalone tool and related tool sections. Page-only tools remain navigable without modal actions. Conditional job shortcut links to Related Tools; odd mobile shortcut counts give Educational Qualification a full-width first row and retain two-column pairs. No additional tool implementations or production posts created. Static checks only; build, Django tests, migration and browser verification pending.

## Reference repositories

| Repository | Version / branch checked | Status |
|---|---|---|
| `shivanya-sdk` | Package version `1.0.0`, branch `sdk-v2`, commit `d6d510a30686efea6a19842d6f671d4949bcc646` | Read-only reference |
| `shivanya-auth` | Version `1.0.0`, branch `auth-v2` (provided by project owner; commit not independently verified) | Read-only private reference |

Local SDK package versions in `package.json`: `shivanya-core 1.1.0`, `shivanya-ai 0.1.2`, `shivanya-ui 1.1.1`, `shivanya-shell 1.1.1`, `shivanya-auth 1.0.1`, and `shivanya-i18n 1.0.0`. These are distinct from the checked SDK repository version.

## Latest three implementation commits before this update

| Commit | Message | Changes |
|---|---|---|
| `cf147ca0f8b798f8cb1debaa6ce78105991038a2` | `fix(admin): match skeleton field shapes to form controls` | SDK skeleton field shapes. |
| `ba54736e365988405ec15272306fc0ba5579022e` | `test(portal): cover disabled emails and compact history` | Regression coverage; runtime execution pending. |
| `4b948ad2c8b9d67fac1cb0dc8b772492bef544d6` | `fix(admin): optimize editor loading and skeleton` | Remove obsolete text loading style. |

**Publishing optimization:** Automatic post newsletter emails disabled across version publishing, status review and direct updates. Subscription records and contact email preserved. Compact version history requests used by the editor; full history remains available for previews. SDK Skeleton follows the existing form layout. No tracked files added or removed and existing cleanup classifications retained; no full inventory audit or runtime checks performed.

## Pending priorities

1. Run the portal build, lint/type checks and browser regression checks for the shared video cards, including mobile, dark theme, thumbnail fallback and Shorts filtering.
2. Verify the complete Django migration chain against fresh and representative existing databases, including irreversible data operations and rollback expectations.
3. Run `npm ci` against the committed lockfile and verify dependency installation in the supported environment.
4. Complete CSS-to-component selector mapping, responsive checks and theme compatibility for pending Portal/admin/public stylesheets.
5. Add and run regression tests for authenticated cookie refresh/CSRF replay, AdminTags bulk updates and Django admin permissions.
6. Complete English, Marathi and Hindi dictionary parity and terminology review.
7. Finish pending Admin, Ledger, Next.js configuration, Portal component and legacy stylesheet modernization.
8. Inspect remaining public image/font assets for visual suitability, dimensions, licensing and optimization.
9. Verify the private `shivanya-auth` reference version when repository access permits.

## Reporting rules

- Keep the full tracked-file inventory in `PROJECT_STRUCTURE.md`; recalculate all counts from the live Git tree after each update.
- Keep review-phase batches separate from later implementation/cleanup batches.
- Never claim tests, builds, browser checks, dependency installation or migrations unless actually performed.
- Modify only `adityathute/shivanyams` on `shiv-v2`; reference repositories remain read-only.
