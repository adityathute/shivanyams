<!-- File Location: shivanyams/deploy/README.md
References: shivanya-sdk (sdk-dev); shivanya-auth (auth-dev), read-only.
Repository Commit: 5e759d33cd2678576801c26a7d508fc804847cd1
Cleanup Status: Cleanup Pending
Cleanup Info: Record image scan results and build-only pip workflow; runtime and VPS verification pending. UI/SDK/custom/CSS: 0. -->
# Manual Docker deployment

Use the Portal `shiv-dev` and Auth `auth-dev` checkouts. Auth must have the companion Docker files. The SDK is installed from the committed registry lockfiles. Existing CI checks are unchanged; there is no automatic deploy.

## Production prerequisites (Linux VPS only)

- Verify the local Docker build, migrations, database isolation, backup and recovery before production. Confirm actual public domains and DNS before TLS.
- Install Docker Engine with Compose, Git, Nginx, Certbot, and standard Linux utilities (`flock`, `tar`, `sha256sum`). Keep the repository checkouts under `/opt/shivanya/shivanyams` and `/opt/shivanya/shivanya-auth` unless setting `SHIV_ROOT` explicitly.
- Copy `.env.db.example` to `.env.db` in Portal, and `.env.production.example` to `.env.production` in each repository. Set distinct randomly generated database passwords; each app's password must match its role's DB bootstrap password. Set unique Django secrets. Restrict actual env files to mode 600. Verify public URLs, cookie domain, Google callbacks, SMTP, and actual SSO clients. Never commit production secrets.
- Use the proposed domains only after confirmation: `www.shivanyams.com`, `auth.shivanyams.com`, `api.shivanyams.com`, `auth-api.shivanyams.com`. The production API URLs use HTTPS through Nginx to respect Django's SSL redirect. Nginx must overwrite forwarded headers, route only through loopback ports, serve API static files and Auth media from the directories below, and have valid certificates before public traffic is allowed. Do not open API or PostgreSQL container ports to the Internet.

On the VPS, after the above settings are confirmed:

```bash
docker network create shivanya
sudo install -d -o 10001 -g 10001 -m 0755 /opt/shivanya/data/portal/static /opt/shivanya/data/auth/static /opt/shivanya/data/auth/media
cd /opt/shivanya/shivanyams
docker compose -f deploy/compose.db.yml up -d --wait
sudo install -m 0755 deploy/manage.sh /usr/local/bin/shivanya-manage
```

Database initialization creates two separate non-superuser login roles and independent databases. The initialization script only executes on an empty volume; changing `.env.db` does not rotate existing database passwords. Never run `down -v` against production.

First deployment uses `shivanya-manage deploy-all` after Nginx/TLS and env configuration are ready. Each deployment verifies the branch and clean tree, pulls with `--ff-only`, builds sequentially, stops that API, makes and validates a pre-migration backup, migrates, seeds Auth roles or initializes Portal categories only if the category table is empty, collects static files and waits for container health. Old containers remain during build; a short service interruption can occur during migrations. Failed backups/migrations require investigation; there is no unsafe automatic rollback. Reinstall the wrapper when `deploy/manage.sh` itself changes.

## Daily commands

Use `shivanya-manage deploy-shiv`, `shivanya-manage deploy-auth` or `shivanya-manage deploy-all`. For shorter command names, install aliases/wrappers after VPS setup. Other subcommands: `shiv-status`, `shiv-logs`, `auth-logs`, `shiv-restart`, `auth-restart`, `shiv-backup`, `auth-backup`, `shiv-restore ARCHIVE NEW_DATABASE`, `auth-restore ARCHIVE NEW_DATABASE`.

Backups are local timestamped directories under `/opt/shivanya/backups` with PostgreSQL custom archives and checksums. Auth additionally includes media. Manual online Auth backups are not a transactionally consistent DB+media snapshot; quiesce writes for a consistent recovery point. Restore creates a new database, never overwrites live databases, and does not restore media automatically. Verify checksums and restored data before cutover. Hostinger weekly backups are separate; no additional backup timer is installed. Monitor disk use. Keep critical backups outside the VPS as needed.

## Portal production security acceptance

Before deployment, verify the real env file locally on the VPS without printing secrets. Run `docker compose --env-file .env.production run --rm --no-deps api python manage.py check --deploy`. Review every warning: W005 and W021 may be intentionally retained while subdomain coverage and preload are disabled; W004 is expected only during the initial HTTPS verification phase. Never silence warnings merely to obtain a clean report.

