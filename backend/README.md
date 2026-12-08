<!-- File Location: shivanyams/backend/README.md
Reference Repositories:
  shivanya-sdk v1.0.0 (branch sdk-v2)
  shivanya-auth v1.0.0 (branch auth-v2)

Repository Commit: 0a066bb32cdd85ce6226ae9a78f3774d4b553c55
Both repositories are read-only references.
-->
<!-- Cleanup Status: Clean -->
<!-- Cleanup Info: Batch 14 audit. Refreshed API kinds, versioned publishing, optional IndexNow, test commands and migration workflow; Auth remains separate. -->

# ShivanyaMS V2 — Portal API

Django REST API for public information, content publishing, linked workflows and Portal engagement. This service has no login, registration, password reset, or local account/credential model. Shivanya Auth remains the single identity provider.

## Setup (PowerShell)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Configure the Portal PostgreSQL database and Django secret in .env. Keep real credentials out of version control.

Apply existing migrations and start the API:
```powershell
python manage.py migrate
python manage.py check
python manage.py runserver 8001
```

When you intentionally change Django models, create and review migrations before applying them:
```powershell
python manage.py makemigrations portal
python manage.py migrate
```

## Authentication

The Portal API accepts:
```http
Authorization: Bearer <Shivanya Auth access_token>
```

For each authenticated request, Portal calls AUTH_ME_URL (default http://127.0.0.1:8000/api/v1/auth/me/) and forwards the access token. Auth validates the JWT, expiry, and active session, including logout/revocation. Portal does not decode JWTs, share Auth's signing secret, issue tokens, or refresh tokens.

Set AUTH_ME_URL to the Auth service URL reachable from the Portal backend process. The frontend does not call this URL directly. If Auth is unreachable, Portal returns 503; invalid/expired sessions return 401.

## Separate databases and user identity
- Auth database: one canonical account record per person, credentials, OAuth identity, and sessions.
- Portal database: job portal business data only.
- Portal records reference the Auth identity using its external user ID (for example, owner_auth_id or candidate_auth_id). These are ownership references, not duplicate user accounts.
- The same Auth account can be used by other SHIVANYAMS services. Each service keeps its own domain data/database.

## API base: /api/v1/portal/
- Public: `GET categories/`, `GET content/{kind}/`, `GET content/{kind}/{slug}/`, search suggestions and important links. Public content filters for active, published posts; video posts require a public video/embed URL.
- Admin: `admin/content/{kind}/`, `admin/content/{kind}/{slug}/`, `admin/content/{post_id}/versions/`, `admin/content/{post_id}/versions/{version_id}/publish/`, `admin/content/{post_id}/review/` and slug availability. Admin endpoints require Portal admin authorization.
- Engagement and moderation: public/read or authenticated/write permissions according to each endpoint; see `apps/portal/urls.py`, `views.py` and `permissions.py`.

Canonical content kinds: `jobs`, `schemes`, `exams`, `admit-cards`, `results`, `guides`, `videos`, `tools`. Older API aliases are retained where defined in the URL/category mapping.

## Publishing and indexing

Drafts and revisions are validated separately from the active published version. Publication refreshes linked published workflow ancestors (Jobs → Exams → Admit Cards → Results), without applying their unpublished versions. Optional IndexNow submissions occur after committed publish/review, direct admin update and delete operations, using old/new public URLs and affected ancestors. Local development makes no IndexNow request by default. Set `INDEXNOW_KEY` and `INDEXNOW_SITE_URL` only after hosting the key file at the canonical HTTPS origin; see [SEO and AI search](../docs/SEO-AND-AI-SEARCH.md). A bounded best-effort request logs failures without rolling back publication. No durable retry queue is included.

## Verification

Backend linting uses `backend/ruff.toml` and Ruff 0.17.6 in the separate development audit environment. From the repository root on Windows:

```powershell
$ruffPython = "$env:LOCALAPPDATA\shivanya-audit\Scripts\python.exe"
& $ruffPython -m ruff check backend --statistics
& $ruffPython -m ruff check backend --select F401,F841,RUF059
```

Python 3.12 matches Docker and backend CI. Historical migrations are excluded even when explicitly passed to Ruff under this configuration. Do not use automatic or unsafe fixes on migrations; review application changes before committing. The lint policy retains RUF012 and BLE001 for individual review. Ruff is not a production dependency. CI lint gating is deferred until the existing diagnostics are resolved.


```powershell
python -m pip check
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test -v 2
```

Use a test database, never a production database. Backend CI uses Python 3.12 and PostgreSQL 16. Test IndexNow without a real key or real HTTP requests via `python manage.py test apps.portal.tests.test_indexnow`. See the full [production gates](../docs/PRODUCTION-LAUNCH.md).
