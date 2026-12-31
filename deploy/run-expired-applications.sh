#!/usr/bin/env bash
# Run by the host systemd timer. The one-shot Compose container uses the same
# Portal image, settings and database network as the production API.
set -Eeuo pipefail

portal_dir="${SHIV_PORTAL_DIR:-/opt/shivanya/apps/shivanyams}"
env_file="$portal_dir/.env.production"
compose_file="$portal_dir/compose.yml"

if [[ ! -f "$env_file" || ! -f "$compose_file" ]]; then
  echo "Portal deployment files not found under: $portal_dir" >&2
  exit 1
fi

cd "$portal_dir"
exec docker compose --env-file "$env_file" -f "$compose_file" run \
  --rm --no-deps -T api python manage.py close_expired_applications
