<!--
File Location: shivanyams/PROJECT_REPORTS.md
Reference Repositories:
  shivanya-sdk v1.0.0 (branch sdk-dev)
  shivanya-auth v1.0.0 (branch auth-dev)

Repository Commit: 5f11c9ccaa32f342c2b3b91736f7e003f7d1d4df
Both repositories are read-only references.
Cleanup Status: Clean
Cleanup Info: Verified Python cleanup and initial service inventory. UI/SDK/custom components/CSS selectors: 0.
-->
# SHIVANYAMS V2 — Project Reports

## Current documentation checkpoint — 26 December 2026 (WORK-001)

- Active work and pending tasks: see [CURRENT_WORK.md](CURRENT_WORK.md). Owner rules in [AGENTS.md](AGENTS.md) prevail. Everything below this checkpoint is historical implementation/review evidence, not an active work order; older versions, counts and test results are not current release claims.
- Branch `shiv-dev`; verified base `2abd34ea7c447ad7a93dfb11becd606192476dca`. Local documentation changes only. Portal v1.4.0 is release preparation; production status is not established by this checkpoint.
- Actual tracked inventory: 1005 paths; 685 retained from old register, 320 new paths, 4 retired paths. 187 retained paths have previous classifications invalidated conservatively by source/documentation changes. Clean 66, Cleanup Pending 300, Not Reviewed 639; Organized 75, Legacy 930. See [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md) for evidence and exact paths. The owner-authorized delivery includes CURRENT_WORK.md, giving 1006 intended tracked paths: Clean 66, Cleanup Pending 300, Not Reviewed 640, Organized 75, Legacy 931. The preceding counts describe the pre-addition snapshot. No fresh file-level code-cleanup audit performed.
- Latest three confirmed base commits: `2abd34ea` skip workflow graph loading in browser search; `2504b677` connect website search to bounded server pagination; `2ead89ff` add paginated public browser search endpoint. Four unmerged search optimization commits are recorded under PERF-001 in CURRENT_WORK.md; their tests are unverified.
- Owner supplied successful documentation patch and inventory reconciliation output, expected four documentation paths, and clean `git diff --check`. Fresh-session read-only handoff passed with both actual instruction files (owner-supplied 26 December 2026 transcript); owner accepted scoped reconciliation through explicit local --accept action; WORK-001 is DONE and no next task is active. Historical source-specific verification is retained in the relevant queued tasks or DOC-003. Application tests not run; owner subsequently authorized `dev push` for the four documentation files only. Verify actual delivery with Git; no merge or deployment authorized.

---

**Historical reports below — preserve as recorded.**

## V3 development checkpoint — 16 December 2026

Fixed collision between HTMLParser's internal offset and the candidate continuation offset; added regression test and explicit invalid offset validation. User requested stop after this correction. Latest pre-fix local tests: 22 passed, 13 failures, one error. New tests/CI pending. Registry remains 19 endpoints, 309 pending candidates at last local audit, five endpoints needing discovery/TLS work. No data deletion, new sources, migrations, dependencies or production deployment.

## V3 bounded continuation and historical filtering

Added explicit single-source manual offset continuation with 100 candidates per scan, next_offset reports and 10,000 ceiling; scheduled scans retain first-page policy. Added day-first explicitly labelled publication dates, preserving amendments and ambiguous dates. Prior 34 local tests and both CI workflows passed according to user logs. New tests and CI pending. No production, migration, dependency or AI changes.

## V3 SSC regional pilot

Registered two official regional notice pages (19 total endpoints) and added eligible/rejection/select list and skill/physical test category signals. Prior 46 local tests and both CI workflows passed according to user logs. Live regional parser tests and new CI pending. National SSC, MPSC and centralized RRB dynamic endpoints remain unresolved. No AI, dependencies, migrations or production changes.

## V3 NIC recruitment row discovery

NHM public recruitment table verified to contain generic View anchors on official S3WaaS PDF hosting. Added bounded row-context discovery and exact source-scoped PDF allowlist across discovery, inbox, generation, integrity and PDF download; corrected changed-filter consistency. RRB empty-page diagnosis now explicit; dynamic discovery remains unresolved. No new dependencies, migrations or production changes. Live local tests and CI pending.

## V3 railway and Maharashtra pilot expansion

Added six registered endpoints (17 total), central RRB document suffix handling, and additional recruitment/selection/interview title signals. Local HEAD verification for central RRB supplied by user; live parser checks pending for all six. NTA compressed HTML collection passed locally with five candidates. No TLS bypass, paid APIs, migrations, dependencies or production changes.

## Government notification coverage V3 — first batch

Six official endpoints added for UPSC results/active exams, NTA and RRB Chandigarh; live parser results pending. Strict title filters on broader pages, category recognition for city slips/scorecards/employment notices, government-only collection flag, five-source default batch with due-only ordering by oldest attempt. No AI calls, new dependencies, migrations or production changes. Existing scheme source retained for compatibility; exclude with --government-only.

## Notification admin review integration

Responsive scoped editor, explicit category and title validation, readable errors, bounded PDF preview, configuration-aware AI action with explicit paid-call confirmation and collection lock, review package download. Manual import and approval retained. No API key configured, no live AI verification, no deployment. Tests pending.

## Content automation V2 — Step 8 integration and readiness review

Add database-backed integration tests for deduplication, mocked PDF/AI workflow, changed-document reopening, stale package checks and retention safety. Add read-only resource audit and production-blocker checklist. Step 7 CI passed per local verification. Step 8 CI and local execution pending; live AI, source coverage, manual admin integration, parser isolation and VPS measurements remain outstanding. No migration, dependency, deployment or version changes.

## Content automation V2 — Step 7 integrity and retention

Require recent PDF checks and registered source scope, conservative exact post matching before/after generation, revision-bound review package verification command, PDF changes included in inbox changed filter. Preview-only by default retention of reviewed/dismissed evidence older than 90 days, explicit apply max 100 rows, retain fingerprints and pending notices. No global import gate, persistent AI cache, automatic cleanup, migrations, dependencies or production activation. Repeat generation remains possible; reuse verified local packages. Tests and CI pending.

## Content automation V2 — Step 6 category-specific generation

Extend opt-in AI pilot using live category import contract for six monitored categories, bounded structured scalar evidence and exact page quote checks. Existing rollback-only import validation and explicit update target/slug preservation. No migrations, dependencies, persistent JSON, workers or deployment. Completion budget increased to 6000 tokens for structured fields; one request per command. Unknown fields omitted, completeness/factual accuracy remain manual. Mock tests and live provider verification pending.

## Content automation V2 — Step 5 multilingual AI pilot

Opt-in single-notice OpenAI JSON generation from bounded stored PDF evidence, three-language titles and summaries, exact page quote checks and existing schema assembly. No auto import, publishing, scheduler, API key storage, migration or dependency additions. Provider/model configuration and paid API access required. Factual and translation verification remain manual; structured category fields deferred to Step 6. Mock tests and CI pending. Base: `44e551e010c546586bf48cd7cd72953b0b9953dc`.

## Content automation V2 — Step 4 query delimiter correction

Backend CI run 49793103338 executed 353 tests with one failure: query separator ampersand was escaped to %26. Restore RFC 3986 sub-delimiters including ampersand and dollar sign in the transport encoder, preserving original notice identities and existing regression assertions. No migration, dependency, version or deployment changes. CI rerun pending.

## Content automation V2 — Step 4 URL and retry correction

Corrected accidental space in URL safe-character set and Ruff I001 import formatting confirmed by backend run 49792499143. HTTP 404/410 classified unavailable, automatic batch selection retries those after 24 hours, explicit ID requests bypass cooldown, unchanged documents reported separately. MahaDBT CitizenCharterPDF navigation documents excluded from future discovery; existing inbox retained. No migrations or deployment. CI and local retest pending.

## Content automation V2 — Step 4 live PDF URL correction

Local migration 0078 and first live PDF extraction (notice 23) passed. Batch processing exposed an unescaped space in a MahaDBT PDF path. Encode path/query at request time, preserve existing percent escapes and stored identities, reject malformed escapes, and isolate HTTP protocol failures per notice. Four regression tests added. No migration, version bump or deployment; CI and repeated local batch pending.

## Content automation V2 — Step 4

Explicit manual batch PDF processing for registered same-host HTTPS notice URLs, no redirects, bounded PDF size, Poppler extraction, SHA-256 duplicate detection and review reopening on changed bytes. Additive migration 0078 stores latest evidence and prior digest. No scheduled activation, publishing, version bump or deployment. Existing Poppler subprocess output is bounded after execution, not OS-sandboxed; production resource isolation remains required. New transport tests and CI pending. Base: `1b0e762433e25411929fe478a7b1350eb1c52fab`.

## Content automation V2 — Step 3

Conservative historical filtering: explicit ISO issue/publication dates older than 365 days, except amendment signals; undated and ambiguous notices retained. Collection output reports filtered irrelevant and historical links. Coverage report excludes explicit test-shivanyams and qa-demo slug prefixes and placeholder hosts without deleting records. Existing inbox retained. No migration, dependency, scheduler or production changes. New regression cases added; CI and live verification pending. Base: `f74a65df5791a146c3793c53a16627a625762cba`.

## Content automation V2 — Step 2 coverage foundation

Read-only coverage audit maps all eligible posts to configured source hosts and category scope, identifies unmapped hosts and missing HTTPS links, and extends exact document matching for scheme guidelines, admit downloads and result scorecards. Host matching is not proof of source authority, complete coverage or active monitoring. No network requests, arbitrary URL fetching, database writes or migrations. Four offline classification tests added; CI and actual inventory output pending. Base: `3c5796de744c287e42c4aef00e9dee40e7fbccee`.

## Content automation V2 — Step 1

Source-specific conservative filters, title-based category priority, IBPS official CRP updates page, empty static HTML diagnostics and persistence of narrowed categories. Existing notifications preserved; excluded links are not deleted. SSC dynamic API remains unverified; no guessed endpoint. Two new parser tests; CI and local live scan pending. No migrations, version changes or deployment. Base: `d6dc9a8989857bad702b861277436ddf02d7c770`.

## Content automation — Phase 12 initial CI remediation

Phase 11 baseline `dc809c6254b23bf5574c74ff161947aac613073c`: Backend CI run 49787005534 failed at Ruff with 11 fixable findings; dependency installation and audit passed. Django checks, migration checks and tests were skipped. Applied reported import and regex formatting corrections and guarded malformed category input. New CI, real source tests, browser checks and migration rehearsal remain required. No version bump, production deployment or scheduler activation.

## Content automation — Phase 11

Added opt-in due-only collection, PostgreSQL session lock, per-source attempt/outcome state, capped retry backoff, monitoring UI and migration 0077. External timer is not installed; default disabled. Five tests added but not executed. Live source, migration, build and process-timeout verification required. Base commit: `cdd690f42453ddaf23e5e69a8c91b46f277a74e1`.

## Content automation — Phase 10

Added multilingual title-based amendment signals, changed-title reopening with prior title retained, inbox filters/counts and existing post matching suggestions in review. Additive migration 0076. No automatic post changes or PDF content comparison; title signals are not verified amendments. Four Django tests added; execution, migration and frontend verification pending. Base commit: `dc8c4587982d4194849d5bd1b3c61b0abb1a8ccf`.

## Content automation — Phase 9

Added private notice-bound editorial JSON review endpoint, validation preview, download and existing import dialog handoff. Manual editorial translations and evidence remain required; no automatic import or publishing. Three API tests added; execution and frontend verification pending. No new migration. Base commit: `869edbae8b80d9376ad1c972f6521c147b1aa1d8`.

## Content automation — Phase 8 inbox foundation

Additive ContentNotification migration 0075; admin-only no-store list and review-status endpoint, manually triggered collection and dashboard navigation/page. Repeat source URL retains review status. Existing posts unaffected; no import, publication, background scheduler or update classification yet. Five API tests added, not executed. Migration and frontend build/CI verification required before release. Base commit: `6fff28ccd64380e827b3b17901a3d06ae88d77ad`.

## Content automation — Phase 7

Added validation-only command and service reusing the transfer schema and prepare/serializer path in a rolled-back transaction. Requires three titles and explicit existing ID for updates; preserves category/slug. Source truth, translation accuracy and duplicate review remain manual; no publication or persistent writes. Eight Django tests added, execution pending. Base commit: `9a4b70af2527b622f2974e543dca72c89e528625`.

## Content automation — Phase 6 (draft assembly foundation)

Added evidence-linked multilingual draft JSON assembly using the existing transfer contract. Requires supplied English, Marathi and Hindi text and source references; output separates import document from review metadata. No translation provider, semantic PDF extraction, structured detail generation or live import yet. Guides require additional registered sources. Eight tests added; execution pending. No writes, migrations or dependency changes. Base commit: `5c6c843d7ac6bf6625e9fa5af52289c62c06e5a4`.

## Content automation — Phase 5

Reused duplicate index through shared catalogue loader; added read-only update target suggestions, ambiguity reporting and one-hop workflow references using existing workflow category and relation rules. No automatic linking, updates or publication. Seven unit tests added; execution and database integration pending. Base commit: `123738a2de0c82241ffbde752246de289ebe1945`.

## Content automation — Phase 4

Added read-only duplicate candidate index by exact slug, multilingual normalized title and document/link URL. Cross-category matches are references, not duplicates. Includes all statuses in six monitored categories; shared URLs are evidence only, not proof of duplicate identity. No writes, migrations, merging, fuzzy matching or persisted document hashes. Nine offline tests added; execution and database integration pending. Base commit: `9b574e52fa0db6c9f5d198a10bf47ecb22f4fcee`.

## Content automation — Phase 3

Added explicit local PDF evidence extraction using optional installed Poppler utilities, SHA-256 identity, page boundaries, input/page limits and subprocess timeouts. Blank pages need manual review; no OCR, semantic extraction, downloads, automatic publication or database changes. Output read is capped after subprocess exits; OS-level resource isolation and Poppler installation/security review required before automated processing. Eight mocked tests added; execution and integration pending. Base commit: `f06de449331710de887980db798797bf7902a8a8`.

## Content automation — Phase 2

Added manual, read-only pilot HTML discovery, same-host HTTPS candidate filtering, bounded response and candidate sizes, multilingual notice matching and JSON reporting. Nine offline discovery tests passed on the prepared patch. Live source scanning, Django command integration and repository CI remain pending. No post creation, scheduling, migrations, dependencies or production changes. Base commit: `0182bb48aea23aaaedddeb0e207992d1a624efb0`.

## Content automation — Phase 1

Added a static five-source pilot registry, read-only inventory command and offline registry tests. Six categories are eligible; videos and tools remain manual. No scheduler, network calls, JSON generation, database writes or migrations. Django integration and live source validation remain pending. Reconciled 128 previously unlisted tracked paths as Not Reviewed; prior classifications preserved. Base commit: `99ec2a59b0eb0859a2b3deb674e107ce0d3a8407`.

## v1.0.14 development — Signup language

Portal preferences initialize new accounts through a language-only hint for Auth 1.0.4 and the V2 SDK callback. The public location endpoint accepts credential-free hosted Auth lookups. Existing profile language retains priority. Real Google and live MMDB verification pending.

## v1.0.14 development — Grouped qualifications

Qualification cards now group titles and specialties, show shared requirements once and keep links by source index. Nine unit tests passed. Isolated React and Chromium checks covered six recruitment exports, three languages, four viewport widths and both themes. Full application build pending.

## v1.0.14 development — Qualification cards

Per-department ages, dates, fees and notes appear on the matching qualification card. Shared requirements stay above the table. Five unit tests and isolated Chromium checks passed for EXIM and a 14-post fixture. Full application build pending.

## v1.0.14 development — Job vacancy table

Merged consecutive matching titles with distinct departments. Four columns maximum, shared requirements above and exceptions below. Original records and qualification targets stay intact. Four unit tests passed. Isolated EXIM React checks covered three languages, six viewport widths, subtotals and all 22 links. Full application build pending.

## v1.0.14 development — Scheme benefit highlighting

PortalPostDetail derives the existing monetary class from all three translations. Twelve isolated checks passed. Browser verification pending.

## v1.0.14 development — Exam and admit card listings

Responsive date columns on Home, category pages and shared sidebars. Same-month runs of three or more single exam dates collapse for display only. Ten deadline tests passed using Node type stripping. Browser verification pending.

## v1.0.14 development — Mobile popular tags

Admit Cards and Exams use single-line ellipsis within two mobile rows. CSS sizing checks passed. Device verification pending.

## Project identity and versions

| Field | Value |
|---|---|
| Project | SHIVANYAMS |
| Project Version | **V2** |
| Repository | `adityathute/shivanyams` |
| Branch | `shiv-dev` |
| Package name | `shivanyams` |
| package.json version | `1.0.10` |
| Framework | Next.js `16.4.6` |
| React | `19.2.8` |
| Last audited branch snapshot | `5e759d33cd2678576801c26a7d508fc804847cd1` plus security documentation closeout |

