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
**Source snapshot:** `39e92f4e5769656e855acb333adeccd1f3d5a17b` (686 tracked files), plus 3 V2 Step 8 files. Prior classifications retained.
**Inventory rule:** Every tracked file in the source snapshot plus this inventory file itself is listed below. New or moved files must be added/updated in the next report refresh.

## Summary

| Metric | Count |
|---|---:|
| Total tracked files | 689 |
| Clean | 81 |
| Cleanup Pending | 429 |
| Not Reviewed | 179 |
| Organized | 106 |
| Legacy | 583 |
| Reviewed files | 510 |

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

| # | Tracked file | Cleanup status | Structure |
|---:|---|---|---|
| 1 | `shivanyams/.dockerignore` | Cleanup Pending | Legacy |
| 2 | `shivanyams/.env.db.example` | Cleanup Pending | Legacy |
| 3 | `shivanyams/.env.local.example` | Cleanup Pending | Organized |
| 4 | `shivanyams/.env.production.example` | Cleanup Pending | Legacy |
| 5 | `shivanyams/.gitattributes` | Cleanup Pending | Legacy |
| 6 | `shivanyams/.github/workflows/backend-ci.yml` | Not Reviewed | Legacy |
| 7 | `shivanyams/.github/workflows/ci.yml` | Cleanup Pending | Organized |
| 8 | `shivanyams/.gitignore` | Cleanup Pending | Organized |
| 9 | `shivanyams/AGENTS.md` | Clean | Organized |
| 10 | `shivanyams/Dockerfile` | Cleanup Pending | Organized |
| 11 | `shivanyams/PROJECT_REPORTS.md` | Clean | Organized |
| 12 | `shivanyams/PROJECT_STRUCTURE.md` | Clean | Organized |
| 13 | `shivanyams/README.md` | Clean | Organized |
| 14 | `shivanyams/backend/.dockerignore` | Cleanup Pending | Legacy |
| 15 | `shivanyams/backend/.env.example` | Clean | Organized |
| 16 | `shivanyams/backend/.gitignore` | Clean | Organized |
| 17 | `shivanyams/backend/Dockerfile` | Cleanup Pending | Legacy |
| 18 | `shivanyams/backend/README.md` | Clean | Organized |
| 19 | `shivanyams/backend/apps/__init__.py` | Clean | Organized |
| 20 | `shivanyams/backend/apps/portal/__init__.py` | Clean | Organized |
| 21 | `shivanyams/backend/apps/portal/admin.py` | Cleanup Pending | Legacy |
| 22 | `shivanyams/backend/apps/portal/apps.py` | Clean | Organized |
| 23 | `shivanyams/backend/apps/portal/authentication.py` | Clean | Organized |
| 24 | `shivanyams/backend/apps/portal/comment_moderation.py` | Clean | Organized |
| 25 | `shivanyams/backend/apps/portal/data/__init__.py` | Clean | Organized |
| 26 | `shivanyams/backend/apps/portal/data/categories.py` | Clean | Organized |
| 27 | `shivanyams/backend/apps/portal/indexnow.py` | Cleanup Pending | Legacy |
| 28 | `shivanyams/backend/apps/portal/management/__init__.py` | Clean | Organized |
| 29 | `shivanyams/backend/apps/portal/management/commands/__init__.py` | Clean | Organized |
| 30 | `shivanyams/backend/apps/portal/management/commands/seed_portal_categories.py` | Clean | Organized |
| 31 | `shivanyams/backend/apps/portal/migrations/0001_initial.py` | Cleanup Pending | Legacy |
| 32 | `shivanyams/backend/apps/portal/migrations/0002_rename_description_category_description_en_and_more.py` | Cleanup Pending | Legacy |
| 33 | `shivanyams/backend/apps/portal/migrations/0003_importantlink.py` | Cleanup Pending | Legacy |
| 34 | `shivanyams/backend/apps/portal/migrations/0004_job_advertisement_fields.py` | Cleanup Pending | Legacy |
| 35 | `shivanyams/backend/apps/portal/migrations/0005_admitcarddetails_articleguidedetails_comment_and_more.py` | Cleanup Pending | Legacy |
| 36 | `shivanyams/backend/apps/portal/migrations/0006_importantlink.py` | Cleanup Pending | Legacy |
| 37 | `shivanyams/backend/apps/portal/migrations/0007_simplify_post_organization.py` | Cleanup Pending | Legacy |
| 38 | `shivanyams/backend/apps/portal/migrations/0008_remove_post_portal_post_organiz_7ede86_idx_and_more.py` | Cleanup Pending | Legacy |
| 39 | `shivanyams/backend/apps/portal/migrations/0009_postdate_date_format_postdate_end_date_and_more.py` | Cleanup Pending | Legacy |
| 40 | `shivanyams/backend/apps/portal/migrations/0010_jobagerelaxation_jobdetails_age_as_on_date_and_more.py` | Cleanup Pending | Legacy |
| 41 | `shivanyams/backend/apps/portal/migrations/0011_post_engagement_comments.py` | Cleanup Pending | Legacy |
| 42 | `shivanyams/backend/apps/portal/migrations/0011_remove_jobagerelaxation_portal_joba_job_id_8cf78a_idx_and_more.py` | Cleanup Pending | Legacy |
| 43 | `shivanyams/backend/apps/portal/migrations/0012_remove_jobdetails_fee_payment_mode_and_more.py` | Cleanup Pending | Legacy |
| 44 | `shivanyams/backend/apps/portal/migrations/0013_postdate_month_years.py` | Cleanup Pending | Legacy |
| 45 | `shivanyams/backend/apps/portal/migrations/0014_jobpost_jobpostfee_jobpost_unique_job_post_number_and_more.py` | Cleanup Pending | Legacy |
| 46 | `shivanyams/backend/apps/portal/migrations/0015_make_common_job_age_optional.py` | Cleanup Pending | Legacy |
| 47 | `shivanyams/backend/apps/portal/migrations/0016_jobdetails_shared_detail_modes.py` | Cleanup Pending | Legacy |
| 48 | `shivanyams/backend/apps/portal/migrations/0017_jobposteducation.py` | Cleanup Pending | Legacy |
| 49 | `shivanyams/backend/apps/portal/migrations/0018_postlink_action_texts.py` | Cleanup Pending | Legacy |
| 50 | `shivanyams/backend/apps/portal/migrations/0019_postlink_group_key.py` | Cleanup Pending | Legacy |
| 51 | `shivanyams/backend/apps/portal/migrations/0020_postfaq.py` | Cleanup Pending | Legacy |
| 52 | `shivanyams/backend/apps/portal/migrations/0020_postversion_updated_at.py` | Cleanup Pending | Legacy |
| 53 | `shivanyams/backend/apps/portal/migrations/0021_rename_portal_faq_post_act_idx_portal_post_post_id_16f132_idx_and_more.py` | Cleanup Pending | Legacy |
| 54 | `shivanyams/backend/apps/portal/migrations/0022_postrequireddocument.py` | Not Reviewed | Legacy |
| 55 | `shivanyams/backend/apps/portal/migrations/0022_website_analytics.py` | Cleanup Pending | Legacy |
| 56 | `shivanyams/backend/apps/portal/migrations/0023_website_visitor_details.py` | Cleanup Pending | Legacy |
| 57 | `shivanyams/backend/apps/portal/migrations/0024_rename_portal_post_visitor_04b834_idx_portal_web_visit_view_idx.py` | Cleanup Pending | Legacy |
| 58 | `shivanyams/backend/apps/portal/migrations/0024_website_browser_analytics.py` | Cleanup Pending | Legacy |
| 59 | `shivanyams/backend/apps/portal/migrations/0025_merge_20261120_2323.py` | Cleanup Pending | Legacy |
| 60 | `shivanyams/backend/apps/portal/migrations/0026_newsletter_and_post_reports.py` | Cleanup Pending | Legacy |
| 61 | `shivanyams/backend/apps/portal/migrations/0027_comment_author_profile.py` | Cleanup Pending | Legacy |
| 62 | `shivanyams/backend/apps/portal/migrations/0028_merge_20261121.py` | Cleanup Pending | Legacy |
| 63 | `shivanyams/backend/apps/portal/migrations/0029_allow_three_reports_per_user.py` | Cleanup Pending | Legacy |
| 64 | `shivanyams/backend/apps/portal/migrations/0030_allow_legacy_jobpost_age_relaxations_null.py` | Cleanup Pending | Legacy |
| 65 | `shivanyams/backend/apps/portal/migrations/0031_allow_legacy_jobpost_education_requirements_null.py` | Cleanup Pending | Legacy |
| 66 | `shivanyams/backend/apps/portal/migrations/0032_remove_obsolete_jobpost_columns.py` | Cleanup Pending | Legacy |
| 67 | `shivanyams/backend/apps/portal/migrations/0033_remove_all_obsolete_jobpost_columns.py` | Cleanup Pending | Legacy |
| 68 | `shivanyams/backend/apps/portal/migrations/0034_remove_obsolete_jobpostfee_columns.py` | Cleanup Pending | Legacy |
| 69 | `shivanyams/backend/apps/portal/migrations/0035_postversion.py` | Cleanup Pending | Legacy |
| 70 | `shivanyams/backend/apps/portal/migrations/0036_remove_unused_job_salary_fields.py` | Cleanup Pending | Legacy |
| 71 | `shivanyams/backend/apps/portal/migrations/0037_remove_legacy_job_salary_period.py` | Cleanup Pending | Legacy |
| 72 | `shivanyams/backend/apps/portal/migrations/0038_remove_legacy_job_pay_scale.py` | Cleanup Pending | Legacy |
| 73 | `shivanyams/backend/apps/portal/migrations/0039_remove_legacy_job_grade_pay.py` | Cleanup Pending | Legacy |
| 74 | `shivanyams/backend/apps/portal/migrations/0040_remove_legacy_job_employment_terms.py` | Cleanup Pending | Legacy |
| 75 | `shivanyams/backend/apps/portal/migrations/0041_cleanup_legacy_job_schema_drift.py` | Cleanup Pending | Legacy |
| 76 | `shivanyams/backend/apps/portal/migrations/0042_global_newsletter_subscriptions.py` | Cleanup Pending | Legacy |
| 77 | `shivanyams/backend/apps/portal/migrations/0043_merge_postversion_timestamp_and_newsletter.py` | Cleanup Pending | Legacy |
| 78 | `shivanyams/backend/apps/portal/migrations/0044_postquestion.py` | Cleanup Pending | Legacy |
| 79 | `shivanyams/backend/apps/portal/migrations/0045_postquestion_answer_visibility.py` | Cleanup Pending | Legacy |
| 80 | `shivanyams/backend/apps/portal/migrations/0046_postquestion_answer_visibility_choices.py` | Cleanup Pending | Legacy |
| 81 | `shivanyams/backend/apps/portal/migrations/0047_postquestion_helpful_vote.py` | Cleanup Pending | Legacy |
| 82 | `shivanyams/backend/apps/portal/migrations/0048_unique_post_question_helpful_user.py` | Cleanup Pending | Legacy |
| 83 | `shivanyams/backend/apps/portal/migrations/0049_postquestion_status.py` | Cleanup Pending | Legacy |
| 84 | `shivanyams/backend/apps/portal/migrations/0050_tooldetails_tool_key_optional.py` | Cleanup Pending | Legacy |
| 85 | `shivanyams/backend/apps/portal/migrations/0051_separate_post_photo_signature_requirements.py` | Not Reviewed | Legacy |
| 86 | `shivanyams/backend/apps/portal/migrations/0052_expand_required_document_categories.py` | Not Reviewed | Legacy |
| 87 | `shivanyams/backend/apps/portal/migrations/0053_searchhistory.py` | Not Reviewed | Legacy |
| 88 | `shivanyams/backend/apps/portal/migrations/0054_contactmessage.py` | Not Reviewed | Legacy |
| 89 | `shivanyams/backend/apps/portal/migrations/0055_contactmessage_user_identity.py` | Not Reviewed | Legacy |
| 90 | `shivanyams/backend/apps/portal/migrations/0055_importantlink.py` | Not Reviewed | Legacy |
| 91 | `shivanyams/backend/apps/portal/migrations/0056_merge_20261128_1646.py` | Not Reviewed | Legacy |
| 92 | `shivanyams/backend/apps/portal/migrations/0057_postrelation_tool.py` | Cleanup Pending | Legacy |
| 93 | `shivanyams/backend/apps/portal/migrations/0058_exam_workflow.py` | Cleanup Pending | Legacy |
| 94 | `shivanyams/backend/apps/portal/migrations/0059_structured_examination_details.py` | Cleanup Pending | Legacy |
| 95 | `shivanyams/backend/apps/portal/migrations/0060_admit_result_details.py` | Cleanup Pending | Legacy |
| 96 | `shivanyams/backend/apps/portal/migrations/0061_scheme_details.py` | Cleanup Pending | Legacy |
| 97 | `shivanyams/backend/apps/portal/migrations/0062_guide_sections.py` | Cleanup Pending | Legacy |
| 98 | `shivanyams/backend/apps/portal/migrations/__init__.py` | Clean | Organized |
| 99 | `shivanyams/backend/apps/portal/models.py` | Cleanup Pending | Legacy |
| 100 | `shivanyams/backend/apps/portal/permissions.py` | Clean | Organized |
| 101 | `shivanyams/backend/apps/portal/serializers.py` | Cleanup Pending | Legacy |
| 102 | `shivanyams/backend/apps/portal/tests/__init__.py` | Not Reviewed | Legacy |
| 103 | `shivanyams/backend/apps/portal/tests/test_api.py` | Cleanup Pending | Legacy |
| 104 | `shivanyams/backend/apps/portal/tests/test_authentication.py` | Cleanup Pending | Legacy |
| 105 | `shivanyams/backend/apps/portal/tests/test_category_workflows.py` | Cleanup Pending | Legacy |
| 106 | `shivanyams/backend/apps/portal/tests/test_guides.py` | Cleanup Pending | Legacy |
| 107 | `shivanyams/backend/apps/portal/tests/test_indexnow.py` | Cleanup Pending | Legacy |
| 108 | `shivanyams/backend/apps/portal/tests/test_interactions.py` | Not Reviewed | Legacy |
| 109 | `shivanyams/backend/apps/portal/tests/test_jobs.py` | Not Reviewed | Legacy |
| 110 | `shivanyams/backend/apps/portal/tests/test_models.py` | Not Reviewed | Legacy |
| 111 | `shivanyams/backend/apps/portal/tests/test_permissions.py` | Cleanup Pending | Legacy |
| 112 | `shivanyams/backend/apps/portal/tests/test_videos.py` | Not Reviewed | Legacy |
| 113 | `shivanyams/backend/apps/portal/urls.py` | Cleanup Pending | Legacy |
| 114 | `shivanyams/backend/apps/portal/views.py` | Cleanup Pending | Legacy |
| 115 | `shivanyams/backend/config/__init__.py` | Clean | Organized |
| 116 | `shivanyams/backend/config/asgi.py` | Clean | Organized |
| 117 | `shivanyams/backend/config/settings.py` | Cleanup Pending | Legacy |
| 118 | `shivanyams/backend/config/urls.py` | Cleanup Pending | Organized |
| 119 | `shivanyams/backend/config/wsgi.py` | Clean | Organized |
| 120 | `shivanyams/backend/manage.py` | Clean | Organized |
| 121 | `shivanyams/backend/requirements-container.txt` | Not Reviewed | Legacy |
| 122 | `shivanyams/backend/requirements.txt` | Clean | Organized |
| 123 | `shivanyams/backend/ruff.toml` | Cleanup Pending | Legacy |
| 124 | `shivanyams/compose.yml` | Cleanup Pending | Legacy |
| 125 | `shivanyams/deploy/README.md` | Cleanup Pending | Legacy |
| 126 | `shivanyams/deploy/compose.db.yml` | Cleanup Pending | Legacy |
| 127 | `shivanyams/deploy/init-db.sh` | Cleanup Pending | Legacy |
| 128 | `shivanyams/deploy/manage.sh` | Cleanup Pending | Legacy |
| 129 | `shivanyams/docs/PRODUCTION-LAUNCH.md` | Cleanup Pending | Organized |
| 130 | `shivanyams/docs/SEO-AND-AI-SEARCH.md` | Clean | Organized |
| 131 | `shivanyams/eslint.config.mjs` | Clean | Organized |
| 132 | `shivanyams/next.config.ts` | Cleanup Pending | Legacy |
| 133 | `shivanyams/package-lock.json` | Clean | Organized |
| 134 | `shivanyams/package.json` | Clean | Organized |
| 135 | `shivanyams/public/favicon.ico` | Cleanup Pending | Legacy |
| 136 | `shivanyams/public/favicons/v2/favicon-128x128.png` | Cleanup Pending | Legacy |
| 137 | `shivanyams/public/favicons/v2/favicon-16x16.png` | Cleanup Pending | Legacy |
| 138 | `shivanyams/public/favicons/v2/favicon-180x180.png` | Cleanup Pending | Legacy |
| 139 | `shivanyams/public/favicons/v2/favicon-192x192.png` | Cleanup Pending | Legacy |
| 140 | `shivanyams/public/favicons/v2/favicon-256x256.png` | Cleanup Pending | Legacy |
| 141 | `shivanyams/public/favicons/v2/favicon-32x32.png` | Cleanup Pending | Legacy |
| 142 | `shivanyams/public/favicons/v2/favicon-48x48.png` | Cleanup Pending | Legacy |
| 143 | `shivanyams/public/favicons/v2/favicon-512x512.png` | Cleanup Pending | Legacy |
| 144 | `shivanyams/public/favicons/v2/favicon-64x64.png` | Cleanup Pending | Legacy |
| 145 | `shivanyams/public/favicons/v2/favicon-96x96.png` | Cleanup Pending | Legacy |
| 146 | `shivanyams/public/fonts/Hind-Bold.ttf` | Clean | Organized |
| 147 | `shivanyams/public/fonts/Hind-Medium.ttf` | Clean | Organized |
| 148 | `shivanyams/public/fonts/Hind-Regular.ttf` | Clean | Organized |
| 149 | `shivanyams/public/fonts/Hind-SemiBold.ttf` | Clean | Organized |
| 150 | `shivanyams/public/fonts/OFL-Hind.txt` | Clean | Organized |
| 151 | `shivanyams/public/pdf-engine/worker.js` | Cleanup Pending | Legacy |
| 152 | `shivanyams/public/theme-init.js` | Clean | Organized |
| 153 | `shivanyams/scripts/backup-db.sh` | Not Reviewed | Legacy |
| 154 | `shivanyams/scripts/prepare-pdf-assets.mjs` | Cleanup Pending | Legacy |
| 155 | `shivanyams/scripts/restore-db.sh` | Not Reviewed | Legacy |
| 156 | `shivanyams/scripts/verify-frontend.mjs` | Cleanup Pending | Legacy |
| 157 | `shivanyams/src/app/about/page.tsx` | Clean | Organized |
| 158 | `shivanyams/src/app/admin/add-content/page.tsx` | Cleanup Pending | Legacy |
| 159 | `shivanyams/src/app/admin/add-post/page.tsx` | Clean | Organized |
| 160 | `shivanyams/src/app/admin/admin-utils.ts` | Clean | Organized |
| 161 | `shivanyams/src/app/admin/comments/page.tsx` | Cleanup Pending | Legacy |
| 162 | `shivanyams/src/app/admin/contact-messages/page.tsx` | Not Reviewed | Legacy |
| 163 | `shivanyams/src/app/admin/edit-post/[kind]/[slug]/page.tsx` | Clean | Organized |
| 164 | `shivanyams/src/app/admin/engagement/[postId]/page.tsx` | Cleanup Pending | Legacy |
| 165 | `shivanyams/src/app/admin/layout.tsx` | Not Reviewed | Legacy |
| 166 | `shivanyams/src/app/admin/page.tsx` | Cleanup Pending | Legacy |
| 167 | `shivanyams/src/app/admin/preview/[kind]/[slug]/page.tsx` | Cleanup Pending | Legacy |
| 168 | `shivanyams/src/app/admin/questions/page.tsx` | Cleanup Pending | Legacy |
| 169 | `shivanyams/src/app/admin/reports/page.tsx` | Cleanup Pending | Legacy |
| 170 | `shivanyams/src/app/admin/tags/AdminTagsPage.tsx` | Cleanup Pending | Legacy |
| 171 | `shivanyams/src/app/admin/tags/page.tsx` | Clean | Organized |
| 172 | `shivanyams/src/app/admit-cards/[slug]/page.tsx` | Clean | Organized |
| 173 | `shivanyams/src/app/admit-cards/page.tsx` | Clean | Organized |
| 174 | `shivanyams/src/app/batch-examination/page.tsx` | Clean | Organized |
| 175 | `shivanyams/src/app/contact/page.tsx` | Clean | Organized |
| 176 | `shivanyams/src/app/disclaimer/page.tsx` | Clean | Organized |
| 177 | `shivanyams/src/app/examination/[slug]/page.tsx` | Clean | Organized |
| 178 | `shivanyams/src/app/examination/page.tsx` | Clean | Organized |
| 179 | `shivanyams/src/app/exams/[slug]/page.tsx` | Not Reviewed | Legacy |
| 180 | `shivanyams/src/app/exams/page.tsx` | Clean | Organized |
| 181 | `shivanyams/src/app/feedback/page.tsx` | Clean | Organized |
| 182 | `shivanyams/src/app/guides/[slug]/page.tsx` | Clean | Organized |
| 183 | `shivanyams/src/app/guides/page.tsx` | Clean | Organized |
| 184 | `shivanyams/src/app/jobs/[slug]/page.tsx` | Clean | Organized |
| 185 | `shivanyams/src/app/jobs/page.tsx` | Clean | Organized |
| 186 | `shivanyams/src/app/jobs/related/[filterType]/[slug]/page.tsx` | Clean | Organized |
| 187 | `shivanyams/src/app/jobs/related/layout.tsx` | Not Reviewed | Legacy |
| 188 | `shivanyams/src/app/layout.tsx` | Cleanup Pending | Legacy |
| 189 | `shivanyams/src/app/ledger/accounts/page.tsx` | Cleanup Pending | Legacy |
| 190 | `shivanyams/src/app/ledger/layout.tsx` | Not Reviewed | Legacy |
| 191 | `shivanyams/src/app/ledger/ledger.module.css` | Cleanup Pending | Legacy |
| 192 | `shivanyams/src/app/ledger/page.tsx` | Cleanup Pending | Legacy |
| 193 | `shivanyams/src/app/ledger/setup/page.tsx` | Cleanup Pending | Legacy |
| 194 | `shivanyams/src/app/ledger/transactions/page.tsx` | Cleanup Pending | Legacy |
| 195 | `shivanyams/src/app/manifest.ts` | Cleanup Pending | Legacy |
| 196 | `shivanyams/src/app/not-found.tsx` | Not Reviewed | Legacy |
| 197 | `shivanyams/src/app/page.tsx` | Cleanup Pending | Organized |
| 198 | `shivanyams/src/app/privacy/page.tsx` | Clean | Organized |
| 199 | `shivanyams/src/app/results/[slug]/page.tsx` | Clean | Organized |
| 200 | `shivanyams/src/app/results/page.tsx` | Clean | Organized |
| 201 | `shivanyams/src/app/robots.ts` | Cleanup Pending | Legacy |
| 202 | `shivanyams/src/app/saved/layout.tsx` | Not Reviewed | Legacy |
| 203 | `shivanyams/src/app/saved/page.tsx` | Clean | Organized |
| 204 | `shivanyams/src/app/schemes/[slug]/page.tsx` | Clean | Organized |
| 205 | `shivanyams/src/app/schemes/page.tsx` | Clean | Organized |
| 206 | `shivanyams/src/app/search/layout.tsx` | Not Reviewed | Legacy |
| 207 | `shivanyams/src/app/search/page.tsx` | Not Reviewed | Legacy |
| 208 | `shivanyams/src/app/sitemap.ts` | Cleanup Pending | Legacy |
| 209 | `shivanyams/src/app/sitemap/page.tsx` | Not Reviewed | Legacy |
| 210 | `shivanyams/src/app/tags/[slug]/page.tsx` | Clean | Organized |
| 211 | `shivanyams/src/app/tags/layout.tsx` | Not Reviewed | Legacy |
| 212 | `shivanyams/src/app/tags/page.tsx` | Clean | Organized |
| 213 | `shivanyams/src/app/terms/page.tsx` | Clean | Organized |
| 214 | `shivanyams/src/app/tools/[slug]/page.tsx` | Clean | Organized |
| 215 | `shivanyams/src/app/tools/page.tsx` | Clean | Organized |
| 216 | `shivanyams/src/app/unsubscribe/page.tsx` | Not Reviewed | Legacy |
| 217 | `shivanyams/src/app/updates/page.tsx` | Not Reviewed | Legacy |
| 218 | `shivanyams/src/app/videos/[slug]/page.tsx` | Clean | Organized |
| 219 | `shivanyams/src/app/videos/page.tsx` | Clean | Organized |
| 220 | `shivanyams/src/components/admin/AnimatedNumber.tsx` | Cleanup Pending | Legacy |
| 221 | `shivanyams/src/components/admin/PostEditor.tsx` | Cleanup Pending | Legacy |
| 222 | `shivanyams/src/components/admitCard/AdmitCardsCharacters.tsx` | Cleanup Pending | Legacy |
| 223 | `shivanyams/src/components/admitCard/AdmitCardsPage.tsx` | Cleanup Pending | Legacy |
| 224 | `shivanyams/src/components/animation/BanyanTree/BanyanTree.tsx` | Cleanup Pending | Legacy |
| 225 | `shivanyams/src/components/animation/Clock/PortalClock.tsx` | Cleanup Pending | Legacy |
| 226 | `shivanyams/src/components/animation/Clouds/Clouds.tsx` | Cleanup Pending | Legacy |
| 227 | `shivanyams/src/components/animation/LandscapeTerrain/LandscapeTerrain.tsx` | Cleanup Pending | Legacy |
| 228 | `shivanyams/src/components/animation/Moon/Moon.tsx` | Cleanup Pending | Legacy |
| 229 | `shivanyams/src/components/animation/Stars/Stars.tsx` | Cleanup Pending | Legacy |
| 230 | `shivanyams/src/components/animation/Sun/Sun.tsx` | Cleanup Pending | Legacy |
| 231 | `shivanyams/src/components/examination/ExaminationCharacters.tsx` | Cleanup Pending | Legacy |
| 232 | `shivanyams/src/components/examination/ExaminationPage.tsx` | Cleanup Pending | Legacy |
| 233 | `shivanyams/src/components/examination/exam-copy.ts` | Cleanup Pending | Legacy |
| 234 | `shivanyams/src/components/guide/GuidesCharacters.tsx` | Cleanup Pending | Legacy |
| 235 | `shivanyams/src/components/guide/GuidesPage.tsx` | Cleanup Pending | Legacy |
| 236 | `shivanyams/src/components/jobs/JobsCharacters.tsx` | Cleanup Pending | Legacy |
| 237 | `shivanyams/src/components/jobs/JobsPage.tsx` | Cleanup Pending | Legacy |
| 238 | `shivanyams/src/components/portal/RelatedJobsPage.tsx` | Cleanup Pending | Legacy |
| 239 | `shivanyams/src/components/portal/TagsPage.tsx` | Cleanup Pending | Legacy |
| 240 | `shivanyams/src/components/portal/category/CategoryGrid.tsx` | Cleanup Pending | Legacy |
| 241 | `shivanyams/src/components/portal/category/CategoryPage.tsx` | Cleanup Pending | Legacy |
| 242 | `shivanyams/src/components/portal/category/PortalEmptyState.tsx` | Clean | Organized |
| 243 | `shivanyams/src/components/portal/context/PortalAuthContext.tsx` | Clean | Organized |
| 244 | `shivanyams/src/components/portal/context/PortalLanguageContext.tsx` | Clean | Organized |
| 245 | `shivanyams/src/components/portal/data/portal-data.tsx` | Cleanup Pending | Legacy |
| 246 | `shivanyams/src/components/portal/home/HeroSection.tsx` | Cleanup Pending | Legacy |
| 247 | `shivanyams/src/components/portal/home/HomePage.tsx` | Cleanup Pending | Legacy |
| 248 | `shivanyams/src/components/portal/home/UpdatesPage.tsx` | Not Reviewed | Legacy |
| 249 | `shivanyams/src/components/portal/home/UpdatesSection.tsx` | Cleanup Pending | Organized |
| 250 | `shivanyams/src/components/portal/language/LanguageDropdown.tsx` | Cleanup Pending | Legacy |
| 251 | `shivanyams/src/components/portal/layout/BackToTop.tsx` | Cleanup Pending | Legacy |
| 252 | `shivanyams/src/components/portal/layout/PortalLayout.tsx` | Cleanup Pending | Legacy |
| 253 | `shivanyams/src/components/portal/layout/back-to-top.test.mjs` | Cleanup Pending | Legacy |
| 254 | `shivanyams/src/components/portal/layout/back-to-top.ts` | Cleanup Pending | Legacy |
| 255 | `shivanyams/src/components/portal/layout/footer/PortalFooter.tsx` | Cleanup Pending | Legacy |
| 256 | `shivanyams/src/components/portal/layout/footer/SiteMobileFooter.tsx` | Clean | Organized |
| 257 | `shivanyams/src/components/portal/layout/header/PortalHeader.tsx` | Cleanup Pending | Legacy |
| 258 | `shivanyams/src/components/portal/layout/header/PortalUserDropdown.tsx` | Cleanup Pending | Legacy |
| 259 | `shivanyams/src/components/portal/layout/sidebar/PortalSidebar.tsx` | Clean | Organized |
| 260 | `shivanyams/src/components/portal/post/GlobalNotFoundPage.tsx` | Not Reviewed | Legacy |
| 261 | `shivanyams/src/components/portal/post/NewsletterSubscribeButton.tsx` | Cleanup Pending | Legacy |
| 262 | `shivanyams/src/components/portal/post/PortalContentNotFound.tsx` | Clean | Organized |
| 263 | `shivanyams/src/components/portal/post/PortalPostDetail.tsx` | Cleanup Pending | Legacy |
| 264 | `shivanyams/src/components/portal/post/PortalSidebarSkeleton.tsx` | Not Reviewed | Legacy |
| 265 | `shivanyams/src/components/portal/post/PostCommentsSection.tsx` | Cleanup Pending | Legacy |
| 266 | `shivanyams/src/components/portal/post/PostEngagementActions.tsx` | Cleanup Pending | Legacy |
| 267 | `shivanyams/src/components/portal/post/PostFAQSection.tsx` | Cleanup Pending | Legacy |
| 268 | `shivanyams/src/components/portal/post/comment-moderation.ts` | Cleanup Pending | Organized |
| 269 | `shivanyams/src/components/portal/post/not-found-recommendations-config.ts` | Clean | Organized |
| 270 | `shivanyams/src/components/portal/post/post-sidebar-config.ts` | Clean | Organized |
| 271 | `shivanyams/src/components/portal/saved/SavedPostsPage.tsx` | Cleanup Pending | Legacy |
| 272 | `shivanyams/src/components/portal/search/SearchPage.css` | Not Reviewed | Legacy |
| 273 | `shivanyams/src/components/portal/search/SearchPage.tsx` | Not Reviewed | Legacy |
| 274 | `shivanyams/src/components/portal/search/search-utils.ts` | Not Reviewed | Legacy |
| 275 | `shivanyams/src/components/portal/utils/important-links-config.ts` | Clean | Organized |
| 276 | `shivanyams/src/components/portal/utils/job-deadline.test.mjs` | Cleanup Pending | Legacy |
| 277 | `shivanyams/src/components/portal/utils/job-deadline.ts` | Cleanup Pending | Legacy |
| 278 | `shivanyams/src/components/portal/utils/post-display.test.mjs` | Cleanup Pending | Legacy |
| 279 | `shivanyams/src/components/portal/utils/post-display.ts` | Cleanup Pending | Legacy |
| 280 | `shivanyams/src/components/portal/utils/useImportantLinks.ts` | Cleanup Pending | Legacy |
| 281 | `shivanyams/src/components/results/ResultsCharacters.tsx` | Cleanup Pending | Legacy |
| 282 | `shivanyams/src/components/results/ResultsPage.tsx` | Cleanup Pending | Legacy |
| 283 | `shivanyams/src/components/scheme/SchemesCharacters.tsx` | Cleanup Pending | Legacy |
| 284 | `shivanyams/src/components/scheme/SchemesPage.tsx` | Cleanup Pending | Legacy |
| 285 | `shivanyams/src/components/scheme/scheme-copy.ts` | Cleanup Pending | Legacy |
| 286 | `shivanyams/src/components/static-pages/About/AboutPage.tsx` | Cleanup Pending | Legacy |
| 287 | `shivanyams/src/components/static-pages/Contact/ContactPage.tsx` | Cleanup Pending | Legacy |
| 288 | `shivanyams/src/components/static-pages/Disclaimer/DisclaimerPage.tsx` | Cleanup Pending | Legacy |
| 289 | `shivanyams/src/components/static-pages/Feedback/FeedbackPage.tsx` | Cleanup Pending | Legacy |
| 290 | `shivanyams/src/components/static-pages/Privacy/PrivacyPage.tsx` | Cleanup Pending | Legacy |
| 291 | `shivanyams/src/components/static-pages/Sitemap/SitemapPage.tsx` | Not Reviewed | Legacy |
| 292 | `shivanyams/src/components/static-pages/Terms/TermsPage.tsx` | Cleanup Pending | Legacy |
| 293 | `shivanyams/src/components/static-pages/useContactStickyLayout.ts` | Not Reviewed | Legacy |
| 294 | `shivanyams/src/components/tools/RelatedTools.tsx` | Cleanup Pending | Legacy |
| 295 | `shivanyams/src/components/tools/ToolQuickUseDialog.tsx` | Cleanup Pending | Legacy |
| 296 | `shivanyams/src/components/tools/ToolsCharacters.tsx` | Cleanup Pending | Legacy |
| 297 | `shivanyams/src/components/tools/ToolsPage.tsx` | Cleanup Pending | Legacy |
| 298 | `shivanyams/src/components/tools/UtilityWorkspace.tsx` | Cleanup Pending | Legacy |
| 299 | `shivanyams/src/components/tools/calculators/age/AgeCalculator.css` | Cleanup Pending | Legacy |
| 300 | `shivanyams/src/components/tools/calculators/age/AgeCalculator.tsx` | Cleanup Pending | Legacy |
| 301 | `shivanyams/src/components/tools/calculators/age/calculateAge.test.ts` | Cleanup Pending | Legacy |
| 302 | `shivanyams/src/components/tools/calculators/age/calculateAge.ts` | Cleanup Pending | Legacy |
| 303 | `shivanyams/src/components/tools/generators/documents/DocumentGenerator.tsx` | Cleanup Pending | Legacy |
| 304 | `shivanyams/src/components/tools/generators/qr/QrGenerator.tsx` | Cleanup Pending | Legacy |
| 305 | `shivanyams/src/components/tools/generators/qr/qrCode.test.ts` | Cleanup Pending | Legacy |
| 306 | `shivanyams/src/components/tools/generators/qr/qrCode.ts` | Cleanup Pending | Legacy |
| 307 | `shivanyams/src/components/tools/icons/AgeCalculatorIcon.tsx` | Cleanup Pending | Legacy |
| 308 | `shivanyams/src/components/tools/icons/index.tsx` | Cleanup Pending | Legacy |
| 309 | `shivanyams/src/components/tools/images/image-editor/ImageEditor.css` | Cleanup Pending | Legacy |
| 310 | `shivanyams/src/components/tools/images/image-editor/ImageEditor.tsx` | Cleanup Pending | Legacy |
| 311 | `shivanyams/src/components/tools/images/image-editor/imageEditorCopy.ts` | Cleanup Pending | Legacy |
| 312 | `shivanyams/src/components/tools/images/image-editor/imageProcessing.test.ts` | Cleanup Pending | Legacy |
| 313 | `shivanyams/src/components/tools/images/image-editor/imageProcessing.ts` | Cleanup Pending | Legacy |
| 314 | `shivanyams/src/components/tools/pdf/PdfWorkspace.css` | Cleanup Pending | Legacy |
| 315 | `shivanyams/src/components/tools/pdf/PdfWorkspace.tsx` | Cleanup Pending | Legacy |
| 316 | `shivanyams/src/components/tools/pdf/pdfCopy.ts` | Cleanup Pending | Legacy |
| 317 | `shivanyams/src/components/tools/pdf/pdfWorker.test.mjs` | Cleanup Pending | Legacy |
| 318 | `shivanyams/src/components/tools/utilities.css` | Cleanup Pending | Legacy |
| 319 | `shivanyams/src/components/tools/utilities.ts` | Cleanup Pending | Legacy |
| 320 | `shivanyams/src/components/videos/VideoCard.tsx` | Cleanup Pending | Legacy |
| 321 | `shivanyams/src/components/videos/VideosCharacters.tsx` | Cleanup Pending | Legacy |
| 322 | `shivanyams/src/components/videos/VideosPage.tsx` | Cleanup Pending | Legacy |
| 323 | `shivanyams/src/components/videos/VideosSection.tsx` | Cleanup Pending | Legacy |
| 324 | `shivanyams/src/config/COMMENT-MODERATION.md` | Cleanup Pending | Legacy |
| 325 | `shivanyams/src/config/comment-moderation-words.json` | Cleanup Pending | Legacy |
| 326 | `shivanyams/src/data/portal/categories.ts` | Cleanup Pending | Legacy |
| 327 | `shivanyams/src/features/category-access/config.ts` | Not Reviewed | Legacy |
| 328 | `shivanyams/src/features/category-access/index.ts` | Not Reviewed | Legacy |
| 329 | `shivanyams/src/features/category-access/permissions.ts` | Not Reviewed | Legacy |
| 330 | `shivanyams/src/i18n/dictionaries/AboutPageDictionary.ts` | Cleanup Pending | Legacy |
| 331 | `shivanyams/src/i18n/dictionaries/ContactPageDictionary.ts` | Cleanup Pending | Legacy |
| 332 | `shivanyams/src/i18n/dictionaries/DisclaimerPageDictionary.ts` | Cleanup Pending | Legacy |
| 333 | `shivanyams/src/i18n/dictionaries/FeedbackPageDictionary.ts` | Cleanup Pending | Legacy |
| 334 | `shivanyams/src/i18n/dictionaries/PrivacyPageDictionary.ts` | Cleanup Pending | Legacy |
| 335 | `shivanyams/src/i18n/dictionaries/TermsPageDictionary.ts` | Cleanup Pending | Legacy |
| 336 | `shivanyams/src/i18n/dictionaries/base.ts` | Cleanup Pending | Legacy |
| 337 | `shivanyams/src/i18n/dictionaries/portal-dictionary.ts` | Cleanup Pending | Legacy |
| 338 | `shivanyams/src/i18n/organized/dictionaries/sidebar.ts` | Cleanup Pending | Legacy |
| 339 | `shivanyams/src/i18n/types.ts` | Clean | Organized |
| 340 | `shivanyams/src/lib/authenticated-fetch.ts` | Cleanup Pending | Legacy |
| 341 | `shivanyams/src/lib/contact-message-moderation.ts` | Cleanup Pending | Legacy |
| 342 | `shivanyams/src/lib/format-number.test.mjs` | Cleanup Pending | Legacy |
| 343 | `shivanyams/src/lib/format-number.ts` | Cleanup Pending | Legacy |
| 344 | `shivanyams/src/lib/portal-content.ts` | Cleanup Pending | Legacy |
| 345 | `shivanyams/src/lib/seo.ts` | Cleanup Pending | Legacy |
| 346 | `shivanyams/src/lib/slugify.test.mjs` | Cleanup Pending | Legacy |
| 347 | `shivanyams/src/lib/slugify.ts` | Cleanup Pending | Legacy |
| 348 | `shivanyams/src/lib/video-availability.ts` | Not Reviewed | Legacy |
| 349 | `shivanyams/src/styles/css.config.ts` | Cleanup Pending | Legacy |
| 350 | `shivanyams/src/styles/legacy/app/admin/add-post/AddPostPage.css` | Cleanup Pending | Legacy |
| 351 | `shivanyams/src/styles/legacy/app/admin/admin.css` | Cleanup Pending | Legacy |
| 352 | `shivanyams/src/styles/legacy/app/admin/comments/comments.css` | Cleanup Pending | Legacy |
| 353 | `shivanyams/src/styles/legacy/app/admin/contact-messages/contact-message-profile.css` | Not Reviewed | Legacy |
| 354 | `shivanyams/src/styles/legacy/app/admin/contact-messages/contact-messages-filters.css` | Not Reviewed | Legacy |
| 355 | `shivanyams/src/styles/legacy/app/admin/contact-messages/contact-messages-stats.css` | Not Reviewed | Legacy |
| 356 | `shivanyams/src/styles/legacy/app/admin/contact-messages/contact-messages-type-column.css` | Not Reviewed | Legacy |
| 357 | `shivanyams/src/styles/legacy/app/admin/contact-messages/contact-messages-user-column.css` | Not Reviewed | Legacy |
| 358 | `shivanyams/src/styles/legacy/app/admin/contact-messages/contact-messages.css` | Not Reviewed | Legacy |
| 359 | `shivanyams/src/styles/legacy/app/admin/engagement/[postId]/engagement.css` | Cleanup Pending | Legacy |
| 360 | `shivanyams/src/styles/legacy/app/admin/questions/questions.css` | Cleanup Pending | Legacy |
| 361 | `shivanyams/src/styles/legacy/app/admin/reports/reports.css` | Cleanup Pending | Legacy |
| 362 | `shivanyams/src/styles/legacy/app/admin/tags/tags.css` | Cleanup Pending | Legacy |
| 363 | `shivanyams/src/styles/legacy/app/globals.css` | Cleanup Pending | Legacy |
| 364 | `shivanyams/src/styles/legacy/app/portal-base.css` | Cleanup Pending | Legacy |
| 365 | `shivanyams/src/styles/legacy/components/admin/PostEditor.css` | Cleanup Pending | Legacy |
| 366 | `shivanyams/src/styles/legacy/components/admitCard/AdmitCardsCharacters.css` | Cleanup Pending | Legacy |
| 367 | `shivanyams/src/styles/legacy/components/admitCard/AdmitCardsPage.css` | Cleanup Pending | Legacy |
| 368 | `shivanyams/src/styles/legacy/components/animation/BanyanTree/BanyanTree.css` | Cleanup Pending | Legacy |
| 369 | `shivanyams/src/styles/legacy/components/animation/Clock/PortalClock.css` | Cleanup Pending | Legacy |
| 370 | `shivanyams/src/styles/legacy/components/animation/Clouds/Clouds.css` | Cleanup Pending | Legacy |
| 371 | `shivanyams/src/styles/legacy/components/animation/LandscapeTerrain/LandscapeTerrain.css` | Cleanup Pending | Legacy |
| 372 | `shivanyams/src/styles/legacy/components/animation/Moon/Moon.css` | Cleanup Pending | Legacy |
| 373 | `shivanyams/src/styles/legacy/components/animation/Stars/Stars.css` | Cleanup Pending | Legacy |
| 374 | `shivanyams/src/styles/legacy/components/animation/Sun/Sun.css` | Cleanup Pending | Legacy |
| 375 | `shivanyams/src/styles/legacy/components/examination/ExaminationCharacters.css` | Cleanup Pending | Legacy |
| 376 | `shivanyams/src/styles/legacy/components/guide/GuidesCharacters.css` | Cleanup Pending | Legacy |
| 377 | `shivanyams/src/styles/legacy/components/guide/GuidesPage.css` | Cleanup Pending | Legacy |
| 378 | `shivanyams/src/styles/legacy/components/jobs/JobsCharacters.css` | Cleanup Pending | Legacy |
| 379 | `shivanyams/src/styles/legacy/components/jobs/JobsPage.css` | Cleanup Pending | Legacy |
| 380 | `shivanyams/src/styles/legacy/components/portal/category/CategoryPage.css` | Cleanup Pending | Legacy |
| 381 | `shivanyams/src/styles/legacy/components/portal/home/HeroSection.css` | Cleanup Pending | Legacy |
| 382 | `shivanyams/src/styles/legacy/components/portal/home/UpdatesSection.css` | Cleanup Pending | Legacy |
| 383 | `shivanyams/src/styles/legacy/components/portal/language/LanguageDropdown.css` | Cleanup Pending | Legacy |
| 384 | `shivanyams/src/styles/legacy/components/portal/layout/PortalShell.css` | Cleanup Pending | Legacy |
| 385 | `shivanyams/src/styles/legacy/components/portal/layout/footer/SiteMobileFooter.css` | Cleanup Pending | Legacy |
| 386 | `shivanyams/src/styles/legacy/components/portal/post/NewsletterSubscribeButton.css` | Cleanup Pending | Legacy |
| 387 | `shivanyams/src/styles/legacy/components/portal/post/PortalContentNotFound.css` | Cleanup Pending | Legacy |
| 388 | `shivanyams/src/styles/legacy/components/portal/post/PortalPostDetail.css` | Cleanup Pending | Legacy |
| 389 | `shivanyams/src/styles/legacy/components/portal/post/PostCommentsSection.css` | Cleanup Pending | Legacy |
| 390 | `shivanyams/src/styles/legacy/components/portal/post/PostEngagementActions.css` | Cleanup Pending | Legacy |
| 391 | `shivanyams/src/styles/legacy/components/portal/post/PostFAQSection.css` | Cleanup Pending | Legacy |
| 392 | `shivanyams/src/styles/legacy/components/portal/saved/SavedPostsPage.css` | Cleanup Pending | Legacy |
| 393 | `shivanyams/src/styles/legacy/components/portal/tags/TagsPage.css` | Not Reviewed | Legacy |
| 394 | `shivanyams/src/styles/legacy/components/results/ResultsCharacters.css` | Cleanup Pending | Legacy |
| 395 | `shivanyams/src/styles/legacy/components/results/ResultsPage.css` | Cleanup Pending | Legacy |
| 396 | `shivanyams/src/styles/legacy/components/scheme/SchemesCharacters.css` | Cleanup Pending | Legacy |
| 397 | `shivanyams/src/styles/legacy/components/scheme/SchemesPage.css` | Cleanup Pending | Legacy |
| 398 | `shivanyams/src/styles/legacy/components/static-pages/About/AboutPage.css` | Cleanup Pending | Legacy |
| 399 | `shivanyams/src/styles/legacy/components/static-pages/Contact/ContactMessageGuidance.css` | Not Reviewed | Legacy |
| 400 | `shivanyams/src/styles/legacy/components/static-pages/Contact/ContactPage.css` | Cleanup Pending | Legacy |
| 401 | `shivanyams/src/styles/legacy/components/static-pages/Disclaimer/DisclaimerPage.css` | Cleanup Pending | Legacy |
| 402 | `shivanyams/src/styles/legacy/components/static-pages/Feedback/FeedbackPage.css` | Cleanup Pending | Legacy |
| 403 | `shivanyams/src/styles/legacy/components/static-pages/Privacy/PrivacyPage.css` | Cleanup Pending | Legacy |
| 404 | `shivanyams/src/styles/legacy/components/static-pages/Sitemap/SitemapPage.css` | Not Reviewed | Legacy |
| 405 | `shivanyams/src/styles/legacy/components/static-pages/Terms/TermsPage.css` | Cleanup Pending | Legacy |
| 406 | `shivanyams/src/styles/legacy/components/tools/ToolsCharacters.css` | Cleanup Pending | Legacy |
| 407 | `shivanyams/src/styles/legacy/components/tools/ToolsPage.css` | Cleanup Pending | Legacy |
| 408 | `shivanyams/src/styles/legacy/components/videos/VideosCharacters.css` | Cleanup Pending | Legacy |
| 409 | `shivanyams/src/styles/legacy/components/videos/VideosPage.css` | Cleanup Pending | Legacy |
| 410 | `shivanyams/src/styles/legacy/components/videos/VideosSection.css` | Cleanup Pending | Legacy |
| 411 | `shivanyams/src/styles/organized/AI-GUIDE.md` | Cleanup Pending | Legacy |
| 412 | `shivanyams/src/styles/organized/admin/.gitkeep` | Clean | Organized |
| 413 | `shivanyams/src/styles/organized/components/.gitkeep` | Clean | Organized |
| 414 | `shivanyams/src/styles/organized/components/portal/category/CategoryBadge.css` | Cleanup Pending | Legacy |
| 415 | `shivanyams/src/styles/organized/components/portal/category/CategoryGrid.css` | Cleanup Pending | Legacy |
| 416 | `shivanyams/src/styles/organized/components/portal/category/CategoryPageUpdates.css` | Cleanup Pending | Legacy |
| 417 | `shivanyams/src/styles/organized/components/portal/home/HomeResponsive.css` | Cleanup Pending | Legacy |
| 418 | `shivanyams/src/styles/organized/components/portal/home/LatestUpdatesTicker.css` | Cleanup Pending | Legacy |
| 419 | `shivanyams/src/styles/organized/components/portal/layout/BackToTop.css` | Cleanup Pending | Legacy |
| 420 | `shivanyams/src/styles/organized/components/portal/layout/PortalFooter.css` | Cleanup Pending | Legacy |
| 421 | `shivanyams/src/styles/organized/components/portal/layout/PortalTabletNavigation.css` | Cleanup Pending | Legacy |
| 422 | `shivanyams/src/styles/organized/components/videos/VideoCard.css` | Cleanup Pending | Legacy |
| 423 | `shivanyams/src/styles/organized/foundations/reset.css` | Cleanup Pending | Legacy |
| 424 | `shivanyams/src/styles/organized/foundations/tokens.css` | Cleanup Pending | Legacy |
| 425 | `shivanyams/src/styles/organized/foundations/typography.css` | Cleanup Pending | Legacy |
| 426 | `shivanyams/src/styles/organized/globals/.gitkeep` | Clean | Organized |
| 427 | `shivanyams/src/styles/organized/index.css` | Cleanup Pending | Legacy |
| 428 | `shivanyams/src/styles/organized/pages/.gitkeep` | Clean | Organized |
| 429 | `shivanyams/src/styles/organized/portal/.gitkeep` | Clean | Organized |
| 430 | `shivanyams/tsconfig.json` | Cleanup Pending | Legacy |
| 431 | `shivanyams/src/components/animation/Moon/moon-astronomy.mjs` | Cleanup Pending | Legacy |
| 432 | `shivanyams/src/components/animation/Moon/moon-astronomy.test.mjs` | Cleanup Pending | Legacy |
| 433 | `shivanyams/src/components/portal/home/hero-scene-config.ts` | Cleanup Pending | Legacy |
| 434 | `shivanyams/src/components/portal/home/hero-sky-palette.ts` | Cleanup Pending | Legacy |
| 435 | `shivanyams/backend/apps/portal/migrations/0063_postview_view_type.py` | Cleanup Pending | Legacy |
| 436 | `shivanyams/backend/apps/portal/migrations/0064_analytics_attribution_outbound_click.py` | Cleanup Pending | Legacy |
| 437 | `shivanyams/src/components/portal/utils/outbound-utm.ts` | Cleanup Pending | Legacy |
| 438 | `shivanyams/src/components/portal/utils/outbound-utm.test.mjs` | Cleanup Pending | Legacy |
| 439 | `shivanyams/backend/apps/portal/client_ip.py` | Cleanup Pending | Legacy |
| 440 | `shivanyams/backend/apps/portal/migrations/0065_event_ip_addresses.py` | Cleanup Pending | Legacy |
| 441 | `shivanyams/backend/apps/portal/admin_identity.py` | Cleanup Pending | Legacy |
| 442 | `shivanyams/backend/apps/portal/migrations/0066_admin_identity.py` | Cleanup Pending | Legacy |
| 443 | `shivanyams/src/app/useful-links/page.tsx` | Cleanup Pending | Legacy |
| 444 | `shivanyams/src/components/portal/utils/UsefulLinksPage.tsx` | Cleanup Pending | Legacy |
| 445 | `shivanyams/src/components/portal/utils/UsefulLinksPage.css` | Cleanup Pending | Legacy |
| 446 | `shivanyams/backend/apps/portal/post_transfer.py` | Cleanup Pending | Legacy |
| 447 | `shivanyams/src/components/admin/PostTransfer.tsx` | Cleanup Pending | Legacy |
| 448 | `shivanyams/backend/apps/portal/tests/test_post_transfer.py` | Cleanup Pending | Legacy |
| 449 | `shivanyams/backend/apps/portal/public_content.py` | Cleanup Pending | Legacy |
| 450 | `shivanyams/backend/apps/portal/workflow.py` | Cleanup Pending | Legacy |
| 451 | `shivanyams/src/lib/moderation-matcher.ts` | Cleanup Pending | Organized |
| 452 | `shivanyams/src/lib/moderation-matcher.test.ts` | Cleanup Pending | Organized |
| 453 | `shivanyams/src/lib/post-presentation.ts` | Cleanup Pending | Organized |
| 454 | `shivanyams/src/lib/post-presentation.test.ts` | Cleanup Pending | Organized |
| 455 | `shivanyams/src/lib/portal-refresh.ts` | Cleanup Pending | Organized |
| 456 | `shivanyams/src/lib/portal-refresh.test.ts` | Cleanup Pending | Organized |
| 457 | `shivanyams/src/components/portal/search/search-utils.test.mjs` | Cleanup Pending | Organized |
| 458 | `shivanyams/src/lib/admin-post-derivations.ts` | Cleanup Pending | Organized |
| 459 | `shivanyams/src/lib/admin-post-derivations.test.ts` | Cleanup Pending | Organized |
| 460 | `shivanyams/src/proxy.ts` | Cleanup Pending | Organized |
| 461 | `shivanyams/src/components/portal/utils/WorkflowListingDate.tsx` | Cleanup Pending | Organized |
| 462 | `shivanyams/backend/apps/portal/visitor_analytics.py` | Cleanup Pending | Organized |
| 463 | `shivanyams/backend/apps/portal/migrations/0067_websiteview_browser_key.py` | Cleanup Pending | Legacy |
| 464 | `shivanyams/src/app/admin/statistics/page.tsx` | Cleanup Pending | Organized |
| 465 | `shivanyams/src/app/admin/statistics/StatisticsCards.tsx` | Cleanup Pending | Organized |
| 466 | `shivanyams/backend/apps/portal/statistics.py` | Cleanup Pending | Organized |
| 467 | `shivanyams/src/app/admin/AdminDashboard.tsx` | Cleanup Pending | Legacy |
| 468 | `shivanyams/src/components/analytics/AnalyticsConsent.tsx` | Cleanup Pending | Legacy |
| 469 | `shivanyams/src/components/analytics/GoogleAnalytics.tsx` | Cleanup Pending | Legacy |
| 470 | `shivanyams/src/i18n/dictionaries/AnalyticsDictionary.ts` | Cleanup Pending | Legacy |
| 471 | `shivanyams/src/styles/legacy/components/analytics/AnalyticsConsent.css` | Cleanup Pending | Legacy |