- Set DEBUG=False, a unique high-entropy Django secret, exact allowed hosts (including loopback for internal health checks), HTTPS redirect and secure session/CSRF cookies. Verify actual frontend origins rather than allowing arbitrary origins.
- In the TLS API reverse proxy location, overwrite `proxy_set_header X-Forwarded-Proto $scheme;` and `proxy_set_header Host $host;`. Verify the HTTP listener redirects to HTTPS. Keep the API loopback-bound and the shared container network restricted to trusted services. Django trusts the forwarded scheme when explicitly enabled; it does not use PORTAL_TRUSTED_PROXY_NETWORKS to validate that header. Never forward an untrusted client-supplied scheme. The existing internal health probe supplies the HTTPS scheme intentionally.
- Preserve the shared CSRF cookie domain only if Auth and Portal frontends need it; verify login, refresh and authenticated writes from each approved frontend, and reject unapproved origins. A broad cookie domain trusts sibling hosts; do not add wildcard CORS or CSRF origins.
- Verify valid HTTPS on the API host, redirects, cookies and proxy configuration before enabling HSTS. Increase duration from 300 to 86400 to 604800 to 31536000 seconds after observation at each stage. Keep includeSubDomains and preload disabled until their scope and requirements are reviewed. An API-host HSTS policy does not cover sibling hosts. Preload is a separate browser-list submission, not simply a Django setting; do not submit automatically.

## Portal container security acceptance

The Portal API and web run as non-root users and drop all Linux capabilities in Compose, with no-new-privileges and bounded process/thread counts (API 128, web 256). API application source is root-owned; static collection retains the writable static directory. The web image retains its existing standalone ownership for Next.js runtime writes and explicitly creates a writable image/cache directory. Keep loopback port bindings and existing log rotation. Do not grant privileged mode or mount the Docker socket into application containers.

- Inspect the effective container user, security options, capabilities, PID limits and port bindings using selected Docker inspect fields, not a full inspect dump (environment values may include secrets). Verify `NoNewPrivs: 1` and zero effective capabilities in `/proc/1/status`, and a nonzero UID. Confirm API source is not writable by the runtime user; collectstatic and Next.js cache/image behavior must still work.
- Build both Portal images and verify health, isolated Django tests, frontend page rendering and application authentication before activation. Review `docker stats --no-stream` under representative load before setting hard CPU or memory limits on the small VPS. Do not apply Portal capability restrictions to PostgreSQL's initialization/ownership entrypoint without separate tests. The existing shared Docker network is a trust boundary, not isolation between Portal, Auth and database peers.
- Scan exact candidate image IDs with a current image scanner (e.g. Docker Scout or Trivy) for operating-system and application dependencies; record scanner/database date and findings. Python pip-audit alone does not cover the OS. Base tags remain mutable; use reviewed digests when establishing a reproducible release and refresh them deliberately for security updates. Rebuild with `--pull` during planned base-image refreshes and re-audit packages.
- Build exclusions are defense in depth, not secret storage. Keep real credentials outside the build context, do not pass secrets as build args, and do not publish raw env files, image history containing secrets or full inspection output. Rotate any previously exposed secret. Keep existing static and database volumes intact.

### Image vulnerability remediation

The initial Scout reports for 67a4f932 identified 46 API findings (0 critical, 4 high, 2 medium, 39 low, 1 unspecified) and 83 web findings (0 critical, 26 high, 14 medium, 43 low). API and web base images now explicitly use Debian 13 (Trixie), with installed OS packages upgraded during build. Both build and runtime web stages use the same patched base. The runtime removes global npm and Yarn tooling, while the build retains npm ci and the committed lockfile. The project lockfile contains no tar or glob package entries and the minimatch entries are development-only; verify the actual standalone image paths after rebuilding. The second Scout scan after fa3dbb34 reported API digest caf581998d01 with 31 findings (0 critical, 1 high, 2 medium, 28 low) and web digest f83b7bd2d8d8 with 28 (0 critical, 0 high, 1 medium, 27 low). The only remaining high finding is setuptools 70.3.0 evidenced by pip's vendored CycloneDX BOM, not an independently installed setuptools distribution. Remediation B removes pip itself after installing requirements and successfully running pip check during the API build, then asserts that pip is not importable. This reduces runtime package-management tooling, rather than editing its vulnerability metadata. Python standard library ensurepip is unchanged. Owner final API scan after 5e759d33: digest acc84f999672, 28 findings (0 critical, 0 high, 1 medium, 27 low); web f83b7bd2d8d8 remains at the same counts. All remaining reported findings lack a fixed version. Owner verified 166 regression tests, 42 scenarios, 11 installed Python distributions with no known vulnerabilities, both image comparisons True, runtime restrictions, 11 HTTP 200 checks, Django checks and static dry-run (157 files). No actual static writes or authenticated browser checks established by this evidence.

