<!--
File Location: shivanyams/PROJECT_STRUCTURE.md
Reference Repositories:
  shivanya-sdk v1.0.0 (branch sdk-dev)
  shivanya-auth v1.0.0 (branch auth-dev)

Repository Commit: 5f11c9ccaa32f342c2b3b91736f7e003f7d1d4df
Both repositories are read-only references.
Cleanup Status: Clean
Cleanup Info: Register shared workflow service; existing classifications retained. UI/SDK/custom/CSS: 0.
-->
# SHIVANYAMS V2 — Complete Project Structure

## Visitor language

- `src/lib/visitor-language.test.mjs` checks registration preferences, cookie scope and blocked local storage.

## Job vacancy display

- `src/components/portal/post/vacancy-layout.ts` groups adjacent departments and separates shared and varying values.
- `src/components/portal/post/vacancy-layout.test.mjs` covers grouping, missing data and totals.

**Repository:** `adityathute/shivanyams`  
**Branch:** `shiv-dev`  
**Source snapshot:** `2abd34ea7c447ad7a93dfb11becd606192476dca` (1005 base tracked paths; owner-confirmed index). This delivery adds CURRENT_WORK.md, giving 1006 intended tracked paths; verify delivery commit with Git.
**Historical register snapshot:** `39e92f4e5769656e855acb333adeccd1f3d5a17b` plus 3 V2 Step 8 files (689 rows). Last committed inventory edit: `3a30773c942a53e64c9ba4f52e3aa08da83f67e7`.
**Current classification policy:** carry forward only recorded classifications for unchanged paths; these are historical review evidence, not new code audits. New and changed paths are Not Reviewed / provisionally Legacy. Previous classifications are preserved below. Historical notes and counts outside this summary are dated evidence, not current totals.
**Inventory rule:** Every path in the WORK-001 delivery index is listed exactly once. Retired paths are historical only. Reconcile future additions/removals against Git.

## Summary

| Metric | Count |
|---|---:|
| Total tracked files | 1006 |
| Clean | 66 |
| Cleanup Pending | 300 |
| Not Reviewed | 640 |
| Organized | 75 |
| Legacy | 931 |
| Reviewed files (retained historical classifications) | 366 |

**Classification note:** `Organized` means the file has been inspected, corrected and brought in line with current project standards; folder location alone does not determine this label. `Legacy` means older, incomplete, unmodernized or unmigrated code. `Not Reviewed` files remain provisionally `Legacy` until their audit. Cleanup Status and Structure Status are related but separately tracked.

**Generated-file exceptions:** `shivanyams/next-env.d.ts` is Cleanup Pending because Next.js marks it as generated; do not edit or add a custom header. Django migration files under `shivanyams/backend/apps/portal/migrations/` are generated historical schema records and must not receive manual formatting or metadata edits. The first two migrations were reviewed in Batch 15 and remain Cleanup Pending pending a dedicated migration-chain compatibility audit. Portal migrations through `0050` have now been statically reviewed; migration execution and fresh/existing-database compatibility remain pending. Remaining Not Reviewed files are listed individually in the register. Package manifests and image assets without safe inline metadata are tracked for dedicated dependency-sync and visual/optimization audits. Batch 18 introduced separate current and total cleanup metrics; both are refreshed after every batch. Batch 39 optimized AdminTags rename/delete writes using bounded 500-record bulk updates; runtime behavior and database concurrency remain unverified. Batch 40 made recorded Post/Comment reactions, shares, visitors and views read-only in Django admin; permission behavior requires verification.

## Reference metadata standardization

| Batch | Files updated |
|---|---:|
| Batch 1 | 50 |
| Batch 2 | 55 |
| Batch 3 | 55 |
| Batch 4 | 71 |
| **Total completed** | **231 / 231** |

Reference headers are standardized across all 231 eligible files. The four batches changed metadata only; Cleanup Status and Structure Status were not changed by this work. Final-batch source snapshot: `45e88a56ae164b802a064be8047a61e70116600f`.

## Batch 46 review notes

- Hind font family files were inspected and verified against their CSS `@font-face` declarations and included OFL license. All four weights are Clean / Organized.
- `public/shiv-logo.png` is referenced by three UI components; `public/shivanya-logo-light.png` is currently unreferenced. Both remain Cleanup Pending / Legacy pending asset optimization and branding review.
- Legacy PNG files were removed in d6737b83; optimized WebP and the dedicated Organization logo remain. Visual asset inspection and browser checks remain pending.

## Batch 47 review notes

- Five zero-byte `.gitkeep` markers match the documented organized CSS directory categories and are retained as intentional Git directory placeholders: Clean / Organized.
- Four category illustrations are actively referenced by their respective Next.js components with alt text and intrinsic dimensions. Pixel-level visual and optimization checks remain pending because binary image retrieval was unavailable: Cleanup Pending / Legacy.
- Historical Batch 47 count only; current inventory includes subsequent changes and unreviewed files.

## V1.0.0 release audit update

- Added job deadline regression test; frontend CI remains Organized but Cleanup Pending until the new workflow executes.
- Existing portal data, job deadline and PDF entries retain their previous pending classifications. The current register was reconciled against the earlier audited snapshot using the GitHub comparison; direct full-tree enumeration was not available.

## Scheme implementation inventory update

- Added `backend/apps/portal/migrations/0061_scheme_details.py` and `src/components/scheme/scheme-copy.ts`; both remain Cleanup Pending / Legacy until runtime integration verification. All other existing classifications retained. Complete staged tree verified directly.

## Frontend architecture inventory

Step 12.5.5.1: exact src inventory 283 files (183 non-test JS/TS-family sources, 11 tests, 81 CSS, eight other); 29 public files. Within src: 49 Clean, 199 Cleanup Pending, 35 Not Reviewed; 50 Organized and 233 Legacy. Representative architecture boundaries and audit priorities recorded in PROJECT_REPORTS.md. Inventory only, no classification promotions or source changes. Owner baseline passed 87 tests, zero-warning ESLint and strict TypeScript. Step 12.5.5.3 A adds two files and reviews contact moderation; current src inventory 285 files, 48 Clean, 203 Cleanup Pending, 34 Not Reviewed; 52 Organized, 233 Legacy. Batch A verified: 91 tests and build passed. Batch B adds two files; current src inventory 287 files, 47 Clean, 206 Cleanup Pending, 34 Not Reviewed; 54 Organized and 233 Legacy. Batch B corrected and owner verified: 95 tests, strict TypeScript, zero-warning ESLint and production build passed. Batch C2 removes only unused shivanya-ai from Portal manifest and lockfile after owner tracked-reference audit. Current direct declarations 18, lockfile entries 414 including root; all other package records unchanged. Owner verified 18 installed direct packages, AI absent, 95 regression tests and production build passed, Git clean. Batch D shares repeated live-sky JSX in HeroSection without removing reversible legacy artwork, astronomy or active components. Owner verified D: 95 tests, strict TypeScript, zero-warning ESLint, asset preparation and production build passed. E reconciles all 465 paths and 18 direct dependency declarations; 414 lockfile entries including root. Targeted utility cleanup A–E complete in local automated scope. No file classification changes. Whole-app unused-component reachability review, visual/browser and production verification remain open.

## React optimization baseline

Step 12.5.5.4 A records the server/client provider chain, existing request deduplication and state reuse, representative component hot spots and measurement protocol at 575307c4. Source-only baseline, no application or classification changes. 185 non-test sources, 13 tests, 95 previously verified regression tests, 18 direct dependencies. Browser request counts and React profiling are not yet measured. B implements shared refresh coordination and row identity fast paths; initial full client load retained because server snapshot is limited to 20 per category. Adds two organized pending files; current src inventory 289 files, 47 Clean, 208 Cleanup Pending, 34 Not Reviewed; 56 Organized, 233 Legacy. Owner verified B: 186 non-test sources, 14 test files, 100/100 tests and production build passed. C isolates homepage ticker state and measurement in a module-level memoized component within HomePage.tsx; no new files or classification changes. Owner verified C: 100 tests and build passed. D compiles search queries once per scan, reuses enabled items, deduplicates suggestions and parses dates once per filtered row in shared listings; one new organized pending test file. Current src inventory 290 files, 47 Clean, 209 Cleanup Pending, 34 Not Reviewed; 57 Organized, 233 Legacy. Owner verified D: 103 tests and build passed. E separates stable selected detail from localized transformation and groups sidebar/category rows once; adds three cases to existing test file. Owner verified E: 106 tests and build passed. F adds admin filter and summary helper and regression tests, memoizes analytics sort and view lookup. Current src inventory 292 files, 47 Clean, 211 Cleanup Pending, 34 Not Reviewed; 59 Organized, 233 Legacy. Owner verified F: 109 tests and build passed. G memoizes serialized editor payload and reuses captured snapshots for autosave/version saves; optimizes picker lookup/search and common-mode equality comparisons. No new files or classification changes. Expected 187 non-test sources, 16 test files, 109 tests; automated and editor-specific browser verification pending. See PROJECT_REPORTS.md for ten-batch sequence and outstanding gates.

## Backend security closeout

Step 12.5.4.4 stages 1–7 completed in local automated scope; final evidence and production gates are in PROJECT_REPORTS.md. The final Docker candidate scans report zero critical/high findings and 28 unfixed findings per image. Runtime restrictions and both image comparisons verified by owner. No file classification changed in this documentation-only closeout; pending files are not promoted to Clean based on a limited security review.

## Complete tracked-file register

