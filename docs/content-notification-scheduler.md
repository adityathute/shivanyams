# Content notification scheduler (development pilot)

The command is opt-in and never publishes posts. Install no persistent worker.
Apply migrations 0075–0077 locally, run all notification tests, then manually verify
the five official source adapters and their results. Do not enable production yet.

Manual: python manage.py collect_notifications --source ssc
Scheduled tick: python manage.py collect_notifications --due-only

The tick is disabled unless CONTENT_NOTIFICATION_SCHEDULE_ENABLED=true is set in
the backend environment. An external systemd timer or cron must invoke it every
15 minutes; no timer is installed by this change. Source intervals are 60 or 360
minutes; failed attempts back off up to 24 hours. The PostgreSQL session lock
prevents overlapping collection commands. Use an overall external process timeout
(e.g. 5 minutes) before enabling a timer; individual socket timeouts do not bound
the entire HTTP transfer. Avoid transaction-pooling connections for this lock.
An interrupted run may display running until the next due check. Empty/truncated
results are inconclusive, not confirmation that all notices were collected.
Source health appears in the private admin notification inbox.

No PDF downloading, automated translation, full source coverage or automatic
publication is enabled by this scheduler. Production setup requires explicit
release approval, migration rehearsal and live-source verification.

## V3 government-only collection

Use `python manage.py collect_notifications --government-only --max-sources 5` for a bounded manual batch (registry order), or explicit repeated `--source KEY` for particular endpoints. For opt-in scheduled collection use `--due-only --government-only --max-sources 5`; oldest attempts are prioritized. Default limit 5, allowed 1–20. No AI provider calls. New registry endpoints need live parser verification; same-host restriction may miss externally hosted documents. SSC and MPSC dynamic discovery remain unresolved. Do not enable production scheduling before approval.

### Railway and Maharashtra pilot sources

Registered the centralized RRB portal, NHM, DMER, DFSL and district recruitment pages for Amravati and Buldhana. RRB's official PDF suffix `.pdf/examsDocuments` is recognized. New source endpoints require local live parser testing. The old Chandigarh endpoint retains normal TLS rejection and Mumbai's old host is not added after DNS failure. MPSC dynamic pages, external CDN attachments, and row-context-only notice titles still require separate adapters. An empty Buldhana recruitment page does not imply no recruitment announcements. No AI calls or additional dependencies.

### NIC recruitment table adapter

For NHM, Amravati and Buldhana recruitment pages, read titles from table rows when attachment anchors say View or Download. Permit only exact HTTPS PDF hosts cdnbbsr.s3waas.gov.in and cdn.s3waas.gov.in for those sources. This is a source-scoped document allowlist, not a general external URL fetcher. Existing same-host rules, TLS, download size limits and no redirects remain. RRB empty-page diagnostic now explicitly reports dynamic discovery as unverified. No SSC/MPSC/RRB dynamic API adapter added until a real endpoint can be validated. Live tests pending.

### SSC regional pilot

Western and Central regional SSC notice sources supplement the national dynamic board. Registered URLs are https://www.sscwr.net/ and https://ssccr.gov.in/announcements. Regional eligible/rejection/select lists and skill/physical tests receive explicit classification. Live collection remains unverified; these are not substitutes for national coverage. MPSC and centralized RRB public data endpoints remain unverified, so no speculative API calls are added.

### Bounded manual continuation

A truncated result now provides next_offset. Run `python manage.py collect_notifications --source ssc-western --offset 100` and use the returned next_offset until null. Only one explicit source is allowed for nonzero offsets; scheduled scans still start at zero. Each scan writes at most 100 candidates, with a 10,000 offset ceiling and 2 MiB HTML ceiling. Continuation assumes stable page ordering between requests; changing pages can shift offsets, so this is not a guaranteed snapshot or automatic backlog drain. Explicit published/issued/posted dates in ISO and Indian day-first numeric formats support the existing 365-day exclusion; unknown dates and amendments remain eligible. Existing records are not deleted.

### Development checkpoint — 16 December 2026

Stop expansion after the parser regression fix; no deployment or production scheduler activation. Registry: 19 endpoints / 14 distinct hosts (18 government recruitment/examination endpoints and one MahaDBT scheme endpoint). Previous live collection: 14 endpoints returned candidates, including MahaDBT; five need further work: national SSC and centralized RRB dynamic discovery, RRB Chandigarh/SSC Central/DFSL certificate trust failures. SSC Western requires continuation retest; MPSC not registered. Local audit before correction: 309 pending candidates, 144 PDF notices, two evidence records, ten PDF errors, 385024 table bytes, AI disabled and no provider key/model. These are candidates, not validated publication counts. Existing data retained. Resume with successful local regression and CI verification, candidate relevance/date review, automatic continuation design, MPSC/SSC/RRB and Maharashtra expansion, other state PSCs, regional railways, public banks/insurance, defence/police/courts, districts/PSUs, then scheduled monitoring verification. No exact nationwide remaining endpoint count established. No further source additions in this checkpoint.

### Admin collection controls — development candidate

Migration 0079 adds a separate control table, initially OFF. Existing candidates and posts are not altered. The environment variable CONTENT_NOTIFICATION_SCHEDULE_ENABLED remains a safety gate; the admin switch must also be ON to permit automatic collection. Set the environment flag to true only in local development when testing the switch. OFF prevents new scheduled ticks; an already running batch may finish.

Start a separate local worker with `python manage.py run_notification_worker --watch`. Without --watch it processes one manual request or one due-only tick and exits. Manual Fetch All Data queues a durable request and works even if automatic scheduling is OFF. The worker scans all currently registered sources sequentially, follows bounded manual offsets, and records progress and failures. The same PostgreSQL advisory lock prevents overlapping collectors; use a direct PostgreSQL connection, not transaction pooling. A queued job requires a live worker; on worker restart an abandoned running job is marked failed and can be retried. Changing source order can shift offsets, so results are not guaranteed complete. No new official sources or AI calls are introduced. Do not start a production worker or change the production environment without release approval. Production supervision and an overall timeout must be reviewed separately.
