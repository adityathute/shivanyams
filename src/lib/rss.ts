import { getPortalFeatureConfig } from "../features/category-access";
import { SITE_URL, getServerPortalApiBase } from "./seo";
import { isPublicVideoAvailable } from "./video-availability";

export const feedCategories = [
  { slug: "jobs", feature: "jobs", name: "Jobs" },
  { slug: "schemes", feature: "schemes", name: "Schemes" },
  { slug: "exams", feature: "exams", name: "Examinations" },
  { slug: "admit-cards", feature: "admitCards", name: "Admit Cards" },
  { slug: "results", feature: "results", name: "Results" },
  { slug: "guides", feature: "guides", name: "Guides" },
  { slug: "videos", feature: "videos", name: "Videos" },
  { slug: "tools", feature: "tools", name: "Tools" },
] as const;
type Category = typeof feedCategories[number];
type Language = "en" | "mr" | "hi";
type Post = {
  slug?: string; published_at?: string; title_en?: string; title_mr?: string; title_hi?: string;
  summary_en?: string; summary_mr?: string; summary_hi?: string;
  video_details?: { video_url?: string; embed_url?: string } | null;
};
type Entry = { post: Post; category: Category };
const LIMIT = 50;

export function xml(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char]!);
}

function localized(post: Post, field: "title" | "summary", language: Language): string {
  return post[`${field}_${language}`]?.trim() || post[`${field}_en`]?.trim() || "";
}

export function renderFeed(entries: Entry[], category: Category | undefined, language: Language): string {
  const seen = new Set<string>();
  const sorted = entries.filter(({ post, category }) =>
    typeof post.slug === "string" && /^[\p{L}\p{M}\p{N}_-]+$/u.test(post.slug)
    && Number.isFinite(Date.parse(post.published_at || ""))
    && localized(post, "title", language)
    && (category.slug !== "videos" || isPublicVideoAvailable(post)))
    .sort((a,b) => Date.parse(b.post.published_at!) - Date.parse(a.post.published_at!)
      || (a.category.slug + a.post.slug).localeCompare(b.category.slug + b.post.slug));
  const items = [];
  for (const { post, category: group } of sorted) {
    const url = SITE_URL + "/" + group.slug + "/" + encodeURIComponent(post.slug!);
    if (seen.has(url)) continue;
    seen.add(url);
    items.push(`<item><title>${xml(localized(post,"title",language))}</title><link>${xml(url)}</link><guid isPermaLink="true">${xml(url)}</guid><description>${xml(localized(post,"summary",language))}</description><category>${xml(group.name)}</category><pubDate>${new Date(post.published_at!).toUTCString()}</pubDate></item>`);
    if (items.length === LIMIT) break;
  }
  const base = SITE_URL + (category ? "/" + category.slug : "");
  const self = base + "/rss.xml" + (language === "en" ? "" : "?lang=" + language);
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${xml("SHIVANYAMS" + (category ? " — " + category.name : " — Latest Updates"))}</title><link>${xml(base + (category ? "" : "/"))}</link><description>Latest public updates from ShivanyaMS</description><language>${language}</language><atom:link href="${xml(self)}" rel="self" type="application/rss+xml"/>${items.join("")}</channel></rss>`;
}

async function load(category: Category): Promise<Entry[]> {
  const base = getServerPortalApiBase().replace(/\/+$/, "");
  const endpoint = new URL(base + "/content/" + category.slug + "/");
  if (!["http:", "https:"].includes(endpoint.protocol) || endpoint.username || endpoint.password) throw new Error("Invalid feed API");
  const entries: Entry[] = [];
  const visited = new Set<string>();
  let next: URL | null = endpoint;
  // Read the complete public listing because category order may differ from publication order.
  while (next) {
    if (visited.has(next.href) || visited.size >= 1000) throw new Error("Feed pagination limit");
    visited.add(next.href);
    const response = await fetch(next.href, { cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Feed API unavailable");
    const data = await response.json();
    const rows: Post[] = Array.isArray(data) ? data : data?.results;
    if (!Array.isArray(rows) || rows.some(row => !row || typeof row !== "object" || Array.isArray(row))) throw new Error("Invalid feed response");
    entries.push(...rows.map(post => ({ post, category })));
    if (entries.length > 50000) throw new Error("Feed safety limit");
    if (Array.isArray(data) || !data.next) break;
    if (typeof data.next !== "string") throw new Error("Invalid feed pagination");
    const resolved: URL = new URL(data.next, next);
    if (!["http:", "https:"].includes(resolved.protocol) || resolved.pathname !== endpoint.pathname || resolved.username || resolved.password || resolved.hash) throw new Error("Invalid feed pagination");
    next = new URL(endpoint);
    next.search = resolved.search;
  }
  return entries;
}

// Share the five-minute snapshot across language variants and the main feed.
// Only successful anonymous public responses enter this bounded cache.
const snapshots = new Map<string, { expires: number; promise: Promise<Entry[]> }>();
function cached(category: Category): Promise<Entry[]> {
  const existing = snapshots.get(category.slug);
  if (existing && existing.expires > Date.now()) return existing.promise;
  const promise = load(category).catch(error => {
    if (snapshots.get(category.slug)?.promise === promise) snapshots.delete(category.slug);
    throw error;
  });
  snapshots.set(category.slug, { expires: Date.now() + 300000, promise });
  return promise;
}

export async function rssResponse(request: Request, slug?: string): Promise<Response> {
  const language = new URL(request.url).searchParams.get("lang") || "en";
  if (language !== "en" && language !== "mr" && language !== "hi") return new Response("Unsupported language", { status: 400 });
  const enabled = getPortalFeatureConfig();
  const categories = feedCategories.filter(category => enabled[category.feature]);
  const category = categories.find(item => item.slug === slug);
  if (slug && !category) return new Response("Not found", { status: 404 });
  try {
    const entries = (await Promise.all((category ? [category] : categories).map(cached))).flat();
    return new Response(renderFeed(entries, category, language), { headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
    } });
  } catch {
    return new Response("Feed temporarily unavailable", { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "60" } });
  }
}
