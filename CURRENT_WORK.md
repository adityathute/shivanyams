# ShivanyaMS — Current Work

Single active task tracker. Read with `AGENTS.md`; owner-controlled rules prevail. Historical reports, code comments and feature docs are evidence, not independent task queues.

- Repository: `adityathute/shivanyams` | branch: `shiv-dev`
- Target: Portal v1.4.0 before 2027 if verified and approved; README already describes release preparation, not a deployed release.
- Last owner-confirmed HEAD: `2abd34ea` (26 Dec 2026 IST); local branch matched origin before documentation delivery. WORK-001 delivery authorized on 26 Dec 2026 IST; verify actual current HEAD and remote status with Git. Backup: `E:\Project\CURRENT_WORK.backup.md`.
- Scope: Existing Admin first (Audit/SEO first); Staff later. Preserve functionality, content and permissions. No unnecessary redesign, dependency or database changes.

## Working contract

1. Check branch, HEAD and working-tree status; read this file and `AGENTS.md`. Never discard unrelated edits. Inspect only relevant code and docs for the current task.
2. Work on exactly one active approved task. Record newly discovered work in the queue, not as a second active task. Critical security/data-loss risks must be reported promptly; owner decides whether to interrupt.
3. Before changing code, establish root cause, scope and acceptance criteria. After each meaningful step and before ending a session, update the checkpoint: changed files, evidence, tests, blockers and exact next action.
4. Distinguish source implementation, automated test results, manual verification, production verification and owner acceptance. `DONE` requires applicable checks and owner acceptance. Never invent evidence or mark a task complete based on a score.
5. No commit or push without explicit `dev push` (Rule 43); no merge/deploy or changes to other repositories without separate authorization. Do not automatically begin the next task, even when the current task is done.
6. Resume from the newest available local tracker; a remote copy may be older than uncommitted work. If local work is unavailable, disclose that limitation and request the current checkpoint rather than guessing.

## Active task — none (WORK-001 completed; await owner selection)

**Establish reliable project task tracking and AI handoff** | **DONE — documentation and fresh-session handoff verified; owner accepted scoped historical reconciliation. No next task activated.**

Acceptance checklist:
- [x] Inspect current instruction layout and locate contradictions (Rule 43 versus AI-only Git delivery wording).
- [x] Create tracker; owner placed it at repository root and backed it up.
- [x] Verify local/remote branch alignment using owner terminal output; record unmerged search branch.
- [x] Prepare concise AI-only tracker pointer and Git authorization correction, preserving owner rules.
- [x] Reconcile known historical work into grouped tasks using inspected sources; identify stale snapshots and evidence gaps without assigning false completion.
- [x] Apply the documentation changes locally and inspect the actual Git diff. Confirm all owner rules including Rule 58 remain intact.
- [x] Verify local inventory reconciliation output and map known historical evidence (DOC-002). Preserve old records; unresolved source-specific claims are retained in relevant queued tasks or DOC-003 for later review. This is not an exhaustive historical or runtime audit.
- [x] Fresh-session handoff: owner supplied the successful read-only test with both actual instruction files; agent identified WORK-001, recorded branch/checkpoint, blockers and next action, distinguished historical evidence, and did not start ADMIN-001.
- [x] Owner accepts WORK-001, including the explicit retention of unresolved historical verification under relevant task IDs and DOC-003. Commit/push requires separate explicit `dev push`; the owner selects the next task separately.

### Current checkpoint

