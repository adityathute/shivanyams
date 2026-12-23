type ExportName = {
  categories: readonly string[];
  count: number;
  slug?: string;
  scope?: string;
  status?: string;
  extension: "json" | "zip" | "csv";
};
let sequence = 0;
function safePart(value: string, limit = 70) {
  return value.toLowerCase().normalize("NFKC").replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, limit).replace(/-$/, "");
}
export function postExportFilename(options: ExportName, now = new Date()) {
  const categories = [...new Set(options.categories.map(value => safePart(value)).filter(Boolean))];
  const category = categories.length === 1 ? categories[0] : categories.length > 1 ? "all-categories" : "posts";
  const count = Math.max(1, Math.floor(options.count));
  const subject = count === 1 && options.slug ? "1-post-" + (safePart(options.slug) || "article") : count + "-posts";
  const timestamp = now.toISOString().replace(/[-:.]/g, "").replace("T", "-");
  const unique = typeof globalThis.crypto?.randomUUID === "function"
    ? globalThis.crypto.randomUUID().slice(0, 8)
    : (++sequence).toString(36);
  return ["shivanyams", category, subject, safePart(options.scope || ""), safePart(options.status || ""), timestamp, unique]
    .filter(Boolean).join("-") + "." + options.extension;
}
