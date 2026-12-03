/* File Location: shivanyams/public/pdf-engine/worker.js
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 94391d7415bd30b7218efa751e18aab78d614be3
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Dedicated local PDF worker. PDF-LIB handles page operations; QPDF WASM handles AES-256 passwords and lossless stream optimization. No file persistence or network calls except same-origin engine assets. One request per worker; password changes decrypt then re-encrypt PDFs; signed inputs require explicit consent and verified unsigned copies before protection. UI/CSS: 0; Compressor: original encryption copied, signature removal requires consent, lossless, QPDF image optimization and bounded RGB/gray JPEG and Flate recompression and strong-mode image downsampling; target is best effort. Page tools inspect each file, verify passwords and signature consent, preserve single-file encryption (including split parts) by default, and require explicit unprotected merge consent. Rotate preview generates only the first selected page after credential and signature-consent checks; local unencrypted preview is separate from the final protected output. Mixed document generator accepts PDF/JPEG/PNG, bounded selection/rotation/resizing/splitting, compression, per-output encryption and ZIP entries. WASM integration verification pending. Worker response omits bytes from a shallow metadata copy without an unused destructuring binding; transfer behavior unchanged.
 */
/* global PDFLib, Module, importScripts, self */
const MAX_PAGES = 100;
const MAX_OUTPUT = 40 * 1024 * 1024;
const MAX_FILE = 2 * 1024 * 1024;
const MAX_FILES = 10;
const fail = key => { throw new Error(key); };

function pageList(text, count, allowBlank = false) {
  if (!text.trim()) {
    if (allowBlank) return Array.from({ length: count }, (_, i) => i);
    fail("pages");
  }
  const result = [], seen = new Set();
  for (const part of text.split(",")) {
    const match = /^(\d+)\s*(?:-\s*(\d+))?$/.exec(part.trim());
    if (!match) fail("pages");
    const first = Number(match[1]), last = Number(match[2] || match[1]);
    if (first < 1 || last < first || last > count) fail("pages");
    for (let n = first; n <= last; n++) {
      if (seen.has(n)) fail("pages");
      seen.add(n); result.push(n - 1);
    }
  }
  return result;
}

function ensurePdf(bytes, limit = MAX_FILE) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 8 || bytes.length > limit) fail("file");
  if (String.fromCharCode(...bytes.subarray(0, 5)) !== "%PDF-") fail("file");
}

function ensureOutput(bytes) {
  if (!bytes?.length || bytes.length > MAX_OUTPUT) fail("output");
  return bytes;
}

function zipStored(entries) {
  // ZIP32 store method: byte lengths and CRC32, no external dependency.
  const encoder = new TextEncoder();
  const parts = [], central = [];
  let offset = 0, directorySize = 0;
  const crc = bytes => {
    let n = 0xffffffff;
    for (const byte of bytes) {
      n ^= byte;
      for (let i = 0; i < 8; i++) n = (n >>> 1) ^ (-(n & 1) & 0xedb88320);
    }
    return (n ^ 0xffffffff) >>> 0;
  };
  for (const [name, bytes] of entries) {
    const filename = encoder.encode(name), checksum = crc(bytes);
    const local = new Uint8Array(30 + filename.length), a = new DataView(local.buffer);
    a.setUint32(0, 0x04034b50, true); a.setUint16(4, 20, true);
    a.setUint16(12, 33, true); a.setUint32(14, checksum, true);
    a.setUint32(18, bytes.length, true); a.setUint32(22, bytes.length, true);
    a.setUint16(26, filename.length, true); local.set(filename, 30);
    const record = new Uint8Array(46 + filename.length), b = new DataView(record.buffer);
    b.setUint32(0, 0x02014b50, true); b.setUint16(4, 20, true); b.setUint16(6, 20, true);
    b.setUint16(14, 33, true); b.setUint32(16, checksum, true);
    b.setUint32(20, bytes.length, true); b.setUint32(24, bytes.length, true);
    b.setUint16(28, filename.length, true); b.setUint32(42, offset, true); record.set(filename, 46);
    parts.push(local, bytes); central.push(record);
    offset += local.length + bytes.length; directorySize += record.length;
    if (offset + directorySize + 22 > MAX_OUTPUT) fail("output");
  }
  const end = new Uint8Array(22), v = new DataView(end.buffer);
  v.setUint32(0, 0x06054b50, true); v.setUint16(8, entries.length, true);
  v.setUint16(10, entries.length, true); v.setUint32(12, directorySize, true);
  v.setUint32(16, offset, true);
  const result = new Uint8Array(offset + directorySize + 22);
  let cursor = 0;
  for (const bytes of [...parts, ...central, end]) { result.set(bytes, cursor); cursor += bytes.length; }
  return result;
}

