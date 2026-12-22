/* File Location: shivanyams/src/app/sitemap.ts
 * Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2)
 * Repository Commit: 2ba117b036d7b4adfc1e74accb8c80624eadf98a
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Exclude noindex tag routes; retain public category pagination and production failure behavior. Runtime pending.
 */
import type { MetadataRoute } from "next";
import { isPublicVideoAvailable } from "../lib/video-availability";
import { getPortalFeatureConfig } from "../features/category-access";
import { SITE_URL, getServerPortalApiBase } from "../lib/seo";

import { createRevisionSnapshotCache, mapWithConcurrency } from "../lib/portal-refresh";

// Cache only a successful complete public sitemap, in the running server.
const readSitemap = createRevisionSnapshotCache<MetadataRoute.Sitemap>(300_000);

// Resolve the API at request time rather than during a production build.
export const dynamic = "force-dynamic";

const categories = [
  { feature: "jobs", kind: "jobs", path: "/jobs" },
  { feature: "schemes", kind: "schemes", path: "/schemes" },
  { feature: "exams", kind: "exams", path: "/exams" },
  { feature: "admitCards", kind: "admit-cards", path: "/admit-cards" },
  { feature: "results", kind: "results", path: "/results" },
  { feature: "guides", kind: "guides", path: "/guides" },
  { feature: "videos", kind: "videos", path: "/videos" },
  { feature: "tools", kind: "tools", path: "/tools" },
] as const;

type ApiPost = { featured_image_url?: string; video_details?: { video_url?: string; embed_url?: string; thumbnail_url?: string } | null; slug?: string; updated_at?: string; published_at?: string };
type ApiPage = { results?: ApiPost[]; next?: string | null };

async function getPublishedPosts(kind: string): Promise<ApiPost[]> {
  const apiBase = getServerPortalApiBase();
  if (!apiBase) throw new Error("[sitemap] Portal API URL is not configured");

  const firstUrl = `${apiBase.replace(/\/+$/, "")}/content/${kind}/`;
  const endpoint = new URL(firstUrl);
  if (!["http:", "https:"].includes(endpoint.protocol) || endpoint.username || endpoint.password) {
    throw new Error("[sitemap] Invalid Portal API URL");
  }
  const posts: ApiPost[] = [];
  const visited = new Set<string>();
  let nextUrl: string | null = firstUrl;

  while (nextUrl) {
    if (visited.has(nextUrl)) throw new Error("[sitemap] Pagination cycle");
    if (visited.size >= 1000) throw new Error("[sitemap] Pagination safety limit exceeded");
    visited.add(nextUrl);

    try {
      const response = await fetch(nextUrl, { cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json() as ApiPage | ApiPost[];
      const rows = Array.isArray(payload) ? payload : payload?.results;
      if (!Array.isArray(rows)) throw new Error("Invalid API response");
      if (rows.some(row => !row || typeof row !== "object" || Array.isArray(row))) throw new Error("Invalid post record");
      if (posts.length + rows.length > 50000) throw new Error("Sitemap URL limit exceeded");
      posts.push(...rows);
      if (Array.isArray(payload) || payload.next == null || payload.next === "") break;
      if (typeof payload.next !== "string") throw new Error("Invalid pagination link");

      const resolved = new URL(payload.next, nextUrl);
      if (!["http:", "https:"].includes(resolved.protocol) || resolved.username || resolved.password || resolved.hash || resolved.pathname !== endpoint.pathname) {
        throw new Error("Unexpected pagination URL");
      }
      // DRF may emit the public proxy origin; always request the configured API.
      const localPage = new URL(endpoint);
      localPage.search = resolved.search;
      nextUrl = localPage.toString();
    } catch (error) {
      throw new Error(`[sitemap] Failed to load ${kind} from ${new URL(firstUrl).origin}. Check the portal API server and configured port.`, { cause: error });
    }
  }

  return posts;
}

async function buildSitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/` },
    { url: `${SITE_URL}/about` },
    { url: `${SITE_URL}/contact` },
    { url: `${SITE_URL}/privacy` },
    { url: `${SITE_URL}/terms` },
    { url: `${SITE_URL}/disclaimer` },
    { url: `${SITE_URL}/feedback` },
    { url: `${SITE_URL}/updates` },
    { url: `${SITE_URL}/useful-links` },
    { url: `${SITE_URL}/sitemap` },
  ];

  const enabled = getPortalFeatureConfig();
  const activeCategories = categories.filter((category) => enabled[category.feature]);

  const seen = new Set(entries.map(entry => entry.url));
  const results = await mapWithConcurrency(activeCategories, 2, async category => {
    try { return { status: "fulfilled" as const, value: { category, posts: await getPublishedPosts(category.kind) } }; }
    catch (reason) { return { status: "rejected" as const, reason }; }
  });
  const failures = results.filter(result => result.status === "rejected");
  if (failures.length) {
    console.warn(`[sitemap] ${failures.length} category requests failed. Verify the portal API is running.`, failures[0].reason);
    // Never publish an incomplete sitemap as a successful production response.
    if (process.env.NODE_ENV !== "development") throw new Error("Portal API unavailable; sitemap generation failed");
  }
  const content = results.flatMap((result, index) => result.status === "fulfilled" ? [result.value] : [{ category: activeCategories[index], posts: [] as ApiPost[] }]);
  for (const { category, posts } of content) {
    entries.push({
      url: `${SITE_URL}${category.path}`,
    });

    for (const post of posts) {
      if (category.kind === "videos" && !isPublicVideoAvailable(post)) continue;
      if (typeof post.slug !== "string" || !post.slug || !/^[\p{L}\p{M}\p{N}_-]+$/u.test(post.slug)) continue;
      const url = `${SITE_URL}${category.path}/${encodeURIComponent(post.slug)}`;
      if (seen.has(url)) continue;
      seen.add(url);
      const lastModified = [post.updated_at, post.published_at]
        .filter((value): value is string => typeof value === "string" && Boolean(value.trim()))
        .map(value => new Date(value))
        .find(value => Number.isFinite(value.getTime()));
      entries.push({
        url,
        ...(lastModified && !Number.isNaN(lastModified.getTime())
          ? { lastModified }
          : {}),
      });
      if (entries.length > 50000) throw new Error("[sitemap] Split into sitemap files before exceeding 50,000 URLs");
    }
  }

  if (entries.length > 50000) throw new Error("[sitemap] Sitemap URL limit exceeded");
  return entries;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Keep development live; never cache a partial or failed production sitemap.
  if (process.env.NODE_ENV === "development") return buildSitemap();
  const key = JSON.stringify([SITE_URL, getServerPortalApiBase(), getPortalFeatureConfig()]);
  return readSitemap(key, buildSitemap, () => true);
}
