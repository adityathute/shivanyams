/* File Location: shivanyams/src/components/tools/pdf/pdfWorker.test.mjs
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: dfe75e2c48629252e59b9e56ef64c853dffea9b4
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Node VM tests exercise the actual classic worker helper code without starting browser WASM; integration cases use installed pdf-lib, with isolated worker scope. Password-change, compressor, JPEG stream guards and signed-copy consent tests use mocks where needed; browser WASM integration pending. UI/CSS: 0.
 */
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument, PDFDict, PDFArray, PDFName, PDFSignature, degrees } from "pdf-lib";

const source = await readFile(new URL("../../../../public/pdf-engine/worker.js", import.meta.url), "utf8");
const context = vm.createContext({ self: {}, TextEncoder, Uint8Array, DataView, ArrayBuffer, importScripts() {}, PDFLib: { PDFDocument, PDFDict, PDFArray, PDFName, PDFSignature, degrees } });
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

test("security inspection reports actual pages and rejects unencrypted unlock", async () => {
  const file = await fixture([200, 300]);
  assert.deepEqual(same(await processPdf({ tool: "pdf-protect", inspect: true, files: [file] })), { inspected: true, encrypted: false, count: 2, signed: false, passwordMatched: false });
  await assert.rejects(processPdf({ tool: "pdf-unlock", files: [file], password: "example" }), /notLocked/);
  const big = new Uint8Array(10 * 1024 * 1024 + 1);
  big.set(new TextEncoder().encode("%PDF-"));
  await assert.rejects(processPdf({ tool: "pdf-protect", inspect: true, files: [big.buffer] }), /file/);
  const oversized = new Uint8Array(10 * 1024 * 1024 + 1);
  oversized.set(new TextEncoder().encode("%PDF-"));
  await assert.rejects(processPdf({ tool: "pdf-compressor", files: [oversized.buffer] }), /file/);
  const pageToolOversized = new Uint8Array(2 * 1024 * 1024 + 1);
  pageToolOversized.set(new TextEncoder().encode("%PDF-"));
  await assert.rejects(processPdf({ tool: "pdf-resizer", files: [pageToolOversized.buffer] }), /file/);
});

test("protect rejects PDF with a signature dictionary before invoking encryption", async () => {
  const doc = await PDFDocument.create();
  doc.addPage();
  // Synthetic signature structure, not a cryptographically valid signature.
  doc.catalog.set(PDFName.of("Perms"), doc.context.obj({ DocMDP: doc.context.obj({ Type: "Sig", ByteRange: [0, 10, 20, 30], Contents: PDFName.of("SyntheticSignature") }) }));
  const file = (await doc.save()).buffer;
  const info = await processPdf({ tool: "pdf-protect", inspect: true, files: [file] });
  assert.equal(info.signed, true);
  await assert.rejects(processPdf({ tool: "pdf-protect", files: [file], password: "example", confirmation: "example" }), /signedProtect/);
});