Product/repository identity is SHIVANYAMS V2. The npm package metadata records release candidate `1.0.10` and supplies the sidebar version at build time; V2 remains the product/repository identity.

## Current repository metrics

| Metric | Count |
|---|---:|
| Total tracked files | 689 |
| Clean | 81 |
| Cleanup Pending | 429 |
| Not Reviewed | 179 |
| Reviewed files | 510 |
| Review completion | 74.0% |
| Organized | 106 |
| Legacy | 583 |

## Phase 1B — reduce initial server catalogue detail fields

- In `src/lib/seo.ts`, the initial server snapshot omits repeated full article bodies, FAQs, required-document/photo/signature rows and related-post objects from the React Flight catalogue. Titles, three-language summaries, search index, important dates, category filters, video metadata and listing counts remain in the initial snapshot.
- The individual post-detail route still fetches its own full post; the client-side catalogue refresh continues to load complete items. This is a bounded first reduction, **not yet** a complete per-route data-fetching redesign.
- Verify `npm run verify:frontend` and compare `node scripts/audit-html-payload.mjs http://127.0.0.1:3000/` before claiming byte savings. Browser hydration, search, category filters and post detail regressions remain to be tested locally.

## Phase 1 HTML diagnostic and legacy asset cleanup — shiv-v2

- At owner commit `d6737b83`, 11 tracked legacy PNG files (including the old 404 and root logo) were removed. Inventory reconciled against the Git tree: 505 files after deletion; this change adds one read-only diagnostic script (506 files).
- Added `scripts/audit-html-payload.mjs`: checks tracked source/public/script text for references to removed assets, and optionally fetches a running HTML page to measure decoded document and embedded Next Flight script sizes. It does **not** alter SSR, client hydration, pagination, or SEO markup.
- Run `node scripts/audit-html-payload.mjs http://localhost:3000/` against standalone production mode, and `npm run verify:frontend`. Runtime measurements and local test execution remain pending; no payload reduction is claimed.
- Previous project-report statements that legacy PNG assets were retained are historical and superseded by the deletion commit.

## Phase 1 + Phase 3 kickoff — HTML audit and Organization schema logo

- Phase 3: homepage Organization JSON-LD logo now references the dedicated 512px PNG at `/images/logo/logo-512.png`; WebSite publisher link, canonical origin and existing metadata remain unchanged.
- Phase 1: audited root layout -> `getPublicPortalData` -> `PortalLayout` -> `PortalDataProvider`; SSR currently loads up to 100 jobs and 20 records per other enabled category. No field removal or limit reduction without byte attribution and client behavior tests. Owner-reported standalone baseline: 628.4 KB decoded HTML, 83.3 KB HTML transfer, 989.9 KB total transfer.
- Source review only; no local TypeScript, lint, build, SEO validator, browser or API test executed for this change. Production unchanged.

## Optimized public image integration — shiv-v2

- Asset commit `c5ccf795`: 34 image files in 11 folders. Integration commit `877c6846`: eight category illustration components, 404, header/footer/about logos, and hero responsive CSS updated to WebP.
- Next.js Image `sizes` hints added for category/404 assets; legacy PNG assets retained for compatibility. Three hero widths are selected through CSS media queries.
- Repository inventory: 516 tracked files; new 34 binary assets provisionally Cleanup Pending / Legacy pending visual, browser and performance verification. Source-only review performed; TypeScript, lint, production build, browser responsive behavior, image optimization endpoints, structured-data schema and SEO validation not executed.
- Follow-up: verify exact image intrinsic dimensions, real device rendering, image preloading and Organization schema logo reference before legacy asset cleanup.

## v1.0.6 candidate — Jobs listing and optional GA4

- Source baseline: `de5e2a56` on `shiv-v2`. Jobs snapshot readiness and loading fixes were already committed by the owner; this update does not change the Jobs implementation.
- GA4: consent preferences in English/Marathi/Hindi, persistent Accept/Reject choices, Privacy Settings entry, opt-in-only Google tag loading, route-based public page views, and opt-out disablement. Browser/network verification, consent withdrawal testing and GA4 Realtime confirmation remain pending.
- Four analytics files were added in the previous owner commit and are classified Cleanup Pending / Legacy pending full runtime verification. Git tree inventory now contains 482 tracked files; no production deployment or CI execution is claimed for this candidate.
- Version bumped to `1.0.6` in `package.json` and `package-lock.json`; production Google Analytics requires a rebuild with `NEXT_PUBLIC_GA_MEASUREMENT_ID` supplied at build time.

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

## Current backend cleanup verification

Step 12.5.4.2 completed in automated scope at `ab5272e249fbf3723db29a937e844d908cf78cf8`: owner confirmed zero Ruff diagnostics across 39 non-migration Python files, 134/134 Django tests in 9.381 seconds on isolated PostgreSQL 16, system and migration-drift checks passed, no known vulnerabilities in the candidate dependency audit, and no broken requirements. Local migrations 0063–0066 applied after verified backup; migrate --check exit 0. Tested image activated locally and all five containers healthy. Previous API image retained. Git clean. Historical migrations unchanged; no production deployment or version bump. Live browser/authenticated API integration and hash-pinned dependencies remain pending.

## Step 12.5.4.3 — Backend utility, performance and authorization closeout (A–V)

**Scope:** A–V complete; owner confirmed final Ruff, Git, Django system/schema/migration checks, running image equality and five healthy containers after a296c0ad (documentation-only). This closes the planned backend optimization subphase only, not the complete repository cleanup or production release audit.

- A–E: service inventory, duplicate utility detection, validation normalization, shared workflow/publication policy and visibility predicates.
- F–I: eager loading of read metadata, FAQ counts, published ancestor traversal and descendant metadata batching.
- J–L: public and admin comment thread loading and report/profile batching.
- M–S: repeatable endpoint profiling, distinct viewer subquery, request-local relationship/summary reuse, batched adjacency and narrow related-post projection.
- T–U: all eight category profiles and authorization/publication regression matrix.
- V: reconcile reports against the live Git tree, record verified baseline and remaining acceptance gates; documentation only.

### Latest three implementation commits

| Commit | Scope | Owner verification |
|---|---|---|
| `9de675ac` | S — narrow relationship projections | 150/150 tests, 15.701 s; 26 scenarios, 4.624 s |
| `96f7817d` | T — remaining category benchmarks | 151/151 tests, 17.348 s; 42 scenarios, 6.116 s |
| `1e414662` | U — authorization and publication visibility | 152/152 tests, 19.900 s; 42 scenarios, 6.220 s; Ruff passed; five local containers healthy |

The U matrix tests eight categories and three unauthorized identity types across five admin operations (120 denial assertions), plus publication visibility, no-store policy, unchanged draft title and authorized admin draft reads. Authentication identities are forced for authenticated cases; real token/CSRF integration is not established by this matrix.

### Verified local performance baseline

Dedicated U profile, three measured in-process requests after warmup, synthetic isolated PostgreSQL fixtures; median milliseconds and SQL counts. No network, real authentication or production load measurement.

| Category | Public list queries / ms | Public detail queries / ms | Admin list queries / ms | Admin detail queries / ms |
|---|---:|---:|---:|---:|
| Jobs | 22 / 34.57 | 21 / 34.80 | 13 / 25.82 | 12 / 23.15 |
| Schemes | 12 / 19.54 | 11 / 18.29 | 12 / 21.58 | 11 / 21.15 |
| Exams | 22 / 35.14 | 21 / 34.28 | 15 / 27.12 | 14 / 26.57 |
| Admit Cards | 21 / 33.06 | 20 / 31.51 | 22 / 38.17 | 21 / 37.46 |
| Results | 16 / 25.22 | 15 / 26.27 | 16 / 28.71 | 15 / 27.83 |
| Guides | 12 / 17.62 | 11 / 18.37 | 12 / 20.53 | 11 / 19.84 |
| Videos | 12 / 19.49 | 11 / 17.27 | 12 / 20.35 | 11 / 20.82 |
| Tools | 12 / 18.16 | 11 / 17.83 | 12 / 20.13 | 11 / 20.03 |

| Fixture | Public queries / ms | Admin queries / ms |
|---|---:|---:|
| 5 linked admit posts | 21 / 41.63 | 22 / 47.28 |
| 15 linked admit posts | 21 / 61.75 | 22 / 69.26 |
| 3 comment roots | 5 / 10.48 | 9 / 19.25 |
| 15 comment roots | 5 / 23.37 | 9 / 52.02 |
| Reported comments, 3 roots | — | 11 / 19.88 |
| Reported comments, 15 roots | — | 11 / 34.20 |

Five-post query counts from O to U: 41→21 public, 46→22 admin. Fifteen-post SQL time from R to U: 44→10 ms public, 79→12 ms admin. Query counts are stable only for tested shared-parent fixtures; repeated response payloads and arbitrary graph shapes remain outside that claim. Single-post admin content medians improved substantially from M to U; timing varies with environment.

### V final verification gates

- Reconcile exact tree and register: 461 paths, 83 Clean, 321 Cleanup Pending, 57 Not Reviewed, 90 Organized, 371 Legacy. No classification changes; documentation-only work is not a new code-cleanup batch.
- Owner verified Ruff and Git diff check at a296c0ad. Step U's unchanged source passed 152 regression tests and 42 scenarios; fresh test DB migrations passed.
- Owner confirmed Django check: zero issues, makemigrations: no changes, migrate --check: no pending output, image equality True, five healthy containers and clean Git. A–V complete. Temporary resource absence not independently inspected.
- Production deployment, representative existing database migration/rollback, full token/CSRF integration, dependency vulnerability scanning, browser/build and remaining register review are separate open gates. Do not mark the entire project clean or deploy/merge based on this closeout.


## Step 12.5.4.4 — Backend dependency and deployment security audit

1. Python dependency vulnerability audit: owner ran pip check and pip-audit 2.10.1 against all 14 installed pinned Python distributions on Python 3.12.16; no broken requirements, no known vulnerabilities, exit 0. Snapshot only; not an OS/container or comprehensive security audit.
2. Unused dependency cleanup: owner backend git grep found Simple JWT only in requirements.txt; inspected pinned branch settings/authentication/Dockerfile and 12 non-backend deployment, configuration and CI files, no JWT library references found there. Remove only djangorestframework-simplejwt from direct requirements. Existing external Auth token validation and CSRF policy unchanged; PyJWT expected to disappear on clean rebuild if no other dependency requires it. All other dependency ranges unchanged. Owner verified 09c6b937: 12 installed distributions (Simple JWT and PyJWT absent; other versions unchanged), pip check clean, no known vulnerabilities, 152 tests in 18.842 s, 42 scenarios in 6.039 s, image identity True, five healthy services and clean Git. Query counts unchanged. Complete; no schema/UI changes.
3. Django production security settings — owner local check had expected W004/W008/W012/W016/W018; simulated HTTPS production settings left W005/W021. Validate HSTS duration/preload prerequisites, normalize blank cookie domain, document proxy trust and staged HSTS, preserve current production template values and local HTTP defaults. Three isolated settings tests added. Owner verified dc1f8070: Ruff passed, 155 tests in 18.835 s, 42 scenarios in 6.105 s, five local containers healthy and clean Git. Latest simulated deploy output and exact image equality not supplied. Local implementation verification complete; live VPS Nginx/TLS, secret and cross-origin cookie verification pending; warnings not suppressed. No deployment.
4. Authentication, permissions and CSRF — inspected Portal Auth boundary, role policy and routes plus read-only Auth /me serializer at d13f4657. Reject upstream redirects and non-boolean success, validate scalar identity (bounded, printable, nonblank), preserve valid legacy ID fallback when id key absent. Existing permission policy retained. Add seven tests for malformed payloads, redirect, credential precedence, trusted/untrusted origins and mismatched CSRF, and actual admin bulk writes with mocked upstream. Owner reported 162-test regression and 42 performance scenarios with five healthy containers and clean Git; targeted report explicitly confirms 28 tests passed in 0.252 s. Local verification complete; exact image equality and live checks not supplied. Existing FAQ helpful-vote CSRF exception remains unchanged and requires separate frontend compatibility review before removal; it allows cross-site authenticated vote attempts. Real Auth service JWT/refresh/revocation and browser cross-origin verification remain open. No schema or dependency changes.
5. API validation and sensitive data protection — align search suggestions with active categories and playable video visibility; reject malformed search history inputs, casefold expansion beyond storage bounds and invalid delete IDs; mark personal history reads private/no-store; validate contact field types, NUL and database length limits, bound verified profile names and validate substituted email. Owner verified 55cf7bc4: Ruff clean, 23 targeted tests in 1.597 s, 166 regression tests in 19.640 s, 42 scenarios in 6.145 s, five healthy local services and clean Git. Local verification complete; exact image equality not supplied. No schema/dependency changes. Broader serializer/HTML rendering, public identity exposure, other input endpoints and historical content remain separate review items; no claim of complete API security.
6. Docker and container security — reviewed Portal Dockerfiles, build contexts, Compose and database deployment config. Drop all capabilities, enable no-new-privileges and bound PIDs for Portal API/web; retain non-root users, root-own API application source and preserve writable staticfiles and web cache. Extend build exclusions for nested credentials, logs and backup artifacts. Preserve existing network, ports, volumes and log rotation; PostgreSQL configuration unchanged. Owner verified 67a4f932 static checks, both builds, non-root UID/GID and candidate file permissions. Scout 1.24.0 reported API digest a057a6871f35: 46 findings (0 critical/4 high/2 medium/39 low/1 unspecified); web digest 24ea913a7620: 83 (0 critical/26 high/14 medium/43 low). Remediation A: explicit Trixie bases for Python 3.12 and Node 24, apt upgrades in build, remove global npm/Yarn from web runtime only; retain npm ci and lockfile. Inspected lockfile: no tar/glob entries, minimatch entries dev-only. Owner rescans after fa3dbb34: API caf581998d01 31 findings (0 critical/1 high/2 medium/28 low), web f83b7bd2d8d8 28 (0 critical/0 high/1 medium/27 low), 70 fewer findings combined; 29 of 30 high findings removed. API setuptools 70.3.0 is evidenced solely by pip/_vendor/bom.cdx.json; all other remaining reported findings have no fixed version in the supplied reports. Remediation B: uninstall actual pip package after installation and build-time pip check; assert not importable, preserve dependency ranges and ensurepip standard library. Runtime pip commands replaced by distribution metadata inventory and external audit. No scanner metadata edited. Owner verified 5e759d33: final API digest acc84f999672 and unchanged web digest f83b7bd2d8d8 each report 28 findings (0 critical/0 high/1 medium/27 low); 73/129 findings removed, all 30 high findings absent. Both images activated locally; runtime privilege restrictions, 166 regression tests, 42 performance scenarios, external Python audit and 11 HTTP routes passed. Both running image comparisons True; system and migration checks clean; collectstatic dry-run identified 157 files. Five healthy containers, isolated test database/network removed, clean Git. Actual static write and browser authentication not yet verified. Local automated scope complete. No deployment, migrations or dependency changes. Hard memory/CPU limits and read-only web filesystem deferred until measured workload and runtime-write compatibility review.
7. Final security verification and documentation — complete in the planned local automated scope (7/7 stages). Reconciled exact branch tree, verified owner-supplied reports and terminal evidence, retained remaining risk and production gates below. Documentation-only; no new build, deployment, schema change or runtime test performed by this closeout. Not a comprehensive security certification.

### Final security baseline — 2026-12-08

| Evidence | Owner result |
|---|---|
| Backend regression | 166/166 tests, 20.511 s, OK |
| Dedicated performance | 2 tests, 42 scenarios, 6.227 s, OK |
| Fresh isolated PostgreSQL | Migrations through portal 0066 and sessions applied |
| Runtime Django checks | No issues; no model changes; migrate --check no pending output |
| Static collection | 157 files identified in dry-run only |
| Python dependency audit | 11 installed distributions, no known vulnerabilities; hash-lock warning remains |
| Portal containers | Both healthy, running image comparisons True, UID 10001/1000, privileged false, CapDrop ALL, CapEff/CapBnd zero, NoNewPrivs 1, PID limits 128/256 |
| HTTP smoke | /, /jobs, /schemes, /exams, /admit-cards, /results, /guides, /videos, /tools, /robots.txt, /sitemap.xml all 200 |
| Local environment | All five containers healthy; temporary PostgreSQL container and network removed; Git clean |

Latest three security implementation commits: 67a4f932 (container restrictions and context exclusions), fa3dbb34 (Trixie, OS updates, remove runtime npm/Yarn), 5e759d33 (remove runtime pip after build-time pip check).

