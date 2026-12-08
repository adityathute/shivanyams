<!--
File Location: shivanyams/PROJECT_REPORTS.md
Reference Repositories:
  shivanya-sdk v1.0.0 (branch sdk-v2)
  shivanya-auth v1.0.0 (branch auth-v2)

Repository Commit: 96f7817db543bb024683f4a308f689218ef75689
Both repositories are read-only references.
Cleanup Status: Clean
Cleanup Info: Verified Python cleanup and initial service inventory. UI/SDK/custom components/CSS selectors: 0.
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
| package.json version | `1.0.2` |
| Framework | Next.js `16.4.6` |
| React | `19.2.8` |
| Last audited branch snapshot | `6936193e7d9ecf45d7cc519355ca7d5f65f98b1c` plus S projection changes |

Product/repository identity is SHIVANYAMS V2. The npm package metadata records release `1.0.2` and supplies the sidebar version at build time; V2 remains the product/repository identity.

## Current repository metrics

| Metric | Count |
|---|---:|
| Total tracked files | 461 |
| Clean | 83 |
| Cleanup Pending | 321 |
| Not Reviewed | 57 |
| Reviewed files | 404 |
| Review completion | 87.6% |
| Organized | 90 |
| Legacy | 371 |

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

## Step 12.5.4.3 — Initial utility and service inventory

Eleven core Portal modules inspected at the audited commit. Counts are lexical declarations at module scope and four-space indentation, not a complete AST/call graph.

| Module | Top-level functions | Classes | Four-space def declarations |
|---|---:|---:|---:|
| admin | 0 | 50 | 14 |
| authentication | 1 | 5 | 4 |
| comment_moderation | 8 | 0 | 0 |
| indexnow | 3 | 0 | 0 |
| models | 0 | 50 | 45 |
| permissions | 0 | 2 | 2 |
| serializers | 1 | 37 | 54 |
| views | 10 | 38 | 74 |
| client_ip | 2 | 0 | 0 |
| admin_identity | 2 | 1 | 4 |
| post_transfer | 11 | 3 | 3 |
| Total | 38 | 186 | 200 |

Follow-up candidates: shared workflow relation/category rules; public visibility predicates; video HTTP URL pattern; compare import and moderation normalization; reuse existing analytics/IP utilities; preserve private admin identity separation from public comment profiles. Ancestor propagation and direct-neighbour serialization differ in responsibilities. Next: exact duplicate body and call-site audit before extracting shared code. No executable changes or new tests in this inventory-only task. Existing cleanup and structure classifications retained. Prior implementation notes below are historical, not current verification status.

### B — Duplicate utility detection

Compared 238 module-level and four-space function declarations across the same 11 core modules using a lexical body comparison (trimmed indentation, blank lines and standalone comments; not AST equivalence). Five matching-body groups contain 28 declarations: admin permission methods returning False (12); model string representations returning name_en (3), title_en (2), post.title_en (8), or multilingual name fallback (3). No matching nontrivial standalone utility bodies were found by this scan. Retain the simple model methods and explicit security policy overrides; any admin base-class consolidation requires separate review of readonly fields and inherited behavior.

Manual call-site comparison identified three occurrences of the same video HTTP URL regex (public_posts_for_kind, PublicContentRevision.get, public_post_path); preserve PostgreSQL iregex versus Python re.match semantics. Workflow relation-type tuple and category graph are repeated in views and serializers; share constants before considering traversal extraction. Import normalization uses casefolded word extraction, whereas moderation uses NFKC, zero-width removal and evasion-specific transformations; do not merge. Comment profile and private admin identity lookup differ in accepted types, fallback and storage policy; do not merge blindly. Existing client-IP helper is already shared. Next C: review validation and normalization boundaries and implement only proven equivalent reuse, with regression coverage. No executable edits or new runtime tests for this detection-only step.

### C — Shared validation and normalization

Extracted the identical video HTTP URL pattern into public_content.py, used by public listing, revision and IndexNow path checks. Retained PostgreSQL iregex and Python case-insensitive match, no acceptance-rule changes. Extended existing API regression with empty, malformed, uppercase and embed-only URL cases and assertions for revision and IndexNow parity. Import/moderation normalization and public/private identity policies remain separate. Owner verified prior documentation commit clean. Local Ruff and PostgreSQL regression pending. Added one reviewed Cleanup Pending/Legacy module; no migrations, dependencies or UI changes.