test("password change verifies current password and requires unsigned-copy consent for signed encrypted PDFs", async () => {
  const locked = new TextEncoder().encode("%PDF-locked");
  const protectedBytes = new TextEncoder().encode("%PDF-protected");
  const plain = new Uint8Array(await fixture([200, 300]));
  const signedDoc = await PDFDocument.create();
  signedDoc.addPage();
  signedDoc.catalog.set(PDFName.of("Perms"), signedDoc.context.obj({ DocMDP: signedDoc.context.obj({ Type: "Sig", ByteRange: [0, 10, 20, 30], Contents: PDFName.of("SyntheticSignature") }) }));
  const signed = await signedDoc.save();
  const calls = [];
  let decrypted = plain;
  const fakeRead = async (bytes, options) => {
    const header = new TextDecoder().decode(bytes.subarray(0, 20));
    if (header.startsWith("%PDF-locked") || header.startsWith("%PDF-protected")) {
      const error = new Error("encrypted"); error.name = "EncryptedPDFError"; throw error;
    }
    return PDFDocument.load(bytes, options);
  };
  const isolated = vm.createContext({ self: {}, TextEncoder, Uint8Array, DataView, ArrayBuffer, importScripts() {}, PDFLib: { PDFDocument: { load: fakeRead }, PDFDict, PDFArray, PDFName, PDFSignature, degrees }, mockQpdf: async (bytes, args) => {
    calls.push(Array.from(args));
    if (args.includes("--decrypt")) {
      if (!args.includes("--password=old")) throw new Error("processing");
      return decrypted;
    }
    if (decrypted === signed) {
      const candidate = await PDFDocument.load(bytes);
      assert.equal(candidate.getPageCount(), 1);
      assert.equal(candidate.catalog.has(PDFName.of("Perms")), false);
    } else assert.deepEqual(bytes, decrypted);
    assert.ok(args.includes("--user-password=new"));
    assert.ok(args.includes("--owner-password=new"));
    return protectedBytes;
  } });
  const change = vm.runInContext(source + "\nrunQpdf = mockQpdf; processPdf", isolated);
  const request = { tool: "pdf-protect", files: [locked.buffer], currentPassword: "old", password: "new", confirmation: "new" };
  await assert.rejects(change({ ...request, currentPassword: "wrong" }), /unlock/);
  assert.equal(calls.length, 1);
  const result = await change(request);
  assert.equal(result.count, 2);
  assert.deepEqual(result.bytes, protectedBytes);
  decrypted = signed;
  await assert.rejects(change(request), /signedProtect/);
  assert.equal(calls.length, 4);
  const signedResult = await change({ ...request, removeSignatures: true });
  assert.equal(signedResult.unsigned, true);
  assert.equal(signedResult.count, 1);
  assert.deepEqual(signedResult.bytes, protectedBytes);
  assert.equal(calls.length, 6);
  const original = await PDFDocument.load(signed);
  assert.equal(original.catalog.has(PDFName.of("Perms")), true);
  const unencryptedResult = await change({ ...request, files: [signed.buffer], removeSignatures: true });
  assert.equal(unencryptedResult.unsigned, true);
  assert.equal(unencryptedResult.count, 1);
  assert.equal(calls.length, 7);
});

test("compressor preserves encryption by default, validates password and reports target misses", async () => {
  const plain = new Uint8Array(await fixture([200, 300]));
  const locked = new Uint8Array(4096);
  locked.set(new TextEncoder().encode("%PDF-locked"));
  const optimized = new Uint8Array(2048);
  optimized.set(new TextEncoder().encode("%PDF-optimized"));
  const calls = [];
  const fakeRead = async (bytes, options) => {
    const marker = new TextDecoder().decode(bytes.subarray(0, 20));
    if (marker.startsWith("%PDF-locked") || marker.startsWith("%PDF-optimized")) {
      const error = new Error("encrypted"); error.name = "EncryptedPDFError"; throw error;
    }
    return PDFDocument.load(bytes, options);
  };
  const isolated = vm.createContext({ self: {}, TextEncoder, Uint8Array, DataView, ArrayBuffer, importScripts() {}, PDFLib: { PDFDocument: { load: fakeRead }, PDFDict, PDFArray, PDFName, PDFSignature, degrees }, mockQpdf: async (bytes, args, encryptionSource) => {
    calls.push(Array.from(args));
    if (args.includes("--decrypt")) {
      if (!args.includes("--password=old")) throw new Error("processing");
      return plain;
    }
    if (args.includes("--copy-encryption=/encryption-source.pdf")) {
      assert.deepEqual(encryptionSource, locked);
      assert.ok(args.includes("--encryption-file-password=old"));
      return optimized;
    }
    return plain;
  } });
  const compress = vm.runInContext(source + "\nrunQpdf = mockQpdf; processPdf", isolated);
  const request = { tool: "pdf-compressor", files: [locked.buffer], password: "old" };
  const info = await compress({ ...request, inspect: true });
  assert.equal(info.passwordMatched, true);
  assert.equal(info.count, 2);
  await assert.rejects(compress({ ...request, password: "wrong" }), /unlock/);
  const result = await compress({ ...request, compression: "custom", targetBytes: 1024 });
  assert.equal(result.protectedOutput, true);
  assert.equal(result.reduced, true);
  assert.equal(result.targetMet, false);
  assert.equal(result.bytes.length, 2048);
  assert.ok(calls.some(args => args.includes("--optimize-images") && args.includes("--oi-min-width=128")));
  const open = await compress({ ...request, keepProtection: false });
  assert.equal(open.protectedOutput, false);
  assert.equal((await PDFDocument.load(open.bytes)).getPageCount(), 2);
  await assert.rejects(compress({ ...request, compression: "custom", targetBytes: 0 }), /compressionSettings/);
});

