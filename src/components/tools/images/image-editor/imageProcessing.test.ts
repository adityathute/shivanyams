/* File Location: shivanyams/src/components/tools/images/image-editor/imageProcessing.test.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 77b35ddd8efc76d5f4d80ddd4002f82c6e5fb9c6
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Node regression tests for dimensions, DPI, rotation, byte-range selection, unsupported format, unreachable ranges and file validation. No dependencies; canvas/browser verification separate.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { findPhotoInRange, photoSettings, pixelDimensions, rotatedSize, setPhotoDensity, validateImageFile, MAX_SOURCE_BYTES, sheetLayout, drawPhotoSheet, portraitAlpha, backgroundColors, runPortraitInference, jpegToPdf } from "./imageProcessing";

test("converts physical units and validates dimensions and limits", () => {
  assert.deepEqual(pixelDimensions(200, 230, "px", 300), { width: 200, height: 230 });
  assert.deepEqual(pixelDimensions(3.5, 4.5, "cm", 300), { width: 413, height: 531 });
  assert.deepEqual(pixelDimensions(35, 45, "mm", 300), { width: 413, height: 531 });
  assert.throws(() => pixelDimensions(0, 200, "px", 300));
  assert.throws(() => pixelDimensions(200.5, 230, "px", 300));
  assert.throws(() => pixelDimensions(5000, 2000, "px", 300));
  assert.throws(() => pixelDimensions(35, 45, "mm", 0));
  assert.throws(() => photoSettings("200", "230", "px", "300", "20", "5", "image/jpeg"));
  assert.deepEqual(photoSettings("200", "230", "px", "300", "5", "20", "image/jpeg"), { width: 200, height: 230, dpi: 300, minBytes: 5120, maxBytes: 20480, format: "image/jpeg" });
});

test("pixel dimensions stay fixed when changing DPI; physical dimensions scale", () => {
  for (const format of ["image/jpeg", "image/png", "image/webp"] as const) {
    const settings = photoSettings("200", "230", "px", "600", "5", "20", format);
    assert.equal(settings.width, 200);
    assert.equal(settings.height, 230);
    assert.equal(settings.dpi, 600);
  }
  assert.deepEqual(pixelDimensions(3.5, 4.5, "cm", 600), { width: 827, height: 1063 });
  assert.throws(() => photoSettings("200", "230", "px", "", "5", "20", "image/jpeg"), /dpi/);
  assert.throws(() => photoSettings("200", "230", "px", "300.5", "5", "20", "image/png"), /dpi/);
});

test("rotation swaps bounding box dimensions at 90 degrees", () => {
  const bounds = rotatedSize(200, 300, 90);
  assert.ok(Math.abs(bounds.width - 300) < 1e-9);
  assert.ok(Math.abs(bounds.height - 200) < 1e-9);
});

const jpeg = (size: number) => new Blob([new Uint8Array(size)], { type: "image/jpeg" });
test("selects an actual blob inside the requested range", async () => {
  const result = await findPhotoInRange(async quality => jpeg(Math.round(2000 + 30000 * quality)), "image/jpeg", 5120, 20480);
  assert.ok(result.size >= 5120 && result.size <= 20480);
  assert.equal(result.size, 20480);
});

test("rejects unreachable range and silent MIME fallback", async () => {
  await assert.rejects(findPhotoInRange(async () => jpeg(1024), "image/jpeg", 5120, 20480), /rangeUnreachable/);
  await assert.rejects(findPhotoInRange(async () => jpeg(30000), "image/jpeg", 5120, 20480), /rangeUnreachable/);
  await assert.rejects(findPhotoInRange(async () => jpeg(10000), "image/webp", 5120, 20480), /format/);
  await assert.rejects(findPhotoInRange(async () => new Blob([new Uint8Array(30000)], { type: "image/png" }), "image/png", 5120, 20480), /rangeUnreachable/);
});

test("sets JFIF density without altering the encoded image payload", async () => {
  const sample = new Uint8Array([255,216,255,224,0,16,74,70,73,70,0,1,1,1,0,96,0,96,0,0,255,217]);
  const updated = new Uint8Array(await (await setPhotoDensity(new Blob([sample], { type: "image/jpeg" }), 300)).arrayBuffer());
  assert.equal(updated.length, sample.length);
  assert.deepEqual(Array.from(updated.slice(13,18)), [1,1,44,1,44]);
  assert.deepEqual(Array.from(updated.slice(18)), Array.from(sample.slice(18)));
});

test("rejects oversized files, unsupported extensions and disguised content", async () => {
  const file = (name: string, type: string, bytes: number[]) => new File([new Uint8Array(bytes)], name, { type });
  await validateImageFile(file("PHOTO.JPG", "image/jpeg", [255, 216, 255, 224]));
  await validateImageFile(file("signature.png", "", [137, 80, 78, 71, 13, 10, 26, 10]));
  await assert.rejects(validateImageFile(file("doc.pdf", "application/pdf", [37, 80, 68, 70])), /fileType/);
  await assert.rejects(validateImageFile(file("jpg", "image/jpeg", [255, 216, 255, 224])), /fileType/);
  await assert.rejects(validateImageFile(file("fake.jpg", "image/jpeg", [37, 80, 68, 70])), /fileType/);
  await assert.rejects(validateImageFile(file("fake.png", "image/jpeg", [255, 216, 255, 224])), /fileType/);
  await assert.rejects(validateImageFile(new File([new Uint8Array(MAX_SOURCE_BYTES + 1)], "large.jpg", { type: "image/jpeg" })), /fileSize/);
  await assert.rejects(validateImageFile(new File([], "empty.jpg", { type: "image/jpeg" })), /source/);
});

test("all four print sheet presets fit, center photos and preserve the blank A4 half", () => {
  const cases = [
    ["4x6-8", 1800, 1200, 4, 2],
    ["4x6-12", 1200, 1800, 3, 4],
    ["a4-half", 2480, 3508, 5, 3],
    ["a4-full", 2480, 3508, 5, 6],
  ] as const;
  for (const [preset, width, height, columns, rows] of cases) {
    const layout = sheetLayout(preset);
    assert.deepEqual([layout.width, layout.height, layout.columns, layout.rows], [width, height, columns, rows]);
    assert.equal(layout.count, columns * rows);
    const right = layout.x + columns * layout.photoWidth + (columns - 1) * layout.gap;
    const bottom = layout.y + rows * layout.photoHeight + (rows - 1) * layout.gap;
    assert.ok(layout.x >= 36 && layout.y >= 36);
    assert.ok(right <= width - 36 && bottom <= layout.areaHeight - 36);
    assert.ok(Math.abs(layout.x - (width - right)) <= 1 && Math.abs(layout.y - (layout.areaHeight - bottom)) <= 1);
    assert.ok(Math.abs(layout.photoWidth / layout.photoHeight - 35 / 45) < 0.003);
    assert.equal(layout.gap, preset.startsWith("a4") ? 59 : 47);
    if (preset.startsWith("a4")) assert.deepEqual([layout.photoWidth, layout.photoHeight], [405, 521]);
    if (preset === "a4-half") assert.ok(bottom < height / 2);
  }
});

test("every printed photo has an inside cutting border without changing sheet geometry", () => {
  for (const preset of ["4x6-8", "4x6-12", "a4-half", "a4-full"] as const) {
    const layout = sheetLayout(preset);
    const photos: number[][] = [];
    const borders: number[][] = [];
    const fills: number[][] = [];
    const photo = {} as HTMLCanvasElement;
    const ctx = {
      fillStyle: "", strokeStyle: "", lineWidth: 0,
      fillRect: (...args: number[]) => fills.push(args),
      drawImage: (_photo: HTMLCanvasElement, ...args: number[]) => photos.push(args),
      strokeRect: (...args: number[]) => borders.push(args),
    };
    drawPhotoSheet(ctx as unknown as CanvasRenderingContext2D, photo, layout);
    assert.deepEqual(fills, [[0, 0, layout.width, layout.height]]);
    assert.equal(photos.length, layout.count);
    assert.equal(borders.length, layout.count);
    assert.equal(ctx.strokeStyle, "#333333");
    assert.equal(ctx.lineWidth, 2);
    photos.forEach(([x, y], i) => {
      assert.deepEqual(borders[i], [x + 1, y + 1, layout.photoWidth - 2, layout.photoHeight - 2]);
      assert.ok(y + layout.photoHeight <= layout.areaHeight);
      if (i % layout.columns > 0) assert.equal(x - photos[i - 1][0] - layout.photoWidth, layout.gap);
      if (i >= layout.columns) assert.equal(y - photos[i - layout.columns][1] - layout.photoHeight, layout.gap);
    });
  }
});

test("portrait inference reclassifies only the XNNPACK notice and restores logging even on failure", () => {
  const errors: unknown[][] = [], infos: unknown[][] = [];
  const previousError = console.error, previousInfo = console.info;
  const error = (...args: unknown[]) => { errors.push(args); };
  console.error = error;
  console.info = (...args: unknown[]) => { infos.push(args); };
  const notice = "INFO: Created TensorFlow Lite XNNPACK delegate for CPU.";
  try {
    assert.equal(runPortraitInference(() => {
      console.error(notice);
      console.error("Real inference error");
      console.error(notice, "additional context");
      return 42;
    }), 42);
    assert.equal(console.error, error);
    assert.deepEqual(infos, [[notice]]);
    assert.deepEqual(errors, [["Real inference error"], [notice, "additional context"]]);
    assert.throws(() => runPortraitInference(() => { throw new Error("inference failure"); }), /inference failure/);
    assert.equal(console.error, error);
  } finally {
    console.error = previousError;
    console.info = previousInfo;
  }
});

test("portrait confidence maps to soft alpha with transparent and opaque endpoints", () => {
  assert.equal(portraitAlpha(0), 0);
  assert.equal(portraitAlpha(0.1), 0);
  assert.equal(portraitAlpha(0.5), 128);
  assert.equal(portraitAlpha(0.9), 255);
  assert.equal(portraitAlpha(1), 255);
  assert.equal(portraitAlpha(NaN), 0);
  assert.ok(portraitAlpha(0.3) > 0 && portraitAlpha(0.3) < portraitAlpha(0.7));
  assert.deepEqual(backgroundColors, { transparent: "transparent", white: "#ffffff", blue: "#3684da", red: "#dc2626" });
});

test("single-image PDF has correct byte offsets and image stream length", async () => {
  const blob = await jpegToPdf(new Blob([new Uint8Array([255, 216, 255, 217])], { type: "image/jpeg" }), 200, 230);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const latin = Array.from(bytes, b => String.fromCharCode(b)).join("");
  assert.equal(blob.type, "application/pdf");
  assert.ok(latin.startsWith("%PDF-1.4"));
  const xref = Number(/startxref\n(\d+)/.exec(latin)?.[1]);
  assert.equal(latin.slice(xref, xref + 4), "xref");
  assert.ok(latin.includes("/Width 200 /Height 230"));
  assert.ok(latin.includes("/Length 4 >>"));
  const lines = latin.slice(xref).split("\n");
  for (let id = 1; id <= 5; id++) assert.ok(latin.slice(Number(lines[id + 2].slice(0, 10))).startsWith(id + " 0 obj"));
});