| Scout 1.24.0 image | Digest prefix | Critical | High | Medium | Low | Unspecified | Total |
|---|---|---:|---:|---:|---:|---:|---:|
| Original API | a057a6871f35 | 0 | 4 | 2 | 39 | 1 | 46 |
| Original web | 24ea913a7620 | 0 | 26 | 14 | 43 | 0 | 83 |
| Final API | acc84f999672 | 0 | 0 | 1 | 27 | 0 | 28 |
| Final web | f83b7bd2d8d8 | 0 | 0 | 1 | 27 | 0 | 28 |

Combined findings 129 to 56 (56.6% reduction); image-specific counts, not distinct CVEs. All remaining findings report no fixed version: Debian tar CVE-2025-45582 (medium) and 27 low findings per image across 13 packages. No findings suppressed. Scout temporary archive cleanup warning did not prevent report generation; scanner database revision not supplied. Zero reported critical/high is a snapshot, not proof of absence of exploitable defects. Auth and PostgreSQL images were not scanned in this Portal audit.

Installed API distributions: Django 6.0.11; asgiref 3.13.0; django-cors-headers 4.9.0; django-filter 25.2; djangorestframework 3.18.3; gunicorn 26.2.0; psycopg-binary and psycopg 3.3.9; python-decouple 3.8; sqlparse 0.6.1; typing_extensions 4.16.0. Pip, standalone setuptools, Simple JWT and PyJWT absent from inventory. Build-time pip check retained; ensurepip standard library unchanged.

### Final dedicated performance baseline

Synthetic isolated in-process fixtures, query counts / median ms, not production load:

| Category | Public list | Public detail | Admin list | Admin detail |
|---|---:|---:|---:|---:|
| Jobs | 22 / 37.83 | 21 / 34.53 | 13 / 24.29 | 12 / 23.03 |
| Exams | 22 / 35.70 | 21 / 33.03 | 15 / 26.87 | 14 / 26.59 |
| Admit Cards | 21 / 32.50 | 20 / 33.63 | 22 / 38.01 | 21 / 36.72 |
| Results | 16 / 25.11 | 15 / 23.79 | 16 / 27.79 | 15 / 26.61 |
| Schemes | 12 / 19.60 | 11 / 17.89 | 12 / 21.81 | 11 / 21.30 |
| Guides | 12 / 18.30 | 11 / 16.61 | 12 / 20.55 | 11 / 19.99 |
| Tools | 12 / 18.80 | 11 / 16.93 | 12 / 22.36 | 11 / 20.49 |
| Videos | 12 / 17.99 | 11 / 16.54 | 12 / 20.85 | 11 / 20.33 |

| Fixture | Public queries / ms | Admin queries / ms |
|---|---:|---:|
| 5 linked admits | 21 / 42.63 | 22 / 46.61 |
| 15 linked admits | 21 / 59.73 | 22 / 72.58 |
| 3 comment roots | 5 / 10.29 | 9 / 17.02 |
| 15 comment roots | 5 / 22.75 | 9 / 51.23 |
| Reported comments, 3 roots | — | 11 / 16.41 |
| Reported comments, 15 roots | — | 11 / 36.65 |

Query counts unchanged from prior security stage. Dedicated optimized SQL plan 0.280 ms vs legacy 0.335 ms, both 30 shared buffer hits; tiny fixture, timing not a capacity guarantee. Local memory snapshot: Portal API 78.27 MiB, web 71.71 MiB; all five services 468.18 MiB. No hard memory/CPU limit changes; idle figures cannot justify production limits.

### Open acceptance gates

- Actual static collection on intended volume, browser login/refresh/logout, admin read/write, CSRF across approved/unapproved origins, image optimization and representative tool/language interaction.
- FAQ helpful-vote CSRF exception, broader serializer/HTML and public identity exposure, input endpoint review and historical content; real Auth JWT/refresh/revocation integration.
- Live VPS TLS/Nginx forwarding trust, exact allowed hosts, secret permissions, cookie domains, staged HSTS, production deploy checks; backup and restore on representative data; explicit approval before release.
- Reproducible hash-locked Python dependencies and reviewed base digests, refresh scans on new builds and advisories; review unfixed Debian risks before production, separate Auth/database image audits. Runtime web writable paths and shared network isolation review, representative resource/load tests.
- Repository review/cleanup/organization are separate: 408/461 reviewed, 83 Clean, 325 Cleanup Pending, 53 Not Reviewed, 90 Organized, 371 Legacy. No new code-cleanup batch or release tag; no Master or production changes.

## Step 12.5.5 — Frontend code quality, optimization and security

### 12.5.5.1 — Inventory and architecture review

Baseline pinned to `a1ec7611d18f0d17b5a0f5b34ee06478d56102cd`. Exact Git tree and register reconciled (461 tracked files). Inspected configuration, existing verification runner, CI and representative route, data, auth, layout, category, CSS and tool entry points. This is an inventory and architecture-boundary review, not a line-by-line audit of all frontend files. No executable code, dependency, UI, API, CSS or feature changes.

| Source area | Tracked files |
|---|---:|
| src/app | 64 |
| src/components | 113 |
| src/config | 2 |
| src/data | 1 |
| src/features | 3 |
| src/i18n | 10 |
| src/lib | 9 |
| src/styles | 81 |
| Total src | 283 |
| Public assets and scripts (public/) | 29 |

Within src: 183 non-test JS/TS-family files (135 TSX), 11 test files, 81 CSS files and 8 other files. CSS counts: 61 under legacy, 13 organized, 7 elsewhere (including ledger module and co-located styles). App Router: 50 page.tsx files and seven layout.tsx files; file counts are not unique public URL counts. Existing src register: 49 Clean, 199 Cleanup Pending, 35 Not Reviewed; 50 Organized, 233 Legacy. These classifications remain unchanged; an architecture inventory does not promote files to Clean.

**Architecture boundaries observed**

- Next.js 16.4.6 / React 19.2.8, App Router, standalone output; root server layout reads language cookie and public portal data, then renders client PortalLayout. Layout reuses SDK DashboardShell/AuthProvider and portal auth, data and language providers. English/Marathi/Hindi preserved. Root loads legacy globals, SDK styles, portal base and organized index; CSS_MODE selects organized mode but legacy imports remain. Avoid blanket CSS removal.
- Jobs list is a thin metadata/page wrapper; detail uses async slug params, server metadata/public item fetch and shared PortalPostDetail. Shared CategoryPage and portal-data provider handle client data. seo.ts and portal-data.tsx contain no-store public fetches; portal-content.ts maps API data. Trace pagination, hydration, mutation invalidation and request duplication before changing caching. Category aliases and feature access are separate concerns; do not change URL contracts.
- authenticated-fetch.ts delegates refresh to the root SDK auth client, includes credentials and adds CSRF on unsafe requests; browser integration remains open. Root inline scene bootstrap uses local source constants; review provenance and CSP compatibility rather than treating all dangerouslySetInnerHTML usage as unsafe.
- UtilityWorkspace dispatches age, image, QR, document and PDF workspaces with static imports. Assess actual client chunk graph and runtime asset loading before introducing lazy loading; preserve worker/WASM/portrait assets, mobile behavior and existing quick-use dialogs.
- Direct package manifest: 13 production dependencies and six dev dependencies; six published Shivanya SDK packages (core, i18n, ui, shell, auth, ai). SDK and Auth repositories remain read-only. No unused-dependency conclusion from manifest inspection.

**High-priority review candidates (tracked source bytes, not bundle size)**

| File | Bytes | Review focus |
|---|---:|---|
| src/components/admin/PostEditor.tsx | 237707 | Editor state, schema, preview/publish, safe decomposition |
| src/components/portal/post/PortalPostDetail.tsx | 229399 | Shared category rendering, links, rich content, request behavior |
| src/app/admin/page.tsx | 176150 | Admin data flow, filtering, actions and responsive behavior |
| src/components/tools/pdf/PdfWorkspace.tsx | 48745 | Worker lifecycle, browser memory and file processing |
| src/components/tools/generators/documents/DocumentGenerator.tsx | 39510 | Client document generation and interaction |
| src/components/portal/post/PostCommentsSection.tsx | 38132 | Thread state, moderation and mutations |
| src/components/portal/data/portal-data.tsx | 36081 | API mapping/provider invalidation and render boundaries |

Large files are prioritization signals, not proven defects. Preserve existing behavior and reuse app-local/SDK components before extracting abstractions.

**Existing verification and gap**

- ESLint flat config extends Next Core Web Vitals and TypeScript; generated build/vendor outputs ignored, first-party worker remains linted. TypeScript strict, noEmit, bundler resolution, casing enforcement, @ alias.
- scripts/verify-frontend.mjs already checks unused locals/parameters, selected duplicate helpers, local imports, zero-warning lint, all tracked tests (temporary compilation for TS), asset preparation and production build. Reuse this runner; do not duplicate it. Eleven test files: eight MJS and three TS, covering moon, back-to-top, deadlines, outbound UTM, post display, age, QR, image processing, PDF worker, number format and slug.
- Application CI runs npm ci on Node 24, lint, tsc, PDF/deadline tests and build; it does not currently invoke the complete tracked-test runner. Review coverage and avoid duplicate builds in a subsequent batch. Current CI run status not checked.
- next.config.ts is not an empty placeholder despite old metadata: standalone output and nosniff/frame/referrer/HSTS headers exist. Review actual header delivery, CSP and deployment compatibility in security phase; do not alter headers in this inventory.

**Acceptance:** tree and representative architecture review complete; fresh local automated baseline required before code changes. Run Node/npm version checks, npm ci if dependencies need synchronization, npm run verify:frontend and Git status. No local lint, tsc, tests, bundle analysis or build executed by this documentation change; no claim that current diagnostics are zero.

### 12.5.5.2 — Verified frontend baseline

Owner report: strict TypeScript (including unused locals/parameters), zero-warning ESLint, selected unique helpers, local import resolution, 87/87 tests across 11 test files (656.1743 ms), Next.js production compile 1561 ms, TypeScript 1913 ms, static generation 40/40 in 484 ms. No correction required. Dynamic routes and browser/API behavior remain separate checks.

### 12.5.5.3 A — Shared moderation matcher

Inspected both contact and comment moderation implementations. They duplicate the bounded eight-token matching and prefix-index construction but differ in tokenization, normalization, and URL policy. Extract only the common algorithm to src/lib/moderation-matcher.ts; retain consumer-specific normalization, token boundaries, dictionary sources, and comment URL validation. Four regression tests added for matching boundaries, policy distinctions and allowed/external links. No dependencies removed, no backend moderation changed. Six pass-through route layouts reviewed; retain independent metadata and robots policies rather than abstract trivial children returns. Repeated names alone do not justify deletion. Full branch-wide dependency/animation reference audit and other repeated utilities remain pending. Local verification required (expected 91 tests, 12 test files). No production deployment.

Owner verified A: 91/91 tests (607.3919 ms), all four moderation regressions, strict TypeScript, ESLint zero warnings, 184 sources and 12 test files, production build passed.

### 12.5.5.3 B — Post presentation utility consolidation

Compared CategoryPage and PortalPostDetail date formatters: identical local-noon date parsing, different month lengths and missing/invalid fallbacks. Extract parameterized formatting; preserve short listing labels and long detail dates. Compared UpdatesSection and SavedPostsPage route helpers: retain /exams versus /examination, title slug versus ID fallback and # versus / unknown-type behavior. UpdatesSection now imports the lightweight helper instead of importing PortalPostDetail solely for its slugify alias. Keep existing public createPostSlug export for other consumers. Four regression tests added; expected 95 tests in 13 test files, 185 non-test source files. No route, dependency, CSS or backend changes. Local verification pending. No measured bundle reduction claim; full branch-wide dependency and animation reference audit still pending.

Batch B owner verification stopped at strict TypeScript TS6196: unused Item type import in UpdatesSection.tsx. Remove only that unused import; retain ItemType and all strict checks. Regression, lint and build were not reached; fresh full verification required.

Owner verified corrected Batch B at 3475559d: 95/95 regression tests (814.8906 ms), all four presentation tests, 185 non-test sources, 13 test files, strict TypeScript and zero-warning ESLint, production compilation 14.7 s, TypeScript 4.6 s and static generation 40/40 in 594 ms. Duplicate formatDate/getPostHref declarations no longer reported. Timings not a controlled performance comparison.

### 12.5.5.3 C — Direct dependency inventory and removal gate

Reviewed package.json, lockfile v3 (415 package entries including root), asset preparation, worker, representative SDK consumers, framework/type/lint configuration and regression runner. Root dependency and devDependency maps match the committed manifest exactly. All 19 direct declarations resolve in the lockfile. This is a manifest/lockfile and representative usage audit, not yet an exhaustive branch-wide reference scan.

| Direct package | Locked version | Evidence / decision |
|---|---|---|
| @mediapipe/tasks-vision | 0.10.21 | Dynamic import in imageProcessing.ts; copied WASM and patched pinned runtime in prepare-pdf-assets.mjs; retain |
| @neslinesli93/qpdf-wasm | 0.3.1 | Asset preparation copies JS/WASM; worker loads generated files; retain |
| astronomy-engine | 2.1.19 | moon-astronomy.mjs imports; astronomical regression coverage; retain pending animation review |
| next | 16.4.6 | App Router, build/start scripts and standalone output; retain |
| pdf-lib | 1.17.1 | Asset copy, worker and PDF regression imports; retain |
| react | 19.2.8 | Hooks/components and framework/SDK peers; retain |
| react-dom | 19.2.8 | Next/Auth/Shell/UI peer dependency; retain |
| shivanya-ai | 0.1.2 | Depends on core; no incoming dependency edge in lockfile. Direct application references not yet established; candidate for exhaustive reference audit only |
| shivanya-auth | 1.0.4 | AuthProvider, useAuth and AccountModal; retain |
| shivanya-core | 1.1.0 | Required by Auth and AI; direct application usage still to verify; retain |
| shivanya-i18n | 1.0.0 | Language type imports and Auth dependency; retain |
| shivanya-shell | 1.1.1 | DashboardShell; retain |
| shivanya-ui | 1.1.1 | Components, icons, global styles, Auth/Shell dependency; retain |
| @types/node | 20.19.43 | Node test imports and tooling type checking; retain; Node 24 vs type major 20 compatibility review separate |
| @types/react | 19.3.3 | TSX/types and React DOM type peer; retain |
| @types/react-dom | 19.3.0 | React DOM type support; retain pending complete type/build review |
| eslint | 9.39.5 | Flat config, lint and verify runner; retain |
| eslint-config-next | 16.4.6 | Core Web Vitals and TypeScript config imports; retain |
| typescript | 5.9.3 | Strict compiler/AST audit and TS regression compilation; retain |

No package removal justified yet. Do not treat lack of incoming lockfile edge as lack of source usage, or missing static imports as unused assets. Next step: owner run exact tracked-reference inventory on pinned branch, including source, scripts, CSS, worker and config; review AI/core results and SDK peer/asset relationships before proposing manifest/lockfile changes. npm ls and npm explain establish installed dependency relationships, not usage. Security audit, license review and measured bundle size are separate. No npm install/uninstall, version changes or runtime verification performed in this documentation batch.

### 12.5.5.3 C2 — Remove unused Portal AI dependency

Owner tracked-reference report at 3f3536fc: Node 24.18.0, npm 11.16.0, all 19 direct packages installed; shivanya-ai appeared only in package.json within the scanned source, scripts, public and configuration scope. Pinned lockfile confirms no incoming dependency edges for AI and its sole dependency is shivanya-core, which remains directly declared and required by Auth. Remove only shivanya-ai 0.1.2 from the manifest, root lockfile declaration and its package entry. All other locked entries and dependency versions preserved exactly. Direct dependencies 19 to 18 (production 13 to 12, development six unchanged); lockfile entries 415 to 414 including root. No SDK/Auth repository changes, no npm registry removal, no application or CSS changes. Lockfile edited deterministically from verified dependency graph; clean npm ci, installed dependency inventory and 95-test frontend verification pending on owner machine. No claim of runtime bundle savings. Retain astronomy-engine until separate reachability review.

Owner verified C2: 95/95 tests (696.0563 ms), strict TypeScript, zero-warning ESLint, asset preparation and production build passed (compile 1559 ms, TypeScript 2.4 s, static generation 40/40 in 1894 ms). Installed inventory confirms 18 direct packages, Test-Path node_modules/shivanya-ai False, core retained, Git clean. Batch C complete in local automated scope.

### 12.5.5.3 D — Hero animation reachability and shared rendering