- Owner-confirmed local `shiv-dev` at `2abd34ea7c447ad7a93dfb11becd606192476dca`, matching origin. First patch applied; backup `E:\Project\WORK-001-backup-20261226-224731-055140`. Owner supplied the actual AGENTS.md diff (9 additions, 2 deletions), successful preservation check of owner rules including Rule 58, clean `git diff --check`, and full tracker text matching prepared file. No application code changed.
- Owner `git ls-files` count and inspected GitHub tree both confirm 1005 tracked paths (1274 entries including directories). Old register: 689 paths; 685 retained, 320 newly registered, 4 retired. Inventory script conservatively invalidates 187 retained classifications where paths changed; no new code-cleanup verification. Current counts: Clean 66, Cleanup Pending 300, Not Reviewed 639, Organized 75, Legacy 930. The owner-authorized delivery includes CURRENT_WORK.md: 1006 intended tracked paths, Clean 66, Cleanup Pending 300, Not Reviewed 640, Organized 75, Legacy 931. Earlier counts are the pre-addition snapshot.
- Documentation changes: AGENTS.md, CURRENT_WORK.md, PROJECT_STRUCTURE.md, PROJECT_REPORTS.md. Owner terminal confirms inventory script applied; backup `E:\Project\WORK-001-inventory-backup-20261226-225402-051334`. `git diff --check` passed; only the four expected documentation files changed (three tracked files: 1056 insertions, 703 deletions before this checkpoint update). Historical notes preserved; application tests not run.
- Fresh-session evidence: owner supplied `Pasted text(20261226-173039).txt`, including the new AI's successful read-only test using AGENTS(1).md and CURRENT_WORK(2).md. It correctly identified the active task, checkpoint, historical boundaries, Rule 43 and remaining blockers. It did not independently access the Windows working tree. The earlier attachment-missing test was partial; the later two-file test passed. No repetition needed unless instructions materially change.
- Owner acceptance: explicit local `--accept` action confirms scoped historical reconciliation, WORK-001 completion, and retention of remaining evidence in existing queued tasks or DOC-003. No claim of exhaustive historical/runtime verification. Owner subsequently gave explicit `dev push` authorization for these four documentation files only. Delivery success must be confirmed by Git; no merge or deployment authorized.
- **Next exact action:** Verify the authorized documentation delivery using `git status`, `git log -1` and remote `shiv-dev` HEAD. Once confirmed, await the owner's separate next-task selection. No active task; do not start ADMIN-001 automatically.
- Last updated: 26 Dec 2026 IST.

## Queued work — do not start automatically

| ID | Task / status | Acceptance evidence |
|---|---|---|
| ADMIN-001 | Audit and SEO synchronization — QUEUED | Fix actual existing table/modal/report/export refresh, including SEO-only and bulk changes; regression tests; consistent revision/scope. |
| ADMIN-002 | Pre-publication and under-review audit — QUEUED | Same revision-bound report for Admin and Staff submission; duplicate comparison before publish, timestamps, no full catalogue audit per edit. Admin first. |
| ADMIN-003 | Audit freshness and VPS performance — QUEUED | Distinguish document, incremental comparison and last full audit; reuse valid evidence; stale/failed states; benchmark bounded load and concurrency on 1-vCPU VPS. |
| ADMIN-004 | Manual verification tracking — QUEUED | Record actual checks, reviewer/evidence and revision; reopen only invalidated checks. Do not retroactively certify unrecorded manual work. |
| ADMIN-005 | Existing JSON/ZIP AI handoff — QUEUED | Extend existing export/AI instructions and schema packaging; import diff, validation and conflicts; recalculate scores server-side; keep permissions and browser ZIP batching. |
| ADMIN-006 | Audit accuracy and official source registry — QUEUED | Review false positives (dates, recurring walk-ins), distinguish non-scoring findings; authority evidence, practical guidance, source registry; no fabricated facts. |
| ADMIN-007 | Complete existing Admin — QUEUED | Verify all existing Admin workflows: post lifecycle, versions/conflicts, bulk, import/export, tags, permissions, analytics/statistics, notifications, contact, moderation, filters, responsive UI and error states; no unrelated new CMS. |
| STAFF-001 | Staff parity and role/access review — QUEUED | Only after Admin acceptance; review existing scoped permissions, submissions, revisions, approvals, audit/export, staff UI and statistics; test direct API access and private-data isolation. |
| PERF-001 | Search optimization branch — QUEUED, NOT MERGED | Owner confirms `codex/search-results-payload-optimization` tip `0ff7dee9`, 0 behind/4 ahead of `origin/shiv-dev`: `53bb0155`, `abc18e03`, `cb983ff5`, `0ff7dee9`; 3 files, +55/-2. Review projection, API parity, query/payload measurements, relevant tests; no merge without permission. Testing unverified. |
| PERF-002 | Public/runtime performance and usability — QUEUED | Recheck payload budgets, API caching/dedupe, DB and request concurrency, 499/504/timeouts, route/SSR and desktop/mobile regressions, tools and video playback; prioritize actual release blockers, not broad refactors. |
| SEC-001 | Portal and Auth security — QUEUED; exact current failures unknown | Obtain failing logs, inspect dependencies/images/CI, resolve actual findings, verify auth/CSRF/permissions, production TLS/cookies/secrets and scans; separate Auth/SDK authorization. Escalate critical findings. |
| ADS-001 | Content and search readiness — QUEUED | Fresh saved audit, unresolved genuine content findings, official links, EN/MR/HI facts, original practical value, asset/copyright/rendering, GSC/noindex/sitemap/canonical/video status and public policies. No Google approval prediction. |
| RELEASE-001 | v1.4.0 release — QUEUED | Full regression/build/security, representative migrations, backup/restore, env/storage and resource checks; owner-approved SDK → Auth → Portal → DevOps where applicable; live smoke tests. |
| ADS-002 | AdSense review — QUEUED | After release and final live readiness verification, owner submits review. No approval/income guarantee. |
| DOC-002 | Historical report and inventory reconciliation — DONE (scoped documentation only) | Local path reconciliation and diff verified; known historical claims mapped. Owner accepted scoped closure; residual source-specific review retained in DOC-003 and existing tasks. No application cleanup in WORK-001. |
| DOC-003 | Residual historical evidence review — QUEUED, proposed for later owner prioritization | Preserve uninspected historical docs and unresolved claims; when authorized, compare to current code/CI/runtime evidence, assign to existing IDs or record new IDs. Do not assume every historical unchecked item is a current defect. |
| FUTURE-001 | Notification automation and wider cleanup — DEFERRED, proposed | Existing feature evidence retained below. Owner must decide whether any unresolved item is release-critical; do not activate collection/paid AI/scheduler or start broad modernization automatically. |
| FUTURE-002 | MCP public adapter / multilingual rollout — DEFERRED | MCP v1.0.0 has six read-only public tools. Keep private project tasks outside public MCP. Separate approval for upgrade; defer multilingual indexing/hreflang activation per owner plan. |