let qpdfFactory;
async function runQpdf(bytes, args, encryptionSource) {
  // Prevent engine diagnostics containing filenames/password arguments from being logged.
  console.log = console.info = console.warn = console.error = () => {};
  if (!qpdfFactory) {
    try {
      importScripts("/pdf-engine/vendor/qpdf.js");
      qpdfFactory = self.Module || (typeof Module === "function" ? Module : undefined);
    } catch {
      // Some Emscripten releases publish an ES module rather than classic JS.
      qpdfFactory = (await import("/pdf-engine/vendor/qpdf.js")).default;
    }
  }
  if (typeof qpdfFactory !== "function") fail("engine");
  const qpdf = await qpdfFactory({ locateFile: () => "/pdf-engine/vendor/qpdf.wasm", noInitialRun: true });
  const input = "/source.pdf", output = "/result.pdf";
  const encryptionFile = "/encryption-source.pdf";
  try {
    qpdf.FS.writeFile(input, bytes);
    if (encryptionSource) qpdf.FS.writeFile(encryptionFile, encryptionSource);
    let code;
    try { code = qpdf.callMain([input, ...args, output]); }
    catch (error) {
      if (typeof error?.status !== "number") fail("processing");
      code = error.status;
    }
    if (code !== undefined && code !== 0 && code !== 3) fail("processing");
    return ensureOutput(new Uint8Array(qpdf.FS.readFile(output)));
  } finally {
    for (const file of [input, output, encryptionFile]) {
      try { qpdf.FS.unlink(file); } catch {}
    }
  }
}