Actual HeroSection imports all seven animation components. USE_ILLUSTRATED_LANDSCAPE is a source-level constant true, not an exposed tester switch. Both illustration and reversible legacy branches render Stars, Sun, Moon and palette-dependent Clouds; PortalClock renders in the copy, useSky computes active scene and eclipse data via moon-astronomy.mjs and astronomy-engine. Root bootstraps scene and palette before paint; legacy CSS still supports reversible artwork and active illustration/celestial layers. No evidence that active sky components or astronomy dependency are unused; retain them, the eight astronomy regression tests, the seasonal palette and hero-landscape-v2.png. BanyanTree and LandscapeTerrain belong only to the disabled fallback within inspected HeroSection; preserve the documented reversible fallback rather than silently deleting it. No repository-wide component deletion based on this limited review.

Consolidate identical live sky JSX into one shared render sequence in HeroSection: legacy-only glow/horizon before Stars, Sun, Moon, Clouds; then illustration or original legacy landscape/greeting. No extra DOM wrappers, same sibling order in each mode (important for Sun/Moon CSS), same props, same class names, same tester/clock/palette logic, no CSS edits, no dependencies removed. This is source deduplication, not a measured runtime or bundle improvement. Source inventory remains 185 non-test files and 13 test files; expected 95 regression tests. Local automated verification and visual checks on desktop/mobile, day/night and development Sky Tester pending. Full branch-wide unused component reference sweep remains pending; do not claim exhaustive dead-code removal.

Owner verified D at 322395b3: 95/95 regression tests, including all eight astronomical tests; duration 631.3705 ms; strict TypeScript and zero-warning ESLint passed; asset preparation passed; Next.js production compile 11.3 s, TypeScript 1915 ms, static generation 40/40 in 390 ms. No reported failures, cancellations or skips. Visual/browser checks remain open.

### 12.5.5.3 E — Targeted utility cleanup closeout

Reconciled all 465 tracked paths against the file register at 322395b3. Current inventory: 185 non-test JS/TS-family source files, 13 test files; 12 production and six development direct dependencies, 414 lockfile package entries including root. Manifest and root lock declarations match, all direct packages resolve, AI absent from lock and owner installed inventory. No new executable changes in E.

| Batch | Verified outcome |
|---|---|
| A | Shared bounded moderation matcher; separate normalization/URL policies; 91 tests passed |
| B | Shared date and post route utilities; retained exam aliases and fallbacks; unused Item import corrected; 95 tests passed |
| C | Removed only unused shivanya-ai; 18 installed direct packages; 95 tests and build passed |
| D | Shared hero sky JSX; active astronomy and reversible landscape retained; 95 tests and build passed |
| E | Consolidated owner evidence, dependency and tree reconciliation; documentation only |

Existing verify-frontend runner inspects function declarations, selected unique/removed helpers, literal local imports/exports and dynamic import/require expressions using TypeScript AST and module resolution; all checked references passed in owner run. It does NOT establish whole-application reachability, unused exports, nonliteral imports, CSS/asset usage or runtime side effects. Remaining repeated names: PrivateSectionLayout 4, generateMetadata 19, Page 11, NonIndexableSectionLayout 2, normalizeWord 2. These were reviewed in A/B as route-specific or deliberately separate policies; no forced unification. Full branch-wide unused-component reachability sweep is not complete and is explicitly carried into 12.5.5.4 and 12.5.5.5; no speculative deletions. Maintain all legacy fallback code until a deliberate removal decision. No classification promotion from automated checks alone.

Targeted utility cleanup A–E complete within the documented local automated scope (5/5); frontend audit 3/8 stages complete within that scope. Desktop/mobile visual and Sky Tester interactions, authenticated API/browser integration, complete unused-component/asset review, production checks and controlled performance measurement remain outstanding. No new test or build executed by this documentation-only closeout. Next 12.5.5.4 begins with React render/state/request baseline and evidence-driven small changes. Preserve existing UI and SDK/Auth contracts.

### 12.5.5.4 A — React rendering and request architecture baseline

Owner fast-forwarded to 575307c4; HEAD and origin/shiv-v2 match, git diff --check and git status --short empty. Baseline is pinned to this commit; no executable changes in A. Existing owner baseline: 95/95 automated regression tests, strict TypeScript, zero-warning ESLint, successful production build. No React Profiler or network trace supplied yet.

Root layout awaits getPublicPortalData (seo.ts), which requests enabled public categories in parallel, with per-category pagination bounded by fetchPublicPosts(kind, 20). Server data flows into PortalLayout → SDK AuthProvider → PortalAuthProvider → PortalDataProvider → PortalLanguageProvider → PortalShell → SDK DashboardShell. Root server fetches are no-store. Client provider initial data is used immediately, but loadedRevisionRef starts null, so the first successful revision response can trigger another full public-list fetch. This is a source-identified candidate, not a measured duplicate count; server and client list completeness and snapshot revision consistency must be checked before suppressing it.

| Surface | Existing optimization / boundary | Candidate for measurement |
|---|---|---|
| PortalDataProvider | Stable refresh callback, active promise deduplication, revision/view revision checks, two-minute anonymous session cache, partial category merge, unchanged row/array reuse | Initial server/client overlap, mutation during active refresh, focus/navigation/30s poll, broad context invalidation, JSON serialization costs |
| PortalShell | Auth resume single-flight and one-second guard, effect cleanup, route view deduplication | Navigation/branding identity, SDK shell render behavior, preserve cookie/CSRF and tracking |
| PortalAuthProvider / PortalLanguageProvider | Memoized context values | Measure actual context consumer fan-out before splitting |
| HomePage / HeroSection | Memoized ticker/sidebar derivation and memoized hero, live clock/scene timers | Ticker-driven parent commits, per-category filtering, observer/layout work and sky tester; preserve active astronomy |
| UpdatesSection / SearchPage | Memoized matching/filtering; category request abort controller | Repeated category endpoint loads and search matching; distinguish enabled categories, filtering and pagination |
| PortalPostDetail | Memoized selected post, sidebar/category/recommended lists; abortable detail request and mutation subscription | Detail/list revision overlap, unrelated context updates, large component boundaries |
| Admin dashboard | Abortable requests, mutation subscription, 60s visible polling, memoized filtering/analytics | Request fan-out, modal-specific state and identity stability; never alter permissions or analytics semantics |
| PostEditor | Abortable related-library requests, memoized payload | Large form state/payload recomputation, keystroke cost, multilingual field and validation isolation |
| PostCommentsSection / engagement | Memoized sorted comments | Actual comment/reply render costs and per-action requests; preserve moderation and auth |
| UtilityWorkspace | Static workspace imports | Tool entry chunks and execution latency; measure before lazy loading, preserve worker and offline asset behavior |

Source landmarks (1-based lines, pinned snapshot): portal-data.tsx 919–989 refresh, 991–1027 hydration and triggers, 1029–1030 context value; seo.ts 283–338 server aggregate; PortalLayout.tsx 58–81 session resume, 101–151 view tracking, 169–189 shell; HomePage.tsx 77–119 ticker/sidebar; HeroSection.tsx 61 onward memoized scene; PortalPostDetail.tsx 1054 onward data/detail refresh; PostEditor.tsx 2130 payload; admin/page.tsx 469 onward request fan-out and 779 onward filtered posts. Source line counts: PortalPostDetail 3557, PostEditor 4265, admin page 3321, PortalDataProvider module 1052, HomePage 465, HeroSection 401, UpdatesSection 438, SearchPage 195, PostCommentsSection 887, UtilityWorkspace 49 (split on LF, including final empty line when present). Source length is not bundle size or render cost.

Measurement protocol for subsequent batches: use same commit, representative seeded content, same browser/device/viewport, locale and auth state. Record Network request count by endpoint/status and transferred bytes for cold direct load, warm navigation, focus/visibility and a successful content mutation; separate dev Strict Mode effects, Next prefetch/RSC, tracking and Auth from public data reads. Use React DevTools Profiler in development to capture commits and actual duration for the relevant component tree; compare like-for-like runs, not dev versus production. Repeat three times with consistent cache conditions and record median/range. For production browser load use production build, same throttling and cache policy; record route, build ID/commit and data volume. Never capture session tokens or private request bodies. Browser evidence and measured baseline pending; existing source audit is not proof of render or latency improvement.

Batch order: B provider/API lifecycle; C homepage/hero; D category/updates/search; E post detail; F admin dashboard; G editor/forms; H comments/FAQ/engagement; I tool workspaces; J consolidated verification. B priority: trace revision/list consistency, initial hydration and overlapping refresh triggers, then add deterministic tests for any lifecycle change. Preserve partial-failure recovery, latest published content and authenticated/private boundaries. No blind memoization, global cache or polling removal. Whole-app unused export/asset reachability remains open. No classification promotions from this baseline.

### 12.5.5.4 B — Public provider refresh coordination

Owner pulled baseline 6ecd7790 with clean working tree. Verified that server SEO aggregate uses a maximum 20 posts per category while client fetchList traverses full pagination. Do not mark initial server data as a complete revision snapshot or suppress the initial client full load. Preserve anonymous no-store reads, existing revision and view-count logic, timeouts, partial failure recovery, two-minute cache, navigation/focus refresh, 30-second visible polling, Auth/CSRF contracts and provider context shape.

Extract pure createPortalRefreshCoordinator: ordinary concurrent refresh calls share one active promise; mutations while active mark a boolean invalidation and drain one foreground trailing check after the current pass. Mutations during a trailing check mark another pass; idle mutation starts a foreground refresh. Unexpected rejection releases the lock (normal provider network failures remain handled in checkAndApply). Preserve original first-caller fallback policy for overlapping ordinary refresh calls. Move existing unchanged-row reuse helper to the same module, add array and row reference identity fast paths before JSON comparison; preserve ordering and key/equality behavior.

Five deterministic tests: ordinary single flight, mutation burst coalescing, mutation during trailing pass, idle mutation and rejection recovery, unchanged/changed/reordered row identity. Expected 100 tests, 14 test files, 186 non-test sources. This reduces redundant mutation callback registration and avoids unnecessary serialization when references already match; no measured network or render reduction claimed. Existing mutation callbacks normally coalesced via the old active promise, so do not claim ten events previously caused ten network requests. Initial server/client overlap remains intentional pending a complete revision-consistent snapshot design. No new dependencies, CSS, API or backend changes. Local automated and browser request/profiler verification pending.

Owner verified B: 100/100 regression tests (644.4443 ms), all five refresh/identity tests, strict TypeScript, zero-warning ESLint, asset preparation and production build passed; compile 13.8 s, TypeScript 7.8 s, static generation 40/40 in 1805 ms. 186 non-test source files and 14 test files.

### 12.5.5.4 C — Homepage ticker render boundary

HomePage previously owned six ticker state values (pause, scroll availability, pages, current page, widths, measurement identity), its measurement observer and 10-second autoplay. Each ticker state update therefore scheduled HomePage rendering, including category grids, UpdatesSection, sidebar, videos and footer; HeroSection was already memoized. Extract a module-level memoized HomeUpdatesTicker inside the existing file, receiving only memoized tickerItems, language and loading. Preserve the exact ticker element structure, CSS classes, title fallback order, href slug algorithm, hidden/tabindex/aria flags, skeleton, responsive 2/4/6 item limits, pointer pause, focus/hover/visibility/reduced-motion behavior, interval, ResizeObserver and font-ready cleanup. Parent keeps the data and sidebar memoization, filter state and layout observer. No added DOM wrappers. Guard measured-state identity so repeated measurements with identical item reference and language do not create a new state object. Use existing slugify directly instead of importing its alias from the large post detail module. Share the original home title fallback through a module-level function; no generic-title fallback introduced.

No changes to hero astronomy, clock, sky palette, sidebar date computation or sticky-layout geometry. No new files/dependencies/CSS/API changes. Expected 100 existing tests, 186 non-test sources and 14 test files; these do not specifically exercise ticker rendering. Browser test required: desktop/tablet/mobile widths, 0/1/multiple pages, translated titles, manual next, 10-second autoplay, hover/focus/pointer pause, reduced motion, hidden tab and resize/font readiness. React Profiler must confirm ticker-only commits do not re-render HomePage subtree; no measured performance claim yet. Keep broader sidebar grouping/observer changes pending measured evidence.

Owner verified C: 100/100 tests (796.6469 ms), strict TypeScript, zero-warning ESLint, asset preparation and production build passed (compile 2.3 s, TypeScript 2.6 s, static generation 40/40 in 948 ms). Ticker-specific browser and profiler checks remain pending.

### 12.5.5.4 D — Listing and multilingual search calculation optimization

Reviewed shared UpdatesSection, SearchPage, CategoryPage and representative Jobs, Examination, Tools and Videos listing derivations. Specialized pages already use memoized category-specific lists; retain their independent filters and sorting. One attempted category-access file retrieval returned 404, so no change to feature gating or assumption of equivalent category slug mapping. Preserve existing category predicates in each consumer; do not pass SearchPage results into UpdatesSection because their gating/fallback policies may differ.

Compile full-field query normalization/tokenization once per scan in search-utils; retain matchesPostSearch compatibility wrapper, authoritative search_index and nested fallback behavior, Unicode normalization, all-term matching and empty-query semantics. No persistent text cache, so updated items remain searchable. SearchPage memoizes enabled items for matching/suggestions, and suggestion deduplication uses normalized-key Set preserving first label, scoring, popularity fallback and eight-item limit. UpdatesSection bypasses unnecessary localized field selection for full-field or empty queries. Both UpdatesSection and CategoryPage use shared decorate-sort-undecorate date helper, computing one timestamp per filtered item and retaining original comparator (including NaN for invalid dates), stable ties and source references without mutation. No changes to pagination, active category reset, UI, history requests, category API fetches or auth. Existing specialized category pages and category request lifecycle retained pending measured evidence.

Three regression tests in search-utils.test.mjs use existing TypeScript transpile harness: multilingual matcher equivalence, updated item/authoritative index behavior, stable legacy date order including invalid/missing values and input identity. Expected 103 tests, 186 non-test sources, 15 test files. One new organized pending test file; no dependency/CSS/backend changes. Automated verification and browser search/filter/pagination checks pending; no measured latency or request reduction claimed.

Owner verified D: 103/103 tests (748.8188 ms), all three new search/sort tests, strict TypeScript, zero-warning ESLint, asset preparation and production build passed; compile 1456 ms, TypeScript 3.2 s, static generation 40/40 in 836 ms, cache compaction 12.5 s. Browser measurement pending.

### 12.5.5.4 E — Post detail selection and related listing derivations

Reviewed viewer-scoped detail request, abort/visibility/mutation/revision triggers, authoritative 404, admin preview, initial/list timestamp selection, related recruitment/tools/videos mapping, sidebar category lists, missing-post recommendations and layout observers. Preserve request lifecycle (no new cache or request suppression), viewer key, preview priority, authoritative null, special video-only fallback, exact slug/id matching and original updated_at/published_at comparison. Extract selectPostDetailItem into existing post-presentation helper. Memoize selected item separately from the expensive localized detail transformation, so unchanged selected item references do not require rebuilding transformed content on unrelated listing refreshes. Group shared public rows by exact item type once per items-array change; use groups for selection, sidebar lists and missing-post recommendations. Preserve row order, current-post exclusion, category counts, tools popularity and date sorting. No changes to actual linked-job/exam/admit/result transformations, FAQ permissions, tracking, JSON-LD, layout or CSS. Existing selected detail request guard may ignore overlapping focus/mutation events; revision change restarts the effect, but broader request timing review remains open rather than alter viewer lifecycle without browser coverage.

Three new regression tests in existing post-presentation.test.ts cover preview/verified/404 precedence, equal and invalid timestamps/publication fallback, exact category grouping and row references. Expected 106 tests, 186 non-test sources and 15 test files; no new files/dependencies or classification changes. Browser checks pending: direct detail, navigation, newer initial/list snapshot, verified 404, video fallback, account switching, preview, linked workflow, sidebar ordering and tool workspace preservation. Source-level optimization only, measured render/network gains not claimed.

Owner verified E: 106/106 tests (812.3777 ms), three new detail/grouping tests, strict TypeScript, zero-warning ESLint, PDF assets and production build passed; compile 4.1 s, TypeScript 18.6 s, static generation 40/40 in 381 ms. Browser verification pending.

### 12.5.5.4 F — Admin dashboard filter and analytics derivations

Reviewed admin revision/list pagination, statistics, abortable effects, 60-second visible polling and mutation refresh, modal analytics, filtered/sorted posts and bulk selection. Keep existing admin permissions, API contracts, polling, revision, writes, analytics refresh and modal behavior unchanged. Extract pure admin filter predicate: prepare normalized search and day interval once per scan; short-circuit rejected category/status/activity rows, skip timestamp parsing for unrestricted date filter; retain exact old title_en/title_mr/slug matching, activity defaults, timestamp boundary and future-date policy. Keep existing timestamp refresh effect and sorting comparators. Count published/draft/review and views in one pass; memoize independently of edited count (server-derived). Memoize website analytics page sort by array and share one post-view map among reaction/comment/report aggregations. No measured latency/network claim; request fan-out and nested modal races remain separate browser review candidates.

