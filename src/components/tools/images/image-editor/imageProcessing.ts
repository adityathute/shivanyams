/* File Location: shivanyams/src/components/tools/images/image-editor/imageProcessing.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 77b35ddd8efc76d5f4d80ddd4002f82c6e5fb9c6
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared browser-only validation (2 MB, extension, MIME and file header), rotated crop, physical-to-pixel conversion, MediaPipe portrait segmentation with soft alpha and background colors, grayscale enhancement, four fixed print-sheet layouts at 300 DPI with individual cutting outlines, single-image A4 PDF generation, density metadata for JPEG/PNG in all units, exact byte-range compression and validation. UI/CSS: 0; lazy MediaPipe dependency for background removal only.
 */
export type PhotoUnit = "px" | "cm" | "mm";
export type PhotoFormat = "image/jpeg" | "image/png" | "image/webp";
export type PhotoCrop = { x: number; y: number; width: number; height: number };
export type PhotoSettings = { width: number; height: number; minBytes: number; maxBytes: number; dpi: number; format: PhotoFormat };
export const DEFAULT_DPI = 300;
export const MAX_SOURCE_BYTES = 2 * 1024 * 1024;
export const MAX_SOURCE_PIXELS = 40_000_000;

export async function validateImageFile(file: File): Promise<void> {
  if (file.size > MAX_SOURCE_BYTES) throw new Error("fileSize");
  if (file.size === 0) throw new Error("source");
  const extension = /\.([a-z0-9]+)$/i.exec(file.name)?.[1].toLowerCase();
  const expected = extension === "jpg" || extension === "jpeg" ? "image/jpeg" : extension === "png" ? "image/png" : extension === "webp" ? "image/webp" : null;
  if (!expected || (file.type && file.type.toLowerCase() !== expected)) throw new Error("fileType");
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => bytes[i] === byte);
  const webp = String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (!(expected === "image/jpeg" ? jpeg : expected === "image/png" ? png : webp)) throw new Error("fileType");
}

export function pixelDimensions(width: number, height: number, unit: PhotoUnit, dpi: number) {
  if (![width, height].every(n => Number.isFinite(n) && n > 0)) throw new Error("dimensions");
  if (unit !== "px" && (!Number.isInteger(dpi) || dpi < 72 || dpi > 1200)) throw new Error("dpi");
  if (unit === "px" && (![width, height].every(Number.isInteger))) throw new Error("dimensions");
  const factor = unit === "px" ? 1 : dpi / (unit === "cm" ? 2.54 : 25.4);
  const w = Math.round(width * factor), h = Math.round(height * factor);
  if (w < 1 || h < 1 || w > 4096 || h > 4096 || w / h < 0.1 || w / h > 10) throw new Error("dimensions");
  return { width: w, height: h };
}

export function photoSettings(width: string, height: string, unit: PhotoUnit, dpi: string, min: string, max: string, format: PhotoFormat): PhotoSettings {
  const resolution = Number(dpi);
  if (!Number.isInteger(resolution) || resolution < 72 || resolution > 1200) throw new Error("dpi");
  const dimensions = pixelDimensions(Number(width), Number(height), unit, resolution);
  const minimum = Number(min), maximum = Number(max);
  if (!min.trim() || !max.trim() || !Number.isFinite(minimum) || !Number.isFinite(maximum) || minimum < 1 || maximum < minimum || maximum > 10240) throw new Error("range");
  const minBytes = Math.ceil(minimum * 1024), maxBytes = Math.floor(maximum * 1024);
  if (minBytes > maxBytes) throw new Error("range");
  return { ...dimensions, dpi: resolution, minBytes, maxBytes, format };
}

export function rotatedSize(width: number, height: number, degrees: number) {
  const radians = degrees * Math.PI / 180;
  return {
    width: Math.abs(Math.cos(radians)) * width + Math.abs(Math.sin(radians)) * height,
    height: Math.abs(Math.sin(radians)) * width + Math.abs(Math.cos(radians)) * height,
  };
}