Use `docker compose build --pull --no-cache api` and then `docker compose build --pull --no-cache web` with the appropriate env file/project options to refresh package indexes and base tags. Record exact candidate image digests and scan again; compare package locations with `docker scout cves --locations` if supported by the installed scanner. Verify Node startup without npm, Next.js image optimization, Django system checks, build-time pip check, static files, isolated regression/performance tests and effective container restrictions. The API runtime no longer includes pip; do not run pip check or pip freeze inside that image. For an installed-version audit, export distribution metadata using `python -c "from importlib.metadata import distributions; print('\n'.join(sorted(d.metadata['Name']+'=='+d.version for d in distributions())))"` inside the candidate API and scan the resulting requirements list using the external audit environment. Keep the runtime image immutable; add or update requirements at build time. Remaining unfixed Debian findings must be reviewed, not hidden. Do not suppress unfixed findings or assume a distribution switch resolves every CVE. No production rollout until the remaining risk is reviewed.

### Final production release gate

Local automated security audit completion is not production authorization. Before release, refresh scans for exact images (including Auth and database separately), review remaining unfixed findings, verify actual static collection on the intended volume, exercise browser login/refresh/logout and authorized/denied writes and image/tool interactions, and verify the actual VPS proxy/TLS/cookie settings and backup/restore. Record known exceptions and approvals. Retain recovery images privately; do not prune them until recovery is established. Use representative load to determine resource limits. See PROJECT_REPORTS.md for the final baseline and open application security items.

## Local Docker testing

Use separate local env files, project names and network, not production credentials or volumes. Local APIs must allow HTTP and use the Auth development settings module; production keeps secure cookies/HTTPS. Do not use the production deployment wrapper on Windows. The separate local preparation helper accompanying this change can create disposable env files, a local network and test directories. Stop existing local development servers before starting containers on ports 3000, 3001, 8000 and 8001. Verify registration/login, cookies, token validation, existing migrations, static assets and backup/restore before claiming production readiness. Auth uses one Gunicorn worker as a temporary small-server configuration; the existing OAuth cache/state/security review remains separate.


### Client IP forwarding
In the public portal API Nginx location, overwrite `proxy_set_header X-Real-IP $remote_addr;` and `proxy_set_header X-Forwarded-For $remote_addr;`. Verify the immediate peer seen by Gunicorn and set `PORTAL_TRUSTED_PROXY_NETWORKS` in the API env file to that exact /32 or /128 only. Do not trust an entire Docker subnet or arbitrary client headers. Recreate the API after env changes. If a CDN is used, configure its verified trusted ranges at Nginx first. Historical IPs are not rewritten; legacy IP-based anonymous visitor rows remain separate from new browser-ID rows.

## Daily application expiry (Portal)

Published Jobs with a confirmed application deadline are closed automatically at **00:05 Asia/Kolkata (IST) every day**. The expiry command updates only `JobDetails.applications_open`; it does not unpublish a post or change the post content revision, slug, SEO fields or publication timestamp. It is idempotent and only closes currently open applications. Unknown or tentative deadlines are left open for manual review.

The management command alone is not a scheduler. Install the host systemd timer on the VPS after the Portal checkout and Docker Compose deployment are available. The checked-in unit defaults to the current Portal checkout at `/opt/shivanya/apps/shivanyams`; adjust both `SHIV_PORTAL_DIR` and the script path in the service unit if the checkout lives elsewhere.

From the Portal checkout:

```bash
sudo install -D -m 0644 deploy/systemd/shivanyams-expiry.service /etc/systemd/system/shivanyams-expiry.service
sudo install -D -m 0644 deploy/systemd/shivanyams-expiry.timer /etc/systemd/system/shivanyams-expiry.timer
sudo systemctl daemon-reload
sudo systemctl enable --now shivanyams-expiry.timer
systemctl list-timers shivanyams-expiry.timer
```

Preview affected records before the first scheduled run:

```bash
docker compose --env-file .env.production -f compose.yml run --rm --no-deps -T api python manage.py close_expired_applications --dry-run
```

Inspect execution and failures with `sudo systemctl status shivanyams-expiry.timer` and `sudo journalctl -u shivanyams-expiry.service`. The timer is persistent, so a missed run while the VPS is powered off is caught after boot. The service retries transient failures. Installing/enabling the timer is a separate VPS operation; a Git push alone does not activate the schedule.