### D — Shared workflow and publication services

Owner verified C Ruff and clean Git. Extracted the three existing publication functions unchanged into workflow.py; centralized the category graph, ranks and relationship types for views and serializers. Kept ancestor propagation, direct-neighbour traversal and write validation distinct, with existing transaction and notification boundaries unchanged. Added policy regression for all four category edges, five relation types and increasing rank. Existing integration tests retained. Owner verified commit 4a594bbc: Ruff zero errors, Django system and migration checks passed, 135/135 tests in 9.439 seconds on isolated PostgreSQL 16, latest API image healthy, temporary test resources removed and Git clean. Live browser integration pending. One new Cleanup Pending/Legacy module; no migrations or dependency/UI changes.

### E — Shared query and visibility optimization

Shared the existing publication-state predicate across public listing, revision and workflow ancestor queries, preserving each caller's category policy. Shared the database video URL predicate; IndexNow retains Python regex semantics. Removed one repeated identical newsletter email lookup in admin comments analytics. Added publication-state and inactive-category policy regression; existing video and workflow tests retained. No broad eager-loading changes without measured query evidence. Owner verified commit 78a9b367: Ruff zero errors, 136/136 Django tests in 9.498 seconds on isolated PostgreSQL 16, system and migration checks passed, candidate API activated, all five services healthy, temporary test resources removed and Git clean. Inventory unchanged (461 files).

### F — Targeted query loading and profiling regression

Static serializer audit found seven missing reverse one-to-one detail joins and missing photo/signature, job education and examination group/subject/fee prefetches. Added eager loading to public and admin read querysets; admin write queryset unchanged. Admin read FAQ/question prefetch uses unfiltered managers to preserve existing serializer filtering. Added zero-extra-query assertion for nested examination serialization and empty detail/requirement access after loading. Owner verified commit 72c79cdd: Ruff zero errors, 137/137 tests in 14.962 seconds (including zero-extra-query nested metadata regression), isolated PostgreSQL 16, system and migration checks passed, candidate API activated, all five services healthy, temporary resources removed and Git clean. Suite time increased from 9.498 seconds; cause not established. Full endpoint query counts and browser integration pending; no measured speedup claimed. Relation traversal and comment recursion remain separate profiling candidates. No migration, dependency, UI or inventory changes.

### G — Remove redundant read queries and batch FAQ counts

Read serializers always use filtered outgoing-relation querysets, bypassing the unfiltered prefetch; removed that prefetch only on public/admin reads, retained on admin writes. Annotated prefetched questions with helpful vote counts, with explicit fallback for other serializer callers and no visibility/order changes. Added zero-extra-query FAQ regression with 0/1/2 votes and unannotated response parity. Retained cross-category detail joins because serializer exposes every detail type and existing inconsistent data must not silently disappear. Owner verified commit 5238db95: Ruff zero errors, 138/138 tests in 14.835 seconds on isolated PostgreSQL 16, system and migration checks passed, candidate API activated, five services healthy, temporary resources removed and Git clean. Actual endpoint timing remains pending. No schema, dependency, UI or inventory changes.

### H — Recruitment ancestor query optimization

Replaced the two-stage relation-ID and public-parent lookup with a single distinct parent queryset per eligible traversal node. Both stored directions, allowed relation types, rank/category rules, active publication state, active category and visited deduplication retained. Existing related-post serialization and publication transactions unchanged. Added three-query chain regression with reciprocal links, draft/inactive and unrelated relation exclusions. Owner verified commit 502bf4d2: Ruff zero errors, 139/139 tests in 14.857 seconds on isolated PostgreSQL 16, three-query ancestor assertion passed, system and migration checks passed, candidate API activated, all five services healthy, temporary resources removed and Git clean. Endpoint timing pending. No schema, dependency, UI or inventory changes.

### I — Related-post descendant metadata batching