| # | Tracked file | Cleanup status | Structure | Previous classification (if invalidated) |
|---:|---|---|---|---|
| 1 | `shivanyams/.dockerignore` | Cleanup Pending | Legacy | — |
| 2 | `shivanyams/.env.db.example` | Cleanup Pending | Legacy | — |
| 3 | `shivanyams/.env.local.example` | Not Reviewed | Legacy | Cleanup Pending / Organized |
| 4 | `shivanyams/.env.production.example` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 5 | `shivanyams/.gitattributes` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 6 | `shivanyams/.github/workflows/backend-ci.yml` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 7 | `shivanyams/.github/workflows/ci.yml` | Not Reviewed | Legacy | Cleanup Pending / Organized |
| 8 | `shivanyams/.gitignore` | Not Reviewed | Legacy | Cleanup Pending / Organized |
| 9 | `shivanyams/AGENTS.md` | Not Reviewed | Legacy | Clean / Organized |
| 10 | `shivanyams/BOT_REFRESH_RUNBOOK.md` | Not Reviewed | Legacy | — |
| 11 | `shivanyams/Dockerfile` | Not Reviewed | Legacy | Cleanup Pending / Organized |
| 12 | `shivanyams/PROJECT_REPORTS.md` | Not Reviewed | Legacy | Clean / Organized |
| 13 | `shivanyams/PROJECT_STRUCTURE.md` | Not Reviewed | Legacy | Clean / Organized |
| 14 | `shivanyams/README.md` | Not Reviewed | Legacy | Clean / Organized |
| 15 | `shivanyams/RELEASE_V1_0_10.md` | Not Reviewed | Legacy | — |
| 16 | `shivanyams/VISITOR_ANALYTICS_V1_0_10_AUDIT.md` | Not Reviewed | Legacy | — |
| 17 | `shivanyams/backend/.dockerignore` | Cleanup Pending | Legacy | — |
| 18 | `shivanyams/backend/.env.example` | Not Reviewed | Legacy | Clean / Organized |
| 19 | `shivanyams/backend/.gitignore` | Clean | Organized | — |
| 20 | `shivanyams/backend/Dockerfile` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 21 | `shivanyams/backend/README.md` | Clean | Organized | — |
| 22 | `shivanyams/backend/STATISTICS_RECORDS.md` | Not Reviewed | Legacy | — |
| 23 | `shivanyams/backend/apps/__init__.py` | Clean | Organized | — |
| 24 | `shivanyams/backend/apps/portal/__init__.py` | Clean | Organized | — |
| 25 | `shivanyams/backend/apps/portal/achievement_calculations.py` | Not Reviewed | Legacy | — |
| 26 | `shivanyams/backend/apps/portal/achievement_definitions.py` | Not Reviewed | Legacy | — |
| 27 | `shivanyams/backend/apps/portal/achievement_external.py` | Not Reviewed | Legacy | — |
| 28 | `shivanyams/backend/apps/portal/achievement_services.py` | Not Reviewed | Legacy | — |
| 29 | `shivanyams/backend/apps/portal/achievements.py` | Not Reviewed | Legacy | — |
| 30 | `shivanyams/backend/apps/portal/activity_tracking.py` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 31 | `shivanyams/backend/apps/portal/admin.py` | Cleanup Pending | Legacy | — |
| 32 | `shivanyams/backend/apps/portal/admin_content_audit.py` | Not Reviewed | Legacy | — |
| 33 | `shivanyams/backend/apps/portal/admin_identity.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 34 | `shivanyams/backend/apps/portal/admin_notification_counts.py` | Not Reviewed | Legacy | — |
| 35 | `shivanyams/backend/apps/portal/admin_traffic.py` | Not Reviewed | Legacy | — |
| 36 | `shivanyams/backend/apps/portal/adsense_readiness.py` | Not Reviewed | Legacy | — |
| 37 | `shivanyams/backend/apps/portal/advanced_statistics.py` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 38 | `shivanyams/backend/apps/portal/ai_content_instructions.py` | Not Reviewed | Legacy | — |
| 39 | `shivanyams/backend/apps/portal/analytics_audience.py` | Not Reviewed | Legacy | — |
| 40 | `shivanyams/backend/apps/portal/analytics_behaviour.py` | Not Reviewed | Legacy | — |
| 41 | `shivanyams/backend/apps/portal/analytics_classified.py` | Not Reviewed | Legacy | — |
| 42 | `shivanyams/backend/apps/portal/analytics_engagement.py` | Not Reviewed | Legacy | — |
| 43 | `shivanyams/backend/apps/portal/analytics_explorer.py` | Not Reviewed | Legacy | — |
| 44 | `shivanyams/backend/apps/portal/analytics_network.py` | Not Reviewed | Legacy | — |
| 45 | `shivanyams/backend/apps/portal/analytics_privacy.py` | Not Reviewed | Legacy | — |
| 46 | `shivanyams/backend/apps/portal/analytics_sources.py` | Not Reviewed | Legacy | — |
| 47 | `shivanyams/backend/apps/portal/analytics_usage.py` | Not Reviewed | Legacy | — |
| 48 | `shivanyams/backend/apps/portal/analytics_window.py` | Not Reviewed | Legacy | — |
| 49 | `shivanyams/backend/apps/portal/analytics_workspace.py` | Not Reviewed | Legacy | — |
| 50 | `shivanyams/backend/apps/portal/application_expiry.py` | Not Reviewed | Legacy | — |
| 51 | `shivanyams/backend/apps/portal/apps.py` | Clean | Organized | — |
| 52 | `shivanyams/backend/apps/portal/article_images.py` | Not Reviewed | Legacy | — |
| 53 | `shivanyams/backend/apps/portal/asset_probe.py` | Not Reviewed | Legacy | — |
| 54 | `shivanyams/backend/apps/portal/asset_quality.py` | Not Reviewed | Legacy | — |
| 55 | `shivanyams/backend/apps/portal/authentication.py` | Clean | Organized | — |
| 56 | `shivanyams/backend/apps/portal/bot_dns.py` | Not Reviewed | Legacy | — |
| 57 | `shivanyams/backend/apps/portal/bot_verification.py` | Not Reviewed | Legacy | — |
| 58 | `shivanyams/backend/apps/portal/client_ip.py` | Cleanup Pending | Legacy | — |
| 59 | `shivanyams/backend/apps/portal/comment_moderation.py` | Clean | Organized | — |
| 60 | `shivanyams/backend/apps/portal/content_audit_score.py` | Not Reviewed | Legacy | — |
| 61 | `shivanyams/backend/apps/portal/content_quality_checks.py` | Not Reviewed | Legacy | — |
| 62 | `shivanyams/backend/apps/portal/content_value.py` | Not Reviewed | Legacy | — |
| 63 | `shivanyams/backend/apps/portal/content_versions.py` | Not Reviewed | Legacy | — |
| 64 | `shivanyams/backend/apps/portal/counter_audit.py` | Not Reviewed | Legacy | — |
| 65 | `shivanyams/backend/apps/portal/data/__init__.py` | Clean | Organized | — |
| 66 | `shivanyams/backend/apps/portal/data/categories.py` | Clean | Organized | — |
| 67 | `shivanyams/backend/apps/portal/data/notification_sources.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 68 | `shivanyams/backend/apps/portal/duplicate_content.py` | Not Reviewed | Legacy | — |
| 69 | `shivanyams/backend/apps/portal/editorial_quality.py` | Not Reviewed | Legacy | — |
| 70 | `shivanyams/backend/apps/portal/export_reports.py` | Not Reviewed | Legacy | — |
| 71 | `shivanyams/backend/apps/portal/fact_consistency.py` | Not Reviewed | Legacy | — |
| 72 | `shivanyams/backend/apps/portal/geography_labels.py` | Not Reviewed | Legacy | — |
| 73 | `shivanyams/backend/apps/portal/geoip_language.py` | Not Reviewed | Legacy | — |
| 74 | `shivanyams/backend/apps/portal/google_indexing.py` | Not Reviewed | Legacy | — |
| 75 | `shivanyams/backend/apps/portal/indexnow.py` | Cleanup Pending | Legacy | — |
| 76 | `shivanyams/backend/apps/portal/keyword_quality.py` | Not Reviewed | Legacy | — |
| 77 | `shivanyams/backend/apps/portal/management/__init__.py` | Clean | Organized | — |
| 78 | `shivanyams/backend/apps/portal/management/commands/__init__.py` | Clean | Organized | — |
| 79 | `shivanyams/backend/apps/portal/management/commands/audit_admin_statistics.py` | Not Reviewed | Legacy | — |
| 80 | `shivanyams/backend/apps/portal/management/commands/audit_analytics_counters.py` | Not Reviewed | Legacy | — |
| 81 | `shivanyams/backend/apps/portal/management/commands/audit_public_assets.py` | Not Reviewed | Legacy | — |
| 82 | `shivanyams/backend/apps/portal/management/commands/audit_published_content.py` | Not Reviewed | Legacy | — |
| 83 | `shivanyams/backend/apps/portal/management/commands/audit_statistics_plans.py` | Not Reviewed | Legacy | — |
| 84 | `shivanyams/backend/apps/portal/management/commands/check_notification_duplicates.py` | Cleanup Pending | Legacy | — |
| 85 | `shivanyams/backend/apps/portal/management/commands/close_expired_applications.py` | Not Reviewed | Legacy | — |
| 86 | `shivanyams/backend/apps/portal/management/commands/collect_notifications.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 87 | `shivanyams/backend/apps/portal/management/commands/discover_notifications.py` | Cleanup Pending | Legacy | — |
| 88 | `shivanyams/backend/apps/portal/management/commands/extract_notification_pdf.py` | Cleanup Pending | Legacy | — |
| 89 | `shivanyams/backend/apps/portal/management/commands/generate_notification_ai.py` | Cleanup Pending | Legacy | — |
| 90 | `shivanyams/backend/apps/portal/management/commands/generate_notification_json.py` | Cleanup Pending | Legacy | — |
| 91 | `shivanyams/backend/apps/portal/management/commands/match_notification_posts.py` | Cleanup Pending | Legacy | — |
| 92 | `shivanyams/backend/apps/portal/management/commands/notification_coverage.py` | Cleanup Pending | Legacy | — |
| 93 | `shivanyams/backend/apps/portal/management/commands/notification_inventory.py` | Cleanup Pending | Legacy | — |
| 94 | `shivanyams/backend/apps/portal/management/commands/notification_resource_audit.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 95 | `shivanyams/backend/apps/portal/management/commands/notification_retention.py` | Cleanup Pending | Legacy | — |
| 96 | `shivanyams/backend/apps/portal/management/commands/process_notification_pdfs.py` | Cleanup Pending | Legacy | — |
| 97 | `shivanyams/backend/apps/portal/management/commands/profile_public_api.py` | Not Reviewed | Legacy | — |
| 98 | `shivanyams/backend/apps/portal/management/commands/rebuild_achievements.py` | Not Reviewed | Legacy | — |
| 99 | `shivanyams/backend/apps/portal/management/commands/refresh_bot_ranges.py` | Not Reviewed | Legacy | — |
| 100 | `shivanyams/backend/apps/portal/management/commands/run_achievement_worker.py` | Not Reviewed | Legacy | — |
| 101 | `shivanyams/backend/apps/portal/management/commands/run_notification_worker.py` | Not Reviewed | Legacy | — |
| 102 | `shivanyams/backend/apps/portal/management/commands/seed_portal_categories.py` | Clean | Organized | — |
| 103 | `shivanyams/backend/apps/portal/management/commands/validate_notification_json.py` | Cleanup Pending | Legacy | — |
| 104 | `shivanyams/backend/apps/portal/management/commands/verify_bot_dns.py` | Not Reviewed | Legacy | — |
| 105 | `shivanyams/backend/apps/portal/management/commands/verify_notification_package.py` | Cleanup Pending | Legacy | — |
| 106 | `shivanyams/backend/apps/portal/migrations/0001_initial.py` | Cleanup Pending | Legacy | — |
| 107 | `shivanyams/backend/apps/portal/migrations/0002_rename_description_category_description_en_and_more.py` | Cleanup Pending | Legacy | — |
| 108 | `shivanyams/backend/apps/portal/migrations/0003_importantlink.py` | Cleanup Pending | Legacy | — |
| 109 | `shivanyams/backend/apps/portal/migrations/0004_job_advertisement_fields.py` | Cleanup Pending | Legacy | — |
| 110 | `shivanyams/backend/apps/portal/migrations/0005_admitcarddetails_articleguidedetails_comment_and_more.py` | Cleanup Pending | Legacy | — |
| 111 | `shivanyams/backend/apps/portal/migrations/0006_importantlink.py` | Cleanup Pending | Legacy | — |
| 112 | `shivanyams/backend/apps/portal/migrations/0007_simplify_post_organization.py` | Cleanup Pending | Legacy | — |
| 113 | `shivanyams/backend/apps/portal/migrations/0008_remove_post_portal_post_organiz_7ede86_idx_and_more.py` | Cleanup Pending | Legacy | — |
| 114 | `shivanyams/backend/apps/portal/migrations/0009_postdate_date_format_postdate_end_date_and_more.py` | Cleanup Pending | Legacy | — |
| 115 | `shivanyams/backend/apps/portal/migrations/0010_jobagerelaxation_jobdetails_age_as_on_date_and_more.py` | Cleanup Pending | Legacy | — |
| 116 | `shivanyams/backend/apps/portal/migrations/0011_post_engagement_comments.py` | Cleanup Pending | Legacy | — |
| 117 | `shivanyams/backend/apps/portal/migrations/0011_remove_jobagerelaxation_portal_joba_job_id_8cf78a_idx_and_more.py` | Cleanup Pending | Legacy | — |
| 118 | `shivanyams/backend/apps/portal/migrations/0012_remove_jobdetails_fee_payment_mode_and_more.py` | Cleanup Pending | Legacy | — |
| 119 | `shivanyams/backend/apps/portal/migrations/0013_postdate_month_years.py` | Cleanup Pending | Legacy | — |
| 120 | `shivanyams/backend/apps/portal/migrations/0014_jobpost_jobpostfee_jobpost_unique_job_post_number_and_more.py` | Cleanup Pending | Legacy | — |
| 121 | `shivanyams/backend/apps/portal/migrations/0015_make_common_job_age_optional.py` | Cleanup Pending | Legacy | — |
| 122 | `shivanyams/backend/apps/portal/migrations/0016_jobdetails_shared_detail_modes.py` | Cleanup Pending | Legacy | — |
| 123 | `shivanyams/backend/apps/portal/migrations/0017_jobposteducation.py` | Cleanup Pending | Legacy | — |
| 124 | `shivanyams/backend/apps/portal/migrations/0018_postlink_action_texts.py` | Cleanup Pending | Legacy | — |
| 125 | `shivanyams/backend/apps/portal/migrations/0019_postlink_group_key.py` | Cleanup Pending | Legacy | — |
| 126 | `shivanyams/backend/apps/portal/migrations/0020_postfaq.py` | Cleanup Pending | Legacy | — |
| 127 | `shivanyams/backend/apps/portal/migrations/0020_postversion_updated_at.py` | Cleanup Pending | Legacy | — |
| 128 | `shivanyams/backend/apps/portal/migrations/0021_rename_portal_faq_post_act_idx_portal_post_post_id_16f132_idx_and_more.py` | Cleanup Pending | Legacy | — |
| 129 | `shivanyams/backend/apps/portal/migrations/0022_postrequireddocument.py` | Not Reviewed | Legacy | — |
| 130 | `shivanyams/backend/apps/portal/migrations/0022_website_analytics.py` | Cleanup Pending | Legacy | — |
| 131 | `shivanyams/backend/apps/portal/migrations/0023_website_visitor_details.py` | Cleanup Pending | Legacy | — |
| 132 | `shivanyams/backend/apps/portal/migrations/0024_rename_portal_post_visitor_04b834_idx_portal_web_visit_view_idx.py` | Cleanup Pending | Legacy | — |
| 133 | `shivanyams/backend/apps/portal/migrations/0024_website_browser_analytics.py` | Cleanup Pending | Legacy | — |
| 134 | `shivanyams/backend/apps/portal/migrations/0025_merge_20261120_2323.py` | Cleanup Pending | Legacy | — |
| 135 | `shivanyams/backend/apps/portal/migrations/0026_newsletter_and_post_reports.py` | Cleanup Pending | Legacy | — |
| 136 | `shivanyams/backend/apps/portal/migrations/0027_comment_author_profile.py` | Cleanup Pending | Legacy | — |
| 137 | `shivanyams/backend/apps/portal/migrations/0028_merge_20261121.py` | Cleanup Pending | Legacy | — |
| 138 | `shivanyams/backend/apps/portal/migrations/0029_allow_three_reports_per_user.py` | Cleanup Pending | Legacy | — |
| 139 | `shivanyams/backend/apps/portal/migrations/0030_allow_legacy_jobpost_age_relaxations_null.py` | Cleanup Pending | Legacy | — |
| 140 | `shivanyams/backend/apps/portal/migrations/0031_allow_legacy_jobpost_education_requirements_null.py` | Cleanup Pending | Legacy | — |
| 141 | `shivanyams/backend/apps/portal/migrations/0032_remove_obsolete_jobpost_columns.py` | Cleanup Pending | Legacy | — |
| 142 | `shivanyams/backend/apps/portal/migrations/0033_remove_all_obsolete_jobpost_columns.py` | Cleanup Pending | Legacy | — |
| 143 | `shivanyams/backend/apps/portal/migrations/0034_remove_obsolete_jobpostfee_columns.py` | Cleanup Pending | Legacy | — |
| 144 | `shivanyams/backend/apps/portal/migrations/0035_postversion.py` | Cleanup Pending | Legacy | — |
| 145 | `shivanyams/backend/apps/portal/migrations/0036_remove_unused_job_salary_fields.py` | Cleanup Pending | Legacy | — |
| 146 | `shivanyams/backend/apps/portal/migrations/0037_remove_legacy_job_salary_period.py` | Cleanup Pending | Legacy | — |
| 147 | `shivanyams/backend/apps/portal/migrations/0038_remove_legacy_job_pay_scale.py` | Cleanup Pending | Legacy | — |
| 148 | `shivanyams/backend/apps/portal/migrations/0039_remove_legacy_job_grade_pay.py` | Cleanup Pending | Legacy | — |
| 149 | `shivanyams/backend/apps/portal/migrations/0040_remove_legacy_job_employment_terms.py` | Cleanup Pending | Legacy | — |
| 150 | `shivanyams/backend/apps/portal/migrations/0041_cleanup_legacy_job_schema_drift.py` | Cleanup Pending | Legacy | — |
| 151 | `shivanyams/backend/apps/portal/migrations/0042_global_newsletter_subscriptions.py` | Cleanup Pending | Legacy | — |
| 152 | `shivanyams/backend/apps/portal/migrations/0043_merge_postversion_timestamp_and_newsletter.py` | Cleanup Pending | Legacy | — |
| 153 | `shivanyams/backend/apps/portal/migrations/0044_postquestion.py` | Cleanup Pending | Legacy | — |
| 154 | `shivanyams/backend/apps/portal/migrations/0045_postquestion_answer_visibility.py` | Cleanup Pending | Legacy | — |
| 155 | `shivanyams/backend/apps/portal/migrations/0046_postquestion_answer_visibility_choices.py` | Cleanup Pending | Legacy | — |
| 156 | `shivanyams/backend/apps/portal/migrations/0047_postquestion_helpful_vote.py` | Cleanup Pending | Legacy | — |
| 157 | `shivanyams/backend/apps/portal/migrations/0048_unique_post_question_helpful_user.py` | Cleanup Pending | Legacy | — |
| 158 | `shivanyams/backend/apps/portal/migrations/0049_postquestion_status.py` | Cleanup Pending | Legacy | — |
| 159 | `shivanyams/backend/apps/portal/migrations/0050_tooldetails_tool_key_optional.py` | Cleanup Pending | Legacy | — |
| 160 | `shivanyams/backend/apps/portal/migrations/0051_separate_post_photo_signature_requirements.py` | Not Reviewed | Legacy | — |
| 161 | `shivanyams/backend/apps/portal/migrations/0052_expand_required_document_categories.py` | Not Reviewed | Legacy | — |
| 162 | `shivanyams/backend/apps/portal/migrations/0053_searchhistory.py` | Not Reviewed | Legacy | — |
| 163 | `shivanyams/backend/apps/portal/migrations/0054_contactmessage.py` | Not Reviewed | Legacy | — |
| 164 | `shivanyams/backend/apps/portal/migrations/0055_contactmessage_user_identity.py` | Not Reviewed | Legacy | — |
| 165 | `shivanyams/backend/apps/portal/migrations/0055_importantlink.py` | Not Reviewed | Legacy | — |
| 166 | `shivanyams/backend/apps/portal/migrations/0056_merge_20261128_1646.py` | Not Reviewed | Legacy | — |
| 167 | `shivanyams/backend/apps/portal/migrations/0057_postrelation_tool.py` | Cleanup Pending | Legacy | — |
| 168 | `shivanyams/backend/apps/portal/migrations/0058_exam_workflow.py` | Cleanup Pending | Legacy | — |
| 169 | `shivanyams/backend/apps/portal/migrations/0059_structured_examination_details.py` | Cleanup Pending | Legacy | — |
| 170 | `shivanyams/backend/apps/portal/migrations/0060_admit_result_details.py` | Cleanup Pending | Legacy | — |
| 171 | `shivanyams/backend/apps/portal/migrations/0061_scheme_details.py` | Cleanup Pending | Legacy | — |
| 172 | `shivanyams/backend/apps/portal/migrations/0062_guide_sections.py` | Cleanup Pending | Legacy | — |
| 173 | `shivanyams/backend/apps/portal/migrations/0063_postview_view_type.py` | Cleanup Pending | Legacy | — |
| 174 | `shivanyams/backend/apps/portal/migrations/0064_analytics_attribution_outbound_click.py` | Cleanup Pending | Legacy | — |
| 175 | `shivanyams/backend/apps/portal/migrations/0065_event_ip_addresses.py` | Cleanup Pending | Legacy | — |
| 176 | `shivanyams/backend/apps/portal/migrations/0066_admin_identity.py` | Cleanup Pending | Legacy | — |
| 177 | `shivanyams/backend/apps/portal/migrations/0067_websiteview_browser_key.py` | Cleanup Pending | Legacy | — |
| 178 | `shivanyams/backend/apps/portal/migrations/0068_excludedtrafficevent.py` | Not Reviewed | Legacy | — |
| 179 | `shivanyams/backend/apps/portal/migrations/0069_bot_range_verification.py` | Not Reviewed | Legacy | — |
| 180 | `shivanyams/backend/apps/portal/migrations/0070_classified_traffic_details.py` | Not Reviewed | Legacy | — |
| 181 | `shivanyams/backend/apps/portal/migrations/0071_analytics_indexes.py` | Not Reviewed | Legacy | — |
| 182 | `shivanyams/backend/apps/portal/migrations/0072_suggested_post_relation.py` | Not Reviewed | Legacy | — |
| 183 | `shivanyams/backend/apps/portal/migrations/0073_advanced_statistics.py` | Not Reviewed | Legacy | — |
| 184 | `shivanyams/backend/apps/portal/migrations/0074_video_upload_date.py` | Not Reviewed | Legacy | — |
| 185 | `shivanyams/backend/apps/portal/migrations/0075_contentnotification.py` | Cleanup Pending | Legacy | — |
| 186 | `shivanyams/backend/apps/portal/migrations/0076_notification_amendments.py` | Cleanup Pending | Legacy | — |
| 187 | `shivanyams/backend/apps/portal/migrations/0077_notification_source_state.py` | Cleanup Pending | Legacy | — |
| 188 | `shivanyams/backend/apps/portal/migrations/0078_notification_pdf_evidence.py` | Cleanup Pending | Legacy | — |
| 189 | `shivanyams/backend/apps/portal/migrations/0079_notification_collection_control.py` | Not Reviewed | Legacy | — |
| 190 | `shivanyams/backend/apps/portal/migrations/0080_portal_staff.py` | Not Reviewed | Legacy | — |
| 191 | `shivanyams/backend/apps/portal/migrations/0081_staff_submissions.py` | Not Reviewed | Legacy | — |
| 192 | `shivanyams/backend/apps/portal/migrations/0082_staff_submission_source.py` | Not Reviewed | Legacy | — |
| 193 | `shivanyams/backend/apps/portal/migrations/0083_staff_welcome.py` | Not Reviewed | Legacy | — |
| 194 | `shivanyams/backend/apps/portal/migrations/0084_post_author_attribution.py` | Not Reviewed | Legacy | — |
| 195 | `shivanyams/backend/apps/portal/migrations/0085_content_versions.py` | Not Reviewed | Legacy | — |
| 196 | `shivanyams/backend/apps/portal/migrations/0086_revision_bases.py` | Not Reviewed | Legacy | — |
| 197 | `shivanyams/backend/apps/portal/migrations/0087_achievements.py` | Not Reviewed | Legacy | — |
| 198 | `shivanyams/backend/apps/portal/migrations/0088_achievement_reads.py` | Not Reviewed | Legacy | — |
| 199 | `shivanyams/backend/apps/portal/migrations/0089_achievement_corrections.py` | Not Reviewed | Legacy | — |
| 200 | `shivanyams/backend/apps/portal/migrations/0090_achievement_settings.py` | Not Reviewed | Legacy | — |
| 201 | `shivanyams/backend/apps/portal/migrations/0091_post_seo_correction.py` | Not Reviewed | Legacy | — |
| 202 | `shivanyams/backend/apps/portal/migrations/0092_seo_measurement.py` | Not Reviewed | Legacy | — |
| 203 | `shivanyams/backend/apps/portal/migrations/0093_portal_staff_role.py` | Not Reviewed | Legacy | — |
| 204 | `shivanyams/backend/apps/portal/migrations/0094_staff_feature_audit.py` | Not Reviewed | Legacy | — |
| 205 | `shivanyams/backend/apps/portal/migrations/0095_video_upload_datetime.py` | Not Reviewed | Legacy | — |
| 206 | `shivanyams/backend/apps/portal/migrations/__init__.py` | Clean | Organized | — |
| 207 | `shivanyams/backend/apps/portal/models.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 208 | `shivanyams/backend/apps/portal/network_statistics.py` | Not Reviewed | Legacy | — |
| 209 | `shivanyams/backend/apps/portal/notification_ai.py` | Cleanup Pending | Legacy | — |
| 210 | `shivanyams/backend/apps/portal/notification_amendments.py` | Cleanup Pending | Legacy | — |
| 211 | `shivanyams/backend/apps/portal/notification_catalogue.py` | Cleanup Pending | Legacy | — |
| 212 | `shivanyams/backend/apps/portal/notification_controls.py` | Not Reviewed | Legacy | — |
| 213 | `shivanyams/backend/apps/portal/notification_coverage.py` | Cleanup Pending | Legacy | — |
| 214 | `shivanyams/backend/apps/portal/notification_discovery.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 215 | `shivanyams/backend/apps/portal/notification_documents.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 216 | `shivanyams/backend/apps/portal/notification_duplicates.py` | Cleanup Pending | Legacy | — |
| 217 | `shivanyams/backend/apps/portal/notification_generation.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 218 | `shivanyams/backend/apps/portal/notification_inbox.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 219 | `shivanyams/backend/apps/portal/notification_integrity.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 220 | `shivanyams/backend/apps/portal/notification_matching.py` | Cleanup Pending | Legacy | — |
| 221 | `shivanyams/backend/apps/portal/notification_pdf.py` | Cleanup Pending | Legacy | — |
| 222 | `shivanyams/backend/apps/portal/notification_review.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 223 | `shivanyams/backend/apps/portal/notification_schedule.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 224 | `shivanyams/backend/apps/portal/notification_validation.py` | Cleanup Pending | Legacy | — |
| 225 | `shivanyams/backend/apps/portal/permissions.py` | Clean | Organized | — |
| 226 | `shivanyams/backend/apps/portal/plugin_api/__init__.py` | Not Reviewed | Legacy | — |
| 227 | `shivanyams/backend/apps/portal/plugin_api/deadlines.py` | Not Reviewed | Legacy | — |
| 228 | `shivanyams/backend/apps/portal/plugin_api/response_cache.py` | Not Reviewed | Legacy | — |
| 229 | `shivanyams/backend/apps/portal/plugin_api/serializers.py` | Not Reviewed | Legacy | — |
| 230 | `shivanyams/backend/apps/portal/plugin_api/urls.py` | Not Reviewed | Legacy | — |
| 231 | `shivanyams/backend/apps/portal/plugin_api/views.py` | Not Reviewed | Legacy | — |
| 232 | `shivanyams/backend/apps/portal/post_export_manager.py` | Not Reviewed | Legacy | — |
| 233 | `shivanyams/backend/apps/portal/post_seo_audit.py` | Not Reviewed | Legacy | — |
| 234 | `shivanyams/backend/apps/portal/post_table_metadata.py` | Not Reviewed | Legacy | — |
| 235 | `shivanyams/backend/apps/portal/post_transfer.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 236 | `shivanyams/backend/apps/portal/preview_posts.py` | Not Reviewed | Legacy | — |
| 237 | `shivanyams/backend/apps/portal/proofreading_quality.py` | Not Reviewed | Legacy | — |
| 238 | `shivanyams/backend/apps/portal/public_attribution.py` | Not Reviewed | Legacy | — |
| 239 | `shivanyams/backend/apps/portal/public_content.py` | Cleanup Pending | Legacy | — |
| 240 | `shivanyams/backend/apps/portal/public_search.py` | Not Reviewed | Legacy | — |
| 241 | `shivanyams/backend/apps/portal/readability_quality.py` | Not Reviewed | Legacy | — |
| 242 | `shivanyams/backend/apps/portal/revision_merge.py` | Not Reviewed | Legacy | — |
| 243 | `shivanyams/backend/apps/portal/seo_corrections.py` | Not Reviewed | Legacy | — |
| 244 | `shivanyams/backend/apps/portal/seo_metrics.py` | Not Reviewed | Legacy | — |
| 245 | `shivanyams/backend/apps/portal/serializers.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 246 | `shivanyams/backend/apps/portal/source_quality.py` | Not Reviewed | Legacy | — |
| 247 | `shivanyams/backend/apps/portal/staff_access.py` | Not Reviewed | Legacy | — |
| 248 | `shivanyams/backend/apps/portal/staff_dashboard.py` | Not Reviewed | Legacy | — |
| 249 | `shivanyams/backend/apps/portal/staff_features.py` | Not Reviewed | Legacy | — |
| 250 | `shivanyams/backend/apps/portal/staff_management.py` | Not Reviewed | Legacy | — |
| 251 | `shivanyams/backend/apps/portal/staff_statistics.py` | Not Reviewed | Legacy | — |
| 252 | `shivanyams/backend/apps/portal/staff_submissions.py` | Not Reviewed | Legacy | — |
| 253 | `shivanyams/backend/apps/portal/statistics.py` | Not Reviewed | Legacy | Cleanup Pending / Organized |
| 254 | `shivanyams/backend/apps/portal/statistics_audit.py` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 255 | `shivanyams/backend/apps/portal/statistics_auth.py` | Not Reviewed | Legacy | — |
| 256 | `shivanyams/backend/apps/portal/statistics_card_details.py` | Not Reviewed | Legacy | — |
| 257 | `shivanyams/backend/apps/portal/statistics_quality.py` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 258 | `shivanyams/backend/apps/portal/statistics_record_filters.py` | Not Reviewed | Legacy | — |
| 259 | `shivanyams/backend/apps/portal/statistics_records.py` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 260 | `shivanyams/backend/apps/portal/statistics_scope.py` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 261 | `shivanyams/backend/apps/portal/template_quality.py` | Not Reviewed | Legacy | — |
| 262 | `shivanyams/backend/apps/portal/tests/__init__.py` | Not Reviewed | Legacy | — |
| 263 | `shivanyams/backend/apps/portal/tests/test_achievement_access.py` | Not Reviewed | Legacy | — |
| 264 | `shivanyams/backend/apps/portal/tests/test_achievement_rules.py` | Not Reviewed | Legacy | — |
| 265 | `shivanyams/backend/apps/portal/tests/test_admin_bulk_post_actions.py` | Not Reviewed | Legacy | — |
| 266 | `shivanyams/backend/apps/portal/tests/test_admin_content_audit.py` | Not Reviewed | Legacy | — |
| 267 | `shivanyams/backend/apps/portal/tests/test_admin_post_listing.py` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 268 | `shivanyams/backend/apps/portal/tests/test_admin_traffic.py` | Not Reviewed | Legacy | — |
| 269 | `shivanyams/backend/apps/portal/tests/test_adsense_readiness.py` | Not Reviewed | Legacy | — |
| 270 | `shivanyams/backend/apps/portal/tests/test_advanced_statistics.py` | Not Reviewed | Legacy | — |
| 271 | `shivanyams/backend/apps/portal/tests/test_analytics_accuracy.py` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 272 | `shivanyams/backend/apps/portal/tests/test_analytics_audience.py` | Not Reviewed | Legacy | — |
| 273 | `shivanyams/backend/apps/portal/tests/test_analytics_explorer.py` | Not Reviewed | Legacy | — |
| 274 | `shivanyams/backend/apps/portal/tests/test_api.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 275 | `shivanyams/backend/apps/portal/tests/test_application_expiry.py` | Not Reviewed | Legacy | — |
| 276 | `shivanyams/backend/apps/portal/tests/test_article_images.py` | Not Reviewed | Legacy | — |
| 277 | `shivanyams/backend/apps/portal/tests/test_asset_quality.py` | Not Reviewed | Legacy | — |
| 278 | `shivanyams/backend/apps/portal/tests/test_authentication.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 279 | `shivanyams/backend/apps/portal/tests/test_bot_dns.py` | Not Reviewed | Legacy | — |
| 280 | `shivanyams/backend/apps/portal/tests/test_bot_refresh.py` | Not Reviewed | Legacy | — |
| 281 | `shivanyams/backend/apps/portal/tests/test_bot_verification.py` | Not Reviewed | Legacy | — |
| 282 | `shivanyams/backend/apps/portal/tests/test_category_workflows.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 283 | `shivanyams/backend/apps/portal/tests/test_content_value.py` | Not Reviewed | Legacy | — |
| 284 | `shivanyams/backend/apps/portal/tests/test_content_versions.py` | Not Reviewed | Legacy | — |
| 285 | `shivanyams/backend/apps/portal/tests/test_counter_audit.py` | Not Reviewed | Legacy | — |
| 286 | `shivanyams/backend/apps/portal/tests/test_custom_admin_traffic.py` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 287 | `shivanyams/backend/apps/portal/tests/test_device_detection.py` | Not Reviewed | Legacy | — |
| 288 | `shivanyams/backend/apps/portal/tests/test_duplicate_content.py` | Not Reviewed | Legacy | — |
| 289 | `shivanyams/backend/apps/portal/tests/test_editorial_filler.py` | Not Reviewed | Legacy | — |
| 290 | `shivanyams/backend/apps/portal/tests/test_editorial_quality.py` | Not Reviewed | Legacy | — |
| 291 | `shivanyams/backend/apps/portal/tests/test_fact_consistency.py` | Not Reviewed | Legacy | — |
| 292 | `shivanyams/backend/apps/portal/tests/test_geoip_language.py` | Not Reviewed | Legacy | — |
| 293 | `shivanyams/backend/apps/portal/tests/test_google_indexing.py` | Not Reviewed | Legacy | — |
| 294 | `shivanyams/backend/apps/portal/tests/test_guides.py` | Cleanup Pending | Legacy | — |
| 295 | `shivanyams/backend/apps/portal/tests/test_import_kit_contract.py` | Not Reviewed | Legacy | — |
| 296 | `shivanyams/backend/apps/portal/tests/test_indexnow.py` | Cleanup Pending | Legacy | — |
| 297 | `shivanyams/backend/apps/portal/tests/test_interactions.py` | Not Reviewed | Legacy | — |
| 298 | `shivanyams/backend/apps/portal/tests/test_jobs.py` | Not Reviewed | Legacy | — |
| 299 | `shivanyams/backend/apps/portal/tests/test_keyword_quality.py` | Not Reviewed | Legacy | — |
| 300 | `shivanyams/backend/apps/portal/tests/test_models.py` | Not Reviewed | Legacy | — |
| 301 | `shivanyams/backend/apps/portal/tests/test_network_statistics.py` | Not Reviewed | Legacy | — |
| 302 | `shivanyams/backend/apps/portal/tests/test_notification_ai.py` | Cleanup Pending | Legacy | — |
| 303 | `shivanyams/backend/apps/portal/tests/test_notification_amendments.py` | Cleanup Pending | Legacy | — |
| 304 | `shivanyams/backend/apps/portal/tests/test_notification_controls.py` | Not Reviewed | Legacy | — |
| 305 | `shivanyams/backend/apps/portal/tests/test_notification_coverage.py` | Cleanup Pending | Legacy | — |
| 306 | `shivanyams/backend/apps/portal/tests/test_notification_discovery.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 307 | `shivanyams/backend/apps/portal/tests/test_notification_documents.py` | Cleanup Pending | Legacy | — |
| 308 | `shivanyams/backend/apps/portal/tests/test_notification_duplicates.py` | Cleanup Pending | Legacy | — |
| 309 | `shivanyams/backend/apps/portal/tests/test_notification_generation.py` | Cleanup Pending | Legacy | — |
| 310 | `shivanyams/backend/apps/portal/tests/test_notification_inbox.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 311 | `shivanyams/backend/apps/portal/tests/test_notification_integration.py` | Cleanup Pending | Legacy | — |
| 312 | `shivanyams/backend/apps/portal/tests/test_notification_integrity.py` | Cleanup Pending | Legacy | — |
| 313 | `shivanyams/backend/apps/portal/tests/test_notification_matching.py` | Cleanup Pending | Legacy | — |
| 314 | `shivanyams/backend/apps/portal/tests/test_notification_pdf.py` | Cleanup Pending | Legacy | — |
| 315 | `shivanyams/backend/apps/portal/tests/test_notification_review.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 316 | `shivanyams/backend/apps/portal/tests/test_notification_schedule.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 317 | `shivanyams/backend/apps/portal/tests/test_notification_sources.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 318 | `shivanyams/backend/apps/portal/tests/test_notification_validation.py` | Cleanup Pending | Legacy | — |
| 319 | `shivanyams/backend/apps/portal/tests/test_permissions.py` | Cleanup Pending | Legacy | — |
| 320 | `shivanyams/backend/apps/portal/tests/test_plugin_api.py` | Not Reviewed | Legacy | — |
| 321 | `shivanyams/backend/apps/portal/tests/test_post_export_manager.py` | Not Reviewed | Legacy | — |
| 322 | `shivanyams/backend/apps/portal/tests/test_post_table_metadata.py` | Not Reviewed | Legacy | — |
| 323 | `shivanyams/backend/apps/portal/tests/test_post_transfer.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 324 | `shivanyams/backend/apps/portal/tests/test_proofreading_quality.py` | Not Reviewed | Legacy | — |
| 325 | `shivanyams/backend/apps/portal/tests/test_public_attribution.py` | Not Reviewed | Legacy | — |
| 326 | `shivanyams/backend/apps/portal/tests/test_published_content_audit.py` | Not Reviewed | Legacy | — |
| 327 | `shivanyams/backend/apps/portal/tests/test_readability_quality.py` | Not Reviewed | Legacy | — |
| 328 | `shivanyams/backend/apps/portal/tests/test_seo_measurements.py` | Not Reviewed | Legacy | — |
| 329 | `shivanyams/backend/apps/portal/tests/test_seo_page_report.py` | Not Reviewed | Legacy | — |
| 330 | `shivanyams/backend/apps/portal/tests/test_source_quality.py` | Not Reviewed | Legacy | — |
| 331 | `shivanyams/backend/apps/portal/tests/test_staff_dashboard.py` | Not Reviewed | Legacy | — |
| 332 | `shivanyams/backend/apps/portal/tests/test_staff_management.py` | Not Reviewed | Legacy | — |
| 333 | `shivanyams/backend/apps/portal/tests/test_staff_security.py` | Not Reviewed | Legacy | — |
| 334 | `shivanyams/backend/apps/portal/tests/test_staff_shared_editor.py` | Not Reviewed | Legacy | — |
| 335 | `shivanyams/backend/apps/portal/tests/test_staff_statistics.py` | Not Reviewed | Legacy | — |
| 336 | `shivanyams/backend/apps/portal/tests/test_staff_statistics_security.py` | Not Reviewed | Legacy | — |
| 337 | `shivanyams/backend/apps/portal/tests/test_staff_submissions.py` | Not Reviewed | Legacy | — |
| 338 | `shivanyams/backend/apps/portal/tests/test_staff_welcome.py` | Not Reviewed | Legacy | — |
| 339 | `shivanyams/backend/apps/portal/tests/test_statistics_audit_command.py` | Not Reviewed | Legacy | — |
| 340 | `shivanyams/backend/apps/portal/tests/test_statistics_records.py` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 341 | `shivanyams/backend/apps/portal/tests/test_statistics_v2.py` | Not Reviewed | Legacy | — |
| 342 | `shivanyams/backend/apps/portal/tests/test_template_quality.py` | Not Reviewed | Legacy | — |
| 343 | `shivanyams/backend/apps/portal/tests/test_traffic_classification.py` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 344 | `shivanyams/backend/apps/portal/tests/test_traffic_load.py` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 345 | `shivanyams/backend/apps/portal/tests/test_traffic_performance.py` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 346 | `shivanyams/backend/apps/portal/tests/test_traffic_periods.py` | Not Reviewed | Legacy | — |
| 347 | `shivanyams/backend/apps/portal/tests/test_traffic_totals.py` | Not Reviewed | Legacy | — |
| 348 | `shivanyams/backend/apps/portal/tests/test_translation_readiness.py` | Not Reviewed | Legacy | — |
| 349 | `shivanyams/backend/apps/portal/tests/test_videos.py` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 350 | `shivanyams/backend/apps/portal/tests/test_visitor_identity.py` | Not Reviewed | Legacy | — |
| 351 | `shivanyams/backend/apps/portal/tests/test_website_statistics_levels.py` | Not Reviewed | Legacy | — |
| 352 | `shivanyams/backend/apps/portal/traffic_classification.py` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 353 | `shivanyams/backend/apps/portal/traffic_statistics.py` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 354 | `shivanyams/backend/apps/portal/translation_readiness.py` | Not Reviewed | Legacy | — |
| 355 | `shivanyams/backend/apps/portal/urls.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 356 | `shivanyams/backend/apps/portal/video_dates.py` | Not Reviewed | Legacy | — |
| 357 | `shivanyams/backend/apps/portal/views.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 358 | `shivanyams/backend/apps/portal/visitor_analytics.py` | Not Reviewed | Legacy | Cleanup Pending / Organized |
| 359 | `shivanyams/backend/apps/portal/visitor_profile.py` | Not Reviewed | Legacy | — |
| 360 | `shivanyams/backend/apps/portal/workflow.py` | Cleanup Pending | Legacy | — |
| 361 | `shivanyams/backend/config/__init__.py` | Clean | Organized | — |
| 362 | `shivanyams/backend/config/asgi.py` | Clean | Organized | — |
| 363 | `shivanyams/backend/config/settings.py` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 364 | `shivanyams/backend/config/urls.py` | Cleanup Pending | Organized | — |
| 365 | `shivanyams/backend/config/wsgi.py` | Clean | Organized | — |
| 366 | `shivanyams/backend/manage.py` | Clean | Organized | — |
| 367 | `shivanyams/backend/requirements-container.txt` | Not Reviewed | Legacy | — |
| 368 | `shivanyams/backend/requirements.txt` | Not Reviewed | Legacy | Clean / Organized |
| 369 | `shivanyams/backend/ruff.toml` | Cleanup Pending | Legacy | — |
| 370 | `shivanyams/backend/vendor/pillow/CVE-2026-137940.patch` | Not Reviewed | Legacy | — |
| 371 | `shivanyams/backend/vendor/pillow/LICENSE` | Not Reviewed | Legacy | — |
| 372 | `shivanyams/backend/vendor/pillow/README.md` | Not Reviewed | Legacy | — |
| 373 | `shivanyams/backend/vendor/pillow/pillow-13.0.0+shivanya.1-cp312-cp312-linux_x86_64.whl` | Not Reviewed | Legacy | — |
| 374 | `shivanyams/backend/vendor/pillow/verify-pillow.py` | Not Reviewed | Legacy | — |
| 375 | `shivanyams/compose.yml` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 376 | `shivanyams/deploy/README.md` | Cleanup Pending | Legacy | — |
| 377 | `shivanyams/deploy/compose.db.yml` | Cleanup Pending | Legacy | — |
| 378 | `shivanyams/deploy/google-credentials-disabled.json` | Not Reviewed | Legacy | — |
| 379 | `shivanyams/deploy/init-db.sh` | Cleanup Pending | Legacy | — |
| 380 | `shivanyams/deploy/manage.sh` | Cleanup Pending | Legacy | — |
| 381 | `shivanyams/docs/ACHIEVEMENTS-V2.md` | Not Reviewed | Legacy | — |
| 382 | `shivanyams/docs/ADSENSE-INTEGRATION.md` | Not Reviewed | Legacy | — |
| 383 | `shivanyams/docs/PRODUCTION-LAUNCH.md` | Cleanup Pending | Organized | — |
| 384 | `shivanyams/docs/SEO-AND-AI-SEARCH.md` | Clean | Organized | — |
| 385 | `shivanyams/docs/SEO-V2.md` | Not Reviewed | Legacy | — |
| 386 | `shivanyams/docs/admin-statistics-final-verification.md` | Not Reviewed | Legacy | — |
| 387 | `shivanyams/docs/admin-statistics-step-2.md` | Not Reviewed | Legacy | — |
| 388 | `shivanyams/docs/admin-statistics-step-3.md` | Not Reviewed | Legacy | — |
| 389 | `shivanyams/docs/admin-statistics-step-4.md` | Not Reviewed | Legacy | — |
| 390 | `shivanyams/docs/article-image-storage.md` | Not Reviewed | Legacy | — |
| 391 | `shivanyams/docs/content-automation-readiness.md` | Cleanup Pending | Legacy | — |
| 392 | `shivanyams/docs/content-notification-ai.md` | Cleanup Pending | Legacy | — |
| 393 | `shivanyams/docs/content-notification-scheduler.md` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 394 | `shivanyams/docs/content-quality-v1.2.1-checklist.md` | Not Reviewed | Legacy | — |
| 395 | `shivanyams/docs/content-revision-v2-phase-1.md` | Not Reviewed | Legacy | — |
| 396 | `shivanyams/docs/content-versioning.md` | Not Reviewed | Legacy | — |
| 397 | `shivanyams/docs/preview-status-sidebar.md` | Not Reviewed | Legacy | — |
| 398 | `shivanyams/docs/seo-search-console-phase-1.md` | Not Reviewed | Legacy | — |
| 399 | `shivanyams/docs/seo-search-console-phase-3.md` | Not Reviewed | Legacy | — |
| 400 | `shivanyams/docs/seo-video-upload-date.md` | Not Reviewed | Legacy | — |
| 401 | `shivanyams/docs/shared-post-management-table.md` | Not Reviewed | Legacy | — |
| 402 | `shivanyams/docs/staff-dashboard-layout.md` | Not Reviewed | Legacy | — |
| 403 | `shivanyams/docs/staff-management-phase-1.md` | Not Reviewed | Legacy | — |
| 404 | `shivanyams/docs/staff-management-phase-2.md` | Not Reviewed | Legacy | — |
| 405 | `shivanyams/docs/staff-management-phase-3.md` | Not Reviewed | Legacy | — |
| 406 | `shivanyams/docs/staff-management-phase-4.md` | Not Reviewed | Legacy | — |
| 407 | `shivanyams/docs/staff-management-phase-5.md` | Not Reviewed | Legacy | — |
| 408 | `shivanyams/docs/staff-management-phase-6.md` | Not Reviewed | Legacy | — |
| 409 | `shivanyams/docs/staff-post-scope.md` | Not Reviewed | Legacy | — |
| 410 | `shivanyams/docs/staff-preview-and-approval-lock.md` | Not Reviewed | Legacy | — |
| 411 | `shivanyams/docs/staff-role-based-access-plan.md` | Not Reviewed | Legacy | — |
| 412 | `shivanyams/docs/staff-role-implementation.md` | Not Reviewed | Legacy | — |
| 413 | `shivanyams/docs/staff-welcome.md` | Not Reviewed | Legacy | — |
| 414 | `shivanyams/eslint.config.mjs` | Clean | Organized | — |
| 415 | `shivanyams/next.config.ts` | Cleanup Pending | Legacy | — |
| 416 | `shivanyams/package-lock.json` | Not Reviewed | Legacy | Clean / Organized |
| 417 | `shivanyams/package.json` | Not Reviewed | Legacy | Clean / Organized |
| 418 | `shivanyams/plugin-mcp/.agents/plugins/marketplace.json` | Not Reviewed | Legacy | — |
| 419 | `shivanyams/plugin-mcp/README.md` | Not Reviewed | Legacy | — |
| 420 | `shivanyams/plugin-mcp/plugins/shivanyams/.codex-plugin/plugin.json` | Not Reviewed | Legacy | — |
| 421 | `shivanyams/plugin-mcp/plugins/shivanyams/mcp.json` | Not Reviewed | Legacy | — |
| 422 | `shivanyams/plugin-mcp/plugins/shivanyams/plugin.json` | Not Reviewed | Legacy | — |
| 423 | `shivanyams/plugin-mcp/requirements.txt` | Not Reviewed | Legacy | — |
| 424 | `shivanyams/plugin-mcp/server.py` | Not Reviewed | Legacy | — |
| 425 | `shivanyams/public/89410c3a9c534183be63670f796892f5.txt` | Not Reviewed | Legacy | — |
| 426 | `shivanyams/public/ads.txt` | Not Reviewed | Legacy | — |
| 427 | `shivanyams/public/favicon.ico` | Cleanup Pending | Legacy | — |
| 428 | `shivanyams/public/favicons/v2/favicon-128x128.png` | Cleanup Pending | Legacy | — |
| 429 | `shivanyams/public/favicons/v2/favicon-16x16.png` | Cleanup Pending | Legacy | — |
| 430 | `shivanyams/public/favicons/v2/favicon-180x180.png` | Cleanup Pending | Legacy | — |
| 431 | `shivanyams/public/favicons/v2/favicon-192x192.png` | Cleanup Pending | Legacy | — |
| 432 | `shivanyams/public/favicons/v2/favicon-256x256.png` | Cleanup Pending | Legacy | — |
| 433 | `shivanyams/public/favicons/v2/favicon-32x32.png` | Cleanup Pending | Legacy | — |
| 434 | `shivanyams/public/favicons/v2/favicon-48x48.png` | Cleanup Pending | Legacy | — |
| 435 | `shivanyams/public/favicons/v2/favicon-512x512.png` | Cleanup Pending | Legacy | — |
| 436 | `shivanyams/public/favicons/v2/favicon-64x64.png` | Cleanup Pending | Legacy | — |
| 437 | `shivanyams/public/favicons/v2/favicon-96x96.png` | Cleanup Pending | Legacy | — |
| 438 | `shivanyams/public/fonts/Hind-Bold.ttf` | Clean | Organized | — |
| 439 | `shivanyams/public/fonts/Hind-Bold.woff2` | Not Reviewed | Legacy | — |
| 440 | `shivanyams/public/fonts/Hind-Medium.ttf` | Clean | Organized | — |
| 441 | `shivanyams/public/fonts/Hind-Medium.woff2` | Not Reviewed | Legacy | — |
| 442 | `shivanyams/public/fonts/Hind-Regular.ttf` | Clean | Organized | — |
| 443 | `shivanyams/public/fonts/Hind-Regular.woff2` | Not Reviewed | Legacy | — |
| 444 | `shivanyams/public/fonts/Hind-SemiBold.ttf` | Clean | Organized | — |
| 445 | `shivanyams/public/fonts/Hind-SemiBold.woff2` | Not Reviewed | Legacy | — |
| 446 | `shivanyams/public/fonts/OFL-Hind.txt` | Clean | Organized | — |
| 447 | `shivanyams/public/images/404/404-480.webp` | Cleanup Pending | Legacy | — |
| 448 | `shivanyams/public/images/404/404-640.webp` | Cleanup Pending | Legacy | — |
| 449 | `shivanyams/public/images/404/404-960.webp` | Cleanup Pending | Legacy | — |
| 450 | `shivanyams/public/images/admit-cards/admit-cards-480.webp` | Cleanup Pending | Legacy | — |
| 451 | `shivanyams/public/images/admit-cards/admit-cards-640.webp` | Cleanup Pending | Legacy | — |
| 452 | `shivanyams/public/images/admit-cards/admit-cards-960.webp` | Cleanup Pending | Legacy | — |
| 453 | `shivanyams/public/images/exams/exams-480.webp` | Cleanup Pending | Legacy | — |
| 454 | `shivanyams/public/images/exams/exams-640.webp` | Cleanup Pending | Legacy | — |
| 455 | `shivanyams/public/images/exams/exams-960.webp` | Cleanup Pending | Legacy | — |
| 456 | `shivanyams/public/images/guides/guides-480.webp` | Cleanup Pending | Legacy | — |
| 457 | `shivanyams/public/images/guides/guides-640.webp` | Cleanup Pending | Legacy | — |
| 458 | `shivanyams/public/images/guides/guides-960.webp` | Cleanup Pending | Legacy | — |
| 459 | `shivanyams/public/images/hero/hero-1440.webp` | Cleanup Pending | Legacy | — |
| 460 | `shivanyams/public/images/hero/hero-2048.webp` | Cleanup Pending | Legacy | — |
| 461 | `shivanyams/public/images/hero/hero-960.webp` | Cleanup Pending | Legacy | — |
| 462 | `shivanyams/public/images/jobs/jobs-480.webp` | Cleanup Pending | Legacy | — |
| 463 | `shivanyams/public/images/jobs/jobs-640.webp` | Cleanup Pending | Legacy | — |
| 464 | `shivanyams/public/images/jobs/jobs-960.webp` | Cleanup Pending | Legacy | — |
| 465 | `shivanyams/public/images/logo/logo-1263.webp` | Cleanup Pending | Legacy | — |
| 466 | `shivanyams/public/images/logo/logo-128.webp` | Cleanup Pending | Legacy | — |
| 467 | `shivanyams/public/images/logo/logo-256.webp` | Cleanup Pending | Legacy | — |
| 468 | `shivanyams/public/images/logo/logo-512.png` | Cleanup Pending | Legacy | — |
| 469 | `shivanyams/public/images/results/results-480.webp` | Cleanup Pending | Legacy | — |
| 470 | `shivanyams/public/images/results/results-640.webp` | Cleanup Pending | Legacy | — |
| 471 | `shivanyams/public/images/results/results-960.webp` | Cleanup Pending | Legacy | — |
| 472 | `shivanyams/public/images/schemes/schemes-480.webp` | Cleanup Pending | Legacy | — |
| 473 | `shivanyams/public/images/schemes/schemes-640.webp` | Cleanup Pending | Legacy | — |
| 474 | `shivanyams/public/images/schemes/schemes-960.webp` | Cleanup Pending | Legacy | — |
| 475 | `shivanyams/public/images/tools/tools-480.webp` | Cleanup Pending | Legacy | — |
| 476 | `shivanyams/public/images/tools/tools-640.webp` | Cleanup Pending | Legacy | — |
| 477 | `shivanyams/public/images/tools/tools-960.webp` | Cleanup Pending | Legacy | — |
| 478 | `shivanyams/public/images/videos/videos-480.webp` | Cleanup Pending | Legacy | — |
| 479 | `shivanyams/public/images/videos/videos-640.webp` | Cleanup Pending | Legacy | — |
| 480 | `shivanyams/public/images/videos/videos-960.webp` | Cleanup Pending | Legacy | — |
| 481 | `shivanyams/public/pdf-engine/worker.js` | Cleanup Pending | Legacy | — |
| 482 | `shivanyams/public/post-export/worker.mjs` | Not Reviewed | Legacy | — |
| 483 | `shivanyams/public/post-export/zip.mjs` | Not Reviewed | Legacy | — |
| 484 | `shivanyams/public/theme-init.js` | Clean | Organized | — |
| 485 | `shivanyams/scripts/audit-all-html-sizes.mjs` | Not Reviewed | Legacy | — |
| 486 | `shivanyams/scripts/audit-browser-navigation.mjs` | Not Reviewed | Legacy | — |
| 487 | `shivanyams/scripts/audit-flight-fields.mjs` | Not Reviewed | Legacy | — |
| 488 | `shivanyams/scripts/audit-html-payload.mjs` | Cleanup Pending | Organized | — |
| 489 | `shivanyams/scripts/audit-public-routes.mjs` | Not Reviewed | Legacy | — |
| 490 | `shivanyams/scripts/audit-seo.py` | Not Reviewed | Legacy | — |
| 491 | `shivanyams/scripts/audit-ssr-content.mjs` | Not Reviewed | Legacy | — |
| 492 | `shivanyams/scripts/backup-db.sh` | Not Reviewed | Legacy | — |
| 493 | `shivanyams/scripts/benchmark-public-api.mjs` | Not Reviewed | Legacy | — |
| 494 | `shivanyams/scripts/optimize-hind-fonts.py` | Not Reviewed | Legacy | — |
| 495 | `shivanyams/scripts/prepare-pdf-assets.mjs` | Cleanup Pending | Legacy | — |
| 496 | `shivanyams/scripts/prepare-standalone.mjs` | Not Reviewed | Legacy | — |
| 497 | `shivanyams/scripts/refresh-video-thumbnails.mjs` | Not Reviewed | Legacy | — |
| 498 | `shivanyams/scripts/restore-db.sh` | Not Reviewed | Legacy | — |
| 499 | `shivanyams/scripts/test_audit_seo.py` | Not Reviewed | Legacy | — |
| 500 | `shivanyams/scripts/verify-adsense.mjs` | Not Reviewed | Legacy | — |
| 501 | `shivanyams/scripts/verify-favicons.mjs` | Not Reviewed | Legacy | — |
| 502 | `shivanyams/scripts/verify-frontend.mjs` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 503 | `shivanyams/scripts/verify-performance-release.mjs` | Not Reviewed | Legacy | — |
| 504 | `shivanyams/src/app/about/page.tsx` | Clean | Organized | — |
| 505 | `shivanyams/src/app/admin/AdminDashboard.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 506 | `shivanyams/src/app/admin/achievements/page.tsx` | Not Reviewed | Legacy | — |
| 507 | `shivanyams/src/app/admin/add-content/page.tsx` | Cleanup Pending | Legacy | — |
| 508 | `shivanyams/src/app/admin/add-post/page.tsx` | Clean | Organized | — |
| 509 | `shivanyams/src/app/admin/admin-utils.ts` | Not Reviewed | Legacy | Clean / Organized |
| 510 | `shivanyams/src/app/admin/comments/AdminCommentsPage.tsx` | Not Reviewed | Legacy | — |
| 511 | `shivanyams/src/app/admin/comments/page.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 512 | `shivanyams/src/app/admin/contact-messages/AdminContactMessagesPage.tsx` | Not Reviewed | Legacy | — |
| 513 | `shivanyams/src/app/admin/contact-messages/page.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 514 | `shivanyams/src/app/admin/edit-post/[kind]/[slug]/page.tsx` | Not Reviewed | Legacy | Clean / Organized |
| 515 | `shivanyams/src/app/admin/engagement/[postId]/page.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 516 | `shivanyams/src/app/admin/layout.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 517 | `shivanyams/src/app/admin/notifications/ContentNotificationsWorkspace.tsx` | Not Reviewed | Legacy | — |
| 518 | `shivanyams/src/app/admin/notifications/[id]/page.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 519 | `shivanyams/src/app/admin/notifications/page.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 520 | `shivanyams/src/app/admin/page.tsx` | Cleanup Pending | Legacy | — |
| 521 | `shivanyams/src/app/admin/preview/[kind]/[slug]/page.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 522 | `shivanyams/src/app/admin/preview/submission/[id]/page.tsx` | Not Reviewed | Legacy | — |
| 523 | `shivanyams/src/app/admin/questions/AdminQuestionsPage.tsx` | Not Reviewed | Legacy | — |
| 524 | `shivanyams/src/app/admin/questions/page.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 525 | `shivanyams/src/app/admin/reports/AdminReportsPage.tsx` | Not Reviewed | Legacy | — |
| 526 | `shivanyams/src/app/admin/reports/page.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 527 | `shivanyams/src/app/admin/seo/ExternalSeoMetrics.tsx` | Not Reviewed | Legacy | — |
| 528 | `shivanyams/src/app/admin/seo/adsense-readiness/page.tsx` | Not Reviewed | Legacy | — |
| 529 | `shivanyams/src/app/admin/seo/content-audit/content-audit.css` | Not Reviewed | Legacy | — |
| 530 | `shivanyams/src/app/admin/seo/content-audit/page.tsx` | Not Reviewed | Legacy | — |
| 531 | `shivanyams/src/app/admin/seo/page.tsx` | Not Reviewed | Legacy | — |
| 532 | `shivanyams/src/app/admin/seo/review/page.tsx` | Not Reviewed | Legacy | — |
| 533 | `shivanyams/src/app/admin/seo/website-audit.ts` | Not Reviewed | Legacy | — |
| 534 | `shivanyams/src/app/admin/staff/ManageStaff.tsx` | Not Reviewed | Legacy | — |
| 535 | `shivanyams/src/app/admin/staff/[id]/manage/page.tsx` | Not Reviewed | Legacy | — |
| 536 | `shivanyams/src/app/admin/staff/page.tsx` | Not Reviewed | Legacy | — |
| 537 | `shivanyams/src/app/admin/staff/review/page.tsx` | Not Reviewed | Legacy | — |
| 538 | `shivanyams/src/app/admin/staff/statistics/page.tsx` | Not Reviewed | Legacy | — |
| 539 | `shivanyams/src/app/admin/statistics/AdvancedStatistics.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 540 | `shivanyams/src/app/admin/statistics/AudienceStatistics.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 541 | `shivanyams/src/app/admin/statistics/ContentStatistics.tsx` | Not Reviewed | Legacy | — |
| 542 | `shivanyams/src/app/admin/statistics/EngagementReports.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 543 | `shivanyams/src/app/admin/statistics/NonPublicStatistics.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 544 | `shivanyams/src/app/admin/statistics/StatisticsAccess.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 545 | `shivanyams/src/app/admin/statistics/StatisticsCardDetails.tsx` | Not Reviewed | Legacy | — |
| 546 | `shivanyams/src/app/admin/statistics/StatisticsCardGrid.tsx` | Not Reviewed | Legacy | — |
| 547 | `shivanyams/src/app/admin/statistics/StatisticsCards.tsx` | Not Reviewed | Legacy | Cleanup Pending / Organized |
| 548 | `shivanyams/src/app/admin/statistics/StatisticsPageClient.tsx` | Not Reviewed | Legacy | — |
| 549 | `shivanyams/src/app/admin/statistics/StatisticsRecordClient.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 550 | `shivanyams/src/app/admin/statistics/TrafficStatistics.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 551 | `shivanyams/src/app/admin/statistics/VisitorActivityProfile.tsx` | Not Reviewed | Legacy | — |
| 552 | `shivanyams/src/app/admin/statistics/VisitorBehaviour.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 553 | `shivanyams/src/app/admin/statistics/page.tsx` | Cleanup Pending | Organized | — |
| 554 | `shivanyams/src/app/admin/statistics/records/[metric]/page.tsx` | Not Reviewed | Legacy | — |
| 555 | `shivanyams/src/app/admin/statistics/statistics-api.ts` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 556 | `shivanyams/src/app/admin/statistics/statistics-grid-layout.ts` | Not Reviewed | Legacy | — |
| 557 | `shivanyams/src/app/admin/statistics/statistics-navigation.test.mjs` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 558 | `shivanyams/src/app/admin/statistics/statistics-navigation.ts` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 559 | `shivanyams/src/app/admin/statistics/statistics-record-config.ts` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 560 | `shivanyams/src/app/admin/statistics/statistics-refresh.ts` | Not Reviewed | Legacy | — |
| 561 | `shivanyams/src/app/admin/statistics/statistics.css` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 562 | `shivanyams/src/app/admin/tags/AdminTagsPage.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 563 | `shivanyams/src/app/admin/tags/page.tsx` | Clean | Organized | — |
| 564 | `shivanyams/src/app/admit-cards/[slug]/page.tsx` | Clean | Organized | — |
| 565 | `shivanyams/src/app/admit-cards/page.tsx` | Clean | Organized | — |
| 566 | `shivanyams/src/app/admit-cards/rss.xml/route.ts` | Not Reviewed | Legacy | — |
| 567 | `shivanyams/src/app/batch-examination/page.tsx` | Clean | Organized | — |
| 568 | `shivanyams/src/app/contact/page.tsx` | Clean | Organized | — |
| 569 | `shivanyams/src/app/disclaimer/page.tsx` | Clean | Organized | — |
| 570 | `shivanyams/src/app/examination/[slug]/page.tsx` | Clean | Organized | — |
| 571 | `shivanyams/src/app/examination/page.tsx` | Clean | Organized | — |
| 572 | `shivanyams/src/app/exams/[slug]/page.tsx` | Not Reviewed | Legacy | — |
| 573 | `shivanyams/src/app/exams/page.tsx` | Clean | Organized | — |
| 574 | `shivanyams/src/app/exams/rss.xml/route.ts` | Not Reviewed | Legacy | — |
| 575 | `shivanyams/src/app/feedback/page.tsx` | Clean | Organized | — |
| 576 | `shivanyams/src/app/guides/[slug]/page.tsx` | Clean | Organized | — |
| 577 | `shivanyams/src/app/guides/page.tsx` | Clean | Organized | — |
| 578 | `shivanyams/src/app/guides/rss.xml/route.ts` | Not Reviewed | Legacy | — |
| 579 | `shivanyams/src/app/jobs/[slug]/page.tsx` | Clean | Organized | — |
| 580 | `shivanyams/src/app/jobs/page.tsx` | Clean | Organized | — |
| 581 | `shivanyams/src/app/jobs/related/[filterType]/[slug]/page.tsx` | Clean | Organized | — |
| 582 | `shivanyams/src/app/jobs/related/layout.tsx` | Not Reviewed | Legacy | — |
| 583 | `shivanyams/src/app/jobs/rss.xml/route.ts` | Not Reviewed | Legacy | — |
| 584 | `shivanyams/src/app/layout.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 585 | `shivanyams/src/app/ledger/accounts/page.tsx` | Cleanup Pending | Legacy | — |
| 586 | `shivanyams/src/app/ledger/layout.tsx` | Not Reviewed | Legacy | — |
| 587 | `shivanyams/src/app/ledger/ledger.module.css` | Cleanup Pending | Legacy | — |
| 588 | `shivanyams/src/app/ledger/page.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 589 | `shivanyams/src/app/ledger/setup/page.tsx` | Cleanup Pending | Legacy | — |
| 590 | `shivanyams/src/app/ledger/transactions/page.tsx` | Cleanup Pending | Legacy | — |
| 591 | `shivanyams/src/app/manifest.ts` | Cleanup Pending | Legacy | — |
| 592 | `shivanyams/src/app/not-found.tsx` | Not Reviewed | Legacy | — |
| 593 | `shivanyams/src/app/page.tsx` | Not Reviewed | Legacy | Cleanup Pending / Organized |
| 594 | `shivanyams/src/app/privacy/page.tsx` | Clean | Organized | — |
| 595 | `shivanyams/src/app/results/[slug]/page.tsx` | Clean | Organized | — |
| 596 | `shivanyams/src/app/results/page.tsx` | Clean | Organized | — |
| 597 | `shivanyams/src/app/results/rss.xml/route.ts` | Not Reviewed | Legacy | — |
| 598 | `shivanyams/src/app/robots.ts` | Cleanup Pending | Legacy | — |
| 599 | `shivanyams/src/app/rss.xml/route.ts` | Not Reviewed | Legacy | — |
| 600 | `shivanyams/src/app/saved/layout.tsx` | Not Reviewed | Legacy | — |
| 601 | `shivanyams/src/app/saved/page.tsx` | Clean | Organized | — |
| 602 | `shivanyams/src/app/schemes/[slug]/page.tsx` | Clean | Organized | — |
| 603 | `shivanyams/src/app/schemes/page.tsx` | Clean | Organized | — |
| 604 | `shivanyams/src/app/schemes/rss.xml/route.ts` | Not Reviewed | Legacy | — |
| 605 | `shivanyams/src/app/search/layout.tsx` | Not Reviewed | Legacy | — |
| 606 | `shivanyams/src/app/search/page.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 607 | `shivanyams/src/app/sitemap.ts` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 608 | `shivanyams/src/app/sitemap/page.tsx` | Not Reviewed | Legacy | — |
| 609 | `shivanyams/src/app/staff/achievements/page.tsx` | Not Reviewed | Legacy | — |
| 610 | `shivanyams/src/app/staff/content-hub/page.tsx` | Not Reviewed | Legacy | — |
| 611 | `shivanyams/src/app/staff/editor/page.tsx` | Not Reviewed | Legacy | — |
| 612 | `shivanyams/src/app/staff/features/[feature]/page.tsx` | Not Reviewed | Legacy | — |
| 613 | `shivanyams/src/app/staff/layout.tsx` | Not Reviewed | Legacy | — |
| 614 | `shivanyams/src/app/staff/page.tsx` | Not Reviewed | Legacy | — |
| 615 | `shivanyams/src/app/staff/post-statistics/[id]/page.tsx` | Not Reviewed | Legacy | — |
| 616 | `shivanyams/src/app/staff/preview/[kind]/[id]/page.tsx` | Not Reviewed | Legacy | — |
| 617 | `shivanyams/src/app/staff/revisions/page.tsx` | Not Reviewed | Legacy | — |
| 618 | `shivanyams/src/app/staff/seo/adsense-readiness/page.tsx` | Not Reviewed | Legacy | — |
| 619 | `shivanyams/src/app/staff/seo/content-audit/page.tsx` | Not Reviewed | Legacy | — |
| 620 | `shivanyams/src/app/staff/seo/corrections/page.tsx` | Not Reviewed | Legacy | — |
| 621 | `shivanyams/src/app/staff/seo/page.tsx` | Not Reviewed | Legacy | — |
| 622 | `shivanyams/src/app/staff/statistics/page.tsx` | Not Reviewed | Legacy | — |
| 623 | `shivanyams/src/app/staff/submissions/page.tsx` | Not Reviewed | Legacy | — |
| 624 | `shivanyams/src/app/staff/website-statistics/page.tsx` | Not Reviewed | Legacy | — |
| 625 | `shivanyams/src/app/tags/[slug]/page.tsx` | Not Reviewed | Legacy | Clean / Organized |
| 626 | `shivanyams/src/app/tags/layout.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 627 | `shivanyams/src/app/tags/page.tsx` | Not Reviewed | Legacy | Clean / Organized |
| 628 | `shivanyams/src/app/terms/page.tsx` | Clean | Organized | — |
| 629 | `shivanyams/src/app/tools/[slug]/page.tsx` | Clean | Organized | — |
| 630 | `shivanyams/src/app/tools/page.tsx` | Clean | Organized | — |
| 631 | `shivanyams/src/app/tools/rss.xml/route.ts` | Not Reviewed | Legacy | — |
| 632 | `shivanyams/src/app/unsubscribe/layout.tsx` | Not Reviewed | Legacy | — |
| 633 | `shivanyams/src/app/unsubscribe/page.tsx` | Not Reviewed | Legacy | — |
| 634 | `shivanyams/src/app/updates/page.tsx` | Not Reviewed | Legacy | — |
| 635 | `shivanyams/src/app/useful-links/page.tsx` | Cleanup Pending | Legacy | — |
| 636 | `shivanyams/src/app/video-thumbnails/[file]/route.ts` | Not Reviewed | Legacy | — |
| 637 | `shivanyams/src/app/videos/[slug]/page.tsx` | Clean | Organized | — |
| 638 | `shivanyams/src/app/videos/page.tsx` | Clean | Organized | — |
| 639 | `shivanyams/src/app/videos/rss.xml/route.ts` | Not Reviewed | Legacy | — |
| 640 | `shivanyams/src/components/achievements/AchievementAdminSettings.tsx` | Not Reviewed | Legacy | — |
| 641 | `shivanyams/src/components/achievements/AchievementBadge.tsx` | Not Reviewed | Legacy | — |
| 642 | `shivanyams/src/components/achievements/AchievementInbox.tsx` | Not Reviewed | Legacy | — |
| 643 | `shivanyams/src/components/achievements/AchievementLoadingSkeleton.tsx` | Not Reviewed | Legacy | — |
| 644 | `shivanyams/src/components/achievements/AchievementProgress.tsx` | Not Reviewed | Legacy | — |
| 645 | `shivanyams/src/components/achievements/AchievementTimeline.tsx` | Not Reviewed | Legacy | — |
| 646 | `shivanyams/src/components/achievements/AchievementsDashboard.tsx` | Not Reviewed | Legacy | — |
| 647 | `shivanyams/src/components/achievements/achievement-export.ts` | Not Reviewed | Legacy | — |
| 648 | `shivanyams/src/components/achievements/achievement-types.ts` | Not Reviewed | Legacy | — |
| 649 | `shivanyams/src/components/achievements/achievements-api.ts` | Not Reviewed | Legacy | — |
| 650 | `shivanyams/src/components/achievements/achievements.css` | Not Reviewed | Legacy | — |
| 651 | `shivanyams/src/components/admin/AdminBarChart.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 652 | `shivanyams/src/components/admin/AdminLoadingSkeleton.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 653 | `shivanyams/src/components/admin/AdminNotificationCount.tsx` | Not Reviewed | Legacy | — |
| 654 | `shivanyams/src/components/admin/AdsenseReadiness.css` | Not Reviewed | Legacy | — |
| 655 | `shivanyams/src/components/admin/AdsenseReadinessPanel.tsx` | Not Reviewed | Legacy | — |
| 656 | `shivanyams/src/components/admin/AnalyticsExplorer.css` | Not Reviewed | Legacy | — |
| 657 | `shivanyams/src/components/admin/AnalyticsExplorer.tsx` | Not Reviewed | Legacy | — |
| 658 | `shivanyams/src/components/admin/AnimatedNumber.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 659 | `shivanyams/src/components/admin/ArticleImageUpload.tsx` | Not Reviewed | Legacy | — |
| 660 | `shivanyams/src/components/admin/ContentAuditEvidence.css` | Not Reviewed | Legacy | — |
| 661 | `shivanyams/src/components/admin/ContentAuditEvidence.tsx` | Not Reviewed | Legacy | — |
| 662 | `shivanyams/src/components/admin/ContentQualityAuditButton.tsx` | Not Reviewed | Legacy | — |
| 663 | `shivanyams/src/components/admin/ExportManager.tsx` | Not Reviewed | Legacy | — |
| 664 | `shivanyams/src/components/admin/ManagementLayout.tsx` | Not Reviewed | Legacy | — |
| 665 | `shivanyams/src/components/admin/ModalCloseButton.tsx` | Not Reviewed | Legacy | — |
| 666 | `shivanyams/src/components/admin/PostEditor.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 667 | `shivanyams/src/components/admin/PostEditorSeoAnalysis.tsx` | Not Reviewed | Legacy | — |
| 668 | `shivanyams/src/components/admin/PostManagementTable.tsx` | Not Reviewed | Legacy | — |
| 669 | `shivanyams/src/components/admin/PostSeoAuditModal.tsx` | Not Reviewed | Legacy | — |
| 670 | `shivanyams/src/components/admin/PostTransfer.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 671 | `shivanyams/src/components/admin/PostVersionBadge.tsx` | Not Reviewed | Legacy | — |
| 672 | `shivanyams/src/components/admin/PreviewLoadingSkeleton.tsx` | Not Reviewed | Legacy | — |
| 673 | `shivanyams/src/components/admin/PreviewOwnPosts.tsx` | Not Reviewed | Legacy | — |
| 674 | `shivanyams/src/components/admin/PreviewStatusBadges.tsx` | Not Reviewed | Legacy | — |
| 675 | `shivanyams/src/components/admin/ResponsiveNumber.css` | Not Reviewed | Legacy | — |
| 676 | `shivanyams/src/components/admin/ResponsiveNumber.tsx` | Not Reviewed | Legacy | — |
| 677 | `shivanyams/src/components/admin/RevisionConflict.tsx` | Not Reviewed | Legacy | — |
| 678 | `shivanyams/src/components/admin/RevisionHistory.tsx` | Not Reviewed | Legacy | — |
| 679 | `shivanyams/src/components/admin/SeoAuditPanel.tsx` | Not Reviewed | Legacy | — |
| 680 | `shivanyams/src/components/admin/SeoCorrectionQueue.tsx` | Not Reviewed | Legacy | — |
| 681 | `shivanyams/src/components/admin/StaffAccessLoading.tsx` | Not Reviewed | Legacy | — |
| 682 | `shivanyams/src/components/admin/StaffContentWorkspace.tsx` | Not Reviewed | Legacy | — |
| 683 | `shivanyams/src/components/admin/StaffDocumentEditor.tsx` | Not Reviewed | Legacy | — |
| 684 | `shivanyams/src/components/admin/StaffStatisticsPanel.tsx` | Not Reviewed | Legacy | — |
| 685 | `shivanyams/src/components/admin/StaffSubmissionsPanel.tsx` | Not Reviewed | Legacy | — |
| 686 | `shivanyams/src/components/admin/StatisticsDetailDialog.css` | Not Reviewed | Legacy | — |
| 687 | `shivanyams/src/components/admin/StatisticsDetailDialog.tsx` | Not Reviewed | Legacy | — |
| 688 | `shivanyams/src/components/admin/StatisticsSkeleton.css` | Not Reviewed | Legacy | — |
| 689 | `shivanyams/src/components/admin/StatisticsSkeleton.tsx` | Not Reviewed | Legacy | — |
| 690 | `shivanyams/src/components/admin/SubmissionPreview.tsx` | Not Reviewed | Legacy | — |
| 691 | `shivanyams/src/components/admin/article-image-upload.css` | Not Reviewed | Legacy | — |
| 692 | `shivanyams/src/components/admin/content-audit-actions.test.mjs` | Not Reviewed | Legacy | — |
| 693 | `shivanyams/src/components/admin/content-audit-actions.ts` | Not Reviewed | Legacy | — |
| 694 | `shivanyams/src/components/admin/export-manager.css` | Not Reviewed | Legacy | — |
| 695 | `shivanyams/src/components/admin/export-zip.test.mjs` | Not Reviewed | Legacy | — |
| 696 | `shivanyams/src/components/admin/post-editor-seo.ts` | Not Reviewed | Legacy | — |
| 697 | `shivanyams/src/components/admitCard/AdmitCardsCharacters.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 698 | `shivanyams/src/components/admitCard/AdmitCardsPage.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 699 | `shivanyams/src/components/advertising/AdSenseArticle.tsx` | Not Reviewed | Legacy | — |
| 700 | `shivanyams/src/components/analytics/AnalyticsConsent.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 701 | `shivanyams/src/components/analytics/GoogleAnalytics.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 702 | `shivanyams/src/components/analytics/GuideCompletion.tsx` | Not Reviewed | Legacy | — |
| 703 | `shivanyams/src/components/analytics/MeasuredYouTube.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 704 | `shivanyams/src/components/analytics/PortalActivityTracker.tsx` | Not Reviewed | Legacy | — |
| 705 | `shivanyams/src/components/animation/Clock/PortalClock.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 706 | `shivanyams/src/components/animation/Clouds/Clouds.tsx` | Cleanup Pending | Legacy | — |
| 707 | `shivanyams/src/components/animation/Moon/Moon.tsx` | Cleanup Pending | Legacy | — |
| 708 | `shivanyams/src/components/animation/Moon/moon-astronomy.mjs` | Cleanup Pending | Legacy | — |
| 709 | `shivanyams/src/components/animation/Moon/moon-astronomy.test.mjs` | Cleanup Pending | Legacy | — |
| 710 | `shivanyams/src/components/animation/Stars/Stars.tsx` | Cleanup Pending | Legacy | — |
| 711 | `shivanyams/src/components/animation/Sun/Sun.tsx` | Cleanup Pending | Legacy | — |
| 712 | `shivanyams/src/components/examination/ExaminationCharacters.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 713 | `shivanyams/src/components/examination/ExaminationPage.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 714 | `shivanyams/src/components/examination/exam-copy.ts` | Cleanup Pending | Legacy | — |
| 715 | `shivanyams/src/components/guide/GuidesCharacters.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 716 | `shivanyams/src/components/guide/GuidesPage.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 717 | `shivanyams/src/components/jobs/JobsCharacters.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 718 | `shivanyams/src/components/jobs/JobsPage.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 719 | `shivanyams/src/components/portal/RelatedJobsPage.tsx` | Cleanup Pending | Legacy | — |
| 720 | `shivanyams/src/components/portal/TagsPage.tsx` | Cleanup Pending | Legacy | — |
| 721 | `shivanyams/src/components/portal/category/CategoryGrid.tsx` | Cleanup Pending | Legacy | — |
| 722 | `shivanyams/src/components/portal/category/CategoryPage.tsx` | Cleanup Pending | Legacy | — |
| 723 | `shivanyams/src/components/portal/category/PortalEmptyState.tsx` | Clean | Organized | — |
| 724 | `shivanyams/src/components/portal/category/ResponsiveCategoryHeroImage.tsx` | Not Reviewed | Legacy | — |
| 725 | `shivanyams/src/components/portal/context/PortalAuthContext.tsx` | Not Reviewed | Legacy | Clean / Organized |
| 726 | `shivanyams/src/components/portal/context/PortalLanguageContext.tsx` | Not Reviewed | Legacy | Clean / Organized |
| 727 | `shivanyams/src/components/portal/data/portal-data.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 728 | `shivanyams/src/components/portal/home/HeroSection.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 729 | `shivanyams/src/components/portal/home/HomePage.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 730 | `shivanyams/src/components/portal/home/UpdatesPage.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 731 | `shivanyams/src/components/portal/home/UpdatesSection.tsx` | Not Reviewed | Legacy | Cleanup Pending / Organized |
| 732 | `shivanyams/src/components/portal/home/hero-scene-config.ts` | Cleanup Pending | Legacy | — |
| 733 | `shivanyams/src/components/portal/home/hero-sky-palette.ts` | Cleanup Pending | Legacy | — |
| 734 | `shivanyams/src/components/portal/language/LanguageDropdown.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 735 | `shivanyams/src/components/portal/layout/BackToTop.tsx` | Cleanup Pending | Legacy | — |
| 736 | `shivanyams/src/components/portal/layout/PortalLayout.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 737 | `shivanyams/src/components/portal/layout/back-to-top.test.mjs` | Cleanup Pending | Legacy | — |
| 738 | `shivanyams/src/components/portal/layout/back-to-top.ts` | Cleanup Pending | Legacy | — |
| 739 | `shivanyams/src/components/portal/layout/footer/PortalFooter.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 740 | `shivanyams/src/components/portal/layout/footer/SiteMobileFooter.tsx` | Clean | Organized | — |
| 741 | `shivanyams/src/components/portal/layout/header/PortalHeader.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 742 | `shivanyams/src/components/portal/layout/header/PortalUserDropdown.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 743 | `shivanyams/src/components/portal/layout/sidebar/PortalSidebar.tsx` | Not Reviewed | Legacy | Clean / Organized |
| 744 | `shivanyams/src/components/portal/post/GlobalNotFoundPage.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 745 | `shivanyams/src/components/portal/post/NewsletterSubscribeButton.tsx` | Cleanup Pending | Legacy | — |
| 746 | `shivanyams/src/components/portal/post/PortalContentNotFound.tsx` | Clean | Organized | — |
| 747 | `shivanyams/src/components/portal/post/PortalPostDetail.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 748 | `shivanyams/src/components/portal/post/PortalSidebarSkeleton.tsx` | Not Reviewed | Legacy | — |
| 749 | `shivanyams/src/components/portal/post/PostCommentsSection.tsx` | Cleanup Pending | Legacy | — |
| 750 | `shivanyams/src/components/portal/post/PostEngagementActions.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 751 | `shivanyams/src/components/portal/post/PostFAQSection.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 752 | `shivanyams/src/components/portal/post/comment-moderation.ts` | Cleanup Pending | Organized | — |
| 753 | `shivanyams/src/components/portal/post/not-found-recommendations-config.ts` | Clean | Organized | — |
| 754 | `shivanyams/src/components/portal/post/post-sidebar-config.ts` | Clean | Organized | — |
| 755 | `shivanyams/src/components/portal/post/vacancy-layout.test.mjs` | Not Reviewed | Legacy | — |
| 756 | `shivanyams/src/components/portal/post/vacancy-layout.ts` | Not Reviewed | Legacy | — |
| 757 | `shivanyams/src/components/portal/saved/SavedPostsPage.tsx` | Cleanup Pending | Legacy | — |
| 758 | `shivanyams/src/components/portal/search/SearchPage.css` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 759 | `shivanyams/src/components/portal/search/SearchPage.tsx` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 760 | `shivanyams/src/components/portal/search/search-utils.test.mjs` | Not Reviewed | Legacy | Cleanup Pending / Organized |
| 761 | `shivanyams/src/components/portal/search/search-utils.ts` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 762 | `shivanyams/src/components/portal/utils/SidebarListingBadge.tsx` | Not Reviewed | Legacy | — |
| 763 | `shivanyams/src/components/portal/utils/UsefulLinksPage.css` | Cleanup Pending | Legacy | — |
| 764 | `shivanyams/src/components/portal/utils/UsefulLinksPage.tsx` | Cleanup Pending | Legacy | — |
| 765 | `shivanyams/src/components/portal/utils/WorkflowListingDate.tsx` | Cleanup Pending | Organized | — |
| 766 | `shivanyams/src/components/portal/utils/important-links-config.ts` | Clean | Organized | — |
| 767 | `shivanyams/src/components/portal/utils/job-deadline.test.mjs` | Cleanup Pending | Legacy | — |
| 768 | `shivanyams/src/components/portal/utils/job-deadline.ts` | Cleanup Pending | Legacy | — |
| 769 | `shivanyams/src/components/portal/utils/latest-updates-sort.test.mjs` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 770 | `shivanyams/src/components/portal/utils/latest-updates-sort.ts` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 771 | `shivanyams/src/components/portal/utils/outbound-utm.test.mjs` | Cleanup Pending | Legacy | — |
| 772 | `shivanyams/src/components/portal/utils/outbound-utm.ts` | Cleanup Pending | Legacy | — |
| 773 | `shivanyams/src/components/portal/utils/post-display.test.mjs` | Cleanup Pending | Legacy | — |
| 774 | `shivanyams/src/components/portal/utils/post-display.ts` | Cleanup Pending | Legacy | — |
| 775 | `shivanyams/src/components/portal/utils/priority-listing.test.mjs` | Not Reviewed | Legacy | — |
| 776 | `shivanyams/src/components/portal/utils/priority-listing.ts` | Not Reviewed | Legacy | — |
| 777 | `shivanyams/src/components/portal/utils/sidebar-smart-sort.test.mjs` | Not Reviewed | Legacy | — |
| 778 | `shivanyams/src/components/portal/utils/sidebar-smart-sort.ts` | Not Reviewed | Legacy | — |
| 779 | `shivanyams/src/components/portal/utils/useImportantLinks.ts` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 780 | `shivanyams/src/components/results/ResultsCharacters.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 781 | `shivanyams/src/components/results/ResultsPage.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 782 | `shivanyams/src/components/scheme/SchemesCharacters.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 783 | `shivanyams/src/components/scheme/SchemesPage.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 784 | `shivanyams/src/components/scheme/scheme-copy.ts` | Cleanup Pending | Legacy | — |
| 785 | `shivanyams/src/components/staff/StaffPostBadges.tsx` | Not Reviewed | Legacy | — |
| 786 | `shivanyams/src/components/staff/StaffWelcome.tsx` | Not Reviewed | Legacy | — |
| 787 | `shivanyams/src/components/static-pages/About/AboutPage.tsx` | Cleanup Pending | Legacy | — |
| 788 | `shivanyams/src/components/static-pages/Contact/ContactPage.tsx` | Cleanup Pending | Legacy | — |
| 789 | `shivanyams/src/components/static-pages/Disclaimer/DisclaimerPage.tsx` | Cleanup Pending | Legacy | — |
| 790 | `shivanyams/src/components/static-pages/Feedback/FeedbackPage.tsx` | Cleanup Pending | Legacy | — |
| 791 | `shivanyams/src/components/static-pages/Privacy/PrivacyPage.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 792 | `shivanyams/src/components/static-pages/Sitemap/SitemapPage.tsx` | Not Reviewed | Legacy | — |
| 793 | `shivanyams/src/components/static-pages/Terms/TermsPage.tsx` | Cleanup Pending | Legacy | — |
| 794 | `shivanyams/src/components/static-pages/useContactStickyLayout.ts` | Not Reviewed | Legacy | — |
| 795 | `shivanyams/src/components/tools/RelatedTools.tsx` | Cleanup Pending | Legacy | — |
| 796 | `shivanyams/src/components/tools/ToolQuickUseDialog.tsx` | Cleanup Pending | Legacy | — |
| 797 | `shivanyams/src/components/tools/ToolsCharacters.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 798 | `shivanyams/src/components/tools/ToolsPage.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 799 | `shivanyams/src/components/tools/UtilityWorkspace.tsx` | Cleanup Pending | Legacy | — |
| 800 | `shivanyams/src/components/tools/calculators/age/AgeCalculator.css` | Cleanup Pending | Legacy | — |
| 801 | `shivanyams/src/components/tools/calculators/age/AgeCalculator.tsx` | Cleanup Pending | Legacy | — |
| 802 | `shivanyams/src/components/tools/calculators/age/calculateAge.test.ts` | Cleanup Pending | Legacy | — |
| 803 | `shivanyams/src/components/tools/calculators/age/calculateAge.ts` | Cleanup Pending | Legacy | — |
| 804 | `shivanyams/src/components/tools/generators/documents/DocumentGenerator.tsx` | Cleanup Pending | Legacy | — |
| 805 | `shivanyams/src/components/tools/generators/qr/QrGenerator.tsx` | Cleanup Pending | Legacy | — |
| 806 | `shivanyams/src/components/tools/generators/qr/qrCode.test.ts` | Cleanup Pending | Legacy | — |
| 807 | `shivanyams/src/components/tools/generators/qr/qrCode.ts` | Cleanup Pending | Legacy | — |
| 808 | `shivanyams/src/components/tools/icons/AgeCalculatorIcon.tsx` | Cleanup Pending | Legacy | — |
| 809 | `shivanyams/src/components/tools/icons/index.tsx` | Cleanup Pending | Legacy | — |
| 810 | `shivanyams/src/components/tools/images/image-editor/ImageEditor.css` | Cleanup Pending | Legacy | — |
| 811 | `shivanyams/src/components/tools/images/image-editor/ImageEditor.tsx` | Cleanup Pending | Legacy | — |
| 812 | `shivanyams/src/components/tools/images/image-editor/imageEditorCopy.ts` | Cleanup Pending | Legacy | — |
| 813 | `shivanyams/src/components/tools/images/image-editor/imageProcessing.test.ts` | Cleanup Pending | Legacy | — |
| 814 | `shivanyams/src/components/tools/images/image-editor/imageProcessing.ts` | Cleanup Pending | Legacy | — |
| 815 | `shivanyams/src/components/tools/pdf/PdfWorkspace.css` | Cleanup Pending | Legacy | — |
| 816 | `shivanyams/src/components/tools/pdf/PdfWorkspace.tsx` | Cleanup Pending | Legacy | — |
| 817 | `shivanyams/src/components/tools/pdf/pdfCopy.ts` | Cleanup Pending | Legacy | — |
| 818 | `shivanyams/src/components/tools/pdf/pdfWorker.test.mjs` | Cleanup Pending | Legacy | — |
| 819 | `shivanyams/src/components/tools/utilities.css` | Cleanup Pending | Legacy | — |
| 820 | `shivanyams/src/components/tools/utilities.ts` | Cleanup Pending | Legacy | — |
| 821 | `shivanyams/src/components/videos/VideoCard.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 822 | `shivanyams/src/components/videos/VideosCharacters.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 823 | `shivanyams/src/components/videos/VideosPage.tsx` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 824 | `shivanyams/src/components/videos/VideosSection.tsx` | Cleanup Pending | Legacy | — |
| 825 | `shivanyams/src/config/COMMENT-MODERATION.md` | Cleanup Pending | Legacy | — |
| 826 | `shivanyams/src/config/comment-moderation-words.json` | Cleanup Pending | Legacy | — |
| 827 | `shivanyams/src/data/portal/categories.ts` | Cleanup Pending | Legacy | — |
| 828 | `shivanyams/src/features/category-access/config.ts` | Not Reviewed | Legacy | — |
| 829 | `shivanyams/src/features/category-access/index.ts` | Not Reviewed | Legacy | — |
| 830 | `shivanyams/src/features/category-access/permissions.ts` | Not Reviewed | Legacy | — |
| 831 | `shivanyams/src/i18n/dictionaries/AboutPageDictionary.ts` | Cleanup Pending | Legacy | — |
| 832 | `shivanyams/src/i18n/dictionaries/AnalyticsDictionary.ts` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 833 | `shivanyams/src/i18n/dictionaries/ContactPageDictionary.ts` | Cleanup Pending | Legacy | — |
| 834 | `shivanyams/src/i18n/dictionaries/DisclaimerPageDictionary.ts` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 835 | `shivanyams/src/i18n/dictionaries/FeedbackPageDictionary.ts` | Cleanup Pending | Legacy | — |
| 836 | `shivanyams/src/i18n/dictionaries/PrivacyPageDictionary.ts` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 837 | `shivanyams/src/i18n/dictionaries/TermsPageDictionary.ts` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 838 | `shivanyams/src/i18n/dictionaries/base.ts` | Cleanup Pending | Legacy | — |
| 839 | `shivanyams/src/i18n/dictionaries/portal-dictionary.ts` | Cleanup Pending | Legacy | — |
| 840 | `shivanyams/src/i18n/organized/dictionaries/sidebar.ts` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 841 | `shivanyams/src/i18n/types.ts` | Clean | Organized | — |
| 842 | `shivanyams/src/lib/activity-math.test.mjs` | Not Reviewed | Legacy | — |
| 843 | `shivanyams/src/lib/activity-math.ts` | Not Reviewed | Legacy | — |
| 844 | `shivanyams/src/lib/admin-bulk-post-actions.test.ts` | Not Reviewed | Legacy | — |
| 845 | `shivanyams/src/lib/admin-bulk-post-actions.ts` | Not Reviewed | Legacy | — |
| 846 | `shivanyams/src/lib/admin-post-derivations.test.ts` | Cleanup Pending | Organized | — |
| 847 | `shivanyams/src/lib/admin-post-derivations.ts` | Not Reviewed | Legacy | Cleanup Pending / Organized |
| 848 | `shivanyams/src/lib/admin-post-id-search.test.mjs` | Not Reviewed | Legacy | — |
| 849 | `shivanyams/src/lib/adsense-policy.test.mjs` | Not Reviewed | Legacy | — |
| 850 | `shivanyams/src/lib/adsense-policy.ts` | Not Reviewed | Legacy | — |
| 851 | `shivanyams/src/lib/article-image.test.ts` | Not Reviewed | Legacy | — |
| 852 | `shivanyams/src/lib/article-image.ts` | Not Reviewed | Legacy | — |
| 853 | `shivanyams/src/lib/authenticated-fetch.ts` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 854 | `shivanyams/src/lib/contact-message-moderation.ts` | Cleanup Pending | Legacy | — |
| 855 | `shivanyams/src/lib/format-author-name.ts` | Not Reviewed | Legacy | — |
| 856 | `shivanyams/src/lib/format-number.test.mjs` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 857 | `shivanyams/src/lib/format-number.ts` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 858 | `shivanyams/src/lib/ga4-link-events.test.ts` | Not Reviewed | Legacy | — |
| 859 | `shivanyams/src/lib/ga4-link-events.ts` | Not Reviewed | Legacy | — |
| 860 | `shivanyams/src/lib/language-alternates.test.mjs` | Not Reviewed | Legacy | — |
| 861 | `shivanyams/src/lib/language-alternates.ts` | Not Reviewed | Legacy | — |
| 862 | `shivanyams/src/lib/localized-listing-seo.test.mjs` | Not Reviewed | Legacy | — |
| 863 | `shivanyams/src/lib/localized-listing-seo.ts` | Not Reviewed | Legacy | — |
| 864 | `shivanyams/src/lib/localized-post-seo.test.mjs` | Not Reviewed | Legacy | — |
| 865 | `shivanyams/src/lib/localized-post-seo.ts` | Not Reviewed | Legacy | — |
| 866 | `shivanyams/src/lib/localized-sitemap.test.mjs` | Not Reviewed | Legacy | — |
| 867 | `shivanyams/src/lib/localized-sitemap.ts` | Not Reviewed | Legacy | — |
| 868 | `shivanyams/src/lib/missing-post-relations.test.ts` | Not Reviewed | Legacy | — |
| 869 | `shivanyams/src/lib/missing-post-relations.ts` | Not Reviewed | Legacy | — |
| 870 | `shivanyams/src/lib/moderation-matcher.test.ts` | Cleanup Pending | Organized | — |
| 871 | `shivanyams/src/lib/moderation-matcher.ts` | Cleanup Pending | Organized | — |
| 872 | `shivanyams/src/lib/portal-activity.ts` | Not Reviewed | Legacy | — |
| 873 | `shivanyams/src/lib/portal-content.ts` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 874 | `shivanyams/src/lib/portal-progress.test.mjs` | Not Reviewed | Legacy | — |
| 875 | `shivanyams/src/lib/portal-progress.ts` | Not Reviewed | Legacy | — |
| 876 | `shivanyams/src/lib/portal-refresh.test.ts` | Not Reviewed | Legacy | Cleanup Pending / Organized |
| 877 | `shivanyams/src/lib/portal-refresh.ts` | Not Reviewed | Legacy | Cleanup Pending / Organized |
| 878 | `shivanyams/src/lib/post-export-filename.test.ts` | Not Reviewed | Legacy | — |
| 879 | `shivanyams/src/lib/post-export-filename.ts` | Not Reviewed | Legacy | — |
| 880 | `shivanyams/src/lib/post-presentation.test.ts` | Not Reviewed | Legacy | Cleanup Pending / Organized |
| 881 | `shivanyams/src/lib/post-presentation.ts` | Not Reviewed | Legacy | Cleanup Pending / Organized |
| 882 | `shivanyams/src/lib/preview-navigation.test.ts` | Not Reviewed | Legacy | — |
| 883 | `shivanyams/src/lib/preview-navigation.ts` | Not Reviewed | Legacy | — |
| 884 | `shivanyams/src/lib/preview-status.test.ts` | Not Reviewed | Legacy | — |
| 885 | `shivanyams/src/lib/preview-status.ts` | Not Reviewed | Legacy | — |
| 886 | `shivanyams/src/lib/public-locale.test.mjs` | Not Reviewed | Legacy | — |
| 887 | `shivanyams/src/lib/public-locale.ts` | Not Reviewed | Legacy | — |
| 888 | `shivanyams/src/lib/rss.test.mjs` | Not Reviewed | Legacy | — |
| 889 | `shivanyams/src/lib/rss.ts` | Not Reviewed | Legacy | — |
| 890 | `shivanyams/src/lib/seo-robots.test.mjs` | Not Reviewed | Legacy | — |
| 891 | `shivanyams/src/lib/seo.ts` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 892 | `shivanyams/src/lib/sitemap-indexing.test.mjs` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 893 | `shivanyams/src/lib/slugify.test.mjs` | Cleanup Pending | Legacy | — |
| 894 | `shivanyams/src/lib/slugify.ts` | Cleanup Pending | Legacy | — |
| 895 | `shivanyams/src/lib/staff-dashboard-actions.test.ts` | Not Reviewed | Legacy | — |
| 896 | `shivanyams/src/lib/staff-dashboard-actions.ts` | Not Reviewed | Legacy | — |
| 897 | `shivanyams/src/lib/staff-route-access.test.ts` | Not Reviewed | Legacy | — |
| 898 | `shivanyams/src/lib/staff-route-access.ts` | Not Reviewed | Legacy | — |
| 899 | `shivanyams/src/lib/statistics-labels.ts` | Not Reviewed | Legacy | — |
| 900 | `shivanyams/src/lib/translation-eligibility.test.mjs` | Not Reviewed | Legacy | — |
| 901 | `shivanyams/src/lib/translation-eligibility.ts` | Not Reviewed | Legacy | — |
| 902 | `shivanyams/src/lib/use-portal-search-navigation.ts` | Not Reviewed | Legacy | — |
| 903 | `shivanyams/src/lib/video-availability.ts` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 904 | `shivanyams/src/lib/video-keyword-fit.test.ts` | Not Reviewed | Legacy | — |
| 905 | `shivanyams/src/lib/video-keyword-fit.ts` | Not Reviewed | Legacy | — |
| 906 | `shivanyams/src/lib/video-structured-data.test.mjs` | Not Reviewed | Legacy | Not Reviewed / Legacy |
| 907 | `shivanyams/src/lib/video-thumbnail-cache.test.ts` | Not Reviewed | Legacy | — |
| 908 | `shivanyams/src/lib/video-thumbnail-cache.ts` | Not Reviewed | Legacy | — |
| 909 | `shivanyams/src/lib/video-thumbnail-optimizer.test.ts` | Not Reviewed | Legacy | — |
| 910 | `shivanyams/src/lib/visitor-id.test.ts` | Not Reviewed | Legacy | — |
| 911 | `shivanyams/src/lib/visitor-id.ts` | Not Reviewed | Legacy | — |
| 912 | `shivanyams/src/lib/visitor-language.test.mjs` | Not Reviewed | Legacy | — |
| 913 | `shivanyams/src/lib/visitor-language.ts` | Not Reviewed | Legacy | — |
| 914 | `shivanyams/src/proxy.ts` | Not Reviewed | Legacy | Cleanup Pending / Organized |
| 915 | `shivanyams/src/styles/css.config.ts` | Cleanup Pending | Legacy | — |
| 916 | `shivanyams/src/styles/legacy/app/admin/add-post/AddPostPage.css` | Cleanup Pending | Legacy | — |
| 917 | `shivanyams/src/styles/legacy/app/admin/admin.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 918 | `shivanyams/src/styles/legacy/app/admin/comments/comments.css` | Cleanup Pending | Legacy | — |
| 919 | `shivanyams/src/styles/legacy/app/admin/contact-messages/contact-message-profile.css` | Not Reviewed | Legacy | — |
| 920 | `shivanyams/src/styles/legacy/app/admin/contact-messages/contact-messages-filters.css` | Not Reviewed | Legacy | — |
| 921 | `shivanyams/src/styles/legacy/app/admin/contact-messages/contact-messages-stats.css` | Not Reviewed | Legacy | — |
| 922 | `shivanyams/src/styles/legacy/app/admin/contact-messages/contact-messages-type-column.css` | Not Reviewed | Legacy | — |
| 923 | `shivanyams/src/styles/legacy/app/admin/contact-messages/contact-messages-user-column.css` | Not Reviewed | Legacy | — |
| 924 | `shivanyams/src/styles/legacy/app/admin/contact-messages/contact-messages.css` | Not Reviewed | Legacy | — |
| 925 | `shivanyams/src/styles/legacy/app/admin/engagement/[postId]/engagement.css` | Cleanup Pending | Legacy | — |
| 926 | `shivanyams/src/styles/legacy/app/admin/notifications/notifications.css` | Not Reviewed | Legacy | — |
| 927 | `shivanyams/src/styles/legacy/app/admin/questions/questions.css` | Cleanup Pending | Legacy | — |
| 928 | `shivanyams/src/styles/legacy/app/admin/reports/reports.css` | Cleanup Pending | Legacy | — |
| 929 | `shivanyams/src/styles/legacy/app/admin/staff/staff.css` | Not Reviewed | Legacy | — |
| 930 | `shivanyams/src/styles/legacy/app/admin/tags/tags.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 931 | `shivanyams/src/styles/legacy/app/globals.css` | Cleanup Pending | Legacy | — |
| 932 | `shivanyams/src/styles/legacy/app/portal-base.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 933 | `shivanyams/src/styles/legacy/app/staff/staff-dashboard.css` | Not Reviewed | Legacy | — |
| 934 | `shivanyams/src/styles/legacy/app/staff/staff-document-editor.css` | Not Reviewed | Legacy | — |
| 935 | `shivanyams/src/styles/legacy/app/staff/staff-statistics.css` | Not Reviewed | Legacy | — |
| 936 | `shivanyams/src/styles/legacy/app/staff/staff-submissions.css` | Not Reviewed | Legacy | — |
| 937 | `shivanyams/src/styles/legacy/app/staff/staff-welcome.css` | Not Reviewed | Legacy | — |
| 938 | `shivanyams/src/styles/legacy/components/admin/PostEditor.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 939 | `shivanyams/src/styles/legacy/components/admitCard/AdmitCardsCharacters.css` | Cleanup Pending | Legacy | — |
| 940 | `shivanyams/src/styles/legacy/components/admitCard/AdmitCardsPage.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 941 | `shivanyams/src/styles/legacy/components/analytics/AnalyticsConsent.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 942 | `shivanyams/src/styles/legacy/components/animation/Clock/PortalClock.css` | Cleanup Pending | Legacy | — |
| 943 | `shivanyams/src/styles/legacy/components/animation/Clouds/Clouds.css` | Cleanup Pending | Legacy | — |
| 944 | `shivanyams/src/styles/legacy/components/animation/Moon/Moon.css` | Cleanup Pending | Legacy | — |
| 945 | `shivanyams/src/styles/legacy/components/animation/Stars/Stars.css` | Cleanup Pending | Legacy | — |
| 946 | `shivanyams/src/styles/legacy/components/animation/Sun/Sun.css` | Cleanup Pending | Legacy | — |
| 947 | `shivanyams/src/styles/legacy/components/examination/ExaminationCharacters.css` | Cleanup Pending | Legacy | — |
| 948 | `shivanyams/src/styles/legacy/components/guide/GuidesCharacters.css` | Cleanup Pending | Legacy | — |
| 949 | `shivanyams/src/styles/legacy/components/guide/GuidesPage.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 950 | `shivanyams/src/styles/legacy/components/jobs/JobsCharacters.css` | Cleanup Pending | Legacy | — |
| 951 | `shivanyams/src/styles/legacy/components/jobs/JobsPage.css` | Cleanup Pending | Legacy | — |
| 952 | `shivanyams/src/styles/legacy/components/portal/category/CategoryPage.css` | Cleanup Pending | Legacy | — |
| 953 | `shivanyams/src/styles/legacy/components/portal/home/HeroSection.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 954 | `shivanyams/src/styles/legacy/components/portal/home/UpdatesSection.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 955 | `shivanyams/src/styles/legacy/components/portal/language/LanguageDropdown.css` | Cleanup Pending | Legacy | — |
| 956 | `shivanyams/src/styles/legacy/components/portal/layout/PortalShell.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 957 | `shivanyams/src/styles/legacy/components/portal/layout/footer/SiteMobileFooter.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 958 | `shivanyams/src/styles/legacy/components/portal/post/NewsletterSubscribeButton.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 959 | `shivanyams/src/styles/legacy/components/portal/post/PortalContentNotFound.css` | Cleanup Pending | Legacy | — |
| 960 | `shivanyams/src/styles/legacy/components/portal/post/PortalPostDetail.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 961 | `shivanyams/src/styles/legacy/components/portal/post/PortalPostLayout.css` | Not Reviewed | Legacy | — |
| 962 | `shivanyams/src/styles/legacy/components/portal/post/PortalPostSidebar.css` | Not Reviewed | Legacy | — |
| 963 | `shivanyams/src/styles/legacy/components/portal/post/PostCommentsSection.css` | Cleanup Pending | Legacy | — |
| 964 | `shivanyams/src/styles/legacy/components/portal/post/PostEngagementActions.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 965 | `shivanyams/src/styles/legacy/components/portal/post/PostFAQSection.css` | Cleanup Pending | Legacy | — |
| 966 | `shivanyams/src/styles/legacy/components/portal/saved/SavedPostsPage.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 967 | `shivanyams/src/styles/legacy/components/portal/tags/TagsPage.css` | Not Reviewed | Legacy | — |
| 968 | `shivanyams/src/styles/legacy/components/results/ResultsCharacters.css` | Cleanup Pending | Legacy | — |
| 969 | `shivanyams/src/styles/legacy/components/results/ResultsPage.css` | Cleanup Pending | Legacy | — |
| 970 | `shivanyams/src/styles/legacy/components/scheme/SchemesCharacters.css` | Cleanup Pending | Legacy | — |
| 971 | `shivanyams/src/styles/legacy/components/scheme/SchemesPage.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 972 | `shivanyams/src/styles/legacy/components/static-pages/About/AboutPage.css` | Cleanup Pending | Legacy | — |
| 973 | `shivanyams/src/styles/legacy/components/static-pages/Contact/ContactMessageGuidance.css` | Not Reviewed | Legacy | — |
| 974 | `shivanyams/src/styles/legacy/components/static-pages/Contact/ContactPage.css` | Cleanup Pending | Legacy | — |
| 975 | `shivanyams/src/styles/legacy/components/static-pages/Disclaimer/DisclaimerPage.css` | Cleanup Pending | Legacy | — |
| 976 | `shivanyams/src/styles/legacy/components/static-pages/Feedback/FeedbackPage.css` | Cleanup Pending | Legacy | — |
| 977 | `shivanyams/src/styles/legacy/components/static-pages/Privacy/PrivacyPage.css` | Cleanup Pending | Legacy | — |
| 978 | `shivanyams/src/styles/legacy/components/static-pages/Sitemap/SitemapPage.css` | Not Reviewed | Legacy | — |
| 979 | `shivanyams/src/styles/legacy/components/static-pages/Terms/TermsPage.css` | Cleanup Pending | Legacy | — |
| 980 | `shivanyams/src/styles/legacy/components/tools/ToolsCharacters.css` | Cleanup Pending | Legacy | — |
| 981 | `shivanyams/src/styles/legacy/components/tools/ToolsPage.css` | Cleanup Pending | Legacy | — |
| 982 | `shivanyams/src/styles/legacy/components/videos/VideosCharacters.css` | Cleanup Pending | Legacy | — |
| 983 | `shivanyams/src/styles/legacy/components/videos/VideosPage.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 984 | `shivanyams/src/styles/legacy/components/videos/VideosSection.css` | Cleanup Pending | Legacy | — |
| 985 | `shivanyams/src/styles/organized/AI-GUIDE.md` | Cleanup Pending | Legacy | — |
| 986 | `shivanyams/src/styles/organized/admin/.gitkeep` | Clean | Organized | — |
| 987 | `shivanyams/src/styles/organized/components/.gitkeep` | Clean | Organized | — |
| 988 | `shivanyams/src/styles/organized/components/portal/category/CategoryBadge.css` | Cleanup Pending | Legacy | — |
| 989 | `shivanyams/src/styles/organized/components/portal/category/CategoryGrid.css` | Cleanup Pending | Legacy | — |
| 990 | `shivanyams/src/styles/organized/components/portal/category/CategoryPageUpdates.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 991 | `shivanyams/src/styles/organized/components/portal/home/HomeResponsive.css` | Cleanup Pending | Legacy | — |
| 992 | `shivanyams/src/styles/organized/components/portal/home/LatestUpdatesTicker.css` | Cleanup Pending | Legacy | — |
| 993 | `shivanyams/src/styles/organized/components/portal/layout/BackToTop.css` | Cleanup Pending | Legacy | — |
| 994 | `shivanyams/src/styles/organized/components/portal/layout/PortalFooter.css` | Cleanup Pending | Legacy | — |
| 995 | `shivanyams/src/styles/organized/components/portal/layout/PortalTabletNavigation.css` | Cleanup Pending | Legacy | — |
| 996 | `shivanyams/src/styles/organized/components/portal/post/PostColumnScroll.css` | Not Reviewed | Legacy | — |
| 997 | `shivanyams/src/styles/organized/components/videos/VideoCard.css` | Not Reviewed | Legacy | Cleanup Pending / Legacy |
| 998 | `shivanyams/src/styles/organized/foundations/reset.css` | Cleanup Pending | Legacy | — |
| 999 | `shivanyams/src/styles/organized/foundations/tokens.css` | Cleanup Pending | Legacy | — |
| 1000 | `shivanyams/src/styles/organized/foundations/typography.css` | Cleanup Pending | Legacy | — |
| 1001 | `shivanyams/src/styles/organized/globals/.gitkeep` | Clean | Organized | — |
| 1002 | `shivanyams/src/styles/organized/index.css` | Cleanup Pending | Legacy | — |
| 1003 | `shivanyams/src/styles/organized/pages/.gitkeep` | Clean | Organized | — |
| 1004 | `shivanyams/src/styles/organized/portal/.gitkeep` | Clean | Organized | — |
| 1005 | `shivanyams/tsconfig.json` | Cleanup Pending | Legacy | — |
| 1006 | `shivanyams/CURRENT_WORK.md` | Not Reviewed | Legacy | — |

## Retired paths — historical register evidence only

| Former path | Previous cleanup status | Previous structure |
|---|---|---|
| `shivanyams/src/components/animation/BanyanTree/BanyanTree.tsx` | Cleanup Pending | Legacy |
| `shivanyams/src/components/animation/LandscapeTerrain/LandscapeTerrain.tsx` | Cleanup Pending | Legacy |
| `shivanyams/src/styles/legacy/components/animation/BanyanTree/BanyanTree.css` | Cleanup Pending | Legacy |
| `shivanyams/src/styles/legacy/components/animation/LandscapeTerrain/LandscapeTerrain.css` | Cleanup Pending | Legacy |