| 472 | `shivanyams/public/images/404/404-480.webp` | Cleanup Pending | Legacy |
| 473 | `shivanyams/public/images/404/404-640.webp` | Cleanup Pending | Legacy |
| 474 | `shivanyams/public/images/404/404-960.webp` | Cleanup Pending | Legacy |
| 475 | `shivanyams/public/images/admit-cards/admit-cards-480.webp` | Cleanup Pending | Legacy |
| 476 | `shivanyams/public/images/admit-cards/admit-cards-640.webp` | Cleanup Pending | Legacy |
| 477 | `shivanyams/public/images/admit-cards/admit-cards-960.webp` | Cleanup Pending | Legacy |
| 478 | `shivanyams/public/images/exams/exams-480.webp` | Cleanup Pending | Legacy |
| 479 | `shivanyams/public/images/exams/exams-640.webp` | Cleanup Pending | Legacy |
| 480 | `shivanyams/public/images/exams/exams-960.webp` | Cleanup Pending | Legacy |
| 481 | `shivanyams/public/images/guides/guides-480.webp` | Cleanup Pending | Legacy |
| 482 | `shivanyams/public/images/guides/guides-640.webp` | Cleanup Pending | Legacy |
| 483 | `shivanyams/public/images/guides/guides-960.webp` | Cleanup Pending | Legacy |
| 484 | `shivanyams/public/images/hero/hero-1440.webp` | Cleanup Pending | Legacy |
| 485 | `shivanyams/public/images/hero/hero-2048.webp` | Cleanup Pending | Legacy |
| 486 | `shivanyams/public/images/hero/hero-960.webp` | Cleanup Pending | Legacy |
| 487 | `shivanyams/public/images/jobs/jobs-480.webp` | Cleanup Pending | Legacy |
| 488 | `shivanyams/public/images/jobs/jobs-640.webp` | Cleanup Pending | Legacy |
| 489 | `shivanyams/public/images/jobs/jobs-960.webp` | Cleanup Pending | Legacy |
| 490 | `shivanyams/public/images/logo/logo-1263.webp` | Cleanup Pending | Legacy |
| 491 | `shivanyams/public/images/logo/logo-128.webp` | Cleanup Pending | Legacy |
| 492 | `shivanyams/public/images/logo/logo-256.webp` | Cleanup Pending | Legacy |
| 493 | `shivanyams/public/images/logo/logo-512.png` | Cleanup Pending | Legacy |
| 494 | `shivanyams/public/images/results/results-480.webp` | Cleanup Pending | Legacy |
| 495 | `shivanyams/public/images/results/results-640.webp` | Cleanup Pending | Legacy |
| 496 | `shivanyams/public/images/results/results-960.webp` | Cleanup Pending | Legacy |
| 497 | `shivanyams/public/images/schemes/schemes-480.webp` | Cleanup Pending | Legacy |
| 498 | `shivanyams/public/images/schemes/schemes-640.webp` | Cleanup Pending | Legacy |
| 499 | `shivanyams/public/images/schemes/schemes-960.webp` | Cleanup Pending | Legacy |
| 500 | `shivanyams/public/images/tools/tools-480.webp` | Cleanup Pending | Legacy |
| 501 | `shivanyams/public/images/tools/tools-640.webp` | Cleanup Pending | Legacy |
| 502 | `shivanyams/public/images/tools/tools-960.webp` | Cleanup Pending | Legacy |
| 503 | `shivanyams/public/images/videos/videos-480.webp` | Cleanup Pending | Legacy |
| 504 | `shivanyams/public/images/videos/videos-640.webp` | Cleanup Pending | Legacy |
| 505 | `shivanyams/public/images/videos/videos-960.webp` | Cleanup Pending | Legacy |
| 506 | `shivanyams/scripts/audit-html-payload.mjs` | Cleanup Pending | Organized |
| 507 | `shivanyams/BOT_REFRESH_RUNBOOK.md` | Not Reviewed | Legacy |
| 508 | `shivanyams/RELEASE_V1_0_10.md` | Not Reviewed | Legacy |
| 509 | `shivanyams/VISITOR_ANALYTICS_V1_0_10_AUDIT.md` | Not Reviewed | Legacy |
| 510 | `shivanyams/backend/STATISTICS_RECORDS.md` | Not Reviewed | Legacy |
| 511 | `shivanyams/backend/apps/portal/activity_tracking.py` | Not Reviewed | Legacy |
| 512 | `shivanyams/backend/apps/portal/admin_traffic.py` | Not Reviewed | Legacy |
| 513 | `shivanyams/backend/apps/portal/advanced_statistics.py` | Not Reviewed | Legacy |
| 514 | `shivanyams/backend/apps/portal/bot_dns.py` | Not Reviewed | Legacy |
| 515 | `shivanyams/backend/apps/portal/bot_verification.py` | Not Reviewed | Legacy |
| 516 | `shivanyams/backend/apps/portal/counter_audit.py` | Not Reviewed | Legacy |
| 517 | `shivanyams/backend/apps/portal/geoip_language.py` | Not Reviewed | Legacy |
| 518 | `shivanyams/backend/apps/portal/google_indexing.py` | Not Reviewed | Legacy |
| 519 | `shivanyams/backend/apps/portal/management/commands/audit_admin_statistics.py` | Not Reviewed | Legacy |
| 520 | `shivanyams/backend/apps/portal/management/commands/audit_analytics_counters.py` | Not Reviewed | Legacy |
| 521 | `shivanyams/backend/apps/portal/management/commands/refresh_bot_ranges.py` | Not Reviewed | Legacy |
| 522 | `shivanyams/backend/apps/portal/management/commands/verify_bot_dns.py` | Not Reviewed | Legacy |
| 523 | `shivanyams/backend/apps/portal/migrations/0068_excludedtrafficevent.py` | Not Reviewed | Legacy |
| 524 | `shivanyams/backend/apps/portal/migrations/0069_bot_range_verification.py` | Not Reviewed | Legacy |
| 525 | `shivanyams/backend/apps/portal/migrations/0070_classified_traffic_details.py` | Not Reviewed | Legacy |
| 526 | `shivanyams/backend/apps/portal/migrations/0071_analytics_indexes.py` | Not Reviewed | Legacy |
| 527 | `shivanyams/backend/apps/portal/migrations/0072_suggested_post_relation.py` | Not Reviewed | Legacy |
| 528 | `shivanyams/backend/apps/portal/migrations/0073_advanced_statistics.py` | Not Reviewed | Legacy |
| 529 | `shivanyams/backend/apps/portal/migrations/0074_video_upload_date.py` | Not Reviewed | Legacy |
| 530 | `shivanyams/backend/apps/portal/network_statistics.py` | Not Reviewed | Legacy |
| 531 | `shivanyams/backend/apps/portal/statistics_audit.py` | Not Reviewed | Legacy |
| 532 | `shivanyams/backend/apps/portal/statistics_auth.py` | Not Reviewed | Legacy |
| 533 | `shivanyams/backend/apps/portal/statistics_quality.py` | Not Reviewed | Legacy |
| 534 | `shivanyams/backend/apps/portal/statistics_record_filters.py` | Not Reviewed | Legacy |
| 535 | `shivanyams/backend/apps/portal/statistics_records.py` | Not Reviewed | Legacy |
| 536 | `shivanyams/backend/apps/portal/statistics_scope.py` | Not Reviewed | Legacy |
| 537 | `shivanyams/backend/apps/portal/tests/test_admin_post_listing.py` | Not Reviewed | Legacy |
| 538 | `shivanyams/backend/apps/portal/tests/test_admin_traffic.py` | Not Reviewed | Legacy |
| 539 | `shivanyams/backend/apps/portal/tests/test_advanced_statistics.py` | Not Reviewed | Legacy |
| 540 | `shivanyams/backend/apps/portal/tests/test_analytics_accuracy.py` | Not Reviewed | Legacy |
| 541 | `shivanyams/backend/apps/portal/tests/test_bot_dns.py` | Not Reviewed | Legacy |
| 542 | `shivanyams/backend/apps/portal/tests/test_bot_refresh.py` | Not Reviewed | Legacy |
| 543 | `shivanyams/backend/apps/portal/tests/test_bot_verification.py` | Not Reviewed | Legacy |
| 544 | `shivanyams/backend/apps/portal/tests/test_counter_audit.py` | Not Reviewed | Legacy |
| 545 | `shivanyams/backend/apps/portal/tests/test_custom_admin_traffic.py` | Not Reviewed | Legacy |
| 546 | `shivanyams/backend/apps/portal/tests/test_geoip_language.py` | Not Reviewed | Legacy |
| 547 | `shivanyams/backend/apps/portal/tests/test_google_indexing.py` | Not Reviewed | Legacy |
| 548 | `shivanyams/backend/apps/portal/tests/test_network_statistics.py` | Not Reviewed | Legacy |
| 549 | `shivanyams/backend/apps/portal/tests/test_statistics_audit_command.py` | Not Reviewed | Legacy |
| 550 | `shivanyams/backend/apps/portal/tests/test_statistics_records.py` | Not Reviewed | Legacy |
| 551 | `shivanyams/backend/apps/portal/tests/test_statistics_v2.py` | Not Reviewed | Legacy |
| 552 | `shivanyams/backend/apps/portal/tests/test_traffic_classification.py` | Not Reviewed | Legacy |
| 553 | `shivanyams/backend/apps/portal/tests/test_traffic_load.py` | Not Reviewed | Legacy |
| 554 | `shivanyams/backend/apps/portal/tests/test_traffic_performance.py` | Not Reviewed | Legacy |
| 555 | `shivanyams/backend/apps/portal/tests/test_traffic_periods.py` | Not Reviewed | Legacy |
| 556 | `shivanyams/backend/apps/portal/tests/test_traffic_totals.py` | Not Reviewed | Legacy |
| 557 | `shivanyams/backend/apps/portal/tests/test_visitor_identity.py` | Not Reviewed | Legacy |
| 558 | `shivanyams/backend/apps/portal/traffic_classification.py` | Not Reviewed | Legacy |
| 559 | `shivanyams/backend/apps/portal/traffic_statistics.py` | Not Reviewed | Legacy |
| 560 | `shivanyams/docs/admin-statistics-final-verification.md` | Not Reviewed | Legacy |
| 561 | `shivanyams/docs/admin-statistics-step-2.md` | Not Reviewed | Legacy |
| 562 | `shivanyams/docs/admin-statistics-step-3.md` | Not Reviewed | Legacy |
| 563 | `shivanyams/docs/admin-statistics-step-4.md` | Not Reviewed | Legacy |
| 564 | `shivanyams/docs/seo-search-console-phase-1.md` | Not Reviewed | Legacy |
| 565 | `shivanyams/docs/seo-search-console-phase-3.md` | Not Reviewed | Legacy |
| 566 | `shivanyams/docs/seo-video-upload-date.md` | Not Reviewed | Legacy |
| 567 | `shivanyams/public/89410c3a9c534183be63670f796892f5.txt` | Not Reviewed | Legacy |
| 568 | `shivanyams/public/ads.txt` | Not Reviewed | Legacy |
| 569 | `shivanyams/scripts/audit-all-html-sizes.mjs` | Not Reviewed | Legacy |
| 570 | `shivanyams/scripts/audit-public-routes.mjs` | Not Reviewed | Legacy |
| 571 | `shivanyams/scripts/audit-seo.py` | Not Reviewed | Legacy |
| 572 | `shivanyams/scripts/prepare-standalone.mjs` | Not Reviewed | Legacy |
| 573 | `shivanyams/scripts/test_audit_seo.py` | Not Reviewed | Legacy |
| 574 | `shivanyams/scripts/verify-favicons.mjs` | Not Reviewed | Legacy |
| 575 | `shivanyams/scripts/verify-performance-release.mjs` | Not Reviewed | Legacy |
| 576 | `shivanyams/src/app/admin/statistics/AdvancedStatistics.tsx` | Not Reviewed | Legacy |
| 577 | `shivanyams/src/app/admin/statistics/AudienceStatistics.tsx` | Not Reviewed | Legacy |
| 578 | `shivanyams/src/app/admin/statistics/ContentStatistics.tsx` | Not Reviewed | Legacy |
| 579 | `shivanyams/src/app/admin/statistics/EngagementReports.tsx` | Not Reviewed | Legacy |
| 580 | `shivanyams/src/app/admin/statistics/NonPublicStatistics.tsx` | Not Reviewed | Legacy |
| 581 | `shivanyams/src/app/admin/statistics/StatisticsAccess.tsx` | Not Reviewed | Legacy |
| 582 | `shivanyams/src/app/admin/statistics/StatisticsCardGrid.tsx` | Not Reviewed | Legacy |
| 583 | `shivanyams/src/app/admin/statistics/StatisticsPageClient.tsx` | Not Reviewed | Legacy |
| 584 | `shivanyams/src/app/admin/statistics/StatisticsRecordClient.tsx` | Not Reviewed | Legacy |
| 585 | `shivanyams/src/app/admin/statistics/TrafficStatistics.tsx` | Not Reviewed | Legacy |
| 586 | `shivanyams/src/app/admin/statistics/VisitorBehaviour.tsx` | Not Reviewed | Legacy |
| 587 | `shivanyams/src/app/admin/statistics/records/[metric]/page.tsx` | Not Reviewed | Legacy |
| 588 | `shivanyams/src/app/admin/statistics/statistics-api.ts` | Not Reviewed | Legacy |
| 589 | `shivanyams/src/app/admin/statistics/statistics-grid-layout.ts` | Not Reviewed | Legacy |
| 590 | `shivanyams/src/app/admin/statistics/statistics-navigation.test.mjs` | Not Reviewed | Legacy |
| 591 | `shivanyams/src/app/admin/statistics/statistics-navigation.ts` | Not Reviewed | Legacy |
| 592 | `shivanyams/src/app/admin/statistics/statistics-record-config.ts` | Not Reviewed | Legacy |
| 593 | `shivanyams/src/app/admin/statistics/statistics-refresh.ts` | Not Reviewed | Legacy |
| 594 | `shivanyams/src/app/admin/statistics/statistics.css` | Not Reviewed | Legacy |
| 595 | `shivanyams/src/app/admit-cards/rss.xml/route.ts` | Not Reviewed | Legacy |
| 596 | `shivanyams/src/app/exams/rss.xml/route.ts` | Not Reviewed | Legacy |
| 597 | `shivanyams/src/app/guides/rss.xml/route.ts` | Not Reviewed | Legacy |
| 598 | `shivanyams/src/app/jobs/rss.xml/route.ts` | Not Reviewed | Legacy |
| 599 | `shivanyams/src/app/results/rss.xml/route.ts` | Not Reviewed | Legacy |
| 600 | `shivanyams/src/app/rss.xml/route.ts` | Not Reviewed | Legacy |
| 601 | `shivanyams/src/app/schemes/rss.xml/route.ts` | Not Reviewed | Legacy |
| 602 | `shivanyams/src/app/tools/rss.xml/route.ts` | Not Reviewed | Legacy |
| 603 | `shivanyams/src/app/unsubscribe/layout.tsx` | Not Reviewed | Legacy |
| 604 | `shivanyams/src/app/videos/rss.xml/route.ts` | Not Reviewed | Legacy |
| 605 | `shivanyams/src/components/admin/AdminBarChart.tsx` | Not Reviewed | Legacy |
| 606 | `shivanyams/src/components/admin/AdminLoadingSkeleton.tsx` | Not Reviewed | Legacy |
| 607 | `shivanyams/src/components/analytics/GuideCompletion.tsx` | Not Reviewed | Legacy |
| 608 | `shivanyams/src/components/analytics/MeasuredYouTube.tsx` | Not Reviewed | Legacy |
| 609 | `shivanyams/src/components/analytics/PortalActivityTracker.tsx` | Not Reviewed | Legacy |
| 610 | `shivanyams/src/components/portal/post/vacancy-layout.test.mjs` | Not Reviewed | Legacy |
| 611 | `shivanyams/src/components/portal/post/vacancy-layout.ts` | Not Reviewed | Legacy |
| 612 | `shivanyams/src/components/portal/utils/SidebarListingBadge.tsx` | Not Reviewed | Legacy |
| 613 | `shivanyams/src/components/portal/utils/latest-updates-sort.test.mjs` | Not Reviewed | Legacy |
| 614 | `shivanyams/src/components/portal/utils/latest-updates-sort.ts` | Not Reviewed | Legacy |
| 615 | `shivanyams/src/components/portal/utils/priority-listing.test.mjs` | Not Reviewed | Legacy |
| 616 | `shivanyams/src/components/portal/utils/priority-listing.ts` | Not Reviewed | Legacy |
| 617 | `shivanyams/src/components/portal/utils/sidebar-smart-sort.test.mjs` | Not Reviewed | Legacy |
| 618 | `shivanyams/src/components/portal/utils/sidebar-smart-sort.ts` | Not Reviewed | Legacy |
| 619 | `shivanyams/src/lib/activity-math.test.mjs` | Not Reviewed | Legacy |
| 620 | `shivanyams/src/lib/activity-math.ts` | Not Reviewed | Legacy |
| 621 | `shivanyams/src/lib/portal-activity.ts` | Not Reviewed | Legacy |
| 622 | `shivanyams/src/lib/portal-progress.test.mjs` | Not Reviewed | Legacy |
| 623 | `shivanyams/src/lib/portal-progress.ts` | Not Reviewed | Legacy |
| 624 | `shivanyams/src/lib/rss.test.mjs` | Not Reviewed | Legacy |
| 625 | `shivanyams/src/lib/rss.ts` | Not Reviewed | Legacy |
| 626 | `shivanyams/src/lib/seo-robots.test.mjs` | Not Reviewed | Legacy |
| 627 | `shivanyams/src/lib/sitemap-indexing.test.mjs` | Not Reviewed | Legacy |
| 628 | `shivanyams/src/lib/use-portal-search-navigation.ts` | Not Reviewed | Legacy |
| 629 | `shivanyams/src/lib/video-structured-data.test.mjs` | Not Reviewed | Legacy |
| 630 | `shivanyams/src/lib/visitor-id.test.ts` | Not Reviewed | Legacy |
| 631 | `shivanyams/src/lib/visitor-id.ts` | Not Reviewed | Legacy |
| 632 | `shivanyams/src/lib/visitor-language.test.mjs` | Not Reviewed | Legacy |
| 633 | `shivanyams/src/lib/visitor-language.ts` | Not Reviewed | Legacy |
| 634 | `shivanyams/src/styles/organized/components/portal/post/PostColumnScroll.css` | Not Reviewed | Legacy |
| 635 | `shivanyams/backend/apps/portal/data/notification_sources.py` | Cleanup Pending | Legacy |
| 636 | `shivanyams/backend/apps/portal/management/commands/notification_inventory.py` | Cleanup Pending | Legacy |
| 637 | `shivanyams/backend/apps/portal/tests/test_notification_sources.py` | Cleanup Pending | Legacy |
| 638 | `shivanyams/backend/apps/portal/notification_discovery.py` | Cleanup Pending | Legacy |
| 639 | `shivanyams/backend/apps/portal/management/commands/discover_notifications.py` | Cleanup Pending | Legacy |
| 640 | `shivanyams/backend/apps/portal/tests/test_notification_discovery.py` | Cleanup Pending | Legacy |
| 641 | `shivanyams/backend/apps/portal/notification_pdf.py` | Cleanup Pending | Legacy |
| 642 | `shivanyams/backend/apps/portal/management/commands/extract_notification_pdf.py` | Cleanup Pending | Legacy |
| 643 | `shivanyams/backend/apps/portal/tests/test_notification_pdf.py` | Cleanup Pending | Legacy |
| 644 | `shivanyams/backend/apps/portal/notification_duplicates.py` | Cleanup Pending | Legacy |
| 645 | `shivanyams/backend/apps/portal/management/commands/check_notification_duplicates.py` | Cleanup Pending | Legacy |
| 646 | `shivanyams/backend/apps/portal/tests/test_notification_duplicates.py` | Cleanup Pending | Legacy |
| 647 | `shivanyams/backend/apps/portal/notification_catalogue.py` | Cleanup Pending | Legacy |
| 648 | `shivanyams/backend/apps/portal/notification_matching.py` | Cleanup Pending | Legacy |
| 649 | `shivanyams/backend/apps/portal/management/commands/match_notification_posts.py` | Cleanup Pending | Legacy |
| 650 | `shivanyams/backend/apps/portal/tests/test_notification_matching.py` | Cleanup Pending | Legacy |
| 651 | `shivanyams/backend/apps/portal/notification_generation.py` | Cleanup Pending | Legacy |
| 652 | `shivanyams/backend/apps/portal/management/commands/generate_notification_json.py` | Cleanup Pending | Legacy |
| 653 | `shivanyams/backend/apps/portal/tests/test_notification_generation.py` | Cleanup Pending | Legacy |
| 654 | `shivanyams/backend/apps/portal/notification_validation.py` | Cleanup Pending | Legacy |
| 655 | `shivanyams/backend/apps/portal/management/commands/validate_notification_json.py` | Cleanup Pending | Legacy |
| 656 | `shivanyams/backend/apps/portal/tests/test_notification_validation.py` | Cleanup Pending | Legacy |
| 657 | `shivanyams/backend/apps/portal/migrations/0075_contentnotification.py` | Cleanup Pending | Legacy |
| 658 | `shivanyams/backend/apps/portal/notification_inbox.py` | Cleanup Pending | Legacy |
| 659 | `shivanyams/backend/apps/portal/management/commands/collect_notifications.py` | Cleanup Pending | Legacy |
| 660 | `shivanyams/src/app/admin/notifications/page.tsx` | Cleanup Pending | Legacy |
| 661 | `shivanyams/backend/apps/portal/tests/test_notification_inbox.py` | Cleanup Pending | Legacy |
| 662 | `shivanyams/backend/apps/portal/notification_review.py` | Cleanup Pending | Legacy |
| 663 | `shivanyams/src/app/admin/notifications/[id]/page.tsx` | Cleanup Pending | Legacy |
| 664 | `shivanyams/backend/apps/portal/tests/test_notification_review.py` | Cleanup Pending | Legacy |
| 665 | `shivanyams/backend/apps/portal/notification_amendments.py` | Cleanup Pending | Legacy |
| 666 | `shivanyams/backend/apps/portal/migrations/0076_notification_amendments.py` | Cleanup Pending | Legacy |
| 667 | `shivanyams/backend/apps/portal/tests/test_notification_amendments.py` | Cleanup Pending | Legacy |
| 668 | `shivanyams/backend/apps/portal/migrations/0077_notification_source_state.py` | Cleanup Pending | Legacy |
| 669 | `shivanyams/backend/apps/portal/notification_schedule.py` | Cleanup Pending | Legacy |
| 670 | `shivanyams/backend/apps/portal/tests/test_notification_schedule.py` | Cleanup Pending | Legacy |
| 671 | `shivanyams/docs/content-notification-scheduler.md` | Cleanup Pending | Legacy |
| 672 | `shivanyams/backend/apps/portal/notification_coverage.py` | Cleanup Pending | Legacy |
| 673 | `shivanyams/backend/apps/portal/management/commands/notification_coverage.py` | Cleanup Pending | Legacy |
| 674 | `shivanyams/backend/apps/portal/tests/test_notification_coverage.py` | Cleanup Pending | Legacy |
| 675 | `shivanyams/backend/apps/portal/migrations/0078_notification_pdf_evidence.py` | Cleanup Pending | Legacy |
| 676 | `shivanyams/backend/apps/portal/notification_documents.py` | Cleanup Pending | Legacy |
| 677 | `shivanyams/backend/apps/portal/management/commands/process_notification_pdfs.py` | Cleanup Pending | Legacy |
| 678 | `shivanyams/backend/apps/portal/tests/test_notification_documents.py` | Cleanup Pending | Legacy |
| 679 | `shivanyams/backend/apps/portal/notification_ai.py` | Cleanup Pending | Legacy |
| 680 | `shivanyams/backend/apps/portal/management/commands/generate_notification_ai.py` | Cleanup Pending | Legacy |
| 681 | `shivanyams/backend/apps/portal/tests/test_notification_ai.py` | Cleanup Pending | Legacy |
| 682 | `shivanyams/docs/content-notification-ai.md` | Cleanup Pending | Legacy |
| 683 | `shivanyams/backend/apps/portal/notification_integrity.py` | Cleanup Pending | Legacy |
| 684 | `shivanyams/backend/apps/portal/management/commands/notification_retention.py` | Cleanup Pending | Legacy |
| 685 | `shivanyams/backend/apps/portal/management/commands/verify_notification_package.py` | Cleanup Pending | Legacy |
| 686 | `shivanyams/backend/apps/portal/tests/test_notification_integrity.py` | Cleanup Pending | Legacy |
| 687 | `shivanyams/backend/apps/portal/tests/test_notification_integration.py` | Cleanup Pending | Legacy |
| 688 | `shivanyams/backend/apps/portal/management/commands/notification_resource_audit.py` | Cleanup Pending | Legacy |
| 689 | `shivanyams/docs/content-automation-readiness.md` | Cleanup Pending | Legacy |