function signatureDictionaries(doc) {
  const { PDFDict, PDFArray, PDFName } = PDFLib;
  const seen = new Set(), signatures = [];
  const visit = value => {
    if (seen.has(value)) return;
    if (value instanceof PDFDict) {
      seen.add(value);
      if (value.has(PDFName.of("ByteRange")) && value.has(PDFName.of("Contents"))) signatures.push(value);
      for (const [, child] of value.entries()) visit(child);
    } else if (value instanceof PDFArray) {
      seen.add(value);
      for (const child of value.asArray()) visit(child);
    }
  };
  for (const [, value] of doc.context.enumerateIndirectObjects()) visit(value);
  return signatures;
}
function hasDigitalSignatures(doc) { return signatureDictionaries(doc).length > 0; }
function validPassword(password) {
  return typeof password === "string" && !password.includes("\0") && new TextEncoder().encode(password).length <= 127;
}
async function unsignedCopy(doc) {
  const { PDFName, PDFDict, PDFSignature } = PDFLib;
  const acro = doc.catalog.lookupMaybe(PDFName.of("AcroForm"), PDFDict);
  if (acro?.has(PDFName.of("XFA"))) fail("signatureUnsupported");
  if (acro) {
    const form = doc.getForm();
    for (const field of form.getFields()) if (field instanceof PDFSignature) form.removeField(field);
    acro.delete(PDFName.of("SigFlags"));
  }
  doc.catalog.delete(PDFName.of("Perms"));
  // Only on an explicitly requested unsigned copy, never on the source.
  for (const value of signatureDictionaries(doc)) {
    value.delete(PDFName.of("ByteRange"));
    value.delete(PDFName.of("Contents"));
  }
  return ensureOutput(await doc.save({ useObjectStreams: true, addDefaultPage: false, updateFieldAppearances: false }));
}
// Re-encode simple RGB/gray JPEG and Flate streams. Strong modes may downsample eligible images
// without changing the PDF's page geometry, vector text, or image placement.
function scaledImageDimensions(width, height, scale) {
  const ratio = Math.min(1, Math.max(scale, Math.min(1, 160 / Math.min(width, height))));
  return [Math.max(1, Math.round(width * ratio)), Math.max(1, Math.round(height * ratio))];
}
// Decode bounded 8-bit RGB/gray Flate samples, including PNG/TIFF predictors.
function undoImagePredictor(data, width, height, channels, predictor) {
  const row = width * channels, length = row * height;
  if (predictor === 1) return data.length === length ? data : null;
  if (predictor === 2) {
    if (data.length !== length) return null;
    for (let y = 0; y < height; y++) for (let x = channels; x < row; x++) {
      const i = y * row + x; data[i] = (data[i] + data[i - channels]) & 255;
    }
    return data;
  }
  if (predictor < 10 || predictor > 15 || data.length !== (row + 1) * height) return null;
  const output = new Uint8Array(length);
  for (let y = 0; y < height; y++) {
    const filter = data[y * (row + 1)];
    if (filter > 4) return null;
    for (let x = 0; x < row; x++) {
      const i = y * row + x, a = x >= channels ? output[i - channels] : 0, b = y ? output[i - row] : 0, c = y && x >= channels ? output[i - row - channels] : 0;
      let add = 0;
      if (filter === 1) add = a;
      if (filter === 2) add = b;
      if (filter === 3) add = (a + b) >> 1;
      if (filter === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      output[i] = (data[y * (row + 1) + x + 1] + add) & 255;
    }
  }
  return output;
}
async function inflateImageSamples(bytes, limit) {
  if (typeof DecompressionStream !== "function") return null;
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate")).getReader();
  const output = new Uint8Array(limit);
  let offset = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return output.subarray(0, offset);
      if (offset + value.length > limit) return null;
      output.set(value, offset); offset += value.length;
    }
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}
async function recompressJpegs(doc, quality, scale = 1) {
  if (typeof OffscreenCanvas !== "function" || typeof createImageBitmap !== "function") return null;
  const { PDFRawStream, PDFName, PDFNumber } = PDFLib;
  if (!PDFRawStream || !PDFNumber) return null;
  const name = PDFName.of;
  let changed = false, pixels = 0;
  const objects = doc.context.enumerateIndirectObjects();
  // Never resize an image that is referenced as a transparency/stencil mask.
  const masks = new Set();
  for (const [, object] of objects) {
    if (!(object instanceof PDFRawStream)) continue;
    for (const key of ["Mask", "SMask"]) {
      const value = object.dict.get(name(key));
      if (value) masks.add(String(value));
    }
  }
  for (const [ref, stream] of objects) {
    if (!(stream instanceof PDFRawStream) || masks.has(String(ref))) continue;
    const dict = stream.dict, get = key => typeof dict.lookup === "function" ? dict.lookup(name(key)) : dict.get(name(key));
    let filter = get("Filter"), params = get("DecodeParms");
    if (PDFLib.PDFArray && filter instanceof PDFLib.PDFArray && filter.size() === 1) {
      filter = filter.lookup(0);
      if (params instanceof PDFLib.PDFArray && params.size() === 1) params = params.lookup(0);
    }
    const jpeg = filter === name("DCTDecode"), flate = filter === name("FlateDecode");
    const color = get("ColorSpace"), gray = color === name("DeviceGray"), rgb = color === name("DeviceRGB");
    if (get("Subtype") !== name("Image") || (!jpeg && !flate) || (!rgb && !gray)) continue;
    if (["Decode", "Mask", "SMask", "ImageMask", "SMaskInData", "Alternates"].some(key => dict.has(name(key)))) continue;
    if (jpeg && dict.has(name("DecodeParms"))) continue;
    const w = get("Width"), h = get("Height"), bpc = get("BitsPerComponent");
    if (!(w instanceof PDFNumber) || !(h instanceof PDFNumber) || !(bpc instanceof PDFNumber) || bpc.asNumber() !== 8) continue;
    const width = w.asNumber(), height = h.asNumber(), area = width * height;
    const original = stream.getContents();
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 128 || height < 128 || area > 12_000_000 || pixels + area > 60_000_000 || original.length < 8192) continue;
    pixels += area;
    let bitmap;
    try {
      if (jpeg) {
        bitmap = await createImageBitmap(new Blob([original], { type: "image/jpeg" }), { imageOrientation: "none" });
      } else {
        const channels = gray ? 1 : 3;
        if (params && !(params instanceof PDFLib.PDFDict)) continue;
        const param = (key, fallback) => {
          const value = params?.lookup(name(key));
          return value instanceof PDFNumber ? value.asNumber() : fallback;
        };
        const predictor = param("Predictor", 1);
        if (predictor !== 1 && (param("Colors", 1) !== channels || param("Columns", 1) !== width || param("BitsPerComponent", 8) !== 8)) continue;
        const raw = await inflateImageSamples(original, (width * channels + 1) * height);
        if (!raw) continue;
        const samples = undoImagePredictor(raw, width, height, channels, predictor);
        if (!samples) continue;
        const rgba = new Uint8ClampedArray(area * 4);
        for (let i = 0; i < area; i++) {
          rgba[i * 4] = samples[i * channels];
          rgba[i * 4 + 1] = samples[i * channels + (gray ? 0 : 1)];
          rgba[i * 4 + 2] = samples[i * channels + (gray ? 0 : 2)];
          rgba[i * 4 + 3] = 255;
        }
        bitmap = await createImageBitmap(new ImageData(rgba, width, height));
      }
      if (bitmap.width !== width || bitmap.height !== height) continue;
      const [outWidth, outHeight] = scaledImageDimensions(width, height, scale);
      const canvas = new OffscreenCanvas(outWidth, outHeight);
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) continue;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bitmap, 0, 0, outWidth, outHeight);
      const blob = await canvas.convertToBlob({ type: "image/jpeg", quality });
      if (blob.type !== "image/jpeg" || !blob.size || blob.size >= original.length) continue;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let outputDict = dict;
      if (outWidth !== width || outHeight !== height || gray || flate || get("Filter") !== name("DCTDecode")) {
        outputDict = dict.clone(doc.context);
        outputDict.set(name("Width"), PDFNumber.of(outWidth));
        outputDict.set(name("Height"), PDFNumber.of(outHeight));
        outputDict.set(name("ColorSpace"), name("DeviceRGB"));
        outputDict.set(name("Filter"), name("DCTDecode"));
        outputDict.delete(name("DecodeParms"));
      }
      doc.context.assign(ref, PDFRawStream.of(outputDict, bytes));
      changed = true;
    } catch {
      // Unsupported JPEG variants remain byte-for-byte unchanged.
    } finally { bitmap?.close(); }
  }
  if (!changed) return null;
  return ensureOutput(await doc.save({ useObjectStreams: true, addDefaultPage: false, updateFieldAppearances: false }));
}
async function processPdf(request) {
  const { tool, files, pages = "", rotation = 90, width = 210, height = 297, password = "", confirmation = "", currentPassword = "", inspect = false, removeSignatures = false, keepProtection = true, compression = "lossless", targetBytes = 0, passwords = [], allowUnprotectedMerge = false, rotationPreview = false } = request;
  if (rotationPreview && (tool !== "pdf-rotate" || inspect)) fail("processing");
  const documents = tool === "document-generator";
  const merge = tool === "pdf-merge";
  if (!Array.isArray(files) || !files.length || files.length > MAX_FILES || (!documents && !merge && files.length !== 1) || (merge && !inspect && files.length < 2)) fail("files");
  const inputs = files.map(file => new Uint8Array(file));
  const compress = tool === "pdf-compressor";
  const security = tool === "pdf-unlock" || tool === "pdf-protect" || compress;
  if (documents) {
    if (inputs.some(bytes => !bytes.length || bytes.length > 10 * 1024 * 1024) || inputs.reduce((n, bytes) => n + bytes.length, 0) > MAX_OUTPUT) fail("file");
  } else inputs.forEach(bytes => ensurePdf(bytes, security ? 10 * 1024 * 1024 : MAX_FILE));
  importScripts("/pdf-engine/vendor/pdf-lib.min.js");
  const { PDFDocument, degrees } = PDFLib;
  const read = async bytes => {
    try {
      const doc = await PDFDocument.load(bytes, { updateMetadata: false });
      if (!doc.getPageCount() || doc.getPageCount() > MAX_PAGES) fail("count");
      return doc;
    } catch (error) {
      if (error?.message === "count") throw error;
      if (error?.name === "EncryptedPDFError" || /encrypted/i.test(error?.message || "")) fail("locked");
      fail("file");
    }
  };
  const finish = async doc => ensureOutput(await doc.save({ useObjectStreams: true, addDefaultPage: false }));
  const pack = (bytes, count, extension = "pdf", extra = {}) => ({ bytes: ensureOutput(bytes), count, extension, ...extra });
  async function resizeDocument(source, width, height) {
    const target = await PDFDocument.create(), w = width * 72 / 25.4, h = height * 72 / 25.4;
    for (const original of source.getPages()) {
      const { x, y, width: pw, height: ph } = original.getCropBox();
      if (!(pw > 0 && ph > 0)) fail("dimensions");
      const angle = ((original.getRotation().angle % 360) + 360) % 360;
      if (![0, 90, 180, 270].includes(angle)) fail("dimensions");
      const swap = angle === 90 || angle === 270;
      const scale = Math.min(w / (swap ? ph : pw), h / (swap ? pw : ph));
      const sw = pw * scale, sh = ph * scale;
      const left = (w - (swap ? sh : sw)) / 2, bottom = (h - (swap ? sw : sh)) / 2;
      const page = target.addPage([w, h]);
      // Pages without a Contents stream remain blank.
      if (!original.node.Contents()) continue;
      const embedded = await target.embedPage(original, { left: x, bottom: y, right: x + pw, top: y + ph });
      page.drawPage(embedded, { x: left + (angle === 180 ? sw : angle === 270 ? sh : 0), y: bottom + (angle === 90 ? sw : angle === 180 ? sh : 0), width: sw, height: sh, rotate: degrees(-angle) });
    }
    return target;
  }
  async function inspectOne(bytes, candidate, tryPassword) {
    try {
      const doc = await read(bytes);
      return { inspected: true, encrypted: false, count: doc.getPageCount(), signed: hasDigitalSignatures(doc), passwordMatched: false };
    } catch (error) { if (error.message !== "locked") throw error; }
    if (tryPassword && validPassword(candidate)) {
      let output;
      try { output = await runQpdf(bytes, ["--password=" + candidate, "--decrypt"]); }
      catch (error) { if (error.message === "engine") throw error; }
      if (output) {
        const doc = await read(output);
        return { inspected: true, encrypted: true, count: doc.getPageCount(), signed: hasDigitalSignatures(doc), passwordMatched: true };
      }
    }
    return { inspected: true, encrypted: true, count: null, signed: null, passwordMatched: false };
  }
  if (documents) {
    const options = request.sources;
    if (!Array.isArray(options) || options.length !== inputs.length) fail("files");
    const imageDoc = async (bytes, kind) => {
      if (kind === "png") {
        if (bytes.length < 24 || bytes[0] !== 137 || String.fromCharCode(...bytes.subarray(1, 4)) !== "PNG") fail("file");
        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const w = view.getUint32(16), h = view.getUint32(20);
        if (!w || !h || w * h > 24000000) fail("dimensions");
      } else if (kind !== "jpeg" || bytes[0] !== 255 || bytes[1] !== 216) fail("file");
      const doc = await PDFDocument.create();
      let image;
      try { image = kind === "png" ? await doc.embedPng(bytes) : await doc.embedJpg(bytes); } catch { fail("file"); }
      if (!image.width || !image.height || image.width * image.height > 24000000) fail("dimensions");
      const scale = Math.min(1, 842 / Math.max(image.width, image.height));
      const w = image.width * scale, h = image.height * scale;
      doc.addPage([w, h]).drawImage(image, { x: 0, y: 0, width: w, height: h });
      return doc;
    };
    if (inspect) {
      const items = [];
      for (let i = 0; i < inputs.length; i++) {
        const option = options[i];
        if (!option || !["pdf", "png", "jpeg"].includes(option.kind)) fail("file");
        if (option.kind === "pdf") { ensurePdf(inputs[i], 10 * 1024 * 1024); items.push(await inspectOne(inputs[i], option.password ?? "", true)); }
        else { await imageDoc(inputs[i], option.kind); items.push({ inspected: true, encrypted: false, count: 1, signed: false, passwordMatched: false }); }
      }
      return { inspected: true, items };
    }
    const mode = request.outputMode;
    if (!["combined", "separate"].includes(mode)) fail("files");
    const combined = mode === "combined", groups = [];
    let totalPages = 0, unsigned = false, anyEncrypted = false;
    const combinedDoc = combined ? await PDFDocument.create() : null;
    for (let i = 0; i < inputs.length; i++) {
      const option = options[i], original = inputs[i];
      if (!option || !["pdf", "png", "jpeg"].includes(option.kind) || !validPassword(option.password ?? "")) fail("file");
      let doc, encrypted = false, signed = false;
      if (option.kind === "pdf") {
        ensurePdf(original, 10 * 1024 * 1024);
        try { doc = await read(original); }
        catch (e) {
          if (e.message !== "locked") throw e;
          encrypted = true; anyEncrypted = true;
          try { doc = await read(await runQpdf(original, ["--password=" + (option.password ?? ""), "--decrypt"])); }
          catch (error) { if (["engine", "count"].includes(error.message)) throw error; fail("unlock"); }
        }
        signed = hasDigitalSignatures(doc);
        if (signed) {
          if (option.removeSignatures !== true) fail("signatureConsent");
          const n = doc.getPageCount();
          doc = await read(await unsignedCopy(doc));
          if (doc.getPageCount() !== n || hasDigitalSignatures(doc)) fail("processing");
          unsigned = true;
        }
      } else doc = await imageDoc(original, option.kind);
      const indices = pageList(option.pages ?? "", doc.getPageCount(), true);
      totalPages += indices.length;
      if (totalPages > MAX_PAGES) fail("count");
      const angle = Number(option.rotation ?? 0);
      if (![0, 90, 180, 270].includes(angle)) fail("pages");
      const selected = await PDFDocument.create();
      for (const page of await selected.copyPages(doc, indices)) {
        page.setRotation(degrees((page.getRotation().angle + angle) % 360));
        selected.addPage(page);
      }
      let prepared = selected;
      if (option.paper !== "original") {
        const sizes = { A4: [210, 297], A5: [148, 210], A3: [297, 420], Letter: [215.9, 279.4], Legal: [215.9, 355.6] };
        const dimensions = option.paper === "custom" ? [Number(option.width), Number(option.height)] : sizes[option.paper];
        if (!dimensions || !dimensions.every(n => Number.isFinite(n) && n >= 20 && n <= 1000)) fail("dimensions");
        prepared = await resizeDocument(selected, dimensions[0], dimensions[1]);
      }
      if (combined) {
        if (option.split) fail("pages");
        for (const page of await combinedDoc.copyPages(prepared, prepared.getPageIndices())) combinedDoc.addPage(page);
      } else {
        const batches = option.split ? prepared.getPageIndices().map(index => [index]) : [prepared.getPageIndices()];
        for (let j = 0; j < batches.length; j++) {
          const output = await PDFDocument.create();
          for (const page of await output.copyPages(prepared, batches[j])) output.addPage(page);
          const name = "document-" + String(i + 1).padStart(3, "0") + (option.split ? "-page-" + String(j + 1).padStart(3, "0") : "") + ".pdf";
          groups.push({ doc: output, option, original, encrypted, name, signed });
        }
      }
    }
    if (combined) {
      const option = request.combined;
      if (!option || !["none", "new"].includes(option.protection)) fail("password");
      if (anyEncrypted && option.protection === "none" && request.allowUnprotectedMerge !== true) fail("mergeProtectionConsent");
      groups.push({ doc: combinedDoc, option, encrypted: false, name: "combined-document.pdf", signed: unsigned });
    }
    const entries = [], outputs = [];
    let totalBytes = 0;
    for (const group of groups) {
      const { doc, option, original, encrypted, name, signed } = group;
      const n = doc.getPageCount();
      const level = option.compression ?? "none";
      const target = Number(option.targetBytes ?? 0);
      if (!["none", "lossless", "recommended", "maximum", "custom"].includes(level) || (level === "custom" && (!Number.isSafeInteger(target) || target < 1024 || target > 10 * 1024 * 1024))) fail("compressionSettings");
      let bytes = await finish(doc);
      if (level !== "none") {
        const base = ["--object-streams=generate", "--compress-streams=y", "--recompress-flate", "--compression-level=9"];
        const optimize = async (input, extra = []) => {
          const candidate = await runQpdf(input, [...base, ...extra]);
          if (candidate.length < bytes.length) bytes = candidate;
          return candidate;
        };
        const plain = bytes;
        await optimize(plain);
        if (level !== "lossless" && (level !== "custom" || bytes.length > target)) {
          const args = ["--optimize-images", "--keep-inline-images", "--oi-min-width=128", "--oi-min-height=128", "--oi-min-area=16384"];
          await optimize(plain, args);
          const attempts = level === "custom" ? [[0.65,1],[0.45,0.8],[0.25,0.45]] : level === "recommended" ? [[0.78,1]] : [[0.45,0.75]];
          for (const [quality, scale] of attempts) {
            if (level === "custom" && bytes.length <= target) break;
            const candidate = await recompressJpegs(await read(plain), quality, scale);
            if (candidate) await optimize(candidate, args);
          }
        }
      }
      const protection = option.protection ?? "keep";
      if (!["keep", "none", "new"].includes(protection)) fail("password");
      const protectedOutput = protection === "new" || protection === "keep" && encrypted;
      let verifyPassword = "";
      if (protection === "new") {
        verifyPassword = option.newPassword;
        if (!verifyPassword || !validPassword(verifyPassword) || verifyPassword !== option.confirmation) fail("password");
        bytes = await runQpdf(bytes, ["--encrypt", "--user-password=" + verifyPassword, "--owner-password=" + verifyPassword, "--bits=256", "--"]);
      } else if (protectedOutput) {
        verifyPassword = option.password ?? "";
        bytes = await runQpdf(bytes, ["--copy-encryption=/encryption-source.pdf", "--encryption-file-password=" + verifyPassword], original);
      }
      if (protectedOutput) {
        try { await read(bytes); fail("processing"); } catch (e) { if (e.message !== "locked") throw e; }
      }
      const verified = await read(protectedOutput ? await runQpdf(bytes, ["--password=" + verifyPassword, "--decrypt"]) : bytes);
      if (verified.getPageCount() !== n || hasDigitalSignatures(verified)) fail("processing");
      totalBytes += bytes.length;
      if (totalBytes > MAX_OUTPUT) fail("output");
      entries.push([name, bytes]);
      outputs.push({ name, count: n, size: bytes.length, protectedOutput, unsigned: signed, ...(level === "custom" ? { targetMet: bytes.length <= target } : {}) });
    }
    const multiple = entries.length > 1;
    return pack(multiple ? zipStored(entries) : entries[0][1], totalPages, multiple ? "zip" : "pdf", {
      unsigned, parts: entries.length, protectedOutput: outputs.every(item => item.protectedOutput),
      documents: outputs.map((item, i) => ({ ...item, ...(multiple ? { buffer: entries[i][1].slice().buffer } : {}) })),
    });
  }
  if (inspect) {
    if (security) return inspectOne(inputs[0], password, Boolean(password));
    const items = [];
    for (let i = 0; i < inputs.length; i++) items.push(await inspectOne(inputs[i], passwords[i] ?? "", true));
    return { inspected: true, items };
  }
  if (tool === "pdf-unlock") {
    if (!validPassword(password)) fail("password");
    let encrypted = false;
    try { await read(inputs[0]); } catch (e) { if (e.message !== "locked") throw e; encrypted = true; }
    if (!encrypted) fail("notLocked");
    let output;
    try { output = await runQpdf(inputs[0], ["--password=" + password, "--decrypt"]); }
    catch (error) { if (error.message === "engine") throw error; fail("unlock"); }
    const doc = await read(output);
    const signed = hasDigitalSignatures(doc);
    if (signed && !removeSignatures) fail("signatureConsent");
    if (signed) {
      output = await unsignedCopy(doc);
      const verified = await read(output);
      if (hasDigitalSignatures(verified) || verified.getPageCount() !== doc.getPageCount()) fail("processing");
    }
    return pack(output, doc.getPageCount(), "pdf", { unsigned: signed });
  }
  if (tool === "pdf-protect") {
    if (!password || password !== confirmation || !validPassword(password) || !validPassword(currentPassword)) fail("password");
    let source = inputs[0], doc;
    try { doc = await read(source); }
    catch (error) {
      if (error.message !== "locked") throw error;
      try { source = await runQpdf(source, ["--password=" + currentPassword, "--decrypt"]); }
      catch (error) { if (error.message === "engine") throw error; fail("unlock"); }
      doc = await read(source);
    }
    const signed = hasDigitalSignatures(doc);
    const count = doc.getPageCount();
    if (signed && !removeSignatures) fail("signedProtect");
    if (signed) {
      source = await unsignedCopy(doc);
      const verified = await read(source);
      if (hasDigitalSignatures(verified) || verified.getPageCount() !== count) fail("processing");
    }
    const output = await runQpdf(source, ["--encrypt", "--user-password=" + password, "--owner-password=" + password, "--bits=256", "--"]);
    // Re-open without credentials: a protected result must actually be encrypted.
    try { await read(output); } catch (e) { if (e.message === "locked") return pack(output, count, "pdf", { unsigned: signed }); throw e; }
    fail("processing");
  }
  if (compress) {
    if (!["lossless", "recommended", "maximum", "custom"].includes(compression) || (compression === "custom" && (!Number.isSafeInteger(targetBytes) || targetBytes < 1024 || targetBytes > 10 * 1024 * 1024))) fail("compressionSettings");
    if (!validPassword(password) || typeof keepProtection !== "boolean") fail("password");
    let source = inputs[0], doc, encrypted = false;
    try { doc = await read(source); }
    catch (error) {
      if (error.message !== "locked") throw error;
      encrypted = true;
      try { source = await runQpdf(source, ["--password=" + password, "--decrypt"]); }
      catch (error) { if (error.message === "engine") throw error; fail("unlock"); }
      doc = await read(source);
    }
    const count = doc.getPageCount(), signed = hasDigitalSignatures(doc);
    if (signed && removeSignatures !== true) {
      const error = new Error("signatureConsent");
      error.pdfInfo = { count, signed: true, encrypted, passwordMatched: false };
      throw error;
    }
    if (signed) {
      source = await unsignedCopy(doc);
      const verified = await read(source);
      if (hasDigitalSignatures(verified) || verified.getPageCount() !== count) fail("processing");
    }
    const protectedOutput = encrypted && keepProtection;
    const encryptionArgs = protectedOutput ? ["--copy-encryption=/encryption-source.pdf", "--encryption-file-password=" + password] : [];
    const baseArgs = ["--object-streams=generate", "--compress-streams=y", "--recompress-flate", "--compression-level=9"];
    const originalAllowed = !signed && (!encrypted || keepProtection);
    let best = originalAllowed ? inputs[0] : null;
    if (!protectedOutput && (!best || source.length < best.length)) best = source;
    const optimize = async (imageArgs, input = source) => {
      const candidate = await runQpdf(input, [...baseArgs, ...imageArgs, ...encryptionArgs], protectedOutput ? inputs[0] : undefined);
      if (!best || candidate.length < best.length) best = candidate;
      return candidate;
    };
    await optimize([]);
    if (compression !== "lossless" && (compression !== "custom" || best.length > targetBytes)) {
      const conservative = compression === "recommended";
      const imageArgs = ["--optimize-images", "--keep-inline-images", "--oi-min-width=" + (conservative ? 512 : 128), "--oi-min-height=" + (conservative ? 512 : 128), "--oi-min-area=" + (conservative ? 262144 : 16384)];
      const imageCandidate = await optimize(imageArgs);
      if (compression !== "custom" || best.length > targetBytes) {
        // QPDF may convert formerly lossless image streams into JPEG. Use that
        // normalized copy for custom attempts, without touching the original.
        const imageSource = protectedOutput ? await runQpdf(imageCandidate, ["--password=" + password, "--decrypt"]) : imageCandidate;
        const attempts = compression === "custom"
          ? [[0.65, 1], [0.45, 0.8], [0.35, 0.6], [0.25, 0.45], [0.18, 0.32]]
          : conservative ? [[0.78, 1]] : [[0.45, 1], [0.4, 0.75]];
        for (const [quality, scale] of attempts) {
          // Preserve the original-stream path; try normalized streams if needed.
          const recompressed = await recompressJpegs(await read(source), quality, scale);
          if (recompressed) await optimize(imageArgs, recompressed);
          if ((!recompressed || compression === "custom" && best.length > targetBytes) && imageSource !== source) {
            const normalized = await recompressJpegs(await read(imageSource), quality, scale);
            if (normalized) await optimize(imageArgs, normalized);
          }
          if (compression === "custom" && best.length <= targetBytes) break;
        }
      }
    }
    let verified;
    if (protectedOutput) {
      try { await read(best); fail("processing"); }
      catch (error) { if (error.message !== "locked") throw error; }
      verified = await read(await runQpdf(best, ["--password=" + password, "--decrypt"]));
    } else verified = await read(best);
    if (verified.getPageCount() !== count || hasDigitalSignatures(verified)) fail("processing");
    return pack(best, count, "pdf", { unsigned: signed, reduced: best.length < inputs[0].length, protectedOutput, ...(compression === "custom" ? { targetMet: best.length <= targetBytes } : {}) });
  }
  if (!Array.isArray(passwords) || !passwords.every(validPassword) || typeof keepProtection !== "boolean") fail("password");
  const docs = [], encrypted = [];
  let count = 0, unsigned = false;
  for (let i = 0; i < inputs.length; i++) {
    let doc;
    try { doc = await read(inputs[i]); }
    catch (error) {
      if (error.message !== "locked") throw error;
      encrypted.push(i);
      try { doc = await read(await runQpdf(inputs[i], ["--password=" + (passwords[i] ?? ""), "--decrypt"])); }
      catch (error) { if (["engine", "count"].includes(error.message)) throw error; fail("unlock"); }
    }
    count += doc.getPageCount();
    if (count > MAX_PAGES) fail("count");
    if (hasDigitalSignatures(doc)) {
      if (removeSignatures !== true) fail("signatureConsent");
      const expected = doc.getPageCount();
      doc = await read(await unsignedCopy(doc));
      if (doc.getPageCount() !== expected || hasDigitalSignatures(doc)) fail("processing");
      unsigned = true;
    }
    docs.push(doc);
  }
  if (merge && encrypted.length && allowUnprotectedMerge !== true) fail("mergeProtectionConsent");
  const protectedOutput = !merge && encrypted.length > 0 && keepProtection;
  const finishPage = async doc => {
    const bytes = await finish(doc);
    const expected = doc.getPageCount();
    const plain = await read(bytes);
    if (plain.getPageCount() !== expected || hasDigitalSignatures(plain)) fail("processing");
    if (!protectedOutput) return bytes;
    const output = await runQpdf(bytes, ["--copy-encryption=/encryption-source.pdf", "--encryption-file-password=" + (passwords[0] ?? "")], inputs[0]);
    try { await read(output); fail("processing"); }
    catch (error) { if (error.message !== "locked") throw error; }
    const verified = await read(await runQpdf(output, ["--password=" + (passwords[0] ?? ""), "--decrypt"]));
    if (verified.getPageCount() !== expected || hasDigitalSignatures(verified)) fail("processing");
    return output;
  };
  const pagePack = (bytes, pages, extension = "pdf", extra = {}) => pack(bytes, pages, extension, { unsigned, protectedOutput, ...extra });
  const source = docs[0];
  const copy = async (doc, indices) => {
    const output = await PDFDocument.create();
    for (const page of await output.copyPages(doc, indices)) output.addPage(page);
    return output;
  };
  if (merge) {
    const result = await PDFDocument.create();
    for (const doc of docs) for (const page of await result.copyPages(doc, doc.getPageIndices())) result.addPage(page);
    return pagePack(await finishPage(result), count);
  }
  if (tool === "pdf-split") {
    const groups = pages.trim() ? pages.split(";").map(group => pageList(group, count)) : source.getPageIndices().map(i => [i]);
    if (groups.length > MAX_PAGES || groups.reduce((n, group) => n + group.length, 0) > MAX_PAGES) fail("count");
    if (groups.length === 1) return pagePack(await finishPage(await copy(source, groups[0])), groups[0].length);
    const entries = [];
    let total = 0;
    for (let i = 0; i < groups.length; i++) {
      const data = await finishPage(await copy(source, groups[i]));
      total += data.length; if (total > MAX_OUTPUT) fail("output");
      entries.push(["part-" + String(i + 1).padStart(3, "0") + ".pdf", data]);
    }
    return pagePack(zipStored(entries), groups.reduce((n, group) => n + group.length, 0), "zip", { parts: entries.length });
  }
  if (tool === "pdf-rotate") {
    if (![90, 180, 270].includes(rotation)) fail("pages");
    const selected = pageList(pages, count, true);
    for (const i of rotationPreview ? selected.slice(0, 1) : selected) {
      const page = source.getPage(i);
      page.setRotation(degrees((page.getRotation().angle + rotation) % 360));
    }
    if (rotationPreview) {
      // Preview only the first selected page. Exclude interactive annotations
      // and actions; this temporary local copy is never the download result.
      const page = source.getPage(selected[0]);
      page.node.delete(PDFLib.PDFName.of("Annots"));
      page.node.delete(PDFLib.PDFName.of("AA"));
      const bytes = await finish(await copy(source, [selected[0]]));
      const verified = await read(bytes);
      if (verified.getPageCount() !== 1 || hasDigitalSignatures(verified)) fail("processing");
      return pack(bytes, 1, "pdf", { previewPage: selected[0] + 1, unsigned, protectedOutput: false });
    }
    return pagePack(await finishPage(source), count);
  }
  if (tool === "pdf-remove-pages" || tool === "pdf-organizer") {
    const selected = pageList(pages, count);
    const indices = tool === "pdf-remove-pages" ? source.getPageIndices().filter(i => !selected.includes(i)) : selected;
    if (!indices.length || (tool === "pdf-organizer" && indices.length !== count)) fail("pages");
    return pagePack(await finishPage(await copy(source, indices)), indices.length);
  }
  if (tool === "pdf-resizer") {
    if (![width, height].every(n => Number.isFinite(n) && n >= 20 && n <= 1000)) fail("dimensions");
    const target = await resizeDocument(source, width, height);
    return pagePack(await finishPage(target), count);
  }
  fail("processing");
}

self.onmessage = async event => {
  try {
    const result = await processPdf(event.data);
    if (result.inspected) { self.postMessage({ ok: true, ...result }); return; }
    // Transfer a standalone buffer; drop WASM and all source data when caller terminates.
    const buffer = result.bytes.slice().buffer;
    const metadata = { ...result };
    delete metadata.bytes;
    const transfers = [buffer, ...(metadata.documents ?? []).flatMap(item => item.buffer ? [item.buffer] : [])];
    self.postMessage({ ok: true, buffer, ...metadata }, transfers);
  } catch (error) {
    const known = ["pages", "file", "files", "count", "output", "password", "notLocked", "unlock", "locked", "dimensions", "engine", "processing", "signatureConsent", "signatureUnsupported", "signedProtect", "compressionSettings", "mergeProtectionConsent"];
    self.postMessage({ ok: false, error: known.includes(error?.message) ? error.message : "processing", ...(error?.pdfInfo ? { pdfInfo: error.pdfInfo } : {}) });
  }
};
