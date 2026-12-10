# Visitor Analytics v1.0.10 — Phase 1 static audit

Scope: development branch shiv-v2; backend correction project. Documentation only; no runtime changes or migrations.

## Findings

| Priority | Evidence | Finding |
| --- | --- | --- |
| High | backend/apps/portal/views.py: TrackPostView, TrackWebsiteView | Both accept public tracking requests without a bot classification gate. User-Agent is used for website browser labels, not bot verification. |
| High | views.py: TrackPostView, TrackWebsiteView; permissions.py: IsPortalAdmin | Tracking does not apply the existing authenticated admin role check. Website tracking excludes paths starting /admin and /api/ only; public routes visited by administrators can still count. |
| High | views.py: TrackPostView, AdminWebsiteAnalytics; models.py: PostVisitor; visitor_analytics.py; statistics.py | Post unique counters are based on post/browser creation, admin per-post summaries count distinct visitor rows, and period statistics resolve browser/account identities. These definitions can disagree for multi-device accounts and login transitions. |
| Medium | visitor_analytics.py: VisitorAnalytics | Identity resolution already hashes browser IDs and account IDs and merges anonymous histories only for browsers with one known account. Preserve this shared-browser protection. Identity construction scans distinct historical event pairs across both event tables even for bounded reporting periods. Measure cost before optimization. |
| Medium | views.py: both tracking endpoints | Each accepted request creates an event. Replay and concurrent event semantics need explicit tests; page refresh is not itself an additional unique visitor when the identifier remains stable. |
| Existing control | client_ip.py; config/settings.py | Client IP accepts X-Real-IP only from configured trusted immediate proxy networks. Actual production proxy settings and Nginx overwrite behavior require live verification. IP is not the primary visitor identity. |
| Existing control | models.py; views.py | WebsiteVisitor has a unique visitor key; PostVisitor has a unique post/browser constraint. Atomic tracking and F-expression counters already exist. |

## Next phase acceptance criteria

- Define shared traffic classification for website and post events, including Quick Use; verified admin role exclusion; recognized bots, verified bots, unverified/suspicious traffic and public human candidates. Do not block crawlers from public content.
- Preserve existing API contract and browser/account grouping; do not identify people by IP or silently merge shared browser accounts.
- Audit frontend identifier persistence and auth propagation read-only before asserting backend-only feasibility. Inspect deployed Nginx settings and actual database aggregates without modifying production.
- Plan event classification storage and consistent reporting filters, indexes and migrations before implementation. Do not delete historical data or infer bot identity from IP alone.
- Add tests for same-browser repeat requests, same IP with different browsers, changed IP, cross-device account, login transition, shared browser, admin public route, fake bot UA, verified bot, trusted proxy spoofing, concurrency and API compatibility.
- Keep remote DNS/network lookups off the synchronous tracking hot path; use bounded verification and cache with explicit unknown states.

## Verification status

Static source review of views.py, models.py, statistics.py, visitor_analytics.py, client_ip.py, permissions.py, urls.py, settings.py and selected test names. Frontend identifier lifecycle, live database records, actual visitor counts, production proxy configuration, runtime tests and performance measurements have not been verified. The screenshot cannot establish the real number of humans or verify bot ownership. No production deployment, schema change, frontend change or historical correction in this phase.

## Follow-up: split browser identifiers

Frontend read-only review confirmed PortalLayout uses shivanyams-visitor-id while recordPostView in authenticated-fetch uses shivanyams_visitor_id. Both now use a shared resolver, preferring the existing website ID, adopting the legacy post ID if alone, and retaining any distinct legacy value for future reconciliation. Storage failure skips tracking instead of minting per-event IDs. Historical events are not rewritten. Runtime/build verification pending.

## Phase 2 — shared traffic classification

