# SEO V2 — implementation and verification

## Scope
- Post editor: 40 weighted checks with provisional score and verification coverage. The score is advisory, excludes not-applicable and unverified rules, and must not be interpreted as Google's ranking score. Editorial and rendered-page evidence is not inferred from field presence.
- Website audit: Admin → SEO Management. 80 weighted checks; a bounded same-origin sample (up to 21 public pages), not a full crawler. The current implementation measures HTML/HTTP/sitemap/robots evidence only; browser, crawler, content, and external checks without evidence remain unverified.
- Separate search measurements: optional Search Console totals and homepage inspection, mobile origin-level CrUX, and mobile homepage Lighthouse results. No credentials are sent to the browser. Admin permission required; configured HTTPS origin only; successful results cached 15 minutes. No database schema changes.

## Configure only when authorized
Enable the Search Console API in Google Cloud, create a dedicated service account with read-only Search Console scope and grant it appropriate access to the verified property. Set SEO_METRICS_SITE_URL, GOOGLE_SEARCH_CONSOLE_ENABLED, GOOGLE_SEARCH_CONSOLE_PROPERTY (domain property or exact canonical URL-prefix with trailing slash), and GOOGLE_SEARCH_CONSOLE_CREDENTIALS to a mounted secret file. Do not commit secrets. This is independent of the Google Indexing API.

For Chrome UX Report and PageSpeed Insights enable their respective APIs and provision restricted API keys. Set the corresponding ENABLED flags and API_KEY values on the backend. The CrUX endpoint can return no data when the origin does not meet its eligibility/sample threshold. Lab scores do not stand in for field Core Web Vitals.

Search Console aggregate performance does not report the site's full index coverage. Homepage inspection is for a single URL. Index coverage, rich-result totals, GA4 organic traffic, backlinks, and a full audit history require additional sources and are not inferred.

References:
- https://developers.google.com/webmaster-tools/v1/searchanalytics/query
- https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect
- https://developer.chrome.com/docs/crux/api
- https://developers.google.com/speed/docs/insights/v5/reference/pagespeedapi/runpagespeed

## Multilingual migration — readiness and rollout decision
The current application uses a cookie/account/browser language preference, with detail SEO localized only for guides. Changing route prefixes without changing client language persistence, internal links, canonical paths, structured data identifiers, and route analytics would produce inconsistent pages. Keep current public URLs unchanged until a migration is explicitly implemented and verified.

Proposed target: retain current unprefixed URLs as deterministic English canonical URLs; add independently rendered /mr and /hi variants only when translations are complete. Use reciprocal hreflang (en, mr, hi, and x-default where appropriate), self canonicals, crawlable locale links, and XML sitemap locale discovery. Ensure language switching navigates to the actual variant, and prevent account preferences from overriding explicit URL language. Preserve legacy aliases, fragments, sharing, analytics and existing post relationships. Do not publish false hreflang or index fallback-only translated pages.

Reference: https://developers.google.com/search/docs/specialty/international/localized-versions

## Final combined verification (not executed in these commits)
1. npm run lint; npx tsc --noEmit; npm run build; npm run verify:frontend.
2. Run the Django system checks and backend test suite.
3. Test post SEO in all eight categories, admin and staff editor, draft and publish, all three languages where applicable, blank fields, N/A and unknown statuses.
4. Test the admin-only website audit on local and staging, timeout, cancellation, sitemap error, noncanonical URLs, noindex, malformed JSON-LD and duplicate metadata.
5. Verify non-admin API access is denied, disabled integrations return unavailable, configured credentials stay private, Google API failure/no-data and cache behavior.
6. Compare live metrics with Search Console, CrUX and PageSpeed. Run the existing full public route and SEO audit scripts off-peak after separately approved deployment.
7. Verify language URL architecture and all public metadata separately before any rollout. No deployment, release tag, or version bump is authorized by this document.
