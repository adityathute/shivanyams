#!/bin/sh
# File Location: shivanyams/deploy/init-db.sh
# References: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
# Repository Commit: 242c8dc67ae4fe9bee727b883d9a0100b808eed7
# Cleanup Status: Cleanup Pending
# Cleanup Info: Manual Docker deployment integration; runtime validation pending. UI/CSS: 0.

(
set -eu
: "${PORTAL_DB_PASSWORD:?Set PORTAL_DB_PASSWORD in .env.db}"
: "${AUTH_DB_PASSWORD:?Set AUTH_DB_PASSWORD in .env.db}"
psql --username "$POSTGRES_USER" --dbname postgres -v ON_ERROR_STOP=1 \
  -v portal_password="$PORTAL_DB_PASSWORD" -v auth_password="$AUTH_DB_PASSWORD" <<'SQL'
CREATE ROLE portal_app LOGIN PASSWORD :'portal_password';
CREATE ROLE auth_app LOGIN PASSWORD :'auth_password';
CREATE DATABASE shivanyams_portal OWNER portal_app;
CREATE DATABASE shivanya_auth OWNER auth_app;
REVOKE CONNECT ON DATABASE shivanyams_portal FROM PUBLIC;
REVOKE CONNECT ON DATABASE shivanya_auth FROM PUBLIC;
GRANT CONNECT ON DATABASE shivanyams_portal TO portal_app;
GRANT CONNECT ON DATABASE shivanya_auth TO auth_app;
SQL
)
