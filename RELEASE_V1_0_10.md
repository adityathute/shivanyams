# ShivanyaMS v1.0.10 — visitor analytics release candidate

Status: development candidate, not deployed. Baseline tested source: 70598f4e4b30bbf7828a2095093cfd6f61807985.

## Changes
- Shared first-party browser identifier for website, post and Quick Use tracking; resolved account/browser identities, without IP-only identity merging.
- Separate public, administrator, search crawler, AI crawler, other bot and unknown traffic. Custom admin and Django admin panel activity reported separately.
- Official bot IP range snapshots, bounded manual DNS diagnostic and due-only refresh command. No network lookups on tracking hot path.
- Auth readiness gate and no credentialless fallback after failed authenticated analytics requests.
- Read-only counter reconciliation, period/detail analytics and concurrent PostgreSQL indexes.
- No planned historical deletion or reclassification; existing public popularity counters remain public-only.

## Owner-reported verification on baseline
- 211 Portal and 33 Auth backend tests; 4 visitor identity tests. Portal Ruff, TypeScript, ESLint, Next.js production build (41/41 generated pages), local API health passed.
- Local counter audit returned zero discrepancies; public and admin traffic separated in browser tests. Twelve simulated crawler events excluded from public counts (8 range mismatches and 4 unverified); 8 feeds, 815 prefixes refreshed.
- Local Docker frontend built; homepage and robots.txt returned HTTP 200. Final container health and authenticated Docker browser smoke still require confirmation.
- Production preflight: all five containers healthy, Nginx syntax OK, latest applied Portal migration 0067, 28 GB free disk, 2.5 GiB available RAM at observation.
- Production backup restore rehearsal: 57 tables, 90 migration records, 155 posts, 430 post views, 370 post visitor rows, 1720 website views, 512 website visitor rows matched; temporary recovery database removed. These are record counts, not verified human identities.

## Deployment gates
- Update candidate version metadata to 1.0.10 and reverify.
- Review full Master diff, then merge and tag only after approval. Do not use ordinary deployment command for migrations.
- DevOps candidate 43b5d81043c7b8ded316875e5bd7fbd864dcb204 passed VPS Bash syntax, doctor and check; migration flow itself not exercised end to end.
- Review migrations 0068–0071, including non-atomic concurrent indexes; preserve prior images, fresh verified backups and off-server copy. Review exact candidate image scans and production settings. Rehearse migration and recovery procedure; no automatic database or image rollback after migrations.
- Review actual proxy trust and public HTTPS; confirm Django admin live, expired session and Docker authenticated smoke tests. Existing Auth 101 diagnostic lint findings and deployment warnings remain outstanding review items.
- After approved deployment, verify health, analytics counts, migration/index validity, authentication and public pages. Refresh official ranges and enable timer only after verification. Real crawler/DNS and 72-hour/7-day traffic observation remain pending.
- Historical counter corrections and the expanded admin dashboard are separate future work. JS/API event tracking does not capture every crawler HTTP request.

No dependencies changed in version bump. No production changes, Master merge or release tag performed by this candidate commit.
