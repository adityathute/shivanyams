/* File Location: shivanyams/src/components/tools/generators/qr/qrCode.test.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 14e80d1420e5d2be9e38ec3328b0d6b9a8c0b3fe
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: QR matrix regression tests against independently generated version 4-L mask-0 byte-mode reference matrices.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeQr } from "./qrCode";

test("matches independent QR version 4-L byte-mode reference matrices", () => {
  for (const [value, expected] of [["hello", 3035857603], ["https://shivanyams.com", 4081665871], ["a".repeat(78), 2703604621]] as const) {
    const matrix = makeQr(value);
    assert.equal(matrix.length, 33);
    let hash = 2166136261;
    for (const row of matrix) for (const bit of row) hash = Math.imul(hash ^ Number(bit), 16777619) >>> 0;
    assert.equal(hash, expected);
  }
});
test("enforces byte capacity including UTF-8 ECI overhead", () => {
  assert.throws(() => makeQr(""), /length/);
  assert.throws(() => makeQr("a".repeat(79)), /length/);
  assert.equal(makeQr("नमस्ते").length, 33);
  assert.throws(() => makeQr("é".repeat(39)), /length/);
});
