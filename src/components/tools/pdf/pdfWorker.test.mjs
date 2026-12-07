/* File Location: shivanyams/src/components/tools/pdf/pdfWorker.test.mjs
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: f33701cd225136dc4c058b2e50e7f6a8b8798653
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Node VM tests exercise the actual classic worker helper code without starting browser WASM; integration cases use installed pdf-lib, with isolated worker scope. Password-change, compressor, JPEG stream guards and signed-copy consent tests use mocks where needed; Page-tool inspection, independent credentials, protected outputs and unsigned consent regression cases added; rotation preview selection, original preservation and signature consent cases added; mixed-document selection, PNG, ZIP, resize and separate/combined protection cases added; Host/VM array arguments adapted at the pdf-lib test boundary; predictor reuses initialized context. Browser WASM integration pending. UI/CSS: 0.
 */
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument, PDFDict, PDFArray, PDFName, PDFSignature, degrees } from "pdf-lib";

// pdf-lib uses realm-sensitive instanceof checks for array arguments.
// Adapt only the test boundary; production workers load pdf-lib in their own realm.
function adaptDocument(doc) {
  const copyPages = doc.copyPages.bind(doc);
  const addPage = doc.addPage.bind(doc);
  doc.copyPages = (sourceDoc, indices) => copyPages(sourceDoc, Array.from(indices));
  doc.addPage = page => addPage(Array.isArray(page) ? Array.from(page) : page);
  return doc;
}
const workerPDFDocument = {
  create: async (...args) => adaptDocument(await PDFDocument.create(...args)),
  load: async (...args) => adaptDocument(await PDFDocument.load(...args)),
};

const source = await readFile(new URL("../../../../public/pdf-engine/worker.js", import.meta.url), "utf8");
const context = vm.createContext({ self: {}, TextEncoder, Uint8Array, DataView, ArrayBuffer, importScripts() {}, PDFLib: { PDFDocument: workerPDFDocument, PDFDict, PDFArray, PDFName, PDFSignature, degrees } });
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
  await assert.rejects(processPdf({ tool: "pdf-remove-pages", files: [await fixture([200])], pages: "1" }), /pages/);
  await assert.rejects(processPdf({ tool: "pdf-remove-pages", files: [first], pages: "1-3" }), /pages/);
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
  const isolated = vm.createContext({ self: {}, TextEncoder, Uint8Array, DataView, ArrayBuffer, importScripts() {}, PDFLib: { PDFDocument: workerPDFDocument, PDFDict, PDFArray, PDFName, PDFSignature, degrees }, mockQpdf: async bytes => bytes });
  const compress = vm.runInContext(source + "\nrunQpdf = mockQpdf; processPdf", isolated);
  const request = { tool: "pdf-compressor", files: [signed.buffer] };
  await assert.rejects(compress(request), /signatureConsent/);
  const result = await compress({ ...request, removeSignatures: true });
  assert.equal(result.unsigned, true);
  assert.equal(result.count, 1);
  assert.equal((await PDFDocument.load(result.bytes)).catalog.has(PDFName.of("Perms")), false);
  assert.equal((await PDFDocument.load(signed)).catalog.has(PDFName.of("Perms")), true);
});