Three regression tests cover 576 filter combinations (3 categories x 4 statuses x 3 activity states x 4 date ranges x 4 queries), timestamp short-circuit and exact summary totals. Expected 109 tests, 187 non-test sources, 16 test files. Two new organized pending files; no CSS, dependencies or backend changes. Automated and browser admin permission/filter/sort/bulk/modal/polling verification pending.

Owner verified F: 109/109 tests (736.8405 ms), all three admin derivation tests including 576 filter combinations, strict TypeScript, zero-warning ESLint, asset preparation and production build passed; compile 1249 ms, TypeScript 3.3 s, static generation 40/40 in 1370 ms. 187 non-test source files, 16 test files. Browser admin workflows still pending.

### 12.5.5.4 G — PostEditor payload serialization and linked selectors

Inspected multilingual form state, version hydration, relation-library effects, normalized category-dependent payload, draft/autosave baseline and save callback. Preserve all payload normalization, required/incomplete row exclusion, slug validation, versioning, one-second debounce, pending-save flag, save and publish workflow, narrow settings PATCH/PUT serialization and permission contracts. Memoize currentSnapshot on existing memoized payload; reuse that exact captured string for autosave dirty comparison, version POST bodies and last-saved/action baseline updates. Retain distinct serialization for settings-only or slug-augmented request. Include currentSnapshot in save callback dependencies; do not read a mutable latest-render value after an asynchronous save. No change to effect dependencies beyond removing redundant direct payload dependency (captured persistPost and snapshot already depend on payload). Automatic age/fee common-mode comparison serializes first normalized row once, retains empty and per-post policies and exact JSON equality. LinkedPostPicker memoizes active options, computes search only while open and normalizes query once, uses first-occurrence ID map for selected titles (including inactive existing selection) and Set membership for visible rows; retains selected order, parent replacement and functional state updates. Parent inline option arrays may still invalidate memoization; no global cache or API changes.

No new files or test cases in this narrowly scoped batch; existing 109 tests, 187 non-test sources, 16 test files expected. Existing automated suite does not exercise PostEditor autosave or selector UI directly. Required local/browser regression: new and existing drafts, published working copies, save failure/retry, rapid edits during in-flight saves, slug conflict, all three languages, category details, incomplete rows, common/per-post age and fee modes, related parent/tools/videos, JSON import/export and publish/Save & Exit. Actual request/render gains unmeasured. Do not claim full form-render isolation or autosave race resolution. Preserve original request effects; unrelated validation, modal behavior and API pagination out of scope.

### Remaining frontend stages

| Stage | Scope |
|---|---|
| 12.5.5.2 | Establish ESLint/TypeScript baseline; correct evidenced issues in small batches |
| 12.5.5.3 | Unused dependencies/imports, duplicate utilities, dead code with reference verification |
| 12.5.5.4 | React state, request and render optimization with regression coverage |
| 12.5.5.5 | CSS cascade and SDK integration, visual/mobile regression |
| 12.5.5.6 | Measured bundle and loading performance, asset/lazy-load review |
| 12.5.5.7 | Frontend dependency and browser security, authenticated integration |
| 12.5.5.8 | Full automated/browser verification and documentation closeout |

Stages 1–3 complete in targeted local automated scope; stage 4 A source architecture baseline recorded, B–F automated verification passed, G editor snapshot and selector optimization implemented, verification and measured browser baseline pending; H–J pending; stages 5–8 pending. Broader reachability, visual/browser and production gates retained. Production gates from 12.5.4.4 remain open. Production gates from 12.5.4.4 remain open.

## Recent implementation update

**12.5.4.2 F:** Owner verified BLE001 passes; seven diagnostics remain (two PIE810, two FURB167, one SIM102, one C408, one I001). Corrected all seven targeted findings across five existing Python files: explicit regex flags, equivalent tuple prefix/suffix checks, short-circuit Quick Use conditional, equivalent fixture dictionary, and supplied multiline import correction. No unsafe auto-fixes, new exclusions, schema or API contract changes. Local zero-diagnostic verification and Django runtime tests pending. Inventory unchanged.

**12.5.4.2 E:** Owner confirmed zero RUF012 and unused/import diagnostics, eight remaining. Reviewed both external-service exception boundaries: IndexNow remains best-effort post-commit; contact email retains 503 and unchanged message state on failure. Added line-specific BLE001 annotations with rationale; contact failure now logs exception type only, not payload or credentials. Added mocked failure/retry regression; existing IndexNow mocked failure test retained. Local lint and Django tests pending. No migrations or inventory changes.

**12.5.4.2 D5:** Owner verified D4 admin lint passes, 3 RUF012 and 11 total diagnostics remain, working tree clean. Reviewed PostTransferContract, PostTransferImport and PostTransferExport administrator-only permission lists. Preserved exact policy with three line-specific RUF012 annotations. Executable source unchanged. Final RUF012 audit and Django runtime checks pending. Inventory unchanged.

**12.5.4.2 D4:** Owner verified D3 serializer lint passes, 5 RUF012 and 13 total diagnostics remain, working tree clean. Reviewed two ModelAdmin prepopulated_fields dictionaries (CategoryAdmin and PostAdmin). Preserved exact slug sources with line-specific RUF012 annotations. Source comparison excluding annotations passed. Local lint and Django runtime checks pending. Inventory unchanged.

**12.5.4.2 D3:** Owner verified D2, views RUF012 and unused/import checks pass, 7 RUF012 and 15 total remain. Reviewed two serializer Meta declarations: ImportantLinkSerializer.fields and JobPostFeeSerializer.validators. Preserved exact list values and explicit empty validator override with line-specific RUF012 annotations. Source comparison excluding annotations passed. Runtime and local lint verification pending; inventory unchanged.

**12.5.4.2 D2:** Owner verified D1 model lint passes, 47 RUF012 and 55 total remaining. Reviewed all 40 view declarations: 39 permission/authentication lists retained exactly with line-specific RUF012 annotations, one review status membership set converted to frozenset with identical members. Source comparison confirmed no other executable changes. Existing workflow publication, authentication and permission tests retained; runtime execution pending. No migrations or inventory changes.

**12.5.4.2 D1:** Owner verified C2 import and unused-code rules pass, working tree clean, 94 remaining diagnostics. Reviewed 39 model Meta list declarations (ordering, indexes, constraints); retain Django framework metadata exactly with narrowly scoped RUF012 inline noqa annotations. No global suppression or migration modifications. Model body comparison excluding lint comments passed. Local lint, system checks and migration drift checks pending. Inventory unchanged.

**12.5.4.2 C2:** Owner applied Ruff I001-only safe fixes and verified all 11 remaining import diagnostics resolved, unused-code checks passed, and git diff --check passed. Reproduced the supplied Ruff diff on the remote branch. Remaining baseline 94 diagnostics (86 RUF012, 2 BLE001, 2 PIE810, 2 FURB167, 1 SIM102, 1 C408). No migration or application behavior changes. Django runtime tests pending. Inventory unchanged.

**12.5.4.2 C1:** Owner verified Ruff policy (39 Python files, no migrations, 111 diagnostics; unused-code rules pass). Reordered imports and import-block spacing in eight backend modules; existing imported symbols and application bodies retained. Remaining views, settings and test import blocks scheduled for C2. Local lint and Django tests pending. No file inventory or schema changes.

**12.5.4.2 B:** Owner verified F401/F841/RUF059 pass. Non-migration baseline 111 diagnostics: RUF012 86, I001 17, BLE001 2, PIE810 2, FURB167 2, SIM102 1, C408 1. Added backend/ruff.toml with Python 3.12 (Dockerfile and backend CI agree), explicit baseline and correctness rules, forced historical migration exclusion, no automatic fixes, and first-party import grouping. No blanket RUF012 suppression; configuration execution and remaining cleanup pending. Existing CI not changed while lint debt remains. One configuration file added, no application or database changes.

**12.5.4.2 A follow-up:** Owner's targeted Ruff run found one remaining F841 in the comments analytics branch. Removed only the unused post_ids assignment; existing queries and response unchanged. Duplicate newsletter lookup noticed and retained for later query audit. Targeted rerun pending. Inventory unchanged.

**12.5.4.2 A — Backend unused code:** Owner confirmed frontend regression 87/87, strict TypeScript, lint and build passed. Backend baseline: 117 files, 110 Python files, 71 numbered migrations; Ruff 0.17.6 reported 274 diagnostics including framework declarations. Removed five unused imports, unused helpful-vote bindings (preserved get_or_create and created flag), and unused reaction post-id set. No migration edits. Remaining Ruff configuration, import ordering, mutable declarations and exception review pending. Local backend tests pending.

**Step 12.5.3.7:** Owner confirmed D5 ten targeted tests, zero lint warnings/errors, TypeScript and production build (40/40 static pages). Added npm run verify:frontend to run strict source unused checks, tracked local reference checks, targeted duplicate declarations, all tracked frontend tests including three TS test files, zero-warning ESLint and production build. No application behavior changes. Full runner and browser checks pending; step not marked fully verified.

**D5 — Localization and date review:** Removed the unused Item type import reported by owner ESLint after D4 (all nine targeted tests and build passed). Detail, FAQ and RelatedTools use one raw-text helper in post-display.ts, preserving original selected whitespace and language fallback order. RelatedJobsPage localization remains separate because it accepts truthy whitespace; date formatters remain separate because short versus long month, missing-date labels and locale fallback differ. Added one regression test to test:post-display. Existing routes, UI and CSS unchanged. Local tests/lint/typecheck/build pending.

**Shared post display (D4):** Extracted identical localization engine and original listing/updates helpers into post-display.ts; selected-language and fallback order unchanged, listing raw fallbacks and updates trimmed/empty fallbacks retained. Existing createPostSlug delegates to shared slugify. Saved/updates routing deliberately unchanged (different examination paths, slug fallbacks and unknown-category destinations). Added test:post-display for multilingual fallback parity. D3 local checks passed; D4 local tests/build and browser verification pending. Two files added; no UI/CSS or dependency changes.

**Shared slug generation (D3):** Three equivalent NFKD slug implementations consolidated into src/lib/slugify.ts. Admin re-export retained; public TagsPage and RelatedJobsPage import the shared utility. Existing Unicode letter/number matching, combining-mark handling, case, punctuation and URL construction unchanged. SDK core string utilities inspected; no matching slug helper. Added npm run test:slug for English, multilingual parity and import compatibility. D2 local build/lint/typecheck and formatter tests passed; browser animation verification pending. D3 local tests/build and live URL regression pending.

**Shared AnimatedNumber (D2):** Four source implementations compared byte-for-byte and extracted unchanged into src/components/admin/AnimatedNumber.tsx. Comments, engagement, reports and tags retain existing props and markup; 850 ms cubic easing, replay/reset, non-finite/negative handling and frame cleanup unchanged. Existing shared admin number formatter reused directly. No CSS changes or SDK replacement verified from public UI entrypoint. Local lint/typecheck/build and browser animation checks pending. Existing D1 format tests remain available.

**Shared number formatting (D1):** Consolidated the identical Intl.NumberFormat engine into src/lib/format-number.ts. Admin's existing export is a re-export of the coercing formatter; portal retains finite-only validation. Existing callers, slugify and authentication export unchanged. Added src/lib/format-number.test.mjs and npm run test:format covering compact labels, invalid inputs and admin export compatibility. No dependency/version changes. Local test, lint, typecheck and build pending. Moderation normalization remains separate due to differing Unicode policies.

**Dictionary encapsulation (C2):** Made seven internal dictionary objects private after the owner's TypeScript and textual reference audits. All translation entries, public getters and key types remain unchanged. No UI, CSS or language behavior edits. Existing register classifications and file inventory retained. Local lint/typecheck/build and multilingual browser checks pending. Together with C1, all 17 original internal-only export candidates have been addressed.

**Internal utility encapsulation (C1):** Removed only export modifiers from ten internally used symbols across CategoryGrid, portal-data, hero-scene-config, PortalPostDetail, not-found-recommendations-config, imageProcessing and authenticated-fetch. Owner's TypeScript symbol audit and full src/scripts textual reference check found no external consumers of these symbols. Ledger storage keys and hero preview storage key retained. No function bodies, constants, rendered markup, CSS, imports or other exports changed. Existing status classifications retained; source checks passed, local lint/typecheck/build and targeted functional regression pending. Seven dictionary objects remain for C2.

**Unused utility cleanup:** Removed PORTAL_CATEGORY_ORDER, refreshAuthSession and getPublicCategoryItems after owner’s TypeScript reference audit and Git grep found no consumers. Branch changes since those audits were limited to the unused animation cleanup and reports. Exact source-block removal verified; canonical category order, shared refresh handler and lock, authenticated fetch, public pagination and metadata remain intact. No file inventory or status changes; local lint, typecheck, build and live authentication/SEO checks pending.

**Unused animation cleanup:** Removed Birds, GovernmentBuilding and HillFlowers TSX modules and the latter two exclusive CSS files. Owner's TypeScript graph and Git grep at this snapshot found no active consumers. Removed two commented HillFlowers references in LandscapeTerrain without changing active markup. All assets retained, including three parrot image paths referenced by Birds. No SDK replacement needed for unused decorative components; SDK inventory reviewed read-only. Expected 451 tracked files, 193 JS/TS sources, 104 component sources and 81 CSS files. All eight tests retained. Local lint, typecheck, build, tests and browser verification pending; no production change.

**Foundation compatibility cleanup:** Removed duplicate inactive organized baseline token block (18 custom properties plus color-scheme); active baseline remains before SDK styles in legacy globals. Removed obsolete commented focus rule without changing active CSS; clarified actual CSS mode behavior and documented token ownership. SDK UI 1.1.1 development source eadf099 reviewed read-only: equal-specificity theme selectors make import order significant. Staged dark overrides, reset and typography remain unimported. No active declarations, mode constants, root import order, file inventory or classifications changed. Source equivalence checks passed; installed SDK and browser/build verification pending.

**Inactive legacy stylesheet cleanup:** Removed legacy RelatedJobsPage.css and legacy CategoryGrid.css. Owner's resolved-path static import audit at b85a427 found neither imported; subsequent branch comparison contains only CSS duplicate removals and report edits. RelatedJobsPage.tsx imports SavedPostsPage.css and JobsPage.css; organized/index.css imports the organized CategoryGrid.css. No active replacements, mode flags, component code or staged foundations changed. Two Cleanup Pending / Legacy register rows removed; 456 entries remain. Local full build, import recheck and browser verification pending; no claim of completed organized migration.

**Schemes and Results CSS duplicate-rule cleanup:** Removed two earlier identical hero-visual rules per stylesheet; retained later 900px scaling and 760px hiding, existing filters, focus and theme styles. Expected Results 60 rules/223 declarations, Schemes 65 rules/232 declarations, zero important in each. Exact source comparisons passed. No UI, dependency or inventory changes. Both files remain Cleanup Pending / Legacy; local parser/build/browser verification pending.

**Hero CSS duplicate-rule cleanup:** Removed three earlier identical ticker rules (dark item, dark hover and mobile hiding); retained later matching blocks and all animation/scene styling. Expected 188 rules, 800 declarations, 11 important; exact source checks passed. No component, dependency or inventory changes. Cleanup Pending / Legacy; local parser/build/browser verification pending.

**Post-detail CSS duplicate-rule cleanup:** Removed three earlier identical blocks for mobile main/sidebar positioning, date group layout and dark date values. Retained later identical rules and differing width, margin and revised-date styles. Expected 617 rules, 1959 declarations, 56 important; exact source checks passed. No new UI, dependency or inventory changes. Cleanup Pending / Legacy; local parser/build/browser verification pending.

**Admin CSS duplicate-rule cleanup:** Removed two earlier identical stats/filter rules in admin.css and one earlier reply alignment rule each in comments.css and reports.css. Preserved later responsive overrides, filter padding and reply layout. Exact source checks passed; expected four fewer rule blocks and declarations; important count unchanged. All three files remain Cleanup Pending / Legacy. Local parser/build/browser verification pending.

**PortalShell duplicate-rule cleanup:** Removed 14 earlier identical rules across mobile layout, mobile search and responsive branding. Retained later rules, differing z-index/font-size values and focus styles. Exact source block comparisons passed; owner PostCSS baseline 256 rules/847 declarations, expected 242/814 after removal. No component, dependency or inventory change. PortalShell remains Cleanup Pending / Legacy. Build, PostCSS re-run and browser verification pending.

**Database-backed data synchronization:** Fresh SSR/API reads; lightweight public/admin revision checks; public view counts patched separately; in-place detail, dashboard, top-level analytics and saved-content updates; draft/publication isolation preserved. No new migration, dependency, UI component type or CSS selector. Prepared against `61ff8b15`; tests added but not yet executed. `test_api.py` remains Cleanup Pending / Legacy.

