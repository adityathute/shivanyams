# Bot feed refresh — deployment runbook

Run only after the analytics migrations and production deployment have been verified.

The command `python manage.py refresh_bot_ranges --due-only` refreshes each missing or 24-hour-old provider snapshot. It skips fresh snapshots, retains last successful snapshots on failure, and exits nonzero if a provider failed. Verification treats snapshots older than 48 hours as unverified. The table has one row per feed; successful updates replace the old range list.

## Local Docker

Run from PowerShell:

```powershell
docker exec shivanya-local-portal-api-1 python manage.py refresh_bot_ranges --due-only
```

## Production systemd template (not activated)

Confirm the actual container name and Docker binary path on the server first. The following examples use the existing deployment naming convention. Create the service and timer only during the approved production deployment. Do not enable before migrations.

`/etc/systemd/system/shivanya-bot-refresh.service`:

```ini
[Unit]
Description=Shivanya crawler IP snapshot refresh
After=docker.service
Requires=docker.service

[Service]
Type=oneshot
ExecStart=/usr/bin/docker exec shivanyams-api-1 python manage.py refresh_bot_ranges --due-only
TimeoutStartSec=180
```

`/etc/systemd/system/shivanya-bot-refresh.timer`:

```ini
[Unit]
Description=Check crawler IP snapshot freshness hourly

[Timer]
OnCalendar=hourly
Persistent=true
RandomizedDelaySec=120

[Install]
WantedBy=timers.target
```

After approval, validate the units, reload systemd, start the service manually, inspect its journal, then enable the timer. Hourly checks retry failed providers without re-downloading healthy feeds. systemd does not start a second instance of the same active oneshot service. Avoid parallel manual refreshes. Disable the timer before a rollback to code without the command.

DNS remains a manual bounded diagnostic. Automatic DNS queue and persistent results are intentionally not included: excluded events currently do not retain IP addresses, and introducing a per-IP store requires explicit retention, capacity and privacy safeguards. Docker PTR resolution was not working locally; recheck on production before any DNS automation.
