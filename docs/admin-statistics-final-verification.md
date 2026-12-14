# Admin Statistics — final verification (Step 5)

## Scope and safety

Use the development branches shiv-v2 and auth-v2, and a local or isolated test
database. Do not deploy or reset production data for testing. The original exact
98-item selection is not available in this review; this checklist covers the
implemented dashboard, record pages, advanced analytics and known limitations.

## Update and run backend checks

Pull both development repositories, start/restart the local services using the
existing local workflow, and apply any outstanding migrations. Step 4 introduced
0073_advanced_statistics; subsequent statistics changes do not add migrations.

From the portal backend directory using its configured Python environment:

    python manage.py showmigrations portal
    python manage.py migrate --plan
    python manage.py check
    python manage.py makemigrations --check --dry-run
    python manage.py audit_admin_statistics --all-periods --strict

If the migration plan has unapplied migrations, apply them to the local database
before the audit. The audit opens a PostgreSQL read-only repeatable-read
transaction and prints counts and timings, never record-level information. It
checks all 18 record metrics plus anonymous and active visitors for all six
periods, samples first/second pages, and includes aggregate quality checks.
Start with --period 30 on a large database. Run off peak; all-period reports
can be expensive. Review differences rather than rewriting historical counters.

The existing separate command python manage.py audit_analytics_counters
compares stored post counters with event history; browser-vs-resolved identity
differences can be intentional. Do not run a repair or delete records blindly.

## Browser test sequence

1. Open /admin/statistics as admin. Try all six periods, refresh, section
   navigation and browser back/forward. Compare each unfiltered record total
   against its card with the same cutoff; current snapshots can change.
2. Open all 18 records, Auth accounts and new registrations. Try search,
   sorting, filters, reset, page size, next/previous, empty and error states.
   Verify nested visitor, path, post, comment and tag histories. View details
   must be the final desktop column and open the modal; close with X, Escape
   and backdrop. Test nested navigation from modal.
3. At 320, 375, 768, 1024, 1366 and 1920 px, test light/dark themes. Check
   balanced cards, labels, charts, form height, pagination, mobile record
   cards, modal scroll and absence of page-wide horizontal overflow.
4. With a signed-out separate browser and optional analytics accepted, open
   public pages and remain visibly active for 20 seconds, scroll and navigate.
   Repeat with analytics rejected; optional sample counts should not rise for
   rejected visits. Public basic counters are separate. After refresh check
   activity starts, positive duration, engagement and scroll samples. End a
   sample and allow the 30-minute inactivity window before expecting completed
   session rate data.
5. Sign in as a test non-admin account in the same browser and verify the
   resolved registered visitor. Use a second browser to verify anonymous
   identities. Do not use the admin account for public sample verification.
6. Exercise a real post view, a quick-use action, test content engagement,
   guide mark-as-read, a supported native or YouTube video, a scheme link
   and successful tool outputs. Confirm each counter in the appropriate
   section. Use disposable local test content/accounts for mutations.
7. Verify admin visits stay excluded, and use automated test fixtures for
   bot classification. Confirm public totals do not include excluded events.
   Do not generate artificial production traffic.
8. Verify Auth counts with users.read permission and a controlled local test
   registration. Auth snapshots reflect surviving accounts, not deleted ones.
9. GeoIP City and optional licensed GeoIP2-Anonymous-IP.mmdb belong in
   backend/geoip (or the configured read-only mount). Verify actual public IP
   coverage in an appropriate environment. Loopback/private addresses cannot
   be geolocated or classified; a missing database should remain unavailable.
10. Review Data Quality checks and the traffic alert history. Missing or
    unmeasured data must remain distinguishable from zero. No alert is not
    proof of no abuse.

## Release gates

- Portal Backend CI, Application CI and Auth CI green for intended commits.
- Local migration state clean; read-only audit reports zero unexplained checks
  requiring review; any historic counter differences understood.
- Browser and activity tests passed; permission errors handled; no unintended
  public design changes. Verify production proxy/GeoIP mounts separately.
- Record remaining external limitations: optional consent coverage, licensed
  network database, unsupported embedded providers, and historical unknowns.
- Do not merge production until the local test results and any corrections
  have been reviewed. Never claim a complete site-wide bounce rate from
  partial consented data.
