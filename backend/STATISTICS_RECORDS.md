# Statistics backend contract — Step 1

The existing statistics V2 response and legacy record endpoints remain available.
New administrator-only endpoints are additive. No database models or migrations
are changed.

- GET admin/stats/?type=statistics&version=2&period=30
  returns metrics, end (the event-window cutoff), and dashboard_v2.auth_accounts.
- GET admin/statistics/records/?metric=website_views&period=30&as_of=<end>&offset=0&limit=50
  accepts all 18 metric keys and returns total, results, next_offset, snapshot,
  start and end. Limit is 1–500 per request; there is no 500-record total cap.
  For nested traffic records, use visitor_id, website path, or post_id filters
  with the original period and cutoff.
- GET admin/statistics/auth-accounts/?page=1
  uses the existing Auth users.read endpoint with the verified caller's token.
  If Auth is unavailable or access is denied, total is null, never zero.

Use the same period and dashboard end for event tables. Event windows are
start-inclusive and end-exclusive. Current snapshots (edited, drafts, review,
tags, active subscribers) are intentionally independent of the selected period;
they can change between requests. Mutable engagement records represent the
surviving rows created in the window, not a historical event ledger.

Users means resolved registered website visitors, not the complete Auth account
directory. The separate auth_accounts total is authoritative when the permission
and service are available. New registrations remain unavailable until an Auth
date-filtered count is supported. No credentials, account rows or Auth token
are cached by the statistics backend.

Website and post views remain separate event sources; post views include quick
use. Unique visitors resolve the same browser/account identity across records
using evidence recorded before the dashboard cutoff. Admin/bot events are
excluded from public tracking tables at ingestion and remain in the separate
excluded traffic reports. Legacy unclassified history cannot be retrospectively
classified safely.

Questions count active rows. Tags are normalized current tag inventory; active
subscribers are current state, while subscription events retain their separate
period-based reports. Shares include recorded dismissed share actions.

This API provides the contract for the dedicated record pages. The existing
frontend modal routes and design are not changed in Step 1.
