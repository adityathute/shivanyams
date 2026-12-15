#!/usr/bin/env bash
# File Location: shivanyams/deploy/manage.sh
# References: shivanya-sdk (sdk-dev); shivanya-auth (auth-dev), read-only.
# Repository Commit: 242c8dc67ae4fe9bee727b883d9a0100b808eed7
# Cleanup Status: Cleanup Pending
# Cleanup Info: Manual Docker deployment integration; runtime validation pending. UI/CSS: 0. Seed Portal categories only when no category exists; preserve configured categories on updates. UI/CSS: 0.

# Install as /usr/local/bin/shivanya-manage; invoke via documented aliases.
set -Eeuo pipefail
umask 077
base=${SHIV_ROOT:-/opt/shivanya}
portal="$base/shivanyams"
auth="$base/shivanya-auth"
data=${SHIV_DATA_ROOT:-$base/data}
export SHIV_DATA_ROOT="$data"
backup_root="$base/backups"
mkdir -p "$backup_root"
exec 9>"$backup_root/.manage.lock"
flock -n 9 || { echo 'Another maintenance operation is running.' >&2; exit 1; }
infra() { docker compose --project-directory "$portal/deploy" -f "$portal/deploy/compose.db.yml" "$@"; }
choose() {
  case "$1" in
    shiv) repo=$portal; branch=shiv-dev; db=shivanyams_portal; role=portal_app ;;
    auth) repo=$auth; branch=auth-dev; db=shivanya_auth; role=auth_app ;;
    *) echo 'Unknown application' >&2; exit 2 ;;
  esac
}
app() { docker compose --project-directory "$repo" --env-file "$repo/.env.production" -f "$repo/compose.yml" "$@"; }
backup() {
  local stamp dir tmp
  stamp=$(date -u +%Y%m%dT%H%M%SZ)
  dir="$backup_root/$db-$stamp"
  tmp=$(mktemp -d "$backup_root/.${db}-${stamp}.XXXXXX")
  if ! infra exec -T postgres pg_dump -U postgres -Fc --no-owner --no-acl "$db" > "$tmp/database.dump"; then rm -rf -- "$tmp"; return 1; fi
  if ! infra exec -T postgres pg_restore --list < "$tmp/database.dump" >/dev/null; then rm -rf -- "$tmp"; return 1; fi
  if [[ "$db" == shivanya_auth ]]; then
    if ! tar -C "$data/auth" -czf "$tmp/media.tar.gz" media; then rm -rf -- "$tmp"; return 1; fi
  fi
  if [[ "$db" == shivanya_auth ]]; then
    (cd "$tmp" && sha256sum database.dump media.tar.gz > SHA256SUMS)
  else
    (cd "$tmp" && sha256sum database.dump > SHA256SUMS)
  fi
  [[ ! -e "$dir" ]] || { echo 'Backup destination already exists' >&2; return 1; }
  mv -T -- "$tmp" "$dir"
  echo "Backup saved: $dir"
}
deploy() {
  choose "$1"
  [[ $(git -C "$repo" branch --show-current) == "$branch" ]] || { echo 'Unexpected Git branch' >&2; return 1; }
  [[ -z $(git -C "$repo" status --porcelain) ]] || { echo 'Working tree is not clean; refusing deployment' >&2; return 1; }
  git -C "$repo" pull --ff-only origin "$branch"
  app config --quiet
  infra exec -T postgres pg_isready -h 127.0.0.1 -U postgres -d postgres
  if grep -Eq "REPLACE_WITH_|change-me" "$repo/.env.production"; then echo "Replace example credentials before deploying" >&2; return 1; fi
  # Sequential builds preserve the old running containers if a build fails.
  app build api
  app build web
  # Quiesce writes before the recovery point and database migration.
  app stop api
  if ! backup; then echo 'Backup failed; API is stopped. Investigate before resuming.' >&2; return 1; fi
  app run --rm --no-deps api python manage.py check
  app run --rm --no-deps api python manage.py migrate --noinput
  if [[ "$1" == auth ]]; then
    app run --rm --no-deps api python manage.py seed_auth
  else
    app run --rm --no-deps api python manage.py shell -c "from apps.portal.models import Category; from django.core.management import call_command; call_command('seed_portal_categories') if not Category.objects.exists() else print('Existing categories preserved.')"
  fi
  app run --rm --no-deps api python manage.py collectstatic --noinput
  app up -d --no-deps --wait --wait-timeout 180 api web
  app ps
  echo "Deployment completed: $1 $(git -C "$repo" rev-parse --short HEAD)"
}
restore_new() {
  local archive=$1 target=$2
  [[ "$target" =~ ^[a-z][a-z0-9_]{1,62}$ && "$target" != "$db" && "$target" != shivanyams_portal && "$target" != shivanya_auth && "$target" != postgres ]] || { echo 'Choose a new, non-production database name' >&2; return 2; }
  [[ -f "$archive" ]] || { echo 'Backup not found' >&2; return 2; }
  infra exec -T postgres pg_restore --list < "$archive" >/dev/null
  infra exec -T postgres createdb -U postgres -O "$role" "$target"
  infra exec -T postgres psql -U postgres -d postgres -v ON_ERROR_STOP=1 -c "REVOKE CONNECT ON DATABASE \"$target\" FROM PUBLIC"
  infra exec -T postgres pg_restore -U postgres --role="$role" --dbname="$target" --exit-on-error --single-transaction --no-owner --no-acl < "$archive"
  echo "Restored to $target (live database unchanged). Verify before any cutover."
}
case "${1:-}" in
  deploy-shiv) deploy shiv ;;
  deploy-auth) deploy auth ;;
  deploy-all) deploy auth; deploy shiv ;;
  shiv-backup) choose shiv; backup ;;
  auth-backup) choose auth; backup ;;
  shiv-restore) choose shiv; restore_new "${2:?archive}" "${3:?new database}" ;;
  auth-restore) choose auth; restore_new "${2:?archive}" "${3:?new database}" ;;
  shiv-status) infra ps; choose auth; app ps; choose shiv; app ps ;;
  shiv-logs) choose shiv; app logs --tail 100 api web ;;
  auth-logs) choose auth; app logs --tail 100 api web ;;
  shiv-restart) choose shiv; app restart api web ;;
  auth-restart) choose auth; app restart api web ;;
  *) echo 'Usage: shivanya-manage deploy-shiv|deploy-auth|deploy-all|shiv-status|shiv-logs|auth-logs|shiv-backup|auth-backup|shiv-restore|auth-restore|shiv-restart|auth-restart' >&2; exit 2 ;;
esac
