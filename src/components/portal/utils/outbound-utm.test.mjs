/* File Location: shivanyams/src/components/portal/utils/outbound-utm.test.mjs
 * Repository Commit: 194a9d5f2ff39e93e32c3bfc47c273e6c4244a24
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Safe outbound attribution; UI/CSS: 0. Browser verification pending.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

const source = await readFile(new URL("./outbound-utm.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
const { withOutboundUtm } = await import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));

const cases = [
  [
    "https://mpsc.gov.in/",
    "homepage_sidebar",
    true
  ],
  [
    "https://ssc.gov.in/#home",
    "post_sidebar",
    true
  ],
  [
    "https://www.facebook.com/profile.php?id=61596321414691",
    "footer_social",
    true
  ],
  [
    "https://mpsc.gov.in/?utm_medium=custom",
    "footer",
    true
  ],
  [
    "https://mpsc.gov.in/?utm_source=other",
    "footer",
    false
  ],
  [
    "https://mpsc.gov.in/?token=abc",
    "footer",
    false
  ],
  [
    "https://mpsc.gov.in/apply",
    "post_important_links",
    false
  ],
  [
    "https://mpsc.gov.in/file.pdf",
    "post_important_links",
    false
  ],
  [
    "https://myaadhaar.uidai.gov.in/",
    "footer",
    false
  ],
  [
    "https://www.shivanyams.com/",
    "footer",
    false
  ],
  [
    "https://mpsc.gov.in.evil.example/",
    "footer",
    false
  ],
  [
    "https://mpsc.gov.in/#/login",
    "footer",
    false
  ],
  [
    "https://t.me/+Qk03yff1TUBkNzg1",
    "footer_social",
    false
  ],
  [
    "mailto:test@example.org",
    "footer",
    false
  ],
  [
    "/jobs",
    "footer",
    false
  ],
  [
    "http://mpsc.gov.in/",
    "footer",
    false
  ],
  [
    "https://www.facebook.com/profile.php?id=42",
    "footer_social",
    false
  ]
];
for (const [href, placement, tagged] of cases) {
  test(placement + ": " + href, () => {
    const result = withOutboundUtm(href, placement);
    if (!tagged) return assert.equal(result, href);
    const url = new URL(result);
    const original = new URL(href);
    assert.equal(url.searchParams.get("utm_source"), "shivanyams.com");
    assert.equal(url.searchParams.get("utm_content"), placement);
    assert.equal(url.hash, original.hash);
    for (const [key, value] of original.searchParams) assert.equal(url.searchParams.get(key), value);
    assert.equal(withOutboundUtm(result, placement), result);
  });
}
