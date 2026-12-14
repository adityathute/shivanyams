# Admin Statistics Step 4 — advanced reports and optional measurements

## Existing records
- Rolling DAU (24 hours), WAU (7 days), MAU (30 days), ratios, repeat-day visitors.
- Exact D1/D7/D30 return rates for first-recorded cohorts from the last 60 complete local days, excluding immature denominators.
- All eight category traffic and active published inventory. Date snapshots from explicit structured single/range/revised dates only. Date-only counters do not certify real-world completion or availability.
- Country/region view counts via the configured local GeoIP city database, with Unknown coverage and a bounded 2,000 most frequent distinct-IP lookup. No new external IP lookup service.
- New coarse OS snapshots; historical OS remains Unknown.
- Yesterday versus seven complete prior days: transparent spike/drop and bot/admin/unknown traffic threshold alerts. Not a proxy/VPN or fraud detector.

## New optional measurements
Migration 0073 adds PortalActivity and WebsiteView.operating_system. Existing rows are preserved; no data migration or historical measurement fabrication.
The revised optional analytics consent has a new version. Prior Google-only acceptance is not reused; rejection is honored. Privacy and consent copy are updated in English, Marathi and Hindi.
The browser records cumulative foreground active duration (30-second idle rule), maximum scroll depth, native HTML5 played ranges, successful tool output actions and external scheme link activations. Idempotent UUID samples are bounded, authenticated/classified with existing public traffic rules, and independent of existing page views.
Only allowlisted measurement fields are accepted; files, filenames, document contents, tool values, credentials and target URLs are never sent by these hooks.
Samples are best effort, not all traffic. No historical session or engagement measurements. Observed session spans and short single-page rates are explicitly scoped to samples. Guide scroll is a proxy, not confirmed completion. Third-party iframe playback requires separate provider integration. Scheme clicks are not confirmed applications.
All 21 currently registered tool keys are covered by the five shared successful-result hooks, including selected PDF compression output.

## Limits
New registrations and authoritative Auth search still require changes to the separate Auth API. No exact VPN/proxy detection. Embed watch percentages and true reading completion unavailable. Date stats do not claim admit-card download availability without a reliable structured window.
The original exact 98-item selection was not available as a verifiable full checklist, so this report tracks implemented feature groups rather than falsely certifying 98/98.
Live browser and deployment tests required; run migrations before using the new backend.

## Follow-up UI and report improvements
- All admin horizontal charts use SDK labelPosition=top and the existing x-axis. Long labels are shortened only when needed, with exact labels/values available in an expandable text list. Grid tracks and chart containers are constrained.
- All statistics record tables use the existing compact admin pagination styles and a single controls row.
- Per-guide, native-video and scheme path reports use actual consented samples; top 20 each. Job open-by-date and explicit admit-card range snapshots added. A release date alone does not imply a download window.
- Auth registration history, embedded media and exact all-visitor bounce rate remain unavailable; no inference from partial samples.

## Final follow-up
- Record details use a native modal with Escape, backdrop close and focus restoration. Compact responsive filters, headers and table sizing corrected.
- Registration counts now use the dedicated Auth users/statistics endpoint on auth-v2 (users.read required). Deleted accounts are not an event ledger; old Auth deployments return N/A for registration totals.
- Observed session duration, active engagement and short single-page sample rate are shown on the behaviour overview. Do not treat the latter as site-wide bounce rate.
- Alert empty states distinguish insufficient baseline from no matching rule.

- Mobile record cards show primary fields without horizontal scrolling; full details remain in the modal.
- Optional VPN/proxy classifications use an administrator-supplied compatible local Anonymous IP MMDB via PORTAL_GEOIP_ANONYMOUS_PATH; no external IP calls, no new tracking, no claims for unchecked IPs. A City database is not a substitute.

## Final test preparation
- Desktop record action column is last; mobile cards retain their details action.
- Auth account search/sort, active/verified filters, pagination and registration drill-down use the updated auth-v2 API and exact cutoff.
- Guide completion is explicitly self-reported (one action per mounted guide; retries share a UUID). YouTube playback coverage is sampled, not inferred from iframe loads or seeks, and remains separate from native video metrics. Optional consent and admin/bot exclusions still apply. Other embedded providers require their own APIs.
- No new migrations: activity kinds reuse the existing bounded activity table. Historic measurements cannot be backfilled. VPN/GeoIP require locally configured databases. Site-wide bounce rate is not measurable for non-consenting users.

## Data Quality report
- Read-only aggregate reconciliation, covering website and post traffic, identity splits, calendar and audience breakdowns, engagement records, inventory, subscriber and measurement totals. No additional database queries for comparisons.
- Shows recorded exclusions, missing browser coverage, official bot feed status, and Auth/GeoIP/activity integration status. Matching totals are not proof of historical completeness or exact person identity. Concurrent updates can cause temporary discrepancies; refresh and investigate review rows.
- Definitions retain consent, mutable-record, snapshot, classification and historical limitations. No new migration or public UI change.
