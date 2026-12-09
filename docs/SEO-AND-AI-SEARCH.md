<!--
File Location: shivanyams/docs/SEO-AND-AI-SEARCH.md
Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2)
Repository Commit: b9440b891b34ed0c0965666d0d31b4d85f8db7b8
Both repositories are read-only references.
Cleanup Status: Clean
Cleanup Info: Current crawler, metadata, IndexNow and editorial guidance; implementation and deployment validation are distinct.
-->

# SEO and AI Search — ShivanyaMS V2

## Purpose

Make real published information accessible, accurate, useful and attributable to ShivanyaMS. SEO and generative search discovery share the same foundations. No robots directive, SEO score, indexing notification or structured data guarantees that a search engine or AI assistant will recommend the site.

## Implemented architecture

| Area | Source / behavior |
|---|---|
| Public crawler policy | `src/app/robots.ts`: Googlebot, Bingbot, OAI-SearchBot, PerplexityBot and other crawlers allowed. GPTBot remains allowed by default (previous behavior). |
| Training choice | Set `AI_TRAINING_CRAWL=deny` before building to disallow GPTBot while keeping OAI-SearchBot allowed. This does not control all AI providers or previously collected data. |
| XML sitemap | `src/app/sitemap.ts`: enabled categories, published posts, static public pages, last-modified dates; excludes noindex tag pages and unavailable video posts. A production API failure fails generation instead of publishing a partial successful sitemap; development may return available entries. Current cap is 49,990 URLs; split into sitemap indexes before approaching it. |
| Metadata | Root defaults and `src/lib/seo.ts`: canonical paths, saved SEO title/description, social previews, category features; video thumbnails reused. Missing public posts use the not-found route; API outages are errors, not false 404s. Validate actual response codes because streaming can affect status. |
| Structured data | Homepage Organization/WebSite (512px organization logo at `/images/logo/logo-512.png`); public detail BreadcrumbList; Article for editorial posts, WebPage for tools, conditional JobPosting for a confirmed unexpired single-position recruitment; VideoObject only when name/description, image and playable embed are available. |
| Video limitation | Original video upload date is not stored in the existing model. Do not substitute the portal publication date. VideoObject can be descriptive but is not eligible for a complete Google video rich result until genuine upload date and remaining requirements are verified. |
| Admin SEO | Live ten-check score, effective title/description, first related tag as focus phrase, search snippet preview, category-aware checks; Guides can edit EN/MR/HI metadata. The score is advisory, not a Google ranking signal. |
| Private routes | Admin, saved, ledger and search use noindex/nofollow; tag and related-job pages use noindex/follow. Authentication, API permissions and private response handling—not robots.txt—protect confidential data. |

Keep a single canonical HTTPS origin. Cookie-selected language content is not equivalent to separate locale URLs; do not add false hreflang URLs. Dedicated locale URLs, editorial attribution, authentic verification dates and AI referral analytics remain future work.

## Phase 1 — homepage HTML payload audit (pending runtime measurements)

- Owner's standalone browser baseline: 628.4 KB decoded document, 83.3 KB transferred HTML, 989.9 KB total transfer, 199.5 KB images. These are browser measurements, not reproduced in this repository session.
- `src/app/layout.tsx` currently passes `getPublicPortalData()` into the client `PortalDataProvider` through `PortalLayout`; `src/lib/seo.ts` loads up to 100 jobs and 20 records for each other enabled category and maps full public post objects. The `PortalDataProvider` also separately maintains a video listing. These are candidate contributors to serialized React payload, not yet measured byte-level causes.
- **No unsafe reduction of SSR data was made:** limiting jobs to 20 could break `jobsReady` complete-snapshot semantics and listing filters; dropping fields could break detail, search or localization. First compare HTML/RSC payload with populated and empty API, identify duplicated field bytes, then add regression tests before changing payload shape.
- Verify compressed and decoded HTML, RSC flight data, server-rendered public links, client hydration, pagination, language switching and category filtering in a real standalone browser. Browser and API checks remain pending.

### Repeatable HTML payload measurement

Run `node scripts/audit-html-payload.mjs http://localhost:3000/` with the standalone server running. The script measures decoded HTML and the subset of inline scripts containing Next Flight data, without treating the Flight bytes as extra network transfer. It also checks remaining tracked source/public/script references to the 11 removed legacy PNG paths. Compare results with the browser Network panel and test pagination, multilingual pages, SEO and hydration before changing the server snapshot shape.