**Local Docker follow-up:** Owner confirmed shared login/logout after switching Auth frontend to cookie mode, Portal administrator access after assigning the admin role, and successful creation of eight categories. Added tab-activation session revalidation in both apps, DEBUG-only Django static routes, production CSRF domain templates and empty-category initialization. Runtime verification of these follow-up changes, production HTTPS and backup/restore remain pending. SDK source unchanged.

**Manual Docker deployment:** Shared PostgreSQL with separate non-superuser roles and databases; Portal/Auth Compose, protected environment templates, persistent storage, manual fast-forward deploy and backup/restore wrapper, and isolated local testing. No automatic deploy, SDK dependency or application-feature change. Syntax checks only; actual builds, migrations, browser auth, TLS and recovery remain pending.

**Back to Top:** Shared public DashboardShell control uses SDK IconButton and ArrowUpIcon, with 75% scroll progress and minimum scroll distance, fade/slide/scale transition, safe-area offsets, reduced-motion handling and localized labels. Scrolls the shell main element and clears the section fragment; excluded from admin. Regression tests added; browser/build execution pending.

**Admit Card and Result:** Additive migration 0060 adds translated metadata, credentials and instructions, exam session/stage and optional result examination date. Admin uses the existing language toggles and SDK fields. Public details use shared exam shortcuts, date tables, linked-post cards and grouped official/download/result links. Published child dates and links are also included in exam and Job parent summaries; ambiguous multiple expected dates are retained. Tests extended; migration, build, Django suite and browser verification pending.

**Structured Examination details:** Additive migration 0059 introduces optional exam stage, application mode, question type, translated metadata and three child models for examination groups, subjects and category fees. Admin uses existing SDK controls and collapsible language groups. Public Exams reuse existing Job cards, shortcuts, dates and links, with independent and linked exam sections. Existing plain text and published content retained. API regression test added; local build, Django migrations/tests and browser verification pending.

**Job examination details:** Published linked exam summaries include mode and structured lifecycle dates. The Job detail renders one existing-style table per linked exam before Important Dates, with an internal View Exam link. Matching legacy job exam dates are hidden from Important Dates without deleting data; unmatched or ambiguous dates remain separately visible within Examination Details. No linked exam retains the existing dates layout. Exams quick shortcut is conditional; Tools shortcut removed, Suggested Tools unchanged. EN/MR/HI labels and existing table styles retained; regression coverage added. Recursive parent publication and full runtime checks remain pending.

**Workflow linking — first step:** Parent-only Admin pickers for Exams → Job, Admit Cards → Exam and Results → Admit Card or Exam. Jobs are roots. New canonical parent selections are validated on the API; existing connections are retained and displayed separately as read-only Admin connection information; public direct reciprocal links include Admit Cards ↔ Results. Existing video/tool selectors retained. No migration required. Parent date replacement, recursive publication synchronization, stage matching, transitive display, and browser/API verification remain pending. Do not mark Exams accepted.

**Exams workflow:** Expanded 10 exam types, optional multilingual metadata, repeatable dates (including tentative/unknown), confirmed status filters, Admin linked-post selectors and reciprocal published links. Public exam details now retain and render the structured API data. Migration 0058 and regression tests added. Dedicated stage entities, subject-wise timetable editor, configurable exam taxonomy, database migration, full build and browser/manual acceptance remain pending. No fabricated public posts. Tools remain owner-confirmed 21/21.

**Document Generator post selector:** Replaced the long native select with category filtering (Jobs, Exams, Schemes, Guides, All), multilingual title search, unique post-ID selection, wrapped scrollable results and 20-result incremental loading. Checklist stays optional and uses public provider data. Existing document processing unchanged. Ten isolated filter cases passed; persistent regression added, browser/build tests pending. Owner confirmed all 21 tools before this refinement. Next review order: Exams, Admit Cards, Results, Schemes, Guides.

**Document Generator:** Implemented mixed PDF/JPEG/PNG local processing and optional public requirement checklist; registered 21st tool. Remove PDF Pages and PDF Page Organizer accepted by owner. Twenty-two mock-worker checks passed; actual browser/WASM/build verification remains open. No public tool post fabricated.

**Rotate PDF preview:** Three direction buttons now include orientation icons and a dedicated Rotate PDF action. A disposable local worker generates a one-page preview of the first selected page after password verification and signed-copy consent. Preview uses the browser's native PDF viewer with an open-in-new-tab fallback, not rasterized thumbnails. The preview excludes interactive annotations and is unencrypted; final download remains separately processed with selected protection settings. Preview object URLs and workers are released when settings change, reset or unmount. Twelve isolated mock-worker assertions and worker syntax/translation checks passed; two persistent pdf-lib regression tests added. Full Node suite, browser viewer, WASM, responsive visual checks and build remain pending. Single-page rotation omits the page range; preview appears only in the completed Result panel. Split PDF and Rotate PDF were owner-confirmed at 18/21; Remove PDF Pages and PDF Page Organizer are subsequently owner-confirmed at 20/21.

**Shared PDF page tools:** Resizer, Merge, Split, Rotate, Remove Pages and Page Organizer now inspect each uploaded PDF for size, page count, encryption and signature status. Filename-based password matching and explicit per-file password verification use local workers; credentials follow file identity during reordering. Single-source page edits preserve original encryption by default (including each PDF inside split ZIPs). Protected-file merge requires explicit consent to an unencrypted combined output, since passwords may differ; new protection can be added with Protect PDF. Signed page edits require unsigned-copy consent; original files stay unchanged. Red PDF file/result icons and consistent metadata shared across nine PDF tools. Input limits remain 2 MiB per page-tool file, 10 merge files, 100 total pages; existing security/compression tools retain 10 MiB. Regression cases added for page-tool credentials, output protection and signatures. Browser/WASM verification remains pending; Resizer and Merge PDF are owner-confirmed, bringing the manual checklist to 16/21 at that stage; current checklist 21/21.

**Unlock PDF refinement:** Confirmed unencrypted PDFs show an already-unlocked success message, hide password/signature and submit controls, and retain reset. No copy is generated and the original signature, if any, is untouched. Encrypted PDF behavior remains unchanged. PDF Compressor marked Done on owner confirmation; six PDF tools plus the planned Document Generator remain in the manual checklist. Browser verification of this refinement is pending.

**PDF Compressor upgrade:** Single-file limit increased from 2 MiB to 10 MiB (100 pages). Upload inspection detects encryption, attempts filename-based password verification and reports signature status when readable. Explicit unsigned-copy consent is required for digitally signed PDFs. Password protection is retained by default using QPDF copy-encryption with the original settings, or removed only on user request. Lossless, recommended, maximum and custom target modes use QPDF stream/image optimization and bounded RGB/grayscale JPEG and Flate image optimization, with progressive downsampling for maximum/custom modes; page dimensions stay unchanged, originals are not overwritten, unsupported image variants are skipped and a smaller candidate is preferred. Actual measured candidate sizes and reduction percentages appear in the compression selector; a missed target shows a warning. The result reports original/output sizes, reduction, encryption and target achievement. English, Marathi and Hindi copy updated. Worker syntax check and 14 isolated mocked assertions passed (seven compression/encryption/target and seven JPEG eligibility checks); persistent Node regression tests added. Full Node suite, browser JPEG encoding, actual QPDF WASM, SDK UI and production build remain unverified here. Manual compressor acceptance subsequently confirmed by the owner; release-wide regression and runtime gates remain open. No dependencies, database schema, public posts or file inventory changes.

**Remaining nine PDF tools:** Registered PDF Compressor (lossless QPDF optimization), PDF Resizer (content fit to paper size), Unlock PDF (existing password required), Protect PDF (AES-256), Merge PDF, Split PDF (individual pages or groups, ZIP for multiple), Rotate PDF, Remove PDF Pages and PDF Page Organizer. Shared PDF workspace, existing SDK form/alert components and multilingual guidance; dedicated same-origin worker with per-operation termination, 2 MiB input/file, 10-file merge and 100-page limits, 40 MiB output limit, no document uploads or database storage. Added pinned pdf-lib 1.17.1 and @neslinesli93/qpdf-wasm 0.3.1 with dependency integrity entries, predev/prebuild asset copy, ignored generated vendor assets. Historical installation used local SDK tarballs (superseded by registry-only npm ci); use npm run dev/build and deploy generated public assets with standalone output. Static worker syntax, page range and ZIP helper tests passed in isolated execution. Node integration tests added but not executed: registry DNS unavailable, packages not installed; QPDF WASM encryption, PDF page operation integration, browser/UI and Django tests remain pending. PDF-to-image conversion was not requested as one of the nine outstanding tools and remains separate. Page editing can invalidate signatures or lose forms/bookmarks; compression may not shrink already optimized PDFs. No migrations or public posts added.

**Expanded browser utilities (partial requested 20-tool scope):** Added Image Compressor, Image Converter, Image Resizer, Passport Photo Sheet Maker, basic solid-color Background Remover, manual-crop/grayscale Document Scanner, single-image A4 Image to PDF and QR Code Generator. All use local browser processing and existing upload/validation/cleanup policies. QR version 4-L supports 78 ASCII or 77 UTF-8 bytes, not unrestricted text. PDF import/rendering, general PDF compression, resize, merge, split, rotate, remove/reorder pages, password protect/unlock and PDF-to-image remain unimplemented because no installed PDF engine is present and npm installation could not be verified. No packages, migrations or production posts added. Ten isolated image/PDF byte-layout checks passed with simulated file/blob/encoders; three QR matrices matched independently generated references. Full TypeScript build, actual canvas integration and Django workflow tests remain pending.

**Shared Passport and Signature Image Editor:** Renamed the five existing passport-photo implementation files into `src/components/tools/images/image-editor/`. Both registered tools use one editor, processing utility, translations and responsive stylesheet; Signature Resizer defaults to 140 × 60 px and 1–20 KB, with adjustable dimensions and range. Single-image selection, 2 MiB upload cap, extension/MIME/header verification, decoded image checks, localized shared SDK validation alerts and temporary object URL cleanup after download/reset/unmount. No image upload endpoint, database image persistence or browser persistent storage introduced. Separate download URL revoked after 30 seconds; browser download completion cannot be observed. Signature generator registration and API workflow tests added; no migration or production post. Isolated processing checks used simulated File/Blob/encoders; full browser, Django and production build verification pending. Inventory remains 407 files.

**Passport Size Photo Maker:** Dedicated image tool under `src/components/tools/images/passport-photo/`. Reuses SDK FileUpload, ImageCropper, Input, Select, Button, Alert and icons; supports browser-only crop/rotation, pixel/physical dimensions, JPEG/PNG density metadata, JPEG/PNG/WebP output and actual-byte range checks. No new dependencies, schema migrations or production posts. Admin uses existing Generator tool type and shared registry; Django validates the new key/type. Five isolated processing test groups passed using the fetched logic with TypeScript annotations removed and simulated Blob/encoder implementations; Node test runner, full browser/SDK integration, Django workflow tests and production build were not run. New files remain Cleanup Pending / Legacy pending runtime verification.

**Structured tool instructions:** Existing admin repeat cards, SDK inputs and translation toggle reused; no admin stylesheet changes. Tool configuration stores multilingual steps, guidelines and a separate optional note without a migration. Existing text remains editable and visible until cleared. Public cards use the light-mode amber and peach palette, automatic numbering and centered 32px SDK information icon. Added API validation and draft/public/revision regression tests; static source checks completed, runtime tests pending.

**Fresh public details:** Individual post fetches bypass the five-minute persistent data cache so a newly loaded page reads the latest published linked tools and other relations; listing cache, metadata request deduplication, publication and active-tool checks remain intact. Local runtime verification pending.

**Linked Tools:** Multi-select admin picker reuses the Videos design; tool relation choice and migration use the existing PostRelation table. Public relations expose active published tools only; saved version reads enrich linked tools for previews and editing without altering stored snapshots. New AgeCalculatorIcon and shared Quick Use dialog support the listing, standalone tool and related tool sections. Page-only tools remain navigable without modal actions. Conditional job shortcut links to Related Tools; odd mobile shortcut counts give Educational Qualification a full-width first row and retain two-column pairs. No additional tool implementations or production posts created. Static checks only; build, Django tests, migration and browser verification pending.

## Reference repositories

| Repository | Version / branch checked | Status |
|---|---|---|
| `shivanya-sdk` | Branch `sdk-v2`, commit `2328d98f78c231958c06d45f5c19b747d467ef8d` (CI pin and last observed head) | Read-only reference |
| `shivanya-auth` | Branch `auth-v2`, last observed head `331f538f581567b8922fc5a6c50ddc37146663dd` (registry-only CI/docs; owner confirmed 32 backend tests) | Read-only reference |

Local SDK package versions in `package.json`: `shivanya-core 1.1.0`, `shivanya-ai 0.1.2`, `shivanya-ui 1.1.1`, `shivanya-shell 1.1.1`, `shivanya-auth 1.0.2`, and `shivanya-i18n 1.0.0`. These are distinct from the checked SDK repository version.

## Latest three implementation commits before this report

| Commit | Changes |
|---|---|
| `5b81156265096a4282780237d42ce63fc9008322` | Shared video URL visibility policy |
| `ab5272e249fbf3723db29a937e844d908cf78cf8` | Final Ruff simplifications |
| `1edf07f0d0991db8f098482c5e1c72851308b8a1` | External failure boundaries and email regression |

**Latest owner evidence:** Portal registry migration commit `0679dd39aab9b6dae3af3b1018988429f5dbe400`: clean npm install (360 packages), both QPDF assets present, ESLint and TypeScript passed, production build and dev server succeeded (admin edit route HTTP 200). Previous crawler revision passed Django check and 5/5 IndexNow tests. Auth registry install/build and 32/32 backend tests passed per owner. All six SDK versions are published; no local SDK build or tarball lock rewriting is necessary. ESLint 9 emitted an install-time deprecation warning, not a lint failure. New CI and Docker configuration need runtime verification; no deployment performed. Ports and dependency versions unchanged.

**Schemes implementation:** Additive multilingual scheme metadata and validated flexible benefit rows, admin editing and public details, related scheme/guide selection and listing filters. Existing scheme data preserved by migration 0061; no production fixture content. Static review only; migration, API tests, build and browser verification pending.

**Age Calculator refactor:** Dedicated UI, result CSS, pure calculation and regression tests under `src/components/tools/calculators/age/`. All three isolated Node test groups passed (eight assertions), with local source copies verified against Git blob hashes. No database changes, full build or browser tests. Inventory reconciled against the prior Git snapshot; four new files remain Cleanup Pending / Legacy until integration audit is complete.

**Favicon correction:** Replace the two identical source ICO files and missing SVG references with one public multi-resolution ICO and ten transparent, versioned PNG files (16–512 px), derived from the original `public/shiv-logo.png`. Preserve the logo artwork and original header logo file; remove isolated artifacts and tighten transparent margins, with brighter small-size purple colors. All PNG dimensions, alpha ranges, and encode/decode pixel round-trips verified; ICO contains six resolutions. Root metadata and PWA manifest point to existing assets. Browser, installed PWA and full production build verification remain pending. New icon assets and manifest retain Cleanup Pending pending runtime verification.

## V1.0.0 release completion roadmap

**Decision:** Target a stable product release named V1.0.0 while retaining the V2 repository/architecture identity. Do not bump package metadata or create a release tag until all blocking gates pass and the owner approves. Jobs, Videos and Tools are feature/design references, not proof that every runtime path is verified. No production content is fabricated. Review progress is distinct from feature acceptance.

### Targeted audit findings and fixes

| Priority | Finding | Status |
|---|---|---|
| P0 | Frontend CI previously linted and built but never ran the existing PDF test suite. | Fixed in workflow; CI outcome pending. |
| P1 | Job badge used browser-local midnight, whereas category filters use India calendar days. Month-only and incomplete revised/range dates could be presented as confirmed deadlines. | Fixed shared deadline helper; 11 isolated assertions passed; persistent regression tests added. |
| P1 | Malformed list responses could be treated as empty lists; overall provider failures did not identify failed categories. | Fixed in portal data provider; runtime/error-path integration pending. |
| P1 | Public data refresh fetches all enabled category lists and walks pagination; detail/admin editor files are large. | Review request volume, caching, code splitting and incremental decomposition before changing behavior. |
| P1 | Existing PDF code uses client-side QPDF/PDF-LIB; encryption and signature handling still need actual WASM and signed-document fixtures. | Manual owner completion for Protect/Unlock retained; runtime gate open. |
| P1 | Required document, photo and signature metadata already exist on posts, admin editor and serializers. | Reuse this data for Document Generator; do not duplicate document lists in code. |
| P2 | Some category pages use inconsistent loading/error/empty states and tag normalization; legacy styles remain. | Review in category batches without altering working designs. |
| P2 | Frontend and backend CI definitions exist; current execution results and full dependency install have not been verified in this audit. | Pending release verification. |

