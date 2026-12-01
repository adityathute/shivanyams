#!/usr/bin/env bash
# Use standard PostgreSQL connection variables and a new destination path.
set -euo pipefail
out=${1:?Usage: backup-db.sh NEW_ARCHIVE}
: "${PGDATABASE:?Set PGDATABASE to the source database}"
umask 077
tmp=$(mktemp -- "${out}.XXXXXX")
trap 'rm -f -- "$tmp"' EXIT
pg_dump --format=custom --no-owner --no-acl --file="$tmp"
pg_restore --list "$tmp" >/dev/null
ln -- "$tmp" "$out"
