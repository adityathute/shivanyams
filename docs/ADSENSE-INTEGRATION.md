# AdSense integration — v1.2.1

The ownership meta tag and public ads.txt are independent of ad serving.
This release prepares one responsive **manual display unit** after a loaded public article.
There is no advertising by default; no placeholder is rendered when disabled.
Keep Auto ads OFF for this manual-only integration.

## Activation prerequisites (after approval)

1. Confirm the site is Ready in AdSense. Verify the publisher and ads.txt.
2. In AdSense > Privacy & messaging, configure and publish Google's certified European
   regulations message for the site, and other applicable regional messages. Set the
   privacy URL to https://www.shivanyams.com/privacy and enable required privacy choices.
   Google supplies the CMP and revocation controls; the portal analytics banner is not a CMP.
   Do not enable CMP analytics consent-mode integration in a way that overrides the portal's
   independent analytics choices. Verify both systems before activation.
3. Keep Auto ads disabled, including on management, authentication and utility pages.
   Create a responsive display ad unit and obtain its actual 10-digit slot ID.
4. Set the following build variables only after verifying the dashboard settings:

```dotenv
NEXT_PUBLIC_ADSENSE_ENABLED=true
NEXT_PUBLIC_ADSENSE_CMP_READY=true
NEXT_PUBLIC_ADSENSE_SLOT_ID=<actual display ad unit ID>
```

The CMP-ready switch is an operator acknowledgement, not proof of certification or consent.
All public environment settings are build-time Next.js values; rebuild the image to change them.
Docker Compose passes these values to the portal Dockerfile; no SDK, auth or database changes
are required. If an external deployment manager supplies build arguments separately, wire
these same arguments there before activation.

## Runtime behavior

- The tag loads only on a rendered, non-preview post in the six canonical content categories,
  with both switches enabled, a valid slot ID, the canonical HTTPS origin, and no query string.
- No slot is created until Google's CONSENT_DATA_READY callback. This callback indicates
  readiness, not acceptance. Google determines permitted ad serving from its own consent
  signals; the portal does not infer consent or overwrite TCF/GPP.
- Missing CMP callback means no manual ad request. Google may legitimately not invoke this
  callback for some traffic; treat this as a fail-closed outcome and validate regional behavior.
- The tag is inserted once per document. A manual slot is initialized once per DOM element.
- New ad requests are paused when leaving the article. A script already loaded into a
  single-page document cannot be unloaded reliably; no private route renders an ad unit.
  Keep Auto ads off and verify network/DOM behavior on client navigation before enablement.
- Development and preview origins never request real ads. No ad clicks or impressions should
  be generated for testing. Use mocked tags for automated/browser tests and Google's CMP
  message preview/test tools.

## Verification

```sh
node --test src/lib/adsense-policy.test.mjs
npm run lint
npx tsc --noEmit
```

Before deployment, run the read-only release gate with the local frontend and backend running:

```sh
npm run verify:adsense
```

After deployment (while advertising is still disabled):

```sh
npm run verify:adsense -- https://www.shivanyams.com
```

The gate checks the repository ads.txt entry, configuration template defaults, Docker
build wiring, policy unit tests, served ads.txt status/content type/publisher, the
production HTTP/HTTPS host variants, homepage ownership metadata, the advertising
disclosures and privacy links in all three languages, and actual initial HTML ad
script/slot tags on the homepage, privacy page and a representative guide.
It uses HTTP GET only, does not execute JavaScript, and exits nonzero on any failure.
Production checks deliberately fail on older releases missing the new metadata.
An optional second argument can replace the representative guide path if its slug changes.
This is a pre-activation gate: do not use it as evidence of browser network behavior,
actual deployment flag values, external link availability, CMP compliance or Google approval.

With flags disabled, visit public articles and management pages and confirm there are no
AdSense or Funding Choices requests or ad slots. Before activation, use a mocked browser
test for CMP readiness, denial, revocation, SPA navigation, duplicate script prevention,
ad-blocking and failed script loads. Verify real CMP messaging and withdrawal via Google's
testing tools before real ad serving. Keep the flags false until these checks are complete.

Official references:
- https://support.google.com/adsense/answer/13554116
- https://developers.google.com/funding-choices/fc-api-docs
- https://support.google.com/adsense/answer/7670312
- https://support.google.com/adsense/answer/9262311