test("compressor never rewrites signed input without explicit consent", async () => {
  const doc = await PDFDocument.create();
  doc.addPage();
  doc.catalog.set(PDFName.of("Perms"), doc.context.obj({ DocMDP: doc.context.obj({ Type: "Sig", ByteRange: [0, 10, 20, 30], Contents: PDFName.of("SyntheticSignature") }) }));
  const signed = await doc.save();
  const isolated = vm.createContext({ self: {}, TextEncoder, Uint8Array, DataView, ArrayBuffer, importScripts() {}, PDFLib: { PDFDocument, PDFDict, PDFArray, PDFName, PDFSignature, degrees }, mockQpdf: async bytes => bytes });
  const compress = vm.runInContext(source + "\nrunQpdf = mockQpdf; processPdf", isolated);
  const request = { tool: "pdf-compressor", files: [signed.buffer] };
  await assert.rejects(compress(request), /signatureConsent/);
  const result = await compress({ ...request, removeSignatures: true });
  assert.equal(result.unsigned, true);
  assert.equal(result.count, 1);
  assert.equal((await PDFDocument.load(result.bytes)).catalog.has(PDFName.of("Perms")), false);
  assert.equal((await PDFDocument.load(signed)).catalog.has(PDFName.of("Perms")), true);
});

test("browser JPEG pass replaces only smaller simple RGB streams and preserves dimensions", async () => {
  class NumberValue {
    constructor(value) { this.value = value; }
    asNumber() { return this.value; }
  }
  class RawStream {
    constructor(dict, contents) { this.dict = dict; this.contents = contents; }
    getContents() { return this.contents; }
    static of(dict, contents) { return new RawStream(dict, contents); }
  }
  const n = value => new NumberValue(value);
  const makeDict = extra => new Map([
    ["Subtype", "Image"], ["Filter", "DCTDecode"], ["ColorSpace", "DeviceRGB"],
    ["Width", n(200)], ["Height", n(300)], ["BitsPerComponent", n(8)], ...extra,
  ]);
  const simple = new RawStream(makeDict([]), new Uint8Array(12000));
  const masked = new RawStream(makeDict([["SMask", "mask"]]), new Uint8Array(12000));
  const gray = new RawStream(makeDict([["ColorSpace", "DeviceGray"]]), new Uint8Array(12000));
  const assigned = [], qualities = [];
  let closed = 0;
  class Canvas {
    constructor(width, height) { assert.equal(width, 200); assert.equal(height, 300); }
    getContext() { return { drawImage() {} }; }
    async convertToBlob(options) { qualities.push(options.quality); return new Blob([new Uint8Array(2000)], { type: "image/jpeg" }); }
  }
  const fakeDoc = {
    context: {
      enumerateIndirectObjects: () => [[1, simple], [2, masked], [3, gray]],
      assign: (ref, value) => assigned.push([ref, value]),
    },
    save: async () => new Uint8Array(100),
  };
  const isolated = vm.createContext({
    self: {}, Uint8Array, Blob, OffscreenCanvas: Canvas,
    createImageBitmap: async () => ({ width: 200, height: 300, close: () => closed++ }),
    PDFLib: { PDFRawStream: RawStream, PDFName: { of: x => x }, PDFNumber: NumberValue },
  });
  const optimize = vm.runInContext(source + "\nrecompressJpegs", isolated);
  assert.equal((await optimize(fakeDoc, 0.45)).length, 100);
  assert.deepEqual(qualities, [0.45]);
  assert.equal(assigned.length, 1);
  assert.equal(assigned[0][0], 1);
  assert.equal(assigned[0][1].dict, simple.dict);
  assert.equal(assigned[0][1].contents.length, 2000);
  assert.equal(closed, 1);
});