## Historical reconciliation (evidence, not extra tasks)

| Source / observation | Disposition and next evidence |
|---|---|
| AGENTS.md | Owner rules remain authoritative; Rule 45 already requires one task, Rule 43 explicit dev push. AI-only wording corrected and owner terminal diff verified. Do not rewrite owner rules. |
| PROJECT_REPORTS.md (1,116 lines) | Contains older checkpoints, metrics and release roadmaps. Preserve history; v1.0.0/v1.0.10 launch sequence is historical, not current release instruction. Current verification belongs to the task IDs above. Do not infer every old pending item is still a defect. |
| PROJECT_STRUCTURE.md | Old inventory 689 rows; local and remote confirm 1005 tracked paths, 685 retained, 320 new, 4 retired. Current inventory reconciliation applied and local diff verified. Previous classifications retained as evidence, not fresh code audits. DOC-002 scoped reconciliation accepted; residual verification remains queued. |
| README.md | Current description says v1.4.0 release preparation; old SDK versions and CI reports are dated evidence, not current package/runtime truth. Verify manifest/lock and approved dependencies under RELEASE-001; do not change versions here. |
| docs/content-quality-v1.2.1-checklist.md phases 1–2 | V5–V8 code and older test evidence exist. Manual candidate review, pre-import warnings, saved report refresh, verification, translations/practical value and rendered-body checks map to ADMIN-001–006 and ADS-001; not proven complete. v1.2.1 is superseded as release target. |
| Same checklist phase 3; SEO/video/GSC docs | V7 asset inventory and provider timestamp support are historical implementation evidence. Recheck official PDFs/links, copyright/alt/storage, real provider timestamps, the 3 named video URLs plus fourth recorded video, consent/playback, GSC validation, indexing and live rendering in ADS-001/PERF-002/RELEASE-001. No invented timestamps. |
| Same checklist phases 4–5 | Saved vs current evidence, export scope, Staff permissions and bounded audit map to ADMIN-001–005/STAFF-001; deployment/backup/load checks map to RELEASE-001. |
| Historical content progress (owner reports) | 636 published baseline reported 26 Dec, not a live count. Earlier repeated/structured corrections and practical guidance pass were reported; practical recheck remains. 50/50 official-source review published, 16 tags reviewed (11 corrected, 5 unchanged), 14 similar titles reviewed; scholarship #723/724/725 final disposition unconfirmed. Ten scoring findings remain current content review context, not proof of ten defects. #373 no-change import preview requires date/schema/audit comparison, not re-import; #371 recurring walk-in no verified final closing date, do not invent. 76 issuing-authority observations deferred to ADMIN-006. ADS-001 to reconcile latest actual export. |
| Current Admin source inspection | PostManagementTable audit fetch depends on IDs only; SEO modal refresh lacks direct parent callback; admin_content_audit saved row freshness not checked; individual document excludes cross-post comparison; manual evidence static; full audit table emphasizes SEO. ExportReports already has current/stale/not_checked and existing AI instructions, combined reports, browser worker; reuse them. ADMIN-001–005. |
| Historical Admin/Staff/versioning/statistics docs | Existing architecture is reference, not proof of runtime acceptance. Recheck three-way merge/conflicts, preview/approval locks, scoped roles and direct APIs, analytics/counters/reconciliation, GA4 crawler/human and internal traffic distinctions, mobile/desktop and existing UI. ADMIN-007/STAFF-001; no automatic expansion. |
| PROJECT_REPORTS historical frontend stages and pending priorities | Preserve evidence of previously passed tests; remaining CSS/SDK, dictionary parity, request/rendering, bundle/asset, browser/security and modernization claims require current validation. Targeted defects to ADMIN-007/PERF-002/SEC-001; broad cleanup to FUTURE-001, subject to owner scope. |
| Historical security and deployment gates | Prior local scans/test results are snapshots, not current status. FAQ vote CSRF exception, broader input/HTML/privacy, Auth integration, real TLS/HSTS, backups/migrations, container/dependency audit and resource checks map to SEC-001/RELEASE-001. No assumption all remain unfixed. |
| docs/content-automation-readiness.md and notification reports | Historical source discovery, PDF processing, AI pilot and retention implemented in stages; exact remaining CI, source coverage, parser isolation, disk/RAM/CPU and scheduler activation require verification if approved. FUTURE-001; no paid AI calls or automatic publication. |
| Production launch/tool docs | 21/21 tools historically owner-confirmed, not fresh automated results. Preserve confirmation; verify representative/current release-critical tools, category pages, SSR, mobile, privacy and live smoke tests in PERF-002/RELEASE-001. |
| Article image storage and prior operational notes | Owner-reported local/prod write checks and production mount exist; do not redo blindly. Reconfirm backup/restore, live image access, relevant env changes and release compatibility in RELEASE-001. |
| Unmerged search branch | PERF-001 exact branch evidence recorded above. Do not assume tested, merge, delete or cherry-pick during WORK-001. |
| Other historical docs and unrecorded local changes | Not exhaustively source-to-runtime reconciled. Known evidence mapped; uninspected historical docs and unresolved source-specific claims are retained in DOC-003 and existing task IDs. Owner accepted the scoped handoff; residual verification remains queued; no silent deletion. |