export function loadPhoto(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > MAX_SOURCE_PIXELS) reject(new Error("source"));
      else resolve(image);
    };
    image.onerror = () => reject(new Error("source"));
    image.src = src;
  });
}

export function renderPhoto(image: HTMLImageElement, crop: PhotoCrop, rotation: number, settings: PhotoSettings) {
  if (![crop.x, crop.y, crop.width, crop.height].every(Number.isFinite) || crop.width <= 0 || crop.height <= 0) throw new Error("crop");
  const canvas = document.createElement("canvas");
  canvas.width = settings.width;
  canvas.height = settings.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("processing");
  // JPEG has no alpha; use a white background. Retain transparency for PNG/WebP.
  if (settings.format === "image/jpeg") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  const bounds = rotatedSize(image.naturalWidth, image.naturalHeight, rotation);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.scale(canvas.width / crop.width, canvas.height / crop.height);
  ctx.translate(-crop.x, -crop.y);
  ctx.translate(bounds.width / 2, bounds.height / 2);
  ctx.rotate(rotation * Math.PI / 180);
  ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
  return canvas;
}

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// Canvas exports normally have 96 DPI. Write requested physical density without
// changing pixels; WebP has no universal density field, so DPI is conversion-only.
export async function setPhotoDensity(blob: Blob, dpi: number): Promise<Blob> {
  if (blob.type === "image/webp") return blob;
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (blob.type === "image/jpeg") {
    if (bytes[0] !== 255 || bytes[1] !== 216) throw new Error("processing");
    const segment = new Uint8Array([255, 224, 0, 16, 74, 70, 73, 70, 0, 1, 1, 1, dpi >>> 8, dpi & 255, dpi >>> 8, dpi & 255, 0, 0]);
    // Replace the original JFIF density when present; preserve its thumbnail.
    let p = 2;
    while (p + 4 <= bytes.length && bytes[p] === 255) {
      const marker = bytes[p + 1];
      if (marker === 218 || marker === 217) break;
      const length = (bytes[p + 2] << 8) | bytes[p + 3];
      if (length < 2 || p + 2 + length > bytes.length) break;
      if (marker === 224 && length >= 16 && bytes[p + 4] === 74 && bytes[p + 5] === 70 && bytes[p + 6] === 73 && bytes[p + 7] === 70 && bytes[p + 8] === 0) {
        bytes[p + 11] = 1;
        bytes[p + 12] = bytes[p + 14] = dpi >>> 8;
        bytes[p + 13] = bytes[p + 15] = dpi & 255;
        return new Blob([bytes], { type: blob.type });
      }
      p += 2 + length;
    }
    return new Blob([bytes.slice(0, 2), segment, bytes.slice(2)], { type: blob.type });
  }
  if (blob.type !== "image/png" || bytes.length < 33 || bytes[0] !== 137) throw new Error("processing");
  const density = new Uint8Array(21);
  const view = new DataView(density.buffer);
  view.setUint32(0, 9);
  density.set([112, 72, 89, 115], 4);
  const ppm = Math.round(dpi / 0.0254);
  view.setUint32(8, ppm); view.setUint32(12, ppm); density[16] = 1;
  view.setUint32(17, crc32(density.subarray(4, 17)));
  const parts: BlobPart[] = [bytes.slice(0, 8)];
  const source = new DataView(bytes.buffer);
  let offset = 8, inserted = false;
  while (offset + 12 <= bytes.length) {
    const length = source.getUint32(offset);
    const end = offset + 12 + length;
    if (end > bytes.length) throw new Error("processing");
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    if (type !== "pHYs") parts.push(bytes.slice(offset, end));
    if (type === "IHDR" && !inserted) { parts.push(density); inserted = true; }
    offset = end;
  }
  if (!inserted || offset !== bytes.length) throw new Error("processing");
  return new Blob(parts, { type: blob.type });
}