### Category acceptance matrix

| Category | Existing baseline | V1.0.0 acceptance focus |
|---|---|---|
| Jobs | Established reference | Vacancy/post-wise qualifications, age as-on dates, reservation/fees, revised closing date, required documents, important links, linked tools/videos, public revision isolation. |
| Schemes | Listing and detail implemented | Benefits, applicant eligibility, exclusions, application process, genuine application dates, documents and official source; indefinite schemes must not be mislabeled closed. |
| Exams | Expanded source implementation; awaiting runtime and owner review | Migration, create/edit/version/publish, filters, date status, relationships, responsive details, dedicated stage/timetable and configurable taxonomy remain release gates. |
| Admit Cards | Listing and detail implemented | Release, examination date, available-now filtering, candidate login/download, instructions and official links; distinguish date availability from confirmed availability. |
| Results | Listing and detail implemented | Result type/stage, declaration dates, official result/merit list links, cutoff/next steps where provided; link relevant recruitment/exam. |
| Guides | Structured editor and public listing/detail implemented | Step-by-step admin-entered guidance, documents, fees/timelines when known, official sources, FAQs, linked tools/videos, multilingual fallback, no extra search UI. |
| Videos | Established reference | Playable URL validation, thumbnail fallback, provider/embed behavior, Shorts separation, latest/popular ordering, pagination, category relations, no broken public cards. |
| Tools | 21 registered utilities in source | Validate all 21 in real browsers, admin registration, active/public status, page/modal behavior and privacy. |

### 21-tool checklist

Owner-confirmed checklist is not an automated test result. Preserve completion status for the first 11 tools and the two newly confirmed PDF tools; recheck their release-critical paths.

| # | Tool | Manual review status |
|---:|---|---|
| 1 | Age Calculator | Done |
| 2 | Passport Size Photo Maker | Done |
| 3 | Signature Resizer | Done |
| 4 | Image Compressor | Done |
| 5 | Image Converter | Done |
| 6 | Image Resizer | Done |
| 7 | Passport Photo Sheet Maker | Done |
| 8 | Image Background Remover | Done |
| 9 | Document Scanner | Done |
| 10 | Image to PDF | Done |
| 11 | QR Code Generator | Done |
| 12 | Protect PDF | Done |
| 13 | Unlock PDF | Done |
| 14 | PDF Compressor | Done — owner confirmed |
| 15 | PDF Resizer | Done — owner confirmed |
| 16 | Merge PDF | Done — owner confirmed |
| 17 | Split PDF | Done — owner confirmed |
| 18 | Rotate PDF | Done — owner confirmed |
| 19 | Remove PDF Pages | Done — owner confirmed |
| 20 | PDF Page Organizer | Done — owner confirmed |
| 21 | Document Generator | Done — owner confirmed; release tests pending |

Manual progress: 21/21 (100%), none remain. Registry: 21/21 implemented in source. Release validation of all tools remains open.

### Document Generator — implemented scope and verification

- Purpose: prepare application documents from multiple PDFs and JPEG/PNG images, individually or as a combined PDF; optional public-post checklist is sourced from actual required_documents, photo_requirements and signature_requirements. No fabricated requirements or public posts.
- Local workspace: 10 source files, 10 MiB per file, 40 MiB total source/output limit, up to 100 selected pages. Per-file size, count, encryption/signature inspection, exact filename password matching and manual verification, file reorder, page selection/order, omission, rotation, paper presets/custom size and individual-page splitting.
- Separate output supports independent compression (none/lossless/recommended/maximum/custom target), keep/remove/set password and actual per-output size and page count. Combined output uses one compression/protection policy with explicit consent for unencrypted output from protected inputs. AES-256 for new passwords; signed inputs require unsigned-copy consent; original documents remain unchanged. Multiple PDFs can be downloaded individually or together in a ZIP; ZIP itself is not encrypted.
- Registered as document-generator (generator) in shared frontend registry, icon, dispatch and Django serializer, with category workflow regression entry. Admin must create/publish the tool post to expose the route. No migration or dependencies. EN/MR/HI labels. Optional checklist is local to the workspace; no checklist export, image thumbnail editor, group-range splitting or full standalone image-tool suite in this implementation.
- Twenty-two isolated mock-engine assertions and worker syntax passed; three persistent PDF-LIB/credential regression cases added. Actual browser, TypeScript build, PDF-LIB, QPDF WASM, image orientation/quality and Django suite remain pending. Manual acceptance subsequently confirmed by owner; searchable post-selector review and release tests remain open.

### 15 release review stages (execute in order, small batches)

| Stage | Scope | Exit gate |
|---:|---|---|
| 01 | Baseline and build environment | Reconcile register, SDK tarballs, lockfile; frontend/backend CI green. |
| 02 | Shared data/API and routing | Valid/invalid/partial API responses; public-only content; cache/revalidation; 404 vs outage; aliases and links. |
| 03 | Jobs reference | Full admin-to-public workflow, dates, per-post data, translations and responsive layout. |
| 04 | Schemes | Category-specific acceptance matrix passes. |
| 05 | Exams | Category-specific acceptance matrix passes. |
| 06 | Admit Cards | Category-specific acceptance matrix passes. |
| 07 | Results | Category-specific acceptance matrix passes. |
| 08 | Guides | Category-specific acceptance matrix passes. |
| 09 | Videos reference | Provider URL, thumbnails, Shorts, related links and publication tests pass. |
| 10 | Existing Tools | All 20 manually owner-confirmed; full regression/browser checks remain open. |
| 11 | Document Generator | Source implementation complete; verify mixed files, checklist, output and privacy before publication/owner acceptance. |
| 12 | Admin/auth/engagement | Draft, preview, revision, review, publish, archive, permissions, comments, reports, saved posts and moderation. |
| 13 | Shared UX and content quality | EN/MR/HI, light/dark, mobile/tablet/desktop, keyboard, focus, loading/error/empty, 404, link safety, SEO/sitemap and no fake content. |
| 14 | Code/security/deployment | Finish relevant cleanup inventory; lint, typecheck, production build, Django tests, fresh/existing database migrations, dependency audit, backups/rollback, privacy and performance. |
| 15 | Owner acceptance and release | Confirm all blocker fixes, category and tool acceptance, staging smoke test; version metadata/tag only after explicit sign-off. |

Track each stage as Not Started, In Review, Fix Required, Awaiting Runtime Verification or Accepted. No stage is Accepted solely because its code exists. Review at most 10 files per cleanup batch per AGENTS.md; list inspected files, evidence, defects, fixes, tests and outstanding gates. Prioritize release blockers before cosmetic cleanup. Next owner-directed category review: Exams, then Admit Cards, Results, Schemes and Guides; parallel code review only when it does not interrupt the owner checklist.

### Current release blockers and evidence

- Base Git tree plus planned Docker integration reconciled: 439 intended tracked files (commit pending). Prior review notes and counts are historical snapshots; current summary above is authoritative. Targeted SEO/source audit is not a full runtime audit.
- The deadline checks executed in isolated JavaScript extracted from the actual source after removing TypeScript syntax; they are not the persistent Node suite, TypeScript build or browser verification.
- No installed application dependencies, running Django/PostgreSQL or browser environment were available to the agent for end-to-end tests; the owner's local verification above is recorded separately. CI execution has not been confirmed. Verify on a real checkout; no version bump, migration, deployment, fake post or reference repo write made.
- Existing repository cleanup priorities below remain open and must not be lost when release work proceeds.

## Pending priorities

1. Re-run lint/type checks and production build for the new crawler/indexing changes, run PDF/deadline tests and browser regression checks, including real HTML/metadata, video thumbnails, mobile, dark theme and Shorts filtering.
2. Verify the complete Django migration chain against fresh and representative existing databases, including irreversible data operations and rollback expectations.
3. Run `npm ci` against the committed lockfile and verify dependency installation in the supported environment.
4. Complete CSS-to-component selector mapping, responsive checks and theme compatibility for pending Portal/admin/public stylesheets.
5. Add and run regression tests for authenticated cookie refresh/CSRF replay, AdminTags bulk updates and Django admin permissions.
6. Complete English, Marathi and Hindi dictionary parity and terminology review.
7. Finish pending Admin, Ledger, Next.js configuration, Portal component and legacy stylesheet modernization.
8. Inspect remaining public image/font assets for visual suitability, dimensions, licensing and optimization.
9. Keep the read-only Auth/SDK references synchronized with the explicitly approved dependency versions; verify full local cross-service runtime and production configuration.

## Homepage hero cleanup

- Original animated hero is the sole implementation. Experimental Life Engine V2, Three.js V3, living banyan variant and 31 hero WebP assets removed.
- Three.js dependencies were removed by the owner in `a1142df6`; package manifests and lockfile preserved as committed.
- Exact resulting 439 tracked-file paths match the existing inventory. Existing cleanup and organization classifications remain unchanged; no full new review is claimed.
- Production build, TypeScript, lint and browser verification remain pending.

## Reporting rules

- Keep the full tracked-file inventory in `PROJECT_STRUCTURE.md`; recalculate all counts from the live Git tree after each update.
- Keep review-phase batches separate from later implementation/cleanup batches.
- Never claim tests, builds, browser checks, dependency installation or migrations unless actually performed.
- Modify only `adityathute/shivanyams` on `shiv-dev`; reference repositories remain read-only.


**Quick Use analytics:** Shared post tracking, source migration and tool-only history column; integration tests added, execution pending. Existing website analytics unchanged.


**Outbound analytics:** Added allowlisted campaign attribution, external click events and popularity-ranked sidebar links; footer ordering preserved. Regression tests added; runtime pending.


**Outbound UTM:** Explicit public landing allowlist, rendered href attribution, existing click counting retained; unit regression cases added. Browser/build pending.


**Client IP analytics:** Trusted peer configuration, event-level IP storage and browser identity counting. Historical rows preserved; runtime tests pending.


**Admin identity fallback:** Private verified Auth snapshot and admin-only response enrichment; public author names unchanged. Runtime tests pending.


**Useful Links directory:** Shared live Admin links, multilingual route, sidebar View All controls, UTM and click analytics. Runtime pending.


**Post transfer:** Serializer-derived contracts and category templates, draft-only admin import and saved working-copy export. Runtime tests pending.

## Targeted release performance — Step 1

Baseline source `020453bb`, Portal manifest 1.0.2, 470 Git tree blobs matched the existing register exactly. Owner development-mode warm HTML: home 460 ms / 699347 bytes; jobs 525 ms / 621424 bytes; schemes 425 ms / 616115 bytes; tools 530 ms / 639093 bytes; admin 449 ms / 592831 bytes. Jobs API averaged 169 ms; revision API 50 ms. Browser rendering and production timings not measured.

Candidate: request-only proxy marker skips public catalogue SSR on ordinary admin routes; previews retain the existing public provider behavior. SSR snapshots are anonymous, bounded to the existing 20-per-category limit, keyed by a fresh content revision and retained for at most 15 seconds per server process. Failures are not cached. View counts are overlaid from the current revision response; the browser reuses only complete revision-matched snapshots, otherwise full pagination remains. Public navigation, write invalidation and 30-second polling remain; duplicate focus/visibility events are coalesced and ordinary admin polling is disabled. Exact duplicate search index chunks are removed without dropping unique searchable fields. No API, database, authentication, SEO metadata, dependency or CSS changes. One new pending/organized proxy source; existing classifications unchanged. Candidate totals 471 / 81 Clean / 338 Pending / 52 Not Reviewed; 100 Organized / 371 Legacy. Local lint, TypeScript, build, regression and browser/network verification pending. Production rollout not performed.

## Workflow listing date badges

Source 8f28e806f2f29be88db93a681427ef8cb1d10bbb; reuse existing Jobs date palette for confirmed examination deadlines, admit-card download ranges/release dates and result dates in shared updates and category listings. One new pending/organized native date component; 472 tracked paths. Regression tests added; local build, lint and browser verification pending. No backend or schema changes.

## Admin visitor identity grouping

Account/browser event grouping, original snapshots preserved; IP informational only. One pending/organized helper and one pending/legacy migration. 474 tracked files. Migration and runtime tests pending.

## Dedicated admin statistics

18 metrics moved to /admin/statistics; real period aggregates and current status snapshots; existing drill-downs remain all-time. Four new files (three organized, one legacy shared dashboard). Runtime checks pending.


**v1.0.5 Linux image permission hotfix:** VPS candidate v1.0.4 built but Django checks failed because five Python files were mode 0600 and root-owned. Normalize copied source permissions and assert non-root readability, directory traversal and source write protection during image build; retain writable staticfiles. No schema or dependency changes. Linux rebuild and runtime verification pending; production activation not performed.

### Phase 1C — initial catalogue correctness follow-up

- Fixed strict TypeScript/ESLint regression in `src/lib/seo.ts`: removing detail-only fields now uses `delete` on an explicitly copied mapped item rather than unused destructured bindings.
- User measured a stable standalone production baseline of 512.1 KB decoded HTML / 382.2 KB inline Flight after Phase 1B, versus earlier 628.4 KB / 498.5 KB (earlier runtime comparability not guaranteed).
- Per-route catalogue loading is **not implemented** in this change: shared homepage, sidebar, category, search and refresh dependencies require further regression-safe redesign. Local automated verification and runtime checks remain pending for this commit.

### Phase 1C — detail-route initial catalogue boundary

- On eight known public category detail route patterns (`/jobs/[slug]`, `/schemes/[slug]`, `/exams/[slug]`, `/admit-cards/[slug]`, `/results/[slug]`, `/guides/[slug]`, `/videos/[slug]`, `/tools/[slug]`), the proxy marks the initial shared public catalogue as unnecessary for SSR serialization. Detail pages continue to fetch their own post independently.
- Home, listings, search and other public routes retain their prior SSR catalogue; client-side provider refresh remains enabled on all public routes. No authentication/authorization logic changed.
- Caveat: detail-route shared sidebar content may populate after hydration and API refresh; browser, SEO, API and production runtime checks are pending. No measured post-change payload claim. Full category-specific API loading remains pending.

### Phase 1D — SSR route boundary regression guard

- Added tracked automated regression covering eight detail-route variants (including trailing slash), listing/home/search/update routes, admin exclusions and preview behavior.
- Explicitly asserts that detail pages skip initial SSR catalogue serialization **without** disabling client-side public-data refresh.
- This is a route-policy regression safeguard, not yet a category-specific API-loading migration. Frontend test/build and browser runtime verification pending.

### Phase 1E — Payload regression budget tooling (first slice)

- Extended the existing read-only HTML payload audit with optional `--max-html-kb` and `--max-flight-kb` limits, failing on exceeded budgets. Existing diagnostics and removed-image checks remain unchanged.
- Local baseline (user-measured, 2026-12-09): homepage 512.1 KB HTML / 382.2 KB Flight; published job detail 244.1 KB HTML / 111.3 KB Flight, both HTTP 200.
- Suggested local guardrails: homepage 520/390 KB; job detail 250/120 KB. These are regression budgets, not performance targets or proof of reduction.
- **Not implemented yet:** category-specific SSR/API loading and browser hydration fixes. Build/test execution pending on local workstation.

### Phase 1F — Homepage Flight catalogue field diagnostic

- Added opt-in `--field-breakdown` to the existing read-only HTML payload audit to count selected serialized catalogue field-name occurrences inside inline Flight scripts. This is diagnostic only; counts are not byte attribution and are not a reliable measure of optimization savings.
- Inspected root layout, SSR snapshot mapping and client catalogue provider. Shared catalogue fields serve homepage, search, category and sidebar consumers; no unverified field removals were made.
- Run `node scripts/audit-html-payload.mjs http://127.0.0.1:3000/ --field-breakdown --max-html-kb=520 --max-flight-kb=390` after a fresh production build. Automated and browser checks pending.

### Phase 1G — Flight string-value diagnostic

- Extended opt-in `--field-breakdown` to estimate escaped byte sizes of selected quoted string values in the inline Flight stream, alongside existing field-name counts. Nested objects and arrays are deliberately excluded. This is a diagnostic estimate, not a total byte breakdown.
- Homepage 512.1 KB HTML / 382.2 KB Flight remains the measured baseline; no application payload optimization or UI change in this commit. Run frontend verification and the audit locally before selecting a field to optimize.

### Phase 1H — Trim null optional category detail keys from SSR catalogue

- In `loadPublicPortalSnapshot`, omit null/undefined optional category-detail properties after mapping each published list item. Preserve every populated detail object, translations, search index, dates, links, category and sidebar metadata. Detail pages continue to load their own full API records.
- This is a conservative real serialization change, not a category-specific fetch redesign. Payload savings depend on the number of null detail properties; previous homepage baseline: 512.1 KB decoded HTML and 382.2 KB inline Flight.
- Local verification pending: `npm run verify:frontend`, homepage payload audit, homepage/category/search/sidebar browser smoke checks in EN/MR/HI.