Both tracking endpoints use a shared classifier. Authenticated admin/staff/superuser traffic is skipped without diagnostic storage. Claimed search, AI and other bots and empty User-Agent requests are kept outside public event tables in ExcludedTrafficEvent (category, agent label, source, time only). Existing browser/account identities and historical events are unchanged. User-Agent labels are unverified, not proof of bot ownership. Unknown browser-like traffic can still be counted; Phase 3 adds verification. Diagnostic counts cover tracking endpoint attempts only, not all crawler HTTP requests. Migration 0068 is additive; deploy before new code serves requests. Runtime verification and diagnostic retention/aggregation are pending.

## Phase 3A — official range verification

Added explicit refresh_bot_ranges command for Google common crawlers, Bingbot and three OpenAI agents. Snapshots expire after 48 hours; request cache TTL is five minutes. A range match is evidence of provider network membership, not absolute proof of a particular crawler; a mismatch is not proof of malicious spoofing. Unsupported or stale feeds remain unverified. No outbound network lookups on tracking requests. No crawler blocking. Migration 0069 adds snapshot table and verification label. DNS diagnostics, scheduled refresh deployment, additional provider feeds and real traffic validation remain pending. Refresh command must be invoked after migration; local runtime tests have not been executed.

## Phase 3B — additional provider feeds and bounded DNS diagnostics

Added Anthropic shared range feed for ClaudeBot, Claude-SearchBot and Claude-User, plus separate PerplexityBot and Perplexity-User feeds. Shared range membership is provider evidence only. Added explicit verify_bot_dns management command for Googlebot and Bingbot with suffix boundary check, forward confirmation, public IP validation and eight-second subprocess timeout. DNS runs only when the command is invoked; it does not persist or alter event classifications. No schema change. DNS automated integration/caching and scheduled feed refresh remain pending; local tests and live refresh remain unverified.

## Phase 3C — scheduled feed refresh preparation

Added --due-only per-provider 24-hour freshness gate and three mocked refresh tests. Hourly systemd timer template retries failed feeds; no production timer enabled. Existing 48-hour expiration and one snapshot per feed retained. DNS automation/persistent IP cache deferred pending privacy and local resolver verification. Runtime tests pending.

## Phase 4 — resolved visitor identities

Reused existing event identity resolution and added cross-source union and per-post resolved distinct counts. Admin post analytics now uses resolved per-post identities instead of raw visitor rows. Admin summary exposes additive combined_visitors_count; existing website and post counts retain scope. No event or historical counter rewrite, no migration, no frontend changes. Shared-browser anonymous history remains separate if multiple accounts have used it. IP is never an identity. Four regression tests added; runtime verification pending. Denormalized public post counters remain Phase 5 scope.

## Phase 5A — all recorded traffic versus public counts

Admin public-route tracking now writes a classified non-public event, with hashed account identity, optional post relation and path without query/fragment. Existing non-public events are retained; new fields are additive. Public counters and public event tables remain unchanged. Admin dashboard has additive traffic payload and admin website analytics type=traffic endpoint. Bot/unknown views have no persistent identity and are not falsely counted as unique visitors. Website and post events remain separate (not added as pageviews). Old top-level and period fields retain existing meaning until explicit UI integration. Admin internal routes and uninstrumented crawler HTTP requests remain out of scope; historical classification and retention policy pending. Runtime verification pending.

## Phase 5B — period-consistent traffic and classified drill-down

Shared traffic_totals now supports inclusive lower/exclusive upper event windows, including resolved unique identities and cross-source unions within the window. Existing statistics period response gains traffic and previous_traffic. Admin website analytics supports type=traffic with period and type=traffic-details for paginated non-public event history. Existing public fields remain compatible. No migration, frontend changes or historical rewrite. Public category detail integration, internal admin route tracking, bot identities and historical correctness remain outstanding. Runtime tests pending.

## Phase 6A — internal Django admin page activity

Added middleware for successful authenticated staff GET HTML pages in the Django admin namespace, recording only route names and namespaced hashed local account IDs. Login, redirects, HEAD, API calls and anonymous requests are excluded. Separate admin_panel source is exposed in traffic totals and admin-only classified details. Local Django and external Auth accounts are not assumed to be the same person. Public counters unchanged. External admin multiple-device and logout tests plus staff/superuser classification tests added. Next.js admin SPA navigation is not captured by this middleware and requires separate explicit instrumentation. No migration or frontend change. Runtime verification pending.