Deduplicated public examination descendants before batching ordered dates, active ordered links and category-specific detail objects. Summary serialization uses loaded rows with exact fallback queries for other callers. Existing graph traversal, publication rules, translation, date and link fallbacks and update sorting retained. Added three-result fixture with three batch queries, zero subsequent summary queries, inactive-link exclusion and direct serialization parity. Owner verified commit 87e1106c: Ruff zero errors after import correction, 140/140 tests in 15.109 seconds on isolated PostgreSQL 16, metadata and parity assertions passed, system and migration checks passed, API activated, all five services healthy, temporary resources removed and Git clean. Full endpoint profiling remains pending. No schema, dependency, UI or inventory changes.

### J — Public comment thread query optimization

Load approved public replies breadth-first by depth and annotate distinct reaction/report counts and authenticated viewer reaction/report counts. Preserve existing recursive response, approved-only reply visibility, ordering and all-report counts including dismissed reports. Write and admin paths retain original serializer fallbacks. Added four-query three-level fixture with zero subsequent serialization queries and recursive response parity, including multiple reactions/reports and hidden replies. Owner verified commit c81bd45a: Ruff zero errors, 141/141 tests in 15.277 seconds on isolated PostgreSQL 16, four-query thread load and zero-query serialization parity passed, system and migration checks passed, API activated, all five services healthy, temporary resources removed and Git clean. Join cost and full endpoint profiling remain unmeasured. No schema, dependency, UI or inventory changes.

### K — Admin comment report and profile batching

Load report rows for the selected 250 comments in one ordered query and derive non-dismissed counts from those rows. Resolve reporter snapshots across the selected comments using three shared queries and reuse the same resolver for optional post reports. Preserve all report statuses, response fields, ordering, snapshot priority, filters, identity enrichment and permissions. Existing recursive admin comment serializer retained to limit scope. Added report-row parity and profile query-count fixture. Owner verified commit f42d4877: Ruff zero errors, 142/142 tests in 15.384 seconds on isolated PostgreSQL 16, report and profile assertions passed, system and migration checks passed, API activated, five services healthy, temporary resources removed and Git clean. Full endpoint profiling remains pending. No schema, dependency, UI or inventory changes.

### L — Admin recursive comment serialization batching

Select the same filtered and capped moderation IDs before loading annotated rows, avoiding report-filter joins affecting aggregate counts. Reuse the shared thread loader with canonical instances and expand each parent once, including overlapping selected replies. Preserve selected hidden/pending rows, approved-only nested replies, selected ordering, viewer counts and top-level non-dismissed report-count override. Added three-query overlapping moderation fixture and zero-query serialization parity test. Owner verified commit 529f07f7: Ruff zero errors, 143/143 tests in 15.187 seconds on isolated PostgreSQL 16, overlapping moderation and zero-query serialization assertions passed, system and migration checks passed, API activated, five services healthy, temporary resources removed and Git clean. No schema, dependency, UI or inventory changes.

### M — Repeatable API endpoint profiling

Added isolated synthetic recruitment chain and comment scaling benchmark to the existing workflow test suite. Profiles 22 public/admin endpoint scenarios with one warmup and three measured requests each; prints SQL count range, median in-process latency, median summed SQL time, maximum individual SQL time and rendered response bytes. Uses existing Django test database and forced admin identity, no production data or dependencies. No timing thresholds or performance gains claimed; SQL duration precision depends on Django backend logging, network/auth overhead excluded. Owner verified 3821bb25: Ruff zero errors, 144/144 tests in 21.872 seconds, dedicated profiling test passed in 6.476 seconds, all 22 scenarios completed, system and migration checks passed, API activated, five services healthy, temporary resources removed and Git clean. Dedicated run public recruitment list/detail medians (ms): jobs 39.74/38.02, exams 39.56/37.41, admit cards 43.58/41.66, results 26.40/25.12. Admin medians: jobs 140.24/113.62, exams 145.46/118.87, admit cards 157.39/130.70, results 159.99/117.96; slowest SQL 92–131 ms. Comment queries stable at 5/9/11 for public/admin/reported from 3 to 15 roots. No schema, UI or inventory changes.

### N — Admin distinct-viewer aggregate and plan diagnostics