## Optional IndexNow setup (production only)

The Portal backend submits public changed URLs to the fixed IndexNow endpoint after database commit when an administrator publishes, changes review status, directly updates or deletes content. Both prior and new public URL paths are considered, as are affected workflow ancestors. Draft-only edits are not submitted. No content bodies, credentials, drafts or admin URLs are sent.

1. Choose the canonical origin, matching `NEXT_PUBLIC_SITE_URL`. Generate an IndexNow key (8–128 supported alphanumeric/dash characters).
2. Serve the corresponding UTF-8 plain-text file at `https://<canonical-host>/<key>.txt` using deployment configuration. Its contents must be the key only; verify HTTP 200 from the public internet. Do not commit a real key.
3. Set `INDEXNOW_KEY` and `INDEXNOW_SITE_URL` in the backend runtime environment; restart the API. Leave both blank locally/staging unless explicitly testing against a verified public site.
4. Publish or update an existing genuine public post and check backend logs and Bing Webmaster Tools. HTTP 200/202 means receipt/acceptance for processing, not indexing.
5. Requests are synchronous after commit, with a three-second socket timeout per batch and logged failure. No durable retry queue or Google Indexing API integration is implemented. Disable by clearing the key if needed. For disabled frontend categories, keep matching backend category visibility aligned before enabling notifications.

Google's separate Indexing API is only appropriate for eligible job posting and livestream URLs, not all public pages. Configure it separately if needed; no credentials or API submission have been added.

## Editorial checklist

- Jobs: verify official notification, eligibility, vacancies, closing/revised deadlines, application link and authority. Archive expired recruitment information accurately; do not show expired jobs as open.
- Schemes: confirm current eligibility, benefits, exclusions, fees, required documents, official sources and state applicability.
- Exams, Admit Cards, Results: verify exact dates/status and official links, keep parent relationships updated, distinguish expected dates from confirmed releases.
- Guides: write original practical explanations, ordered steps, screenshots with meaningful descriptions, prerequisites, limitations and authoritative links.
- Videos: provide accurate descriptions and legitimate source links; capture actual upload date if a later model upgrade adds it; useful transcripts are preferable to fabricated summaries.
- Tools: explain supported file types, actual limits, examples and privacy behavior; never promise outcomes that are not verified.

Clearly identify the independent publisher. Cite primary official sources, explain corrections and keep historical information distinguishable from current guidance. Do not mass-generate thin keyword pages, stuff keywords, invent sources, authors, dates, reviews or official affiliations. A real editorial/author policy and visible source-verification workflow can be added later.

## Release and monitoring checklist

- Run `npm run lint`, `npx tsc --noEmit`, `npm run build`, PDF/deadline tests and backend checks/tests.
- Verify deployed `/robots.txt`, `/sitemap.xml`, redirects, HTTPS and actual HTML using a normal client and search crawler user agents. Verify crawler IPs using official provider guidance, not just spoofed user-agent strings. Do not broadly bypass security.
- Inspect real public URLs in Google Search Console and Bing Webmaster Tools; submit the canonical sitemap. Validate representative job, video and article pages with Google's Rich Results Test or Schema Markup Validator.
- Verify missing, withdrawn and disabled content, private routes, noindex tag pages and temporary API failures. Check mobile, performance and accessibility.
- Monitor indexing, crawl errors, real referral traffic and server logs. ChatGPT referrals can include `utm_source=chatgpt.com`; provider analytics attribution and bot identification should be verified before reporting counts. No dedicated AI dashboard is included yet.
- Keep `llms.txt` optional: Google says it is not required or used for its search/AI visibility. No special AI markup or guaranteed recommendation mechanism is implemented.

## Official references

- [OpenAI crawler controls](https://developers.openai.com/api/docs/bots)
- [ChatGPT Search eligibility](https://help.openai.com/en/articles/9237897-searching-the-web-with-chatgpt)
- [Google AI search optimization guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- [Google job posting structured data](https://developers.google.com/search/docs/appearance/structured-data/job-posting)
- [Google video structured data](https://developers.google.com/search/docs/appearance/structured-data/video)
- [IndexNow protocol](https://www.indexnow.org/documentation)

These are implementation notes, not a deployed-site audit. Recheck after each release.