export async function findPhotoInRange(encode: (quality: number) => Promise<Blob>, format: PhotoFormat, min: number, max: number): Promise<Blob> {
  const valid = (blob: Blob) => blob.size >= min && blob.size <= max;
  const checked = async (quality: number) => {
    const blob = await encode(quality);
    if (blob.type !== format || !blob.size) throw new Error("format");
    return blob;
  };
  const high = await checked(1);
  if (valid(high)) return high;
  if (format === "image/png") throw new Error("rangeUnreachable");
  const low = await checked(0);
  let best: Blob | null = valid(low) ? low : null;
  let left = 0, right = 1;
  // Seek the highest quality that fits the upper bound, checking actual encoded bytes.
  for (let i = 0; i < 15; i++) {
    const mid = (left + right) / 2;
    const blob = await checked(mid);
    if (blob.size > max) right = mid;
    else { left = mid; if (valid(blob)) best = blob; }
  }
  if (best) return best;
  // Some encoders are not strictly monotonic; sample additional quality levels.
  for (let i = 19; i >= 1; i--) {
    const blob = await checked(i / 20);
    if (valid(blob)) return blob;
  }
  throw new Error("rangeUnreachable");
}

export type SheetPreset = "4x6-8" | "4x6-12" | "a4-half" | "a4-full";
export type ImageProcessOptions = { mode: "range" | "convert" | "sheet" | "background" | "scan"; backgroundColor?: BackgroundColor; onModelStage?: (stage: "loading" | "segmenting") => void; sheetPreset?: SheetPreset };

export function sheetLayout(preset: SheetPreset) {
  const a4 = preset === "a4-half" || preset === "a4-full";
  const landscape = preset === "4x6-8";
  const width = a4 ? 2480 : landscape ? 1800 : 1200;
  const height = a4 ? 3508 : landscape ? 1200 : 1800;
  const areaHeight = preset === "a4-half" ? height / 2 : height;
  const columns = a4 ? 5 : landscape ? 4 : 3;
  const rows = a4 ? (preset === "a4-half" ? 3 : 6) : landscape ? 2 : 4;
  const margin = Math.ceil(3 * DEFAULT_DPI / 25.4);
  const gap = Math.round((a4 ? 5 : 4) * DEFAULT_DPI / 25.4);
  const maxWidth = Math.floor((width - 2 * margin - (columns - 1) * gap) / columns);
  const maxHeight = Math.floor((areaHeight - 2 * margin - (rows - 1) * gap) / rows);
  // Keep A4 photo sizes identical in both modes. A 5 mm cutting gap requires
  // a slightly smaller photo than 35 × 45 mm to retain the 3 mm margins.
  const fitHeight = a4 ? Math.min(maxHeight, Math.floor((height / 2 - 2 * margin - 2 * gap) / 3)) : maxHeight;
  const photoWidth = Math.floor(Math.min(maxWidth, fitHeight * 35 / 45, a4 ? Math.round(35 * DEFAULT_DPI / 25.4) : Infinity));
  const photoHeight = Math.min(fitHeight, Math.round(photoWidth * 45 / 35));
  const x = Math.floor((width - columns * photoWidth - (columns - 1) * gap) / 2);
  const y = Math.floor((areaHeight - rows * photoHeight - (rows - 1) * gap) / 2);
  return { width, height, areaHeight, columns, rows, gap, x, y, photoWidth, photoHeight, count: columns * rows, landscape };
}

// Draw the cutting outline inside each photo rectangle, keeping the existing
// print dimensions, gaps and page margins unchanged.
export function drawPhotoSheet(ctx: CanvasRenderingContext2D, photo: HTMLCanvasElement, layout: ReturnType<typeof sheetLayout>) {
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, layout.width, layout.height);
  ctx.strokeStyle = "#333333";
  ctx.lineWidth = 2;
  for (let row = 0; row < layout.rows; row++) {
    for (let column = 0; column < layout.columns; column++) {
      const x = layout.x + column * (layout.photoWidth + layout.gap);
      const y = layout.y + row * (layout.photoHeight + layout.gap);
      ctx.drawImage(photo, x, y);
      ctx.strokeRect(x + 1, y + 1, layout.photoWidth - 2, layout.photoHeight - 2);
    }
  }
}