## Status and release policy

`QUEUED` = not started; `IN PROGRESS` = active; `IMPLEMENTED` = verification pending; `IN REVIEW` = awaiting evidence/owner acceptance; `BLOCKED` = exact blocker; `DONE` = verified and accepted; `DEFERRED` = explicitly postponed (proposed deferrals need owner confirmation).

Only one implementation task active. After release, freeze routine code changes until revenue, except critical security, outages, data loss and compliance fixes. Prioritize original verified helpful articles and useful YouTube videos; no copying, fake news, invented facts or artificial traffic. Internal SEO/audit scores never certify Google approval.

## Owner-approved follow-up — bulk action hover (28 Dec 2026)

- Approved by explicit dev push after live design demo. Six existing Admin Post Management bulk buttons receive semantic icon/border colors and a subtle hover/focus background; disabled states, selection threshold, labels, permissions and layout unchanged. Staff dashboard has no equivalent six-button toolbar; no new Staff actions added.
- Files: `src/app/admin/AdminDashboard.tsx`, `src/styles/legacy/app/admin/admin.css`. Source reviewed against remote parent `091b1d7d91e1b4ba22e419f1867bb2090854da93`; Windows local working tree unavailable. Build/browser tests not run in connector environment. Next: owner pulls shiv-dev and verifies light/dark, hover, keyboard focus, disabled and mobile states. Pending verification; no deployment authorized.