Static inspection identified an outer distinct viewer aggregate grouping the wide post and related detail selection. Replaced it with a correlated per-post grouped count and zero fallback, preserving distinct nonempty authenticated view-event IDs. Added regression for duplicate/anonymous events and no-event posts. Existing benchmark prints PostgreSQL JIT setting and actual EXPLAIN ANALYZE BUFFERS plans for optimized and reconstructed former aggregate on the same exam detail fixture. No global JIT or database setting change. Owner verified bea8fbb7: Ruff zero errors, 145/145 tests in 13.601 seconds, dedicated 22-scenario run 3.127 seconds. Admin median latency per list/detail (ms): jobs 24.83/24.05, exams 28.56/27.47, admit cards 41.81/41.96, results 29.83/28.07. Query counts and payload sizes unchanged; maximum individual SQL 5 ms versus 131 ms. Reconstructed legacy and optimized exam PK plans both sub-millisecond execution (0.268/0.243 ms), JIT on but no compilation shown; exact earlier overhead remains unproven. System/migration checks passed, API activated, all five services healthy, temporary resources removed, Git clean. Run `python manage.py test apps.portal.tests.test_category_workflows.RemainingCategoryWorkflowTests.test_endpoint_performance_profile --verbosity 2` on isolated test database only. No migration, dependency, UI or inventory changes.

### O — Recruitment relationship adjacency reuse

Combine incoming and outgoing workflow edges into one ordered query and retain outgoing-first reciprocal precedence, category-pair rules and public visibility. Cache immutable adjacency tuples by post ID and visibility mode in serializer context; return independent list copies for descendant expansion. Added one-query/zero-repeat regression with draft exclusion and reciprocal ordering, plus two five-post shared-parent listing profiles (24 scenarios total). Owner verified 3b0f2bec: Ruff zero errors, 146/146 tests in 14.908 seconds, 24-scenario dedicated profile 3.982 seconds, five healthy services, system/migration checks passed, temporary resources removed, Git clean. Public list/detail query counts jobs 22/21, exams 22/21, admit cards 21/20, results 16/15; admin 13/12, 15/14, 22/21, 16/15 respectively. Five-admit listing public 41 queries/77.93 ms/22608 bytes, admin 46 queries/106.16 ms/22647 bytes. Remaining metadata and per-distinct-node costs are not eliminated. No schema, dependency, UI or inventory changes.

### P — Multi-post outgoing relationship and examination summary reuse

Batch exact existing outgoing relationship filters and ordering across the serialized list (one query for missing root IDs), retain single-object fallback, and reuse public examination summaries in serializer context after publication visibility checks. Preserve public/admin predicates and nested payloads. Added shared-exam three-post fixture with one-query outgoing preload, response parity in both modes and reduced repeated serialization queries. Existing 24 profiling scenarios retained for direct comparison. Owner verified 27c98db7: Ruff zero errors, 147/147 tests in 14.964 seconds, dedicated 24-scenario profile 4.133 seconds. Five-admit listing public 25 queries/63.18 ms/22608 bytes, admin 30 queries/84.77 ms/22647 bytes, 16 queries saved each with identical dedicated payload sizes. Single-post query counts unchanged; some timings increased. System/migration checks passed, API running, five services healthy, temporary test network already absent, Git clean. No schema, dependency, UI or inventory changes.

### Q — Batch listing-root recruitment adjacency

Load incoming/outgoing workflow edges for listed recruitment root IDs in one ordered query per visibility mode, group by endpoint and preserve outgoing-first precedence, category pairs, deduplication and public visibility. Single-node fallback uses the same loader; nested nodes outside the batch still load on demand. Added six-node public/admin parity regression with reciprocal links and unpublished child, one-query preload and zero cached lookup queries. Added 15-admit listing scenarios (26 total); actual returned row counts depend on existing pagination. Owner verified 2c19755b: Ruff zero errors, 148/148 tests in 17.299 seconds, dedicated 26-scenario profile 5.914 seconds. Five-admit public 21 queries/42.21 ms, admin 26 queries/67.41 ms; 15-admit public 21 queries/94.74 ms/102037 bytes, admin 36 queries/160.86 ms/103466 bytes. Single-post counts and five-post payload sizes unchanged. Five services healthy; running container image shown by ID after rebuild, so activation of the newly built image is not independently confirmed. No schema, dependency, UI or inventory changes.

### R — Batch public descendant adjacency inside examination summaries

