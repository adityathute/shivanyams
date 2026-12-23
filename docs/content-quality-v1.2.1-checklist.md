# ShivanyaMS v1.2.1 — editorial and search readiness

Development branch: shiv-dev. No production deployment in this task.
Local catalogue: 631 posts reported by the operator (copied from production).
Local imports may omit unavailable related links; production source verification remains necessary.

## Phase 1: duplicate screening
- [x] Published audit V5: EN/MR/HI lexical narrative comparison across categories.
- [x] Exact narrative, sampled near-narrative, title/topic review; explicit language and category evidence.
- [x] Shared substantial passages and identical body/summary translations.
- [x] Do not treat title-only recruitment stage pairs as duplicate topics.
- [x] V5 backend 27/27 and frontend 247/247 tests passed (operator logs); 631-post V5 report generated.
- [ ] Manually review and correct the actual content candidates.
- [ ] Improve pre-import duplicate warnings separately; existing import validation is unchanged.

## Phase 2: content value
- [x] V6 separates optional SEO/tag/title advice from editorial severity; no compulsory image or word-count rule in the editorial score.
- [x] V6 evidence: repeated field/paragraph locations, concentration of shared substantial text, narrow draft-artifact checks, aligned AdSense priorities and manual editorial review checklist.
- [x] Expired-open recruitment dates promoted to high-priority review; no-application schemes avoid a missing-process flag.
- [x] Export guidance requires human review of AI-assisted output, verified facts, distinct practical purpose, no filler or invented experience.
- [x] V6 backend 33/33 and frontend 247/247 tests and build passed; CLI audit of 631 local posts: 23 High, 421 Review, 187 No flags (operator logs).
- [ ] Refresh the saved Admin report and review individual findings; no flags is not manual verification.
- [ ] Editorial review of AI-assisted articles: verify facts from authoritative notices, preserve accurate translations, rewrite generic filler with service-specific value, retain necessary official wording and distinct search intents.
- [ ] Record genuine editorial verification before publication; no AI detector score or automatic approval.
- [ ] Category completeness, practical original information, factual and translation verification.
- [x] V7 removes the missing-optional-image penalty from separate article SEO scoring; tool/video functionality remains category-specific. Verify the regression tests.
- [ ] Compare saved body with public server-rendered content; avoid filler and unnecessary word-count targets.

## Phase 3: image, source and Google Search Console checks
- [x] V7 saved asset audit: explicit image references, URL support, accessible title presence, reused URLs (informational), PDF URL candidates, HTTP and local-only references.
- [x] Admin/Staff evidence and CSV/JSON export fields; manual read-only asset inventory command with opt-in HTTPS probes (approved exact hosts; public DNS, pinned socket, no redirects or full downloads; up to 500 checks).
- [x] V7 targeted backend 17/17 tests passed; 631-post audit regenerated; 1,171 unique URLs inventoried, none live-probed (operator logs).
- [ ] Check image relevance, copyright, actual broken images, rendered alt text and local/prod storage; no penalty for reuse.
- [ ] Generate public asset inventory, verify official links/PDFs, inspect redirects and 404/410 candidates manually; no response is proof of source relevance or authenticity.
- [ ] Test Search Console video uploadDate and indexing separately, preserve real provider dates and privacy.
- [ ] Investigate Search Console validation failure for:
  - /videos/mahadbt-2-0-registration-2026
  - /videos/mahadbt-2-0-registration-status-check-2026
  - /videos/ayushman-vay-vandana-card-apply-online
- [x] Reported Search Console issues: missing uploadDate, missing timezone, invalid datetime. Existing code stored a day without time and emitted date-only schema.
- [x] Implement lazy inline privacy-enhanced YouTube player in initial markup, without autoplay; optional first-party playback measurement remains consent-gated. Privacy disclosure updated for third-party contact before playback.
- [x] Add optional verified original provider timestamp field (migration 0095); retain known day, never invent a time; omit VideoObject until verified timestamp is supplied.
- [ ] Verify actual provider timestamp for each of the four video posts and enter it via editor (do not use portal post creation time). Run targeted frontend/backend tests, local playback, consent/CMP privacy review, and rendered HTML checks. Confirm production load/performance before release.
- [ ] Verify stable thumbnails, original upload dates, embed URLs, canonicals and video indexing eligibility. Do not invent upload timestamps or media URLs.
- [ ] Test all video detail pages locally and in production after deployment; request validation only after the reported issue is corrected.

## Phase 4: audit workflow
- [ ] Current versus saved coverage, stale evidence, correction workflow and export review.
- [ ] Staff category permissions, bounded reports, manual refresh only.

## Phase 5: release
- [ ] Review real content findings and correct confirmed issues.
- [ ] Production persistent image storage and backups, load tests, release verification.
- [ ] Deploy only with approval, then verify production and request AdSense review.

All automated flags are advisory. A score cannot establish originality, factual accuracy, Google indexing or AdSense approval.

### Asset inventory (local operator only)

`python manage.py audit_public_assets --output public-assets.json` performs no network requests. To check a limited set of known public HTTPS destinations, repeat `--check-host HOST` and use `--max-checks 100` (1–500). Hosts must be explicitly approved, redirects are not followed, only the first 1024 response bytes are read, and query values are omitted from output. A 403, 429, timeout or TLS error is inconclusive. 404/410 are candidates requiring manual confirmation; no automatic content changes. PDF signature hints are not complete file validation. DNS/connection timing varies; run on local development, not the production web worker. Do not treat a successful response as verification of copyright, official authority or the notice's facts.

Testing policy: targeted backend tests for backend changes, targeted frontend checks/typecheck for frontend logic, full frontend/backend regression and production build before approved release.