## Phase 6B — custom admin navigation

Existing website tracking endpoint accepts authenticated external admin route events separately under custom_admin, storing only allowlisted section names. Anonymous/member internal routes remain excluded. PortalShell emits nonvisual authenticated route tracking without guest fallback; no CSS or design changes. Separate custom admin totals and detail source, plus external admin account union across public and custom routes. Local Django accounts remain separate. No schema change. Backend and frontend runtime verification pending; browser route delivery is best effort and depends on valid session and browser storage.

## Phase 7A — database indexes and aggregate query budget

Add three PostgreSQL indexes concurrently via non-atomic migration 0071: public website/post timestamps and classified source/kind/time/id drill-down. Existing rows and indexes retained. Combine public registered/anonymous counts in one SQL aggregate and fold unidentified counts into classified aggregation. Two regression tests verify database indexes and the 12-query unbounded summary budget with preloaded identity resolver. No performance speed claim without measurement; all-time identity resolution still scales with distinct identity pairs. Production deployment requires backup, disk headroom and index validity checks; a failed concurrent migration can leave partial/invalid indexes and must be inspected before retry. No frontend changes. Phase 6B live browser verification remains pending.

## Phase 7B — isolated synthetic traffic benchmark

Added Django test fixtures with 100,000 website events, 100,000 post events, 10,000 shared browser identities (2,000 resolved accounts), and 10,000 classified events. Tests check exact all-time and period counts, query budget, deduplication, paginated history and event preservation, and print elapsed times without machine-dependent pass thresholds. A separate TransactionTestCase checks four concurrent post tracking requests sharing one browser. Fixtures run in the isolated PostgreSQL regression suite only; never execute against the application database. Runtime and timing evidence pending. Bulk fixture insertion measures read-side workloads, not production ingestion throughput. No migration or application logic change.

## Phase 8A — analytics accuracy audit and page/detail consistency

Corrected public admin page summaries to use resolved identities rather than distinct visitor rows. Added full-scope unique visitor counts to page and post details independently of the 500-event display limit. Five regressions cover page/post summary-detail consistency, cross-source identity/history agreement, member access denial and read-only historical preservation. Existing public post denormalized counters retain browser-row semantics; account-resolved admin counts can differ and historical reconciliation remains pending. Local benchmarks supplied for Phase 7B: all-time 0.166s, 24h 0.570s, two detail pages 0.005s (210,000 synthetic events; not HTTP or production latency). No migrations or frontend changes. Runtime verification pending; Phase 6B actual browser delivery remains unverified.

## Phase 8B — read-only counter reconciliation

Added audit_analytics_counters command using a PostgreSQL read-only repeatable-read transaction. Reports stored post views versus event counts, stored browser uniques versus browser rows, visit sums, resolved per-post identity differences, excluded events and foreign-key/visitor count integrity. Identity-definition differences are not automatically corruption. No repairs or historical reclassification. Four tests added; command runtime verification pending. Phase 6 live evidence: 24 custom admin views, 13 admin website views, 1 admin post view, 1 external admin account; Django admin live test pending. Anonymous increases during session testing remain unexplained and require separate investigation. No migration or frontend changes.

## Phase 8C — authentication timing

Website and post tracking wait for SDK initial auth loading to finish. Quick Use dialog display remains immediate; its analytics waits separately and deduplicates within an open instance. Removed the public analytics 401-to-credentialless fallback: genuine guests still use AllowAny, while failed session refresh does not fabricate anonymous traffic. Do not reset route/post tracking markers after uncertain delivery failures, reducing duplicate retries on rerender. Server classification remains authoritative. Tradeoff: events with failed auth or uncertain delivery may be lost rather than counted incorrectly. No historical changes, CSS, migrations or backend changes. Typecheck and live signed-in/guest testing pending.
