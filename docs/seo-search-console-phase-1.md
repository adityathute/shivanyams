# Search Console Phase 1 — December 15, 2026

Scope: development-only crawler hygiene. Existing functioning routes, authentication,
page layouts, canonical behavior, and intentional noindex exclusions are unchanged.

The coverage exports reported 128 indexed and 228 excluded URLs.
179 noindex exclusions (including tag pages, saved content and Auth) are intentional
by current policy. Redirects, alternate canonical pages, private routes, API roots,
and retired subdomains must not be indiscriminately indexed or redirected.

## Reviewed changes
- Remove unsupported Host directive from Portal robots metadata; retain sitemap,
  public search crawler access, and optional GPTBot training policy.
- Auth receives a separate robots.txt in its development repository; existing
  noindex metadata and access control remain in place.

## Outstanding live verification
- Check the reported Akola and Maharashtra Rojgar Melava job URLs with URL
  Inspection and the published content inventory. Keep genuine removed URLs as
  404; add a permanent redirect only to a verified equivalent replacement.
- Review the CDS II and Aadhaar guide URLs and the contact, privacy, tools and
  updates pages using URL Inspection and the current sitemap.
- Historical Auth login query parameters and old subdomain URLs are not a reason
  to change functioning authentication or manufacture redirect targets.
- Confirm current HTTP status, canonical and robots metadata after deployment.
- Video uploadDate belongs to Phase 2; sitemap and indexing verification to Phase 3.
- Do not request Search Console validation before deployment and live verification.

Google guidance: https://developers.google.com/search/docs/crawling-indexing/block-indexing
