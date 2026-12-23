// Read-only diagnostics for the local production build. Never execute Flight scripts.
const origin = new URL(process.argv[2] || "http://127.0.0.1:3000");
if (origin.protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(origin.hostname)) {
  throw new Error("Use a local HTTP origin only.");
}
const response = await fetch(new URL("/", origin), { signal: AbortSignal.timeout(60000) }).catch(error => { throw new Error("Cannot reach local frontend; run npm run start in another terminal (" + (error.cause?.code || error.message) + ")."); });
if (!response.ok) throw new Error("Homepage HTTP " + response.status);
const html = await response.text();
const pieces = [];
for (const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
  const push = match[1].match(/^\s*self\.__next_f\.push\((\[[\s\S]*\])\)\s*;?\s*$/);
  if (!push) continue;
  const entry = JSON.parse(push[1]);
  if (entry[0] === 1 && typeof entry[1] === "string") pieces.push(Buffer.from(entry[1], "utf8"));
  if (entry[0] === 3 && typeof entry[1] === "string") pieces.push(Buffer.from(entry[1], "base64"));
}
const bytes = Buffer.concat(pieces);
if (!bytes.length) throw new Error("No inline Flight data found.");
// Flight model rows are newline-delimited; large string rows use byte lengths.
const rows = new Map();
let offset = 0;
while (offset < bytes.length) {
  if (bytes[offset] === 10 || bytes[offset] === 13) { offset++; continue; }
  const colon = bytes.indexOf(58, offset);
  if (colon < 0) break;
  const id = bytes.subarray(offset, colon).toString();
  // React emits unnumbered hint/control rows such as :HL and :HP.
  if (!/^[a-f0-9]*$/i.test(id)) throw new Error("Unrecognized Flight row at byte " + offset + " (invalid header length " + id.length + ").");
  const start = colon + 1;
  const tag = String.fromCharCode(bytes[start]);
  if ("TAOobUSsLlGgMmV".includes(tag)) {
    const comma = bytes.indexOf(44, start + 1);
    const length = comma < 0 ? "" : bytes.subarray(start + 1, comma).toString();
    const count = /^[a-f0-9]+$/i.test(length) ? Number.parseInt(length, 16) : NaN;
    if (comma < 0 || !Number.isSafeInteger(count) || count < 0 || comma + 1 + count > bytes.length) {
      throw new Error("Invalid Flight string row.");
    }
    if (tag === "T" && id) rows.set(id, { text: bytes.subarray(comma + 1, comma + 1 + count).toString() });
    offset = comma + 1 + count;
    continue;
  }
  const newline = bytes.indexOf(10, start);
  const end = newline < 0 ? bytes.length : newline;
  const body = bytes.subarray(start, end).toString();
  if (id) {
    try { rows.set(id, { model: JSON.parse(body) }); } catch { /* Non-model row. */ }
  }
  offset = end + 1;
}
function resolve(value) {
  if (typeof value !== "string") return value;
  if (value.startsWith("$$")) return value.slice(1);
  const match = value.match(/^\$([a-f0-9]+)$/i);
  const row = match && rows.get(match[1]);
  if (!row) return value;
  return row.text ?? row.model ?? value;
}
function expand(value, depth = 0) {
  if (depth > 40) return value;
  value = resolve(value);
  if (Array.isArray(value)) return value.map(item => expand(item, depth + 1));
  if (value && typeof value === "object") return Object.fromEntries(
    Object.entries(value).map(([key, child]) => [key, expand(child, depth + 1)]),
  );
  return value;
}
function findCatalogue(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 40) return null;
  if (!Array.isArray(value)) {
    if (value.catalogueEncoding === 1) {
      const packed = expand(value);
      function unpack(entry) {
        if (!Array.isArray(entry)) return entry;
        const tag = entry[0];
        if (tag === -1) return entry.slice(1).map(unpack);
        if (tag === -2) return packed.strings[entry[1]];
        if (tag === -3) return entry[1].replace(/~~|~([0-9a-z]+);/g, (token, id) => {
          if (token === "~~") return "~";
          const word = packed.words?.[Number.parseInt(id, 36)];
          if (word === undefined) throw new Error("Invalid catalogue word reference.");
          return word;
        });
        if (!Number.isInteger(tag) || !Array.isArray(packed.shapes[tag])) {
          throw new Error("Unrecognized packed catalogue shape.");
        }
        return Object.fromEntries(packed.shapes[tag].map((key, index) => [key, unpack(entry[index + 1])]));
      }
      const decoded = unpack(packed.data);
      if (Array.isArray(decoded?.items) && Array.isArray(decoded?.videos)) return { ...decoded, alreadyExpanded: true };
    }
    const items = resolve(value.items);
    const videos = resolve(value.videos);
    if (Array.isArray(items) && Array.isArray(videos) && typeof value.loading === "boolean") {
      return { items, videos };
    }
  }
  for (const child of Object.values(value)) {
    const found = findCatalogue(child, depth + 1);
    if (found) return found;
  }
  return null;
}
let catalogue;
for (const row of rows.values()) {
  catalogue = findCatalogue(row.model);
  if (catalogue) break;
}
if (!catalogue) throw new Error("Catalogue model not found in this Flight format.");
const fields = new Map();
const categories = new Map();
const size = value => Buffer.byteLength(JSON.stringify(value) ?? "");
for (const raw of catalogue.items) {
  const item = catalogue.alreadyExpanded ? raw : expand(raw);
  if (!item || typeof item !== "object" || Array.isArray(item)) continue;
  for (const [key, value] of Object.entries(item)) {
    fields.set(key, (fields.get(key) || 0) + size(value) + size(key) + 2);
  }
  const type = item.type || "unknown";
  const previous = categories.get(type) || { count: 0, bytes: 0 };
  previous.count++;
  previous.bytes += size(item);
  categories.set(type, previous);
}
const kb = n => Number((n / 1024).toFixed(1));
console.log("Homepage decoded HTML KiB:", kb(Buffer.byteLength(html)));
console.log("Decoded Flight stream KiB:", kb(bytes.length));
console.log("Catalogue items:", catalogue.items.length, "| Videos:", catalogue.videos.length);
console.log("Top-level catalogue fields (estimated expanded JSON KiB):");
console.table([...fields].sort((a,b) => b[1]-a[1]).map(([field, n]) => ({ field, KiB: kb(n) })));
console.log("Catalogue categories:");
console.table([...categories].map(([category, value]) => ({ category, count: value.count, KiB: kb(value.bytes) })));
console.log("Expanded JSON field estimates are not actual wire bytes; shared references and escaping can change totals.");
