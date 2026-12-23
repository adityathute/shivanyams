# ShivanyaMS v1.2.1 — editorial and search readiness

Development branch: shiv-dev. No production deployment in this task.
Local catalogue: 631 posts reported by the operator (copied from production).
Local imports may omit unavailable related links; production source verification remains necessary.

## Phase 1: duplicate screening
- [x] Published audit V5: EN/MR/HI lexical narrative comparison across categories.
- [x] Exact narrative, sampled near-narrative, title/topic review; explicit language and category evidence.
- [x] Shared substantial passages and identical body/summary translations.
- [x] Do not treat title-only recruitment stage pairs as duplicate topics.
- [ ] Run regression tests and manually review V5 findings on 631 posts.
- [ ] Improve pre-import duplicate warnings separately; existing import validation is unchanged.

## Phase 2: content value
- [ ] Category completeness, practical original information, factual and translation verification.
- [ ] Compare saved body with public server-rendered content; avoid filler and unnecessary word-count targets.

## Phase 3: image, source and Google Search Console checks
- [ ] Check image relevance, copyright, broken files, descriptive alt text; image reuse alone is not a duplicate-text penalty.
- [ ] Check live official links, PDFs, amendments and dates.
- [ ] Investigate Search Console validation failure for:
  - /videos/mahadbt-2-0-registration-2026
  - /videos/mahadbt-2-0-registration-status-check-2026
  - /videos/ayushman-vay-vandana-card-apply-online
- [ ] Obtain the exact Search Console issue heading and inspect current rendered HTML and VideoObject.
- [ ] Remove reliance on clicking the poster to discover the video, while preserving privacy/consent, no autoplay, performance, and playback analytics.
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