### Phase 1I — Compact populated SSR category-detail objects

- Recursively omit only null/undefined **object properties** inside populated category-detail objects in the initial public SSR catalogue. Preserve arrays (including positions), empty strings, zero, false, all non-null data, translations and search fields. Full post detail API responses are unchanged.
- This is an incremental SSR serialization optimization; it does not yet replace the shared catalogue with separate listing endpoints. Baseline after 1H: 504.7 KB HTML / 374.8 KB Flight. Actual reduction depends on nullable values in published records.
- Local tests and browser smoke checks pending: `npm run verify:frontend`, payload audit, EN/MR/HI homepage/category/search/sidebar and post-detail routes.

### Phase 1J — Remove full tool instructions from SSR listing catalogue

- Inspected homepage `HomePage.tsx`, `ToolsPage.tsx`, `PortalPostDetail.tsx` and `portal-content.ts`: homepage badges use `tool_key`; tool listings/quick utility selection consume tool metadata. Preserve `tool_key`, `is_interactive` and `configuration`, and remove only `instructions_en`, `instructions_mr`, `instructions_hi` from SSR listing copies.
- Full tool post detail pages use their dedicated detail API response; client catalogue refresh remains unchanged. No job or other populated detail objects were removed because listing/filter dependencies have not been fully audited.
- Baseline after 1I: 503.0 KB HTML / 373.1 KB Flight. Savings are content-dependent; run `npm run verify:frontend` and the payload audit locally, plus tool quick-utility and EN/MR/HI post detail smoke checks.

### Phase 1K — Optional nested Flight span diagnostics

- Added `--nested-breakdown` to `scripts/audit-html-payload.mjs`, reporting approximate escaped script span sizes for populated category details and important links, plus object counts, largest span and incomplete scans. This is read-only and does not change public page data.
- Results are **diagnostic**, not decoded JSON sizes or additive byte attribution. Script escaping and Flight framing may affect counts. Compare with `--field-breakdown` before deciding whether any populated fields can safely be omitted.
- Last measured baseline (Phase 1J): 501.5 KB HTML / 371.6 KB Flight. Local run pending: `node scripts/audit-html-payload.mjs http://127.0.0.1:3000/ --field-breakdown --nested-breakdown --max-html-kb=520 --max-flight-kb=390`.

### Phase 1L — Compact job details in initial SSR catalogue

- In `src/lib/seo.ts`, remove nested `job_details.posts` (vacancy/education/fee rows) and duplicate `job_details.important_links` **only** from the initial server-side listing snapshot. Keep job summary fields and top-level `important_links` for listing/search consumers. Full job details continue to come from dedicated detail requests.
- Phase 1K baseline: 501.5 KB HTML / 371.6 KB Flight. Nested `job_details` measured 30.6 KB, with a 26.2 KB largest object; these are approximate encoded spans, not guaranteed savings.
- Pending local verification: frontend checks, homepage payload budget audit, Jobs filters, multilingual search, and full job-detail pages including vacancy/education/fee tables. Avoid treating a successful push as passing browser regressions.

### Phase 1L follow-up — TypeScript required property fix

- Corrected SSR compact `JobDetails` to retain `important_links: []` because the shared `JobDetails` interface requires the property. Top-level `item.important_links` remains unchanged, and full job-detail API data remains unaffected.
- Reported local `npm run verify:frontend` failure TS2741 at `src/lib/seo.ts:387`; local rerun and fresh standalone rebuild required after pulling this fix.

### Phase 1M — Coalesce rapid client resume refreshes

- Reviewed `PortalDataProvider` revision-based loading, cache restoration, shared refresh coordinator and the 30-second visible-tab polling interval. Existing coordinator already deduplicates overlapping requests; avoid replacing it.
- Increased the focus/visibility resume-event deduplication window from 1 to 5 seconds to prevent rapid tab/window switching from issuing redundant revision checks. Explicit publication invalidations and periodic polling are unchanged.
- This reduces potential revision API traffic only; no homepage SSR payload reduction is expected. Local `npm run verify:frontend` and browser checks for tab switching, publication updates and public routes remain pending.

### Phase 1N — Public route runtime smoke audit

- Added read-only `scripts/audit-public-routes.mjs`: requests homepage, all eight public category listing routes and search; checks HTTP 200 and complete HTML document, reports approximate response sizes, and exits nonzero on failures. Does not require browser dependencies or alter application behavior.
- Local run: `node scripts/audit-public-routes.mjs http://127.0.0.1:3000`, alongside the existing `npm run verify:frontend` and `scripts/audit-html-payload.mjs` checks.
- Browser-only acceptance still pending: test widths 320px, 375px, 768px, desktop; EN/MR/HI language switching; category filters and search; published job details including vacancy/education/fee tables; loading/empty states; focus/visibility refresh and touch targets. Automated HTTP checks do **not** claim responsive or hydration coverage.
- Baseline after Phase 1L: 476.7 KB HTML / 346.8 KB Flight. Phase 1M intentionally did not alter initial HTML.

### Phase 1O — Consolidated performance release gate

- Added `scripts/verify-performance-release.mjs` and `npm run verify:performance-release`. Runs existing public-route smoke audit (10 routes) and homepage payload budget audit (520 KB decoded HTML, 390 KB inline Flight) against an explicit origin; `--with-frontend` additionally runs tracked frontend tests and production build. Read-only: no deployment or application behavior changes.
- Run: `npm run verify:performance-release -- http://127.0.0.1:3000` or `npm run verify:performance-release -- http://127.0.0.1:3000 --with-frontend`. The server must already be running, and frontend build may require restart to test fresh artifacts.
- Latest user-reported verified baseline: 476.7 KB HTML, 346.8 KB Flight; 10/10 public route HTTP checks and frontend automated regression passed. New consolidated runner execution is pending.
- **Not production sign-off:** Browser hydration and responsive widths (320/375/768/desktop), touch targets, EN/MR/HI, search/filter interaction, post-detail API tables, admin authentication/IP access, SEO and deployment runtime still require separate verification. Do not deploy based solely on this script.

### Phase 1O follow-up — ESLint correction

- Removed an unused `resolve` import in `scripts/verify-performance-release.mjs` after the extended local release check reported a zero-warning ESLint failure. No runtime application changes.
- User-confirmed basic consolidated audit: 10/10 routes passed; 476.7 KB HTML and 346.8 KB Flight within budgets. Extended frontend verification must be rerun after this fix.

### v1.0.7 preparation — All public HTML size audit

- Added read-only `scripts/audit-all-html-sizes.mjs` and `npm run audit:all-html`. Discovers public routes through sitemap indexes, sitemap URLs and category listing links; measures decoded HTML, inline Flight and other HTML, HTTP status, and optional Content-Length transfer estimate. Exports sorted `reports/all-html-sizes.csv`.
- Usage: `node scripts/audit-all-html-sizes.mjs http://127.0.0.1:3000` (optional second argument max pages, default 2000). Run against an already running standalone server; do not rebuild concurrently. Discovery is not a guarantee of all client-only or unlinked routes.
- No local runtime execution performed by connector; user must run and inspect CSV before v1.0.7 release.

### All HTML size audit follow-up — Static App Router coverage

- Added tracked `src/app/**/page.tsx` static-route discovery to the HTML size audit, including About, Contact, legal, Saved, Updates, Tags and other public pages. Dynamic segments still require actual sitemap or listing URLs; private admin and ledger routes are excluded. No application behavior changes.
- The earlier 49-URL audit was incomplete for static pages; rerun `npm run audit:all-html -- http://127.0.0.1:3000` after pulling to obtain the expanded list. Audit execution pending on user's machine.

### HTML audit root-route and compression correction

- Fixed static App Router discovery: `src/app/page.tsx` maps to `/` rather than bogus `/page.tsx` (which previously produced a false HTTP 404).
- Added `estimatedTransferKB` (gzip/Brotli recompression estimate) when HTTP Content-Length is absent; `transferKB` retains actual Content-Length if provided. Estimates are explicitly not measured network transfer bytes.
- Investigation: `src/app/layout.tsx` passes `getPublicPortalData()` into shared `PortalLayout` for normal public requests. The repeated ~345 KB Flight payload may be linked to this shared data, but its precise attribution and any safe optimization require further profiling. No runtime data-flow changes made.
- Run locally: `npm run audit:all-html -- http://127.0.0.1:3000`; connector cannot execute the user's local server.

### v1.0.7 favicon and local standalone diagnostics

- Confirmed versioned PNG favicon assets and ICO fallback exist in `public/`; root metadata and manifest reference them. Docker runtime already copies `public/` and `.next/static`.
- Added `npm run prepare:standalone` to copy `public/` and `.next/static` into a built `.next/standalone` tree, preventing missing icons when running standalone locally. Run only after build with server stopped.
- Added `npm run verify:favicons -- http://127.0.0.1:3000` to check source and standalone asset presence, HTTP responses, PNG/ICO signatures, rendered icon links and manifest icon references. Existing ICO retained for browser fallback; unused duplicate identity cannot be safely inferred from filenames alone.
- Browser tab verification and local execution pending; clear browser favicon cache if HTTP assets pass but old icon persists.

### v1.0.7 favicon selection correction

- Root metadata now declares exactly one versioned 32x32 PNG browser-tab icon and one versioned Apple touch icon. Previous multiple PNG and ICO metadata candidates were removed to avoid conflicting tab-icon choices; physical `public/favicon.ico` remains for legacy browsers and direct requests, and manifest PWA icons are unchanged.
- Favicon verifier now checks icon-link count and exact v3 URL across home, about, jobs and tools. Verify with a freshly built dev/standalone server; stale production builds and Chrome favicon caches may retain old links.
- Browser UI observation remains unverified via connector. No assets deleted or renamed because the original ICO is a legitimate compatibility fallback.

### Favicon verifier regex correction

- Corrected double-escaped `\\b` in the JavaScript regular expressions used to inspect rendered `<link>` elements. The previous verifier incorrectly reported zero icon links even when icons were present. This correction changes the test only; browser-tab behavior still needs fresh verification.

### Responsive category hero / tag layout

- Fixed examination tags escaping their intended two-row area; all category popular-tag strips now share two compact rows, ellipsize long chips, and hide overflow rather than stretching the hero. Existing per-category frequency sorting (descending post tag occurrence, alphabetic tie-break) remains in place.
- On tablet/desktop, the category hero illustration now shrinks within a bounded flex column while text uses the remaining width; at <=760px the existing hide-illustration policy is preserved.
- Click-count ranking is **not** implemented: current category data only exposes tag occurrences, not trustworthy per-tag click counts. Adding a real ranking requires backend event aggregation and privacy/rate-limit design.
- Browser responsive testing and local build pending; check jobs, schemes, exams, admit cards, results, guides, videos and tools at 320/375/768/1024/1440px.

### Development preload warning cleanup

- Removed unconditional Hind-Regular and Hind-Bold TTF preload links from the root layout. English is the default language, so Chrome reported unused font preloads; fonts remain available for Marathi/Hindi via CSS on demand.
- React DevTools and HMR messages are expected in development. Chrome extension async listener errors and forced-reflow warnings require browser profiling/extension isolation, not speculative source changes. Next.js development CSS preload warnings must be checked in a production build before changing CSS loading.

### Desktop navigation reverse-scroll synchronization

- `DashboardShell` has independent `.shivanya-shell-main` and `.shivanya-shell-nav` scroll containers. Previously scrolling the main page upward left the desktop navigation parked at its bottom.
- Added a passive main-scroll listener in `PortalLayout` to move the desktop navigation by the same scroll delta in either direction, and reset it to the top when the main page reaches the top. Mobile drawer scroll remains independent; listener is cleaned up on unmount.
- No changes to read-only SDK. Browser, TypeScript and responsive runtime verification pending on local checkout.

### Right-hand content sidebar upward-scroll correction

- Screenshot shows the right-side category cards beside Latest Updates, not the global left navigation. The earlier shell navigation synchronization therefore did not address this issue.
- Homepage `HomePage` observer now returns the right column to its top alignment when main content scrolls upward; downward scrolling retains existing bottom tracking. Post details `PortalPostDetail` resets the right-column top inset to 16px on upward scroll while preserving its downward range.
- Runtime scroll and responsive checks pending; no SDK changes.

### Bidirectional two-column scroll correction

- Home: removed asymmetric native sticky treatment of the left updates column; both columns now use bounded offsets, advancing only as far as needed to keep their respective top/bottom visible. Reversing direction does not jump a column immediately to its top.
- Post detail: removed the upward-scroll snap-to-16px override. The right sidebar inset now advances by actual scroll delta and clamps to its natural top and bottom bounds.
- Preserves mobile single-column layout and SDK shell. Runtime visual validation and type checks pending.

### Two-column scroll jitter reduction

- Homepage desktop column offsets now use `translate3d` instead of relative `top`, avoiding layout shifts on every scroll update. Removed pagination bounding-rectangle reads from the scroll hot path and skip identical offset writes.
- Post detail ResizeObserver and layout class MutationObserver now coalesce recalculation into one animation frame; cleanup cancels pending callbacks. Existing bounded bidirectional sticky behavior retained.
- No SDK changes. Live browser, typecheck and production build validation remain pending.

### Scroll route-transition stabilization and organized CSS migration

- Post detail sticky positioning migrated from legacy `PortalPostDetail.css` to organized `PostColumnScroll.css`; obsolete legacy sticky/base declarations removed.
- Post scroll positioning initializes at the visible top inset and resets per category/slug in a layout effect, avoiding a negative initial sidebar offset during navigation.
- Homepage column heights cached between ResizeObserver invalidations, removing repeated column geometry reads on scroll; dead native-sticky CSS removed.
- Browser, build and runtime regression checks not executed in connector-only environment.

### Homepage transform feedback-loop correction

- Desktop home column travel is now bounded by the difference between the two intrinsic column heights, not `layout.scrollHeight`, which can grow as translated children move.
- Cached geometry uses `offsetHeight` on resize/content changes only; avoids feeding transformed scroll overflow back into scroll positioning.
- Preserves direction-aware top/bottom stopping behavior; browser verification pending.

### Homepage native-sticky and post refresh placeholder stabilization

- Replaced home column transforms with bounded direction-aware native sticky insets, avoiding translated overflow, layout-height feedback, and repeated viewport bounding-rectangle reads.
- Keep post-detail sidebar skeleton mounted while a direct-route detail fetch is pending and initial SSR post is absent, preventing a blank right column before data arrives.
- Browser and production build verification remain pending.

### Post detail refresh sidebar stabilization

- Keep right-sidebar skeleton in normal document flow until post content is ready, rather than applying a sticky offset during initial hydration.
- Ignore browser scroll-restoration events when computing negative right-sidebar sticky inset; only respond after wheel, touch or keyboard scroll interaction.
- Existing post data fetching and sidebar content remain unchanged. Runtime/browser validation pending.

### Post refresh sidebar async catalogue placeholders

- Post sidebar now renders an explicit skeleton while the public catalogue is loading and no category sections are ready, even when SSR already provided the post body.
- Keep main post sticky inset at 16px rather than the large negative value derived from its full height.
- Full browser verification pending; this is a scoped fix for blank loading intervals, not a claim that the API latency has disappeared.

### Admin Important Dates category filtering

- PostEditor now suggests relevant date types for Jobs, Exams, Admit Cards, Results, Schemes and Guides; other categories retain the full list.
- Show all date types checkbox reveals every existing option. Previously saved out-of-category date types remain selectable and are not deleted or migrated.
- New date rows start with the category's first suggested date type; all seven date formats and API payloads remain unchanged. Browser/build verification pending.

### Jobs listing exclusive deadline badges

- Jobs listing now renders exactly one deadline badge by priority: Applications Closed, Last Day Today, Date Extended, Closing Soon, Last Date. Marathi/Hindi translations included.
- Existing India-calendar deadline status and revised-with-time cutoff are reused. Other workflow categories remain unchanged; date is still shown above badge on mobile.
- Regression cases added for badge priority, revised deadline, localization and missing confirmed dates. Local test/build execution pending.

### Examination listing deadline badge alignment

- Exams now display the application_end date only, with one prioritized localized badge: Applications Closed, Last Day Today, Date Extended, Closing Soon, Last Date.
- Existing confirmed-date extraction, revised-with-time cutoff and missing-date suppression remain intact. Admit Card and Result behavior unchanged.
- Shared WorkflowListingDateBadge styling stacks date above badge for exam listing on homepage and /exams. Regression cases added; browser/build verification pending.

## v1.0.10 release candidate

See RELEASE_V1_0_10.md for owner-reported verification and outstanding deployment gates. Version metadata updated only; production unchanged.
