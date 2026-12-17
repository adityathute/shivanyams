# Achievements V2 — implementation and combined review

## Current scope
Website, team and personal milestone dashboards share the existing portal records.
Thresholds progress through integer 1 / 2.5 / 5 multiples per decade until the
database integer limit. Historical records are immutable through the public API.
Current inventory can fall without deleting previously observed achievements.
Missing crossing dates remain unknown. Dates are IST calendar dates, not exact
crossing timestamps. Initial historical observations do not trigger congratulations.

The expanded catalogue is 52 website metric definitions and 20 contribution metric
definitions (the latter are shared by team and personal scopes). Counted by scope,
there are 92 metric/scope combinations. Do not claim 100 distinct implemented
metric definitions. Some observations use current retained inventory or consent-based
samples and cannot reconstruct deleted data. Auth account totals require an
authorized administrator refresh. Google SEO achievements remain deferred until
stable historical measurement sources exist.

## Enable only after combined testing
1. Apply migrations 0087 and 0088 in the approved development environment.
2. Run python manage.py rebuild_achievements once for initial retained evidence.
3. For periodic reconciliation, run python manage.py run_achievement_worker --watch
   --interval 3600 under a supervised process. PostgreSQL advisory locking prevents
   duplicate worker instances; no automatic production service was enabled.
4. Use Admin → Achievements → Refresh website totals for authoritative Auth account
   totals. The background worker does not impersonate an admin or store tokens.

## Permissions
Verified active staff see aggregate website/team records and their own personal
scope only. Admins may select a contributor. Acknowledgements are per account,
restricted to shared or own achievements, and idempotent. The UI displays an
in-page congratulations banner until acknowledged; it is not a push notification
or a global notification inbox. No private visitor records or account listings
are returned to staff.

## Review checklist (not executed)
- Django checks, migration consistency and backend tests.
- Frontend lint, TypeScript, build and existing navigation tests.
- Threshold transitions, 1M to 2.5M, simultaneous crossings and repeated reconciliation.
- Historical data, deleted rows, missing Auth totals and stale timestamps.
- Admin/staff/ordinary user permissions, cross-account reads and acknowledgement.
- Worker restart, advisory lock, database load and initialization.
- Dashboard theme, mobile responsiveness, filtering, pagination, CSV safety,
  certificate generation, error states and reduced motion.
- Confirm existing statistics, post publishing, SEO V2 and private route metadata.

## Pending advanced scope
Full 100 distinct metrics, automatic Auth-service account history, Google search
milestones, comprehensive calendar and global filters/exports, rate forecasts,
record correction and audited configuration, and cross-page/global achievement
notifications require further implementation. No deployment, production worker
activation, manual tests or migration execution are part of this development push.

## Signed Auth integration
Auth development branch adds GET /api/v1/users/statistics/achievements/. Configure the same independent high-entropy secret (at least 43 characters, e.g. generated with Python secrets.token_urlsafe(48)) in both backend environments under ACHIEVEMENT_STATISTICS_SERVICE_SECRET. Never use a NEXT_PUBLIC variable or commit a real value. HTTPS is required except explicit local/internal development hosts. The worker sends a timestamped HMAC, not an admin session token; the response contains only counts. Clock synchronization is required. Auth failure preserves the last verified observation and timestamp. Account counts describe surviving accounts, not lifetime registrations. No service has been activated. Migrations 0087–0090 must be reviewed and applied only in the approved development environment. The service secret needs independent provisioning and rotation.

## Final development batch
Added ten retained-data website definitions, bulk reconciliation inserts and grouped threshold maxima. Export uses export_format to avoid DRF renderer format negotiation. Search requests use an explicit Apply action. Rule tests were added but not executed. Existing documentation counts above describe earlier phases, not the final catalogue. Runtime verification remains mandatory.