test("browser JPEG pass preserves dimensions and skips unsupported color spaces and masks", async () => {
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
  const cmyk = new RawStream(makeDict([["ColorSpace", "DeviceCMYK"]]), new Uint8Array(12000));
  const assigned = [], qualities = [];
  let closed = 0;
  class Canvas {
    constructor(width, height) { assert.equal(width, 200); assert.equal(height, 300); }
    getContext() { return { drawImage() {} }; }
    async convertToBlob(options) { qualities.push(options.quality); return new Blob([new Uint8Array(2000)], { type: "image/jpeg" }); }
  }
  const fakeDoc = {
    context: {
      enumerateIndirectObjects: () => [[1, simple], [2, masked], [3, cmyk]],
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

test("image predictor decoding handles raw, TIFF and PNG rows and rejects malformed data", () => {
  const decode = vm.runInContext("undoImagePredictor", context);
  const bytes = values => new Uint8Array(values);
  const list = value => value === null ? null : Array.from(value);
  assert.deepEqual(list(decode(bytes([10, 20, 30, 40]), 2, 2, 1, 1)), [10, 20, 30, 40]);
  assert.deepEqual(list(decode(bytes([10, 10, 30, 10]), 2, 2, 1, 2)), [10, 20, 30, 40]);
  assert.deepEqual(list(decode(bytes([1, 10, 10, 2, 20, 20]), 2, 2, 1, 15)), [10, 20, 30, 40]);
  assert.deepEqual(list(decode(bytes([0, 10, 20, 4, 20, 10]), 2, 2, 1, 15)), [10, 20, 30, 40]);
  assert.equal(decode(bytes([5, 10, 20]), 2, 1, 1, 15), null);
  assert.equal(decode(bytes([0, 10]), 2, 1, 1, 15), null);
});

test("grayscale JPEG and Flate images become smaller RGB JPEGs while retaining image dimensions", async () => {
  class Num { constructor(v) { this.v = v; } asNumber() { return this.v; } static of(v) { return new Num(v); } }
  class Dict extends Map { clone() { return new Dict(this); } }
  class Raw {
    constructor(dict, contents) { this.dict = dict; this.contents = contents; }
    getContents() { return this.contents; }
    static of(dict, contents) { return new Raw(dict, contents); }
  }
  const make = filter => new Raw(new Dict([
    ["Subtype", "Image"], ["Filter", filter], ["ColorSpace", "DeviceGray"],
    ["Width", Num.of(128)], ["Height", Num.of(128)], ["BitsPerComponent", Num.of(8)],
  ]), new Uint8Array(12000));
  const jpeg = make("DCTDecode"), flate = make("FlateDecode"), assigned = [];
  class Canvas {
    getContext() { return { drawImage() {} }; }
    async convertToBlob() { return new Blob([new Uint8Array(2000)], { type: "image/jpeg" }); }
  }
  class Pixels { constructor(data, width, height) { this.data = data; this.width = width; this.height = height; } }
  const doc = {
    context: { enumerateIndirectObjects: () => [[1, jpeg], [2, flate]], assign: (ref, value) => assigned.push([ref, value]) },
    save: async () => new Uint8Array(100),
  };
  const isolated = vm.createContext({
    self: {}, Uint8Array, Uint8ClampedArray, Blob, OffscreenCanvas: Canvas, ImageData: Pixels,
    createImageBitmap: async value => {
      if (value instanceof Pixels) assert.deepEqual(Array.from(value.data.slice(0, 4)), [42, 42, 42, 255]);
      return { width: 128, height: 128, close() {} };
    },
    PDFLib: { PDFRawStream: Raw, PDFName: { of: x => x }, PDFNumber: Num },
    mockInflate: async () => new Uint8Array(128 * 128).fill(42),
  });
  const optimize = vm.runInContext(source + "\ninflateImageSamples = mockInflate; recompressJpegs", isolated);
  assert.equal((await optimize(doc, 0.45)).length, 100);
  assert.equal(assigned.length, 2);
  for (const [, stream] of assigned) {
    assert.equal(stream.dict.get("ColorSpace"), "DeviceRGB");
    assert.equal(stream.dict.get("Filter"), "DCTDecode");
    assert.equal(stream.dict.get("Width").asNumber(), 128);
    assert.equal(stream.dict.get("Height").asNumber(), 128);
    assert.equal(stream.contents.length, 2000);
  }
  assert.equal(flate.dict.get("Filter"), "FlateDecode");
  assert.equal(jpeg.dict.get("ColorSpace"), "DeviceGray");
});


test("page tools inspect individual encrypted files, verify credentials and preserve protection", async () => {
  const originalA = new TextEncoder().encode("%PDF-locked-a");
  const originalB = new TextEncoder().encode("%PDF-locked-b");
  const plainA = new Uint8Array(await fixture([200, 300]));
  const plainB = new Uint8Array(await fixture([400]));
  const encryptedResults = new Map();
  let sequence = 0;
  const fakeRead = async (bytes, options) => {
    const marker = new TextDecoder().decode(bytes);
    if (marker.startsWith("%PDF-locked-") || encryptedResults.has(marker)) {
      const error = new Error("encrypted"); error.name = "EncryptedPDFError"; throw error;
    }
    return PDFDocument.load(bytes, options);
  };
  const isolated = vm.createContext({
    self: {}, TextEncoder, Uint8Array, DataView, ArrayBuffer, importScripts() {},
    PDFLib: { PDFDocument: { load: fakeRead, create: workerPDFDocument.create }, PDFDict, PDFArray, PDFName, PDFSignature, degrees },
    mockQpdf: async (bytes, args, original) => {
      const marker = new TextDecoder().decode(bytes);
      if (args.includes("--decrypt")) {
        if (marker === "%PDF-locked-a" && args.includes("--password=first")) return plainA;
        if (marker === "%PDF-locked-b" && args.includes("--password=second")) return plainB;
        const entry = encryptedResults.get(marker);
        if (entry && args.includes("--password=first")) return entry;
        throw new Error("processing");
      }
      assert.ok(args.includes("--copy-encryption=/encryption-source.pdf"));
      assert.ok(args.includes("--encryption-file-password=first"));
      assert.deepEqual(original, originalA);
      const key = "%PDF-encrypted-result-" + (++sequence);
      encryptedResults.set(key, bytes);
      return new TextEncoder().encode(key);
    },
  });
  const run = vm.runInContext(source + "\nrunQpdf = mockQpdf; processPdf", isolated);
  const inputs = [originalA.buffer, originalB.buffer];
  const inspected = await run({ tool: "pdf-merge", files: inputs, passwords: ["first", "wrong"], inspect: true });
  assert.equal(inspected.items[0].count, 2);
  assert.equal(inspected.items[0].passwordMatched, true);
  assert.equal(inspected.items[1].passwordMatched, false);
  const second = await run({ tool: "pdf-merge", files: [originalB.buffer], passwords: ["second"], inspect: true });
  assert.equal(second.items[0].count, 1);
  await assert.rejects(run({ tool: "pdf-merge", files: inputs, passwords: ["first", "wrong"], allowUnprotectedMerge: true }), /unlock/);
  await assert.rejects(run({ tool: "pdf-merge", files: inputs, passwords: ["first", "second"] }), /mergeProtectionConsent/);
  const merged = await run({ tool: "pdf-merge", files: inputs, passwords: ["first", "second"], allowUnprotectedMerge: true });
  assert.deepEqual(await widths(merged), [200, 300, 400]);
  assert.equal(merged.protectedOutput, false);
  for (const [tool, pages, expected] of [["pdf-resizer", "", 2], ["pdf-rotate", "", 2], ["pdf-remove-pages", "2", 1], ["pdf-organizer", "2,1", 2], ["pdf-split", "1", 1]]) {
    const result = await run({ tool, files: [originalA.buffer], passwords: ["first"], pages });
    assert.equal(result.count, expected);
    assert.equal(result.protectedOutput, true);
  }
  const split = await run({ tool: "pdf-split", files: [originalA.buffer], passwords: ["first"] });
  assert.equal(split.extension, "zip");
  assert.equal(split.parts, 2);
  assert.equal(split.protectedOutput, true);
  const clear = await run({ tool: "pdf-rotate", files: [originalA.buffer], passwords: ["first"], keepProtection: false });
  assert.equal(clear.protectedOutput, false);
  assert.equal((await PDFDocument.load(clear.bytes)).getPageCount(), 2);
});

test("page editing requires explicit signature consent and leaves original untouched", async () => {
  const doc = await PDFDocument.create();
  doc.addPage();
  doc.catalog.set(PDFName.of("Perms"), doc.context.obj({ DocMDP: doc.context.obj({ Type: "Sig", ByteRange: [0, 10, 20, 30], Contents: PDFName.of("SyntheticSignature") }) }));
  const signed = await doc.save();
  const input = { tool: "pdf-rotate", files: [signed.buffer] };
  await assert.rejects(processPdf(input), /signatureConsent/);
  const result = await processPdf({ ...input, removeSignatures: true });
  assert.equal(result.unsigned, true);
  assert.equal((await PDFDocument.load(result.bytes)).catalog.has(PDFName.of("Perms")), false);
  assert.equal((await PDFDocument.load(signed)).catalog.has(PDFName.of("Perms")), true);
});


test("all nine PDF tools verify the exact filename stem and reject a wrong password", async () => {
  const workspace = await readFile(new URL("./PdfWorkspace.tsx", import.meta.url), "utf8");
  const helper = workspace.match(/function filenamePassword\(name: string\): string \{[\s\S]*?\n\}/)?.[0];
  assert.ok(helper);
  const stem = vm.runInContext(helper.replace("name: string", "name").replace("): string", ")") + "\nfilenamePassword", context);
  for (const [filename, expected] of [["Example1995.pdf", "Example1995"], ["Example.PDF", "Example"], ["Test.name.pdf", "Test.name"], ["a.pdf.pdf", "a.pdf"], ["My File.PdF", "My File"]]) assert.equal(stem(filename), expected);
  const plain = new Uint8Array(await fixture([200]));
  const locked = new TextEncoder().encode("%PDF-locked");
  const isolated = vm.createContext({
    self: {}, TextEncoder, Uint8Array, DataView, ArrayBuffer, importScripts() {},
    PDFLib: { PDFDocument: { load: async (bytes, options) => {
      if (new TextDecoder().decode(bytes) === "%PDF-locked") {
        const error = new Error("encrypted"); error.name = "EncryptedPDFError"; throw error;
      }
      return PDFDocument.load(bytes, options);
    } }, PDFDict, PDFArray, PDFName, PDFSignature, degrees },
    mockQpdf: async (_bytes, args) => {
      if (!args.includes("--password=Example1995")) throw new Error("processing");
      return plain;
    },
  });
  const run = vm.runInContext(source + "\nrunQpdf = mockQpdf; processPdf", isolated);
  for (const tool of ["pdf-unlock", "pdf-protect", "pdf-compressor", "pdf-resizer", "pdf-merge", "pdf-split", "pdf-rotate", "pdf-remove-pages", "pdf-organizer"]) {
    for (const [candidate, expected] of [[stem("Example1995.pdf"), true], ["wrong", false]]) {
      const reply = await run({ tool, inspect: true, files: [locked.buffer], password: candidate, passwords: [candidate] });
      const info = reply.items?.[0] ?? reply;
      assert.equal(info.encrypted, true, tool);
      assert.equal(info.passwordMatched, expected, tool);
      assert.equal(info.count, expected ? 1 : null, tool);
    }
  }
});

test("rotation preview contains only the first selected page and does not change the final output", async () => {
  const file = await fixture([200, 300, 400]);
  const input = { tool: "pdf-rotate", files: [file], pages: "3,1", rotation: 270 };
  const preview = await processPdf({ ...input, rotationPreview: true });
  assert.equal(preview.count, 1);
  assert.equal(preview.previewPage, 3);
  assert.equal(preview.protectedOutput, false);
  const page = (await PDFDocument.load(preview.bytes)).getPage(0);
  assert.equal(page.getWidth(), 400);
  assert.equal(page.getRotation().angle, 270);
  const result = await processPdf(input);
  assert.equal(result.count, 3);
  assert.equal(result.previewPage, undefined);
  assert.deepEqual((await PDFDocument.load(result.bytes)).getPages().map(page => page.getRotation().angle), [270, 0, 270]);
  assert.deepEqual((await PDFDocument.load(file)).getPages().map(page => page.getRotation().angle), [0, 0, 0]);
  await assert.rejects(processPdf({ ...input, pages: "4", rotationPreview: true }), /pages/);
  await assert.rejects(processPdf({ ...input, tool: "pdf-split", rotationPreview: true }), /processing/);
});

test("rotation preview requires unsigned-copy consent for digitally signed input", async () => {
  const doc = await PDFDocument.create();
  doc.addPage();
  doc.catalog.set(PDFName.of("Perms"), doc.context.obj({ DocMDP: doc.context.obj({ Type: "Sig", ByteRange: [0, 10, 20, 30], Contents: PDFName.of("SyntheticSignature") }) }));
  const signed = (await doc.save()).buffer;
  const input = { tool: "pdf-rotate", files: [signed], rotationPreview: true };
  await assert.rejects(processPdf(input), /signatureConsent/);
  const preview = await processPdf({ ...input, removeSignatures: true });
  assert.equal(preview.unsigned, true);
  assert.equal(preview.previewPage, 1);
  assert.equal((await PDFDocument.load(preview.bytes)).catalog.has(PDFName.of("Perms")), false);
  assert.equal((await PDFDocument.load(signed)).catalog.has(PDFName.of("Perms")), true);
});

test("document generator combines selected PDF pages and PNG images in source order", async () => {
  const first = await fixture([200, 300, 400]);
  const png = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jCuoAAAAASUVORK5CYII=", "base64"));
  const sources = [{ kind: "pdf", pages: "3,1", rotation: 90, paper: "original" }, { kind: "png", paper: "original" }];
  const input = { tool: "document-generator", files: [first, png.buffer], sources };
  const inspected = await processPdf({ ...input, inspect: true });
  assert.deepEqual(same(inspected.items.map(item => item.count)), [3, 1]);
  const result = await processPdf({ ...input, outputMode: "combined", combined: { protection: "none" } });
  assert.equal(result.extension, "pdf");
  assert.equal(result.count, 3);
  assert.equal(result.documents.length, 1);
  const doc = await PDFDocument.load(result.bytes);
  assert.deepEqual(doc.getPages().map(page => page.getWidth()), [400, 200, 1]);
  assert.deepEqual(doc.getPages().map(page => page.getRotation().angle), [90, 90, 0]);
  assert.deepEqual((await PDFDocument.load(first)).getPages().map(page => page.getRotation().angle), [0,0,0]);
  await assert.rejects(processPdf({ ...input, sources: [{...sources[0],pages:"1,1"},sources[1]], outputMode:"combined", combined:{protection:"none"} }), /pages/);
});

test("document generator creates individual PDF entries and ZIP with measured sizes", async () => {
  const file = await fixture([200,300,400]);
  const input = {tool:"document-generator",files:[file],sources:[{kind:"pdf",pages:"3,1",paper:"original",split:true}],outputMode:"separate"};
  const result = await processPdf(input);
  assert.equal(result.extension,"zip");
  assert.equal(result.parts,2);
  assert.equal(result.count,2);
  assert.equal(result.documents[0].size,result.documents[0].buffer.byteLength);
  assert.equal((await PDFDocument.load(result.documents[0].buffer)).getPage(0).getWidth(),400);
  assert.equal((await PDFDocument.load(result.documents[1].buffer)).getPage(0).getWidth(),200);
  const one = await processPdf({...input,sources:[{kind:"pdf",pages:"2",paper:"A4"}]});
  assert.equal(one.extension,"pdf");
  assert.ok(Math.abs((await PDFDocument.load(one.bytes)).getPage(0).getWidth()-210*72/25.4)<0.01);
});

test("document generator verifies source credentials and protects each output independently", async () => {
  const plainA = new Uint8Array(await fixture([200,300])), plainB = new Uint8Array(await fixture([400]));
  const encode = value => new TextEncoder().encode(value);
  const originalA = encode("%PDF-locked-a"), originalB = encode("%PDF-locked-b");
  const locked = new Map([["%PDF-locked-a",{password:"first",bytes:plainA}],["%PDF-locked-b",{password:"second",bytes:plainB}]]);
  let sequence = 0;
  const marker = bytes => new TextDecoder().decode(bytes);
  const fakeRead = async (bytes, options) => {
    if (locked.has(marker(bytes))) { const error = new Error("encrypted"); error.name="EncryptedPDFError"; throw error; }
    return PDFDocument.load(bytes,options);
  };
  const isolated = vm.createContext({self:{},TextEncoder,Uint8Array,DataView,ArrayBuffer,importScripts(){},
    PDFLib:{PDFDocument:{load:fakeRead,create:workerPDFDocument.create},PDFDict,PDFArray,PDFName,PDFSignature,degrees},
    mockQpdf:async(bytes,args,original)=>{
      if(args.includes("--decrypt")) { const entry=locked.get(marker(bytes)); if(!entry||!args.includes("--password="+entry.password))throw Error("processing");return entry.bytes; }
      let password;
      if(args.includes("--copy-encryption=/encryption-source.pdf")) {password=locked.get(marker(original)).password;assert.ok(args.includes("--encryption-file-password="+password));}
      else if(args.includes("--encrypt"))password=args.find(arg=>arg.startsWith("--user-password=")).slice("--user-password=".length);
      else return bytes;
      const key="%PDF-generated-"+(++sequence);locked.set(key,{password,bytes});return encode(key);
    }
  });
  const run=vm.runInContext(source+"\nrunQpdf=mockQpdf;processPdf",isolated);
  const sources=[{kind:"pdf",password:"first",paper:"original",protection:"keep",pages:"2"},{kind:"pdf",password:"second",paper:"original",protection:"new",newPassword:"third",confirmation:"third"}];
  const input={tool:"document-generator",files:[originalA.buffer,originalB.buffer],sources};
  const inspected=await run({...input,inspect:true});
  assert.equal(inspected.items[0].passwordMatched,true);
  assert.equal(inspected.items[1].passwordMatched,true);
  const separate=await run({...input,outputMode:"separate"});
  assert.equal(separate.extension,"zip");
  assert.ok(separate.documents.every(item=>item.protectedOutput));
  assert.equal(locked.get(marker(separate.documents[0].buffer)).password,"first");
  assert.equal(locked.get(marker(separate.documents[1].buffer)).password,"third");
  await assert.rejects(run({...input,outputMode:"combined",combined:{protection:"none"}}),/mergeProtectionConsent/);
  const combined=await run({...input,outputMode:"combined",combined:{protection:"new",newPassword:"combined",confirmation:"combined"}});
  assert.equal(combined.protectedOutput,true);
  assert.equal(locked.get(marker(combined.bytes)).password,"combined");
  await assert.rejects(run({...input,sources:[{...sources[0],password:"wrong"},sources[1]],outputMode:"separate"}),/unlock/);
});

test("document checklist filters four public categories and translated titles without confusing identical titles", async () => {
  const workspace = await readFile(new URL("../generators/documents/DocumentGenerator.tsx", import.meta.url), "utf8");
  const code = workspace.slice(workspace.indexOf("const checklistCategories ="), workspace.indexOf("function PasswordField("))
    .replace(" as const", "").replace("type: string", "type")
    .replace("items: Item[], category: string, query: string", "items, category, query")
    .replace("value: string", "value").replace("new Set<string>()", "new Set()");
  const filter = vm.runInContext(code + "\nfilterChecklistPosts", context);
  const items = [
    {id:"1",type:"job",title:"Government Recruitment",title_mr:"सरकारी भरती"},
    {id:"2",type:"examination",title:"Exam notification",title_hi:"परीक्षा सूचना"},
    {id:"3",type:"guide",title:"Government Recruitment"},
    {id:"4",type:"scheme",title:"PM Kisan"},
    {id:"5",type:"result",title:"Government Recruitment"},
    {id:"6",type:"admit",title:"Exam notification"},
    {id:"7",type:"exam",title:"Exam schedule"},
    {id:"1",type:"job",title:"Government Recruitment"},
  ];
  for (const [category, query, expected] of [
    ["all","",["1","2","3","4","7"]], ["job","",["1"]], ["examination","",["2","7"]],
    ["scheme","PM KISAN",["4"]], ["all","सरकारी",["1"]], ["all","परीक्षा",["2"]],
    ["all"," recruitment GOVERNMENT ",["1","3"]], ["guide","missing",[]],
    ["job","exam",[]], ["all","Ｇｏｖｅｒｎｍｅｎｔ",["1","3"]],
  ]) assert.deepEqual(same(filter(items, category, query).map(item=>item.id)), expected);
});