export type BackgroundColor = "transparent" | "white" | "blue" | "red";
export const backgroundColors: Record<BackgroundColor, string> = { transparent: "transparent", white: "#ffffff", blue: "#3684da", red: "#dc2626" };

export function portraitAlpha(confidence: number): number {
  // Soft confidence ramp preserves hair and edge pixels without treating skin
  // or clothing as a background color.
  const t = Math.max(0, Math.min(1, (Number.isFinite(confidence) ? confidence - 0.1 : 0) / 0.8));
  return Math.round(255 * t * t * (3 - 2 * t));
}

// TFLite writes this successful CPU-initialization notice to stderr.
// Next.js treats console.error as an error overlay. Reclassify only this exact
// notice during the synchronous inference call and restore the logger afterward.
export function runPortraitInference<T>(run: () => T): T {
  const originalError = console.error;
  console.error = (...args: unknown[]) => {
    if (args.length === 1 && typeof args[0] === "string" &&
        args[0].trim() === "INFO: Created TensorFlow Lite XNNPACK delegate for CPU.") {
      console.info(args[0]);
      return;
    }
    originalError.apply(console, args);
  };
  try {
    return run();
  } finally {
    console.error = originalError;
  }
}

// MediaPipe Selfie Segmenter (square, float16 v1), Apache-2.0 model card:
// https://developers.google.com/edge/mediapipe/solutions/vision/image_segmenter
const portraitModel = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite";

async function removePortraitBackground(canvas: HTMLCanvasElement, color: BackgroundColor, onStage?: ImageProcessOptions["onModelStage"]) {
  onStage?.("loading");
  let segmenter: import("@mediapipe/tasks-vision").ImageSegmenter;
  try {
    const { FilesetResolver, ImageSegmenter } = await import("@mediapipe/tasks-vision");
    const vision = await FilesetResolver.forVisionTasks("/portrait-engine/vendor");
    segmenter = await ImageSegmenter.createFromOptions(vision, {
      baseOptions: { modelAssetPath: portraitModel, delegate: "CPU" },
      runningMode: "IMAGE", outputCategoryMask: false, outputConfidenceMasks: true,
    });
  } catch {
    throw new Error("modelLoad");
  }
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = 0; maskCanvas.height = 0;
  try {
    onStage?.("segmenting");
    // Allow the status text to paint before the synchronous model inference.
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    runPortraitInference(() => segmenter.segment(canvas, result => {
      // Selfie Segmenter labels: background (0), person (1). Read masks
      // within the callback before MediaPipe releases their resources.
      const person = result.confidenceMasks?.[1];
      if (!person) throw new Error("modelMask");
      const values = person.getAsFloat32Array();
      maskCanvas.width = person.width; maskCanvas.height = person.height;
      const maskContext = maskCanvas.getContext("2d");
      if (!maskContext || !values.length || values.length !== person.width * person.height) throw new Error("modelMask");
      const pixels = maskContext.createImageData(person.width, person.height);
      let found = false;
      for (let i = 0; i < values.length; i++) {
        if (values[i] >= 0.5) found = true;
        pixels.data[i * 4 + 3] = portraitAlpha(values[i]);
      }
      if (!found) throw new Error("noPerson");
      maskContext.putImageData(pixels, 0, 0);
    }));
    if (!maskCanvas.width || !maskCanvas.height) throw new Error("modelMask");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("processing");
    ctx.save();
    try {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(maskCanvas, 0, 0, canvas.width, canvas.height);
      if (color !== "transparent") {
        ctx.globalCompositeOperation = "destination-over";
        ctx.fillStyle = backgroundColors[color];
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    } finally { ctx.restore(); }
  } finally {
    segmenter.close();
    maskCanvas.width = 0; maskCanvas.height = 0;
  }
}

export async function processPhoto(src: string, crop: PhotoCrop, rotation: number, settings: PhotoSettings, options: ImageProcessOptions = { mode: "range" }) {
  const image = await loadPhoto(src);
  const canvas = renderPhoto(image, crop, rotation, options.mode === "background" ? { ...settings, format: "image/png" } : settings);
  let output = canvas;
  try {
    if (options.mode === "sheet") {
      if (!options.sheetPreset) throw new Error("sheet");
      const layout = sheetLayout(options.sheetPreset);
      if (settings.dpi !== DEFAULT_DPI || canvas.width !== layout.photoWidth || canvas.height !== layout.photoHeight) throw new Error("sheet");
      output = document.createElement("canvas");
      output.width = layout.width; output.height = layout.height;
      const ctx = output.getContext("2d");
      if (!ctx) throw new Error("processing");
      drawPhotoSheet(ctx, canvas, layout);
    } else if (options.mode === "background") {
      await removePortraitBackground(canvas, options.backgroundColor ?? "transparent", options.onModelStage);
    } else if (options.mode === "scan") {
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("processing");
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const gray = Math.max(0, Math.min(255, (pixels.data[i] * .299 + pixels.data[i+1] * .587 + pixels.data[i+2] * .114 - 128) * 1.35 + 128));
        pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = gray;
      }
      ctx.putImageData(pixels, 0, 0);
    }
    const encode = async (quality: number) => {
      const blob = await new Promise<Blob>((resolve, reject) => {
        output.toBlob(value => value ? resolve(value) : reject(new Error("processing")), settings.format, quality);
      });
      if (blob.type !== settings.format) throw new Error("format");
      return setPhotoDensity(blob, settings.dpi);
    };
    const blob = options.mode === "range" ? await findPhotoInRange(encode, settings.format, settings.minBytes, settings.maxBytes) : await encode(.92);
    return { blob, width: output.width, height: output.height };
  } finally {
    output.width = 0; output.height = 0;
    canvas.width = 0; canvas.height = 0;
  }
}