test("custom JPEG downsampling preserves aspect ratio, changes only embedded pixel dimensions and skips mask references", async () => {
  class NumberValue {
    constructor(value) { this.value = value; }
    asNumber() { return this.value; }
    static of(value) { return new NumberValue(value); }
  }
  class Dict extends Map { clone() { return new Dict(this); } }
  class RawStream {
    constructor(dict, contents) { this.dict = dict; this.contents = contents; }
    getContents() { return this.contents; }
    static of(dict, contents) { return new RawStream(dict, contents); }
  }
  const n = NumberValue.of;
  const make = extra => new RawStream(new Dict([
    ["Subtype", "Image"], ["Filter", "DCTDecode"], ["ColorSpace", "DeviceRGB"],
    ["Width", n(1200)], ["Height", n(1800)], ["BitsPerComponent", n(8)], ...extra,
  ]), new Uint8Array(12000));
  const simple = make([]), mask = make([]), masked = make([["SMask", 2]]);
  const assigned = [], dimensions = [];
  class Canvas {
    constructor(w, h) { dimensions.push([w, h]); }
    getContext() { return { drawImage() {} }; }
    async convertToBlob() { return new Blob([new Uint8Array(2000)], { type: "image/jpeg" }); }
  }
  const doc = {
    context: { enumerateIndirectObjects: () => [[1, simple], [2, mask], [3, masked]], assign: (ref, value) => assigned.push([ref, value]) },
    save: async () => new Uint8Array(100),
  };
  const isolated = vm.createContext({
    self: {}, Uint8Array, Blob, OffscreenCanvas: Canvas,
    createImageBitmap: async () => ({ width: 1200, height: 1800, close() {} }),
    PDFLib: { PDFRawStream: RawStream, PDFName: { of: x => x }, PDFNumber: NumberValue },
  });
  const { recompressJpegs: optimize, scaledImageDimensions: scaled } = vm.runInContext(source + "\n({ recompressJpegs, scaledImageDimensions })", isolated);
  assert.equal((await optimize(doc, 0.35, 0.6)).length, 100);
  assert.deepEqual(dimensions, [[720, 1080]]);
  assert.equal(assigned.length, 1);
  assert.equal(assigned[0][0], 1);
  assert.equal(assigned[0][1].dict.get("Width").asNumber(), 720);
  assert.equal(assigned[0][1].dict.get("Height").asNumber(), 1080);
  assert.equal(simple.dict.get("Width").asNumber(), 1200);
  assert.equal(simple.dict.get("Height").asNumber(), 1800);
  assert.deepEqual(Array.from(scaled(200, 300, 0.32)), [160, 240]);
  assert.deepEqual(Array.from(scaled(128, 200, 0.32)), [128, 200]);
});

test("custom mode retries stronger settings until target is reached; lossless skips lossy attempts", async () => {
  const file = new Uint8Array(8192);
  file.set(new TextEncoder().encode("%PDF-test"));
  const make = size => { const b = new Uint8Array(size); b.set(new TextEncoder().encode("%PDF-test")); return b; };
  const attempts = [];
  const isolated = vm.createContext({
    self: {}, Uint8Array, TextEncoder, importScripts() {},
    PDFLib: {
      PDFDocument: { load: async () => ({ getPageCount: () => 1, context: { enumerateIndirectObjects: () => [] } }) },
      PDFDict, PDFArray, PDFName,
    },
    mockQpdf: async bytes => bytes,
    mockRecompress: async (_doc, quality, scale) => {
      attempts.push([quality, scale]);
      return make(scale === 1 ? 5000 : scale === 0.8 ? 3000 : 900);
    },
  });
  const compress = vm.runInContext(source + "\nrunQpdf = mockQpdf; recompressJpegs = mockRecompress; processPdf", isolated);
  const input = { tool: "pdf-compressor", files: [file.buffer] };
  const result = await compress({ ...input, compression: "custom", targetBytes: 1024 });
  assert.deepEqual(attempts, [[0.65, 1], [0.45, 0.8], [0.35, 0.6]]);
  assert.equal(result.bytes.length, 900);
  assert.equal(result.targetMet, true);
  attempts.length = 0;
  await compress({ ...input, compression: "lossless" });
  assert.equal(attempts.length, 0);
});
