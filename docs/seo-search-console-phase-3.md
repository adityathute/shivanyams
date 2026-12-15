# SEO phase 3 — sitemap and indexing verification

The XML sitemap uses the public content API, excludes intentionally noindex
routes and disabled categories, emits absolute canonical URLs, deduplicates
post URLs and omits unplayable videos. A playable video without an original
upload date remains indexable as a normal page, even when VideoObject is omitted.
Invalid timestamps are not emitted as lastmod. A valid publication date is the
fallback if the update date is malformed.

Production sitemap generation fails rather than publishing a silently truncated
result when API pagination loops, changes endpoint paths, returns malformed
records, fails, or exceeds the page/URL safety limits. Split into sitemap files
if the site approaches 50,000 URLs. The subscription-management route now has
noindex metadata; its functionality is unchanged.

## Verify locally
Run npm ci, npm run lint, npx tsc --noEmit, npm run verify:frontend and npm run build.
Run the Django suite and check the 0074 migration separately. Phase 2's frontend
lint apostrophe error is corrected here. No application version bump, live
deployment or AdSense configuration change is part of this phase.

## Live checks (read-only)
Use the existing route audit and the sitemap audit:
  node scripts/audit-public-routes.mjs https://www.shivanyams.com
  python scripts/audit-seo.py https://www.shivanyams.com --limit 20
  python scripts/audit-seo.py https://www.shivanyams.com
The last command checks all sitemap URLs sequentially with a delay; run off peak.
The audit checks HTTP responses, canonical URLs, noindex and robots directives.
It cannot determine whether Google indexed a URL or verify client-only metadata.

After deploying the reviewed new Portal and Auth releases, use Google Search
Console's Sitemaps and URL Inspection to verify the actual live XML and public
URLs. Do not request validation of the VideoObject issue until all applicable
source publication dates have been verified and the new code is live.
Retain intentional tag/private exclusions and genuine removed URLs. Do not
redirect a removed job to unrelated content. Search Console may retain old
crawl reports until recrawl. The two reported job 404s still need live review.

Google guidance: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