## Owner-approved audit modal and new-post score follow-up (28 Dec 2026)

- Approved separate SEO/content audit dialogs, blurred backdrop, individual JSON and browser print-to-PDF reports, explicit catalogue recheck, and new-post score visibility. Source inspection confirmed the score endpoint only returned saved catalogue entries; new posts were absent. Existing catalogue comparison is retained, with document-only provisional scores for missing visible published rows and clear scope labels; the existing admin-only bounded full audit replaces provisional scores. No automatic catalogue scan, schema changes or Staff permission expansion.
- Changed existing audit components, shared styles/export helper, score/detail endpoints and regression test. Existing SEO correction flow preserved. Local Windows tree, automated tests and browser verification unavailable in connector environment; pending owner pull and tests. Targeted indexed comparison and persistent per-post catalogue refresh remain unimplemented; explicit recheck runs existing full bounded audit. No production deployment authorized.

## Owner-approved Command Center typography (28 Dec 2026)

- Standardized internal supporting text to 12px across Command Center cards, live header labels, Traffic Intelligence, Action Center and Revenue Overview. Main counters, clock and major section headings retain their sizes. Scoped CSS only; no data or functionality changes. Local browser/build verification pending; remote parent 0a92ac9745fab029be6d91908af041bb454a30cb.

## Owner-approved individual audit visual refinement (28 Dec 2026)

- Both individual dialogs: white light-theme cards, dark-theme surfaces preserved, 12px content layout spacing, icon-labelled footer actions in one row on mobile. Removed PDF/Print from footer; Recheck retains existing catalogue confirmation where authorized, Edit Post retains existing permission/URL availability, Download JSON retained. SEO pending changes still expose the existing save action instead of Edit Post. No backend changes. Browser and build checks pending.

## Owner-approved individual audit layout refinement (28 Dec 2026)

- Scoped CSS refinement: responsive metric cards fill remaining row width, Editorial and SEO findings share a row with Tags full-width below, and individual report uses neutral wrapper / white cards / tinted nested surfaces (theme-aware dark mode). Preserved 12px layout gaps, footer and report data. Local browser/build verification pending; no backend or deployment changes.

## Individual audit refresh animation (28 Dec 2026)

- Both audit footer recheck buttons reuse existing Admin RefreshGlyph and its centered 850ms rotation, including initial loading and manual recheck. Reduced-motion behavior inherited. Also corrected an undefined edit icon expression found in the SEO pending-save footer. Browser/build verification pending.

## Individual audit contrast and spacing correction (28 Dec 2026)

- Owner screenshots showed insufficient visual separation between white cards and near-white backgrounds. Strengthened neutral canvas, explicit white card and tinted nested surfaces with scoped priority over legacy background declarations; dark mode retains distinct surfaces. Removed stacked paragraph margins in SEO cards, gave related rules separate inset cards, preserved 12px section rhythm and increased metric minimum width for longer values. No functionality changes. Browser/computed-style and local build checks pending.

## Individual audit gap correction (28 Dec 2026)

- Removed leftover 12px workspace-tab margin that doubled the body gap to 24px. Fixed report wrapper selector specificity and set its canvas/evidence wrappers to the same tinted modal body background, so metric/finding gutters do not show white. Rounded Other content and technical improvements, normalized header/body padding and section gaps, and retained mobile footer behavior. Scoped CSS only; browser/computed-style verification pending.

## Portal focus outline correction (28 Dec 2026)

- Source confirmed generic Admin native focus rules also targeted inner audit search input, creating an extra rectangular outline/border inside the existing outer focus ring. Excluded composite search inputs and added shared Portal focus styling, preserving visible outer keyboard focus, SDK controls and forced-colors accessibility. No blanket removal of keyboard focus. Local browser/build verification pending; SDK repository unchanged.