// Single-page PDF 1.4 with an embedded JPEG. Offsets are byte counts, not string
// lengths. Keep all input/output in memory, no external library or network.
export async function jpegToPdf(jpeg: Blob, width: number, height: number): Promise<Blob> {
  if (jpeg.type !== "image/jpeg" || !width || !height) throw new Error("format");
  const pageW = 595.28, pageH = 841.89, margin = 24;
  const scale = Math.min((pageW - 2 * margin) / width, (pageH - 2 * margin) / height);
  const w = width * scale, h = height * scale;
  const content = "q\n" + w.toFixed(4) + " 0 0 " + h.toFixed(4) + " " + ((pageW-w)/2).toFixed(4) + " " + ((pageH-h)/2).toFixed(4) + " cm\n/Im0 Do\nQ\n";
  const parts: BlobPart[] = [];
  const offsets: number[] = [0];
  let length = 0;
  const add = (part: string | Blob) => { parts.push(part); length += typeof part === "string" ? part.length : part.size; };
  const begin = (id: number) => { offsets[id] = length; add(id + " 0 obj\n"); };
  const end = () => add("\nendobj\n");
  add("%PDF-1.4\n");
  begin(1); add("<< /Type /Catalog /Pages 2 0 R >>"); end();
  begin(2); add("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"); end();
  begin(3); add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>"); end();
  begin(4); add("<< /Type /XObject /Subtype /Image /Width " + width + " /Height " + height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jpeg.size + " >>\nstream\n"); add(jpeg); add("\nendstream"); end();
  begin(5); add("<< /Length " + content.length + " >>\nstream\n" + content + "endstream"); end();
  const xref = length;
  add("xref\n0 6\n0000000000 65535 f \n");
  for (let id = 1; id <= 5; id++) add(String(offsets[id]).padStart(10, "0") + " 00000 n \n");
  add("trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n");
  return new Blob(parts, { type: "application/pdf" });
}
