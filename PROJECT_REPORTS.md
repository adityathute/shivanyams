<!--
File Location: shivanyams/PROJECT_REPORTS.md
Reference Repositories:
  shivanya-sdk v1.0.0 (branch sdk-v2)
  shivanya-auth v1.0.0 (branch auth-v2)

Repository Commit: 72f48dcebec13951dfc2edf1e232e7b05c7ce52e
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
| Last audited branch snapshot | `72f48dcebec13951dfc2edf1e232e7b05c7ce52e` (inventory reconciled with remaining PDF tools change set) |

Product/repository identity is SHIVANYAMS V2. The npm package metadata remains `0.1.0`; it is not the product major version.

## Current repository metrics

| Metric | Count |
|---|---:|
| Total tracked files | 416 |
| Clean | 86 |
| Cleanup Pending | 264 |
| Not Reviewed | 66 |
| Reviewed files | 350 |
| Review completion | 84.1% |
| Organized | 86 |
| Legacy | 330 |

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

**Remaining nine PDF tools:** Registered PDF Compressor (lossless QPDF optimization), PDF Resizer (content fit to paper size), Unlock PDF (existing password required), Protect PDF (AES-256), Merge PDF, Split PDF (individual pages or groups, ZIP for multiple), Rotate PDF, Remove PDF Pages and PDF Page Organizer. Shared PDF workspace, existing SDK form/alert components and multilingual guidance; dedicated same-origin worker with per-operation termination, 2 MiB input/file, 10-file merge and 100-page limits, 40 MiB output limit, no document uploads or database storage. Added pinned pdf-lib 1.17.1 and @neslinesli93/qpdf-wasm 0.3.1 with dependency integrity entries, predev/prebuild asset copy, ignored generated vendor assets. Install using npm install (local SDK tarballs must exist); use npm run dev/build and deploy generated public assets with standalone output. Static worker syntax, page range and ZIP helper tests passed in isolated execution. Node integration tests added but not executed: registry DNS unavailable, packages not installed; QPDF WASM encryption, PDF page operation integration, browser/UI and Django tests remain pending. PDF-to-image conversion was not requested as one of the nine outstanding tools and remains separate. Page editing can invalidate signatures or lose forms/bookmarks; compression may not shrink already optimized PDFs. No migrations or public posts added.

**Expanded browser utilities (partial requested 20-tool scope):** Added Image Compressor, Image Converter, Image Resizer, Passport Photo Sheet Maker, basic solid-color Background Remover, manual-crop/grayscale Document Scanner, single-image A4 Image to PDF and QR Code Generator. All use local browser processing and existing upload/validation/cleanup policies. QR version 4-L supports 78 ASCII or 77 UTF-8 bytes, not unrestricted text. PDF import/rendering, general PDF compression, resize, merge, split, rotate, remove/reorder pages, password protect/unlock and PDF-to-image remain unimplemented because no installed PDF engine is present and npm installation could not be verified. No packages, migrations or production posts added. Ten isolated image/PDF byte-layout checks passed with simulated file/blob/encoders; three QR matrices matched independently generated references. Full TypeScript build, actual canvas integration and Django workflow tests remain pending.

**Shared Passport and Signature Image Editor:** Renamed the five existing passport-photo implementation files into `src/components/tools/images/image-editor/`. Both registered tools use one editor, processing utility, translations and responsive stylesheet; Signature Resizer defaults to 140 × 60 px and 1–20 KB, with adjustable dimensions and range. Single-image selection, 2 MiB upload cap, extension/MIME/header verification, decoded image checks, localized shared SDK validation alerts and temporary object URL cleanup after download/reset/unmount. No image upload endpoint, database image persistence or browser persistent storage introduced. Separate download URL revoked after 30 seconds; browser download completion cannot be observed. Signature generator registration and API workflow tests added; no migration or production post. Isolated processing checks used simulated File/Blob/encoders; full browser, Django and production build verification pending. Inventory remains 407 files.

**Passport Size Photo Maker:** Dedicated image tool under `src/components/tools/images/passport-photo/`. Reuses SDK FileUpload, ImageCropper, Input, Select, Button, Alert and icons; supports browser-only crop/rotation, pixel/physical dimensions, JPEG/PNG density metadata, JPEG/PNG/WebP output and actual-byte range checks. No new dependencies, schema migrations or production posts. Admin uses existing Generator tool type and shared registry; Django validates the new key/type. Five isolated processing test groups passed using the fetched logic with TypeScript annotations removed and simulated Blob/encoder implementations; Node test runner, full browser/SDK integration, Django workflow tests and production build were not run. New files remain Cleanup Pending / Legacy pending runtime verification.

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
| `ca06a0469ac3fd09bf2a681e986e5b4f9f8d10ed` | `refactor(tools): delegate age calculator to dedicated module` | Age result styles moved into dedicated stylesheet. |
| `fae0240d5fcc18ce8bb0140e680f566d17e244dd` | `refactor(tools): delegate age calculator to dedicated module` | Preserve utility registry and calculation compatibility export. |
| `9cbd11119939afc007320d1649fa4dc843f7cd8e` | `refactor(tools): delegate age calculator to dedicated module` | Shared workspace dispatches AgeCalculator. |

**Age Calculator refactor:** Dedicated UI, result CSS, pure calculation and regression tests under `src/components/tools/calculators/age/`. All three isolated Node test groups passed (eight assertions), with local source copies verified against Git blob hashes. No database changes, full build or browser tests. Inventory reconciled against the prior Git snapshot; four new files remain Cleanup Pending / Legacy until integration audit is complete.

**Favicon correction:** Replace the two identical source ICO files and missing SVG references with one public multi-resolution ICO and ten transparent, versioned PNG files (16–512 px), derived from the original `public/shiv-logo.png`. Preserve the logo artwork and original header logo file; remove isolated artifacts and tighten transparent margins, with brighter small-size purple colors. All PNG dimensions, alpha ranges, and encode/decode pixel round-trips verified; ICO contains six resolutions. Root metadata and PWA manifest point to existing assets. Browser, installed PWA and full production build verification remain pending. New icon assets and manifest retain Cleanup Pending pending runtime verification.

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