## SDK audit confirmation (28 Dec 2026)

- Replaced the browser confirmation for catalogue recheck with existing shivanya-ui ConfirmDialog rendered inside the native audit dialog (top-layer containment). Cancel/Escape dismiss confirmation; confirm starts existing authorized recheck. No SDK changes. Browser/build verification pending.

## Owner-approved editor content quality summary (28 Dec 2026)

- Added actual backend audit score ring, distinct editorial finding count, priority colors, checked timestamp, document-only scope, stale status, and responsive summary cards to post editor. Reuses RefreshGlyph, preserves lazy saved report and correction links; does not assume saved report availability for a post ID. Scoped light/dark CSS and 12px layout rhythm. No backend or SDK changes. Browser/build verification pending.

## Editor audit placement (28 Dec 2026)

- Owner requested Content Quality Audit between Post Settings and Search Engine Optimization. Moved the existing component into that position in the shared editor form; removed its former standalone bottom margin to use form spacing. No audit logic, permissions or save changes. Local browser/build verification pending.

## Editor audit background match (28 Dec 2026)

- Light-theme editor Content Quality Audit summary and metric surfaces now match the existing SEO score background (#f8fafc) and border (#dce4ee). Dark theme, modal surfaces, layout and logic unchanged. Browser verification pending.

## Editor and audit tags design (28 Dec 2026)

- Related Tags remains under SEO Focus Keyword. Added tag count, first-tag focus label, theme-aware card/chips, wrapping and larger remove controls; preserved existing order and input/save logic. Audit Tags spans full width, shows count and links to correction navigation when authorized. Browser/build verification pending; no backend or SDK changes.

## Individual editor export reports (28 Dec 2026)

- Existing admin single-post export now attaches freshly calculated exported-document SEO (EN, plus MR/HI for guides) and content audit alongside existing saved catalogue evidence and AdSense readiness. Staff own submission export adds fresh document reports without reading other posts. Pending revisions audited from the actual exported payload; catalogue status preserved separately, no full catalogue scan. Existing schema and _reports import convention retained. Updated single/bulk-single parity regression assertions. Local tests/build pending; multi-post export behavior unchanged.

## Editor heading refinement (28 Dec 2026)

- Display existing post ID inline with editor heading, e.g. Edit Post (#1161), removing the separate ID line. New unsaved posts retain the original heading. Browser/build verification pending.

## Preview toolbar audit scores and responsive actions (28 Dec 2026)

- Admin and Staff preview toolbars now display rectangular clickable SEO/Audit scores after Back, with icons for existing conditional edit/history/publish/review/export actions. Mobile two-column layout spans final odd action. Existing individual modals reused; historical, draft, pending and submission previews use read-only exact preview-document audits, not live revision evidence. Published previews use existing saved endpoints. New SEO POST shares existing authorization gate and document size limit. No SDK or database changes. Local build, API regression and browser verification pending.

## Audit score label and findings layout (28 Dec 2026)

- Removed visible Local only text beside document-only table score rings; preserved tooltip and accessible scope label and report limitations. Fixed unequal findings columns stretching short cards and their grid rows/buttons: natural content heights, top alignment, compact correction controls, 12px list spacing. No scoring or backend changes. Browser/build verification pending.

## Preview and version history refinement (28 Dec 2026)

- Compact mobile preview buttons (36px minimum, 8px gaps), retaining two columns and odd last full width. Version History converted to native modal with 6px backdrop blur, fixed header, scrollable body, themed cards, search focus ring, SDK comparison selectors and red/green selected-version values (not semantic quality judgments). Mobile Preview/Restore share a row equally; Preview alone spans full width. Existing restore authorization and confirmation preserved. Browser/build verification pending.

## Sticky version comparison and shared focus correction (28 Dec 2026)

- Version History keeps header/footer fixed, comparison selectors sticky within the scrolling body, collapses changed fields by default and reuses import review markup with softly tinted existing/updated panels and normal text. Added portal-wide focus styling to replace browser black outlines with theme focus indicators and explicitly exclude inner composite search inputs. No audit or restore logic changes. Local browser/build verification pending.

## Select arrow alignment (28 Dec 2026)

- Removed the global legacy fixed 20px SDK Select arrow offset from admin.css; this displaced arrows in compact My Posts and Version History selectors. Existing SDK relative centering and scoped overrides retained. Browser verification pending.

## Version History footer removal (28 Dec 2026)

- Removed the preview Version History modal footer and its dedicated styles at owner request. Main header close control, sticky comparison selectors, scrollable body and restore behavior preserved. Browser verification pending.

## Preview return action label (28 Dec 2026)

- Admin post preview Back to Posts returns to Manage Posts (/admin/posts), retaining validated list filters and pagination. Staff preview uses Back to Posts with existing staff management destination; administrator submission review uses Back to Submissions with existing review destination. Mobile retains compact Back label. Browser verification pending.

## Shared inner focus outline correction (28 Dec 2026)

- Removed the global forced 2px input focus outline introduced in ce879988; its three :not() selectors had higher specificity than composite search resets. Explicitly suppress inner focus outlines in shared search/tag controls, retaining the wrapper focus indicator and native/SDK keyboard focus elsewhere. Browser computed-style verification pending.

## Editor footer preview action (28 Dec 2026)

- Replaced bottom Cancel with Preview in shared new/edit post form. Reuses existing save-before-preview handler and validation, with eye icon and in-flight guards. Header Preview and other footer actions retained. No automatic publication. Browser/build verification pending.

## Manage Posts numeric ID search (28 Dec 2026)

- Fixed Admin and Staff post management searches to accept plain numeric IDs as well as explicit #ID. Plain numbers also retain title/slug matching for years and recruitment references; #ID remains exact-only. Existing filters and staff access boundaries preserved. Added frontend and backend regression cases and clarified search placeholders. Local tests/build/browser verification pending.

## Website SEO report layout and refresh consistency (28 Dec 2026)

- Desktop overview uses three equal-height cards; full-width PageSpeed shows Mobile on left and Desktop on right; mobile retains device tabs. Index coverage and rankings are full width. Compact report metadata, empty states, search, pagination, and position trends. Existing RefreshGlyph reused with busy states; indexing save uses it while saving. No backend/API or measurement policy changes. Browser/build verification pending.

## Compact Website SEO overview and fixed refresh labels (28 Dec 2026)

- Owner-approved compact desktop score/facts split, mobile stacked score and two-column facts, rounded coverage progress and 12px spacing. Removed Content Audit/SEO Review Queue shortcuts from page header; kept Back to dashboard and moved audit action to overview as Refresh. Removed standalone Cancel action as requested by simplified toolbar; unmount still aborts active audit. External report refresh labels remain fixed and shared RefreshGlyph rotates during requests, with a guard for the full sequential Refresh All run. Existing measurement and audit logic unchanged. Local build/browser verification pending.

## Google page ranking summary and configuration diagnostics (28 Dec 2026)

- Implemented approved rankings summary across all returned current-period measurements, weighted CTR/position, period cards, sortable columns, page size and fixed Refresh label. Added safe backend diagnostics distinguishing missing origin, property, credential setting and inaccessible file, without exposing values. Local environment and Google permissions require owner verification; no credential material committed. Tests/build/browser pending.

## Website SEO responsive polish (28 Dec 2026)

- Approved six ranking cards on wide desktop, two on mobile, category filter, synchronized ascending/descending labels, clickable shortened HTTPS URLs, explicit missing-period labels, compact pagination and external links. Mobile report refresh icons stay right with accessible labels and shared spin animation. PageSpeed device tabs share a row with device icons. Back link above heading matches requested navigation style. No backend or metric changes. Browser/build verification pending.

## Website SEO spacing refinement (28 Dec 2026)

- Scoped compact spacing to Website SEO only: 12px desktop section gaps, 8px mobile gaps, reduced header/back-link spacing, centered refresh controls, reset report paragraph and definition-list margins, reduced card, metric, metadata, ranking and audit-check padding. Desktop equal-height report cards retained; mobile automatic footer whitespace removed. Browser/build verification pending.

## Website SEO border refinement (28 Dec 2026)

- Remove redundant internal header divider rules; keep consistent four-sided report card borders. Mobile embedded PageSpeed device panels remain borderless to avoid double nesting. Browser verification pending.
