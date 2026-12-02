/* File Location: shivanyams/scripts/prepare-pdf-assets.mjs
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: cc7d8c81efdbe508273d55d6a5f6a7313f53b323
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Copies pinned local PDF and portrait segmentation runtime distributions and license files to same-origin public assets before dev/build; generated binaries are ignored. Portrait model is loaded on demand by the client.
 */
import { mkdir, copyFile, readdir } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, "public/pdf-engine/vendor");
await mkdir(out, { recursive: true });
const packages = [
  { name: "@neslinesli93/qpdf-wasm", files: [["dist/qpdf.js", "qpdf.js"], ["dist/qpdf.wasm", "qpdf.wasm"]] },
  { name: "pdf-lib", files: [["dist/pdf-lib.min.js", "pdf-lib.min.js"]] },
];
for (const item of packages) {
  const directory = resolve(root, "node_modules", item.name);
  for (const [source, destination] of item.files) await copyFile(resolve(directory, source), resolve(out, destination));
  for (const name of await readdir(directory)) {
    if (/^(license|notice|copying|third.party)/i.test(name)) {
      await copyFile(resolve(directory, name), resolve(out, item.name.replace(/[@/]/g, "-") + "-" + name));
    }
  }
}

// Serve the matching MediaPipe runtime locally; fetch only the pinned model on demand.
const portraitDirectory = resolve(root, "node_modules/@mediapipe/tasks-vision");
const portraitOut = resolve(root, "public/portrait-engine/vendor");
await mkdir(portraitOut, { recursive: true });
for (const name of await readdir(resolve(portraitDirectory, "wasm"))) {
  if (/\.(js|wasm)$/.test(name)) await copyFile(resolve(portraitDirectory, "wasm", name), resolve(portraitOut, name));
}
for (const name of await readdir(portraitDirectory, { withFileTypes: true })) {
  if (name.isFile() && /^(license|notice|copying|third.party)/i.test(name.name)) await copyFile(resolve(portraitDirectory, name.name), resolve(portraitOut, name.name));
}
