# Optional VPS Health snapshot (development)

The admin command summary reads an optional small JSON file at most once per
60-second summary rebuild, never calls the host collector, Docker, PostgreSQL
or another HTTP endpoint for the health card. With the setting empty, the card
shows unavailable. No new package, worker, database migration or public route.

## Host-side preparation (not automatically installed)

Run the standalone standard-library script on the Linux VPS host, not inside a
container. The host's Python must support Python 3.10+. Use an operator-managed
directory outside the public web root. Keep the script and its parent directory
owned by a trusted operator, not writable by the Portal process.

1. Prepare a dedicated snapshot directory with a trusted writer and an API
   readable group. The collector writes a temporary mode-0640 file and
   atomically replaces health.json. Set the directory setgid bit and use
   appropriate group ownership (verify the real API container GID first).
2. Run one manual sample on the host:
   `python3 backend/apps/portal/vps_health.py --output /path/to/monitor/health.json --disk-path /`
   Select the actual data filesystem using --disk-path if different.
3. Optional --database-docker uses existing local shivanya-db PostgreSQL
   container health status. Only run that option in a trusted host context
   already authorized to access the local Docker socket; Docker access is
   privileged. Without it DB is unknown and overall status is Warning.
   Never mount the Docker socket into the Portal API.
4. After manual verification, arrange an operator-approved host timer every
   60 seconds. Set a bounded overall execution timeout (for example 20s)
   and prevent overlapping invocations. Do not run the collector per request.
5. For Docker deployment, mount ONLY the dedicated snapshot directory as
   read-only, e.g. host /path/to/monitor to /run/portal-monitor. Mount the
   directory rather than the file so atomic replacement remains visible.
   Set PORTAL_VPS_HEALTH_FILE=/run/portal-monitor/health.json in the API
   environment. Verify readability as the actual unprivileged API user.
   Compose changes and production activation require separate release approval.

The snapshot contains only aggregate metrics. CPU is sampled for one second,
RAM uses MemAvailable, disk measures the configured filesystem, uptime is
host uptime. API latency is local loopback liveness at 127.0.0.1:8001/health/
and does not measure public response time or database query performance.
The existing Docker PostgreSQL readiness status is not proof of application
query health. Status is Critical for failed API/DB or resource usage >=95%;
Warning for usage >=80% or unknown/starting DB. Samples older than 180s are
Stale, not proof the VPS is offline. Unreadable or malformed snapshots are
unavailable. A disconnected dashboard cannot diagnose an outage of itself.

## Verify

`python manage.py test apps.portal.tests.test_vps_health apps.portal.tests.test_admin_command_summary`

Check a real host sample, permissions, stale timestamp, resource values and
browser layout before any production activation. No host or scheduler has
been configured by this development change.

## Admin detail page

The private `/admin/vps-health` page reads `admin/vps-health/` on open, manual refresh and every 60 seconds while visible. This endpoint uses the same validated snapshot reader,
admin permission and private no-store policy. No file path, extra JSON fields,
collector command, Docker access, or host command execution is exposed.
Resource links from the Command Center go to their corresponding sections.
Unconfigured, unavailable and stale states are explicit; no fabricated history.
The host timer/mount still require separate TASK-006 readiness and TASK-007
production approval. Additional focused API tests:
`python manage.py test apps.portal.tests.test_admin_vps_health`.

## Extended lightweight monitoring
The optional schema-version-1 fields retain old reader compatibility and the 4096-byte bound. CPU logical count/model, 1/5/15-minute load, RAM/disk/swap used and total bytes, and default-route network byte rates share the existing one-second host sample. Disk total uses usable filesystem capacity (used plus available), matching usage percent. No extra sampling sleep or monitoring dependency. The optional host-only --service-health flag uses one bounded local Docker listing for fixed Portal API/web, Auth API/web and PostgreSQL services, plus bounded systemctl show for Nginx load/active state. It replaces the separate database probe when enabled; missing/ambiguous container results remain unknown. Service checks are local readiness, not external uptime. No Docker socket in the Portal API. The Admin summary and detail read the same validated file; detail refreshes once per visible minute and retains the last successful snapshot on request failure. Production activation requires approved timer/mount/permissions, real Linux measurement validation and overhead measurement; history, public probes and alerts remain future work.
