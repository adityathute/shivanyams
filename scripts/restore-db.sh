#!/usr/bin/env bash
# Restore only to a newly created database on the selected PostgreSQL server.
set -euo pipefail
archive=${1:?Usage: restore-db.sh ARCHIVE NEW_DATABASE}
target=${2:?Specify a new database name}
pg_restore --list "$archive" >/dev/null
createdb -- "$target"
pg_restore --exit-on-error --single-transaction --no-owner --no-acl --dbname="$target" "$archive"
