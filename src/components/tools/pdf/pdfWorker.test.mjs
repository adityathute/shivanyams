/* File Location: shivanyams/src/components/tools/pdf/pdfWorker.test.mjs
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: cc7d8c81efdbe508273d55d6a5f6a7313f53b323
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Node VM tests exercise the actual classic worker helper code without starting browser WASM; integration cases use installed pdf-lib, with isolated worker scope.
 */
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument, degrees } from "pdf-lib";

const source = await readFile(new URL("../../../../public/pdf-engine/worker.js", import.meta.url), "utf8");
const context = vm.createContext({ self: {}, TextEncoder, Uint8Array, DataView, ArrayBuffer, importScripts() {}, PDFLib: { PDFDocument, degrees } });
const { pageList, zipStored, processPdf } = vm.runInContext(source + "\n({ pageList, zipStored, processPdf })", context);
const same = value => JSON.parse(JSON.stringify(value));

test("page parser preserves order, rejects duplicate and out-of-range pages", () => {
  assert.deepEqual(same(pageList("3,1-2", 3)), [2, 0, 1]);
  assert.deepEqual(same(pageList("", 3, true)), [0, 1, 2]);
  for (const value of ["0", "1,1", "4", "3-1", "1,,2", "-1", "2.1", ""]) assert.throws(() => pageList(value, 3), /pages/);
});

test("ZIP store output has correct headers, CRC32 and central-directory offsets", () => {
  const zip = zipStored([["a.pdf", new Uint8Array([1,2,3])], ["b.pdf", new Uint8Array([4,5])]]);
  const view = new DataView(zip.buffer), end = zip.length - 22;
  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(view.getUint32(14, true), 0x55bc801d);
  assert.equal(view.getUint32(end, true), 0x06054b50);
  assert.equal(view.getUint16(end + 10, true), 2);
  let central = view.getUint32(end + 16, true);
  assert.equal(view.getUint32(central, true), 0x02014b50);
  assert.equal(view.getUint32(central + 42, true), 0);
  central += 46 + view.getUint16(central + 28, true);
  assert.equal(view.getUint32(central + 42, true), 38);
});

async function fixture(widths) {
  const doc = await PDFDocument.create();
  for (const width of widths) {
    const page = doc.addPage([width, 400]);
    page.drawText("Test page " + width, { x: 20, y: 20 });
  }
  return (await doc.save()).buffer;
}
async function widths(result) {
  const doc = await PDFDocument.load(result.bytes);
  return doc.getPages().map(page => page.getWidth());
}

test("merge, split, remove, organize and rotate actual PDF pages", async () => {
  const first = await fixture([200, 300, 400]), second = await fixture([500]);
  assert.deepEqual(await widths(await processPdf({ tool: "pdf-merge", files: [first, second] })), [200,300,400,500]);
  assert.deepEqual(await widths(await processPdf({ tool: "pdf-split", files: [first], pages: "2-3" })), [300,400]);
  assert.deepEqual(await widths(await processPdf({ tool: "pdf-remove-pages", files: [first], pages: "2" })), [200,400]);
  assert.deepEqual(await widths(await processPdf({ tool: "pdf-organizer", files: [first], pages: "3,1,2" })), [400,200,300]);
  const rotated = await processPdf({ tool: "pdf-rotate", files: [first], pages: "2", rotation: 90 });
  const doc = await PDFDocument.load(rotated.bytes);
  assert.deepEqual(doc.getPages().map(page => page.getRotation().angle), [0,90,0]);
  const split = await processPdf({ tool: "pdf-split", files: [first] });
  assert.equal(split.extension, "zip");
  assert.equal(split.parts, 3);
});

test("resize outputs selected A4 dimensions and preserves page count", async () => {
  const result = await processPdf({ tool: "pdf-resizer", files: [await fixture([200,300])], width: 210, height: 297 });
  const doc = await PDFDocument.load(result.bytes);
  assert.equal(doc.getPageCount(), 2);
  for (const page of doc.getPages()) {
    assert.ok(Math.abs(page.getWidth() - 210 * 72 / 25.4) < 0.01);
    assert.ok(Math.abs(page.getHeight() - 297 * 72 / 25.4) < 0.01);
  }
});
