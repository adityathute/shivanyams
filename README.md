<!--
File Location: shivanyams/README.md
Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2)
Repository Commit: 0679dd39aab9b6dae3af3b1018988429f5dbe400
Both repositories are read-only references.
Cleanup Status: Clean
Cleanup Info: Published npm installation and owner-confirmed checks; production validation pending. UI/CSS: 0.
-->

# ShivanyaMS V2 â€” Public Information Portal

ShivanyaMS is an independent public-information website for government jobs, schemes, examinations, admit cards, results, guides, videos and online utilities. It is not a government department or official recruitment authority. Always verify official notices and links before publishing.

The frontend is Next.js 16.4.6 with React 19.2.8; the separate Django REST API stores Portal content and engagement. Authentication is delegated to Shivanya Auth. SDK packages provide shared UI, authentication and other primitives. V2 is the repository/architecture identity; the current npm application version is 1.0.8 (release preparation, not confirmation of production deployment).

## Repositories and local services

| Repository | Branch | Service | Local port |
|---|---|---|---:|
| shivanyams | shiv-v2 | Portal frontend | 3000 |
| shivanyams | shiv-v2 | Portal API | 8001 |
| shivanya-auth | auth-v2 | Auth frontend (owner's local setup) | 3001 |
| shivanya-auth | auth-v2 | Auth API | 8000 |
| shivanya-sdk | sdk-v2 | Vite playground | 5173 |

The Auth frontend's committed default can differ from the owner's local override; run it explicitly on 3001 in the current local setup. Auth and SDK are read-only references for this repository. Do not swap ports. Production hostnames and internal container ports are independent of local development ports.

## Features

- Eight public categories controlled by `src/features/category-access/config.ts`; all are enabled in the audited snapshot.
- English, Marathi and Hindi content, category-specific forms, important dates/links, documents, FAQs and related posts.
- Admin add/edit, draft/autosave, preview, version history and publish; published parent workflow dates refresh when related Exams, Admit Cards and Results are published or withdrawn.
- Browser-local image/PDF and calculation utilities, shared authentication, saved posts and engagement/moderation.
- Admin SEO section: live 0â€“100 advisory checklist, effective metadata counters, focus keyword (first related tag), search preview and category-specific checks. Guides expose language-specific SEO metadata; other categories retain English metadata with multilingual content analysis.

## Local development (PowerShell)

Requirements: Node.js 24, npm, Python 3.12 recommended (backend CI uses 3.12), PostgreSQL. All six SDK packages are installed from npm at the exact versions in `package.json` (ai 0.1.2, auth 1.0.4, core 1.1.0, i18n 1.0.0, shell 1.1.1, ui 1.1.1). No sibling SDK checkout, pnpm, local tarballs or SDK build is required. Keep `package-lock.json` committed and use `npm ci` for clean installs. Update the manifest and lockfile together for intentional dependency upgrades.

~~~powershell
Copy-Item .env.local.example .env.local
npm ci
npm run dev
~~~

Open http://localhost:3000. Set `NEXT_PUBLIC_PORTAL_API_URL=http://localhost:8001/api/v1/portal` and `NEXT_PUBLIC_SITE_URL=http://localhost:3000` for local development. See [backend setup](backend/README.md) for database, Auth and API startup. Start Auth according to its own instructions, with frontend port 3001 in this local arrangement.

## Verification

~~~powershell
npm run lint
npx tsc --noEmit
npm run test:pdf
node --test src/components/portal/utils/job-deadline.test.mjs
npm run build
~~~

The owner confirmed a clean registry-based `npm install` (360 packages), QPDF JavaScript/WASM assets present, zero ESLint errors/warnings, TypeScript and production build passed, and the development server returned HTTP 200 for an admin edit route on the configuration committed as 0679dd39. The prior crawler/IndexNow revision also passed Django system checks and all five IndexNow tests. Frontend CI now uses direct `npm ci` with the committed lockfile, lint, TypeScript, PDF/deadline tests and build. Backend CI checks dependencies, Django settings, migrations and tests against PostgreSQL. Fresh CI, Docker build, full regression suite and production verification remain pending. An ESLint 9 support/deprecation warning during install is tracked separately; do not change dependency versions without compatibility checks. CI is not a deployment.

## Search, AI discovery and production

See [SEO and AI search](docs/SEO-AND-AI-SEARCH.md) for crawler policy, sitemap, structured data, IndexNow setup, content standards and verification. See [production launch gates](docs/PRODUCTION-LAUNCH.md) for deployment, smoke tests, backup and rollback.

The canonical site defaults to `https://www.shivanyams.com`; select one production hostname and redirect the alternate hostname permanently. Set the matching `NEXT_PUBLIC_SITE_URL` and public `NEXT_PUBLIC_PORTAL_API_URL` before building. The server can use `PORTAL_API_URL` for its internal API address. Public environment changes require a rebuild. Configure `AI_TRAINING_CRAWL=deny` if the owner wants to opt out of GPTBot training crawling (search access remains allowed). Optional IndexNow configuration belongs in the backend runtime environment, not client JavaScript.

Use HTTPS, trusted reverse-proxy settings, secure cookies, appropriate CORS/CSRF origins, monitoring, backups and rate limiting. Keep secrets out of source control. HSTS should be enabled only when the relevant hostnames are HTTPS-ready. Search rankings and AI citations cannot be guaranteed.

## Project documentation

- [Repository rules](AGENTS.md) â€” owner-controlled rules; preserve.
- [Project reports](PROJECT_REPORTS.md) and [file inventory](PROJECT_STRUCTURE.md) â€” historical review status and current evidence.
- [CSS organization](src/styles/organized/AI-GUIDE.md) and [comment moderation](src/config/COMMENT-MODERATION.md).

Active branch: `shiv-v2`. Keep changes scoped, review diffs, and verify before release.