Load missing public admit-card child adjacency together before exam summary expansion and examination reverse-related-post expansion. Preserve separate admin/public cache keys, public visibility, ordering and existing metadata serialization. Added three-admit regression with two published results and one draft result, admin cache priming, exact seven-query summary budget and zero-query repeat. Existing 26 profiles retained. Owner verified 6936193e: Ruff zero errors, 149/149 tests in 16.469 seconds, dedicated 26-scenario profile 5.682 seconds; five services healthy after recreation. Five-admit public 21 queries/42.95 ms, admin 22 queries/50.03 ms; 15-admit public 21 queries/100.73 ms/102037 bytes, admin 22 queries/145.15 ms/103466 bytes. Query counts now constant across these fixtures; larger listing SQL and response size remain costly. Exact running/latest image equality not supplied. No schema, dependency, UI or inventory changes.

### S — Narrow relationship SQL projection

Restrict outgoing and bidirectional adjacency related-post SELECTs to the fields consumed by existing related serializers and visibility rules; retain category, video and tool joins for response compatibility and keep root post queries unchanged. Add long-body fixture verifying deferred bodies, one-query loading and zero-query related job serialization parity. Existing 26 profiles retained. Owner verified 9de675ac: Ruff zero errors, 150/150 tests in 15.701 seconds, dedicated 26-scenario profile 4.624 seconds; five containers healthy after API recreation. Public 15-admit listing 21 queries/60.09 ms/10 ms SQL, admin 22 queries/68.30 ms/12 ms SQL; previous R 100.73/145.15 ms and 44/79 ms SQL respectively. Dedicated payload sizes unchanged (102037/103466 bytes). Local synthetic results, not production measurements. Exact image ID equality and live migration-check output not supplied. No schema, dependency, UI or inventory changes.

### T — Remaining category performance coverage

Add isolated benchmark test for Schemes, Guides, Videos and Tools public/admin list/detail endpoints (16 additional scenarios, 42 total with original profile). Reuse validated category fixtures and explicit playable video metadata, verify fixture presence and category detail payload, and compare repeated responses while recording query counts, median latency, SQL time and bytes. Keep original benchmark unchanged for direct comparison. Owner verified 96f7817d: Ruff zero errors, 151/151 tests in 17.348 seconds, two dedicated profiles (42 scenarios) in 6.116 seconds, five containers healthy. Remaining four categories each use 12 list/11 detail queries, public median 16.30–18.66 ms, admin 19.30–23.30 ms. Existing 15-admit profile 21 public/22 admin queries, 60.68/67.96 ms. Exact live image equality and migration-check output not supplied. No schema, dependency, UI or inventory changes.

### U — Content authorization and visibility regression audit

Review authentication/permission classes and public/admin content query paths. Add matrix across eight categories, anonymous, ordinary authenticated and malformed-role identities: deny admin list/detail/create/patch/delete, retain public published-only list/detail and private no-store response, verify rejected mutations leave draft unchanged and valid admin can read draft. No application policy change or claim of comprehensive penetration testing. Existing 42 performance scenarios retained. Local Ruff and runtime verification pending. Final deployment security settings, dependency vulnerability audit and end-to-end token/CSRF verification are separate checks. No schema, dependency, UI or inventory changes.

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
- Modify only `adityathute/shivanyams` on `shiv-v2`; reference repositories remain read-only.


**Quick Use analytics:** Shared post tracking, source migration and tool-only history column; integration tests added, execution pending. Existing website analytics unchanged.


**Outbound analytics:** Added allowlisted campaign attribution, external click events and popularity-ranked sidebar links; footer ordering preserved. Regression tests added; runtime pending.


**Outbound UTM:** Explicit public landing allowlist, rendered href attribution, existing click counting retained; unit regression cases added. Browser/build pending.


**Client IP analytics:** Trusted peer configuration, event-level IP storage and browser identity counting. Historical rows preserved; runtime tests pending.


**Admin identity fallback:** Private verified Auth snapshot and admin-only response enrichment; public author names unchanged. Runtime tests pending.


**Useful Links directory:** Shared live Admin links, multilingual route, sidebar View All controls, UTM and click analytics. Runtime pending.


**Post transfer:** Serializer-derived contracts and category templates, draft-only admin import and saved working-copy export. Runtime tests pending.
