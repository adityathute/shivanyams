import type { MetadataRoute } from "next";
import { isPublicVideoAvailable } from "../lib/video-availability";
import { getPortalFeatureConfig } from "../features/category-access";
import { SITE_URL, getServerPortalApiBase } from "../lib/seo";

export const revalidate = 300;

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

type ApiPost = { featured_image_url?: string; video_details?: { video_url?: string; embed_url?: string; thumbnail_url?: string } | null; slug?: string; updated_at?: string; published_at?: string; meta_keywords?: string[] };
type ApiPage = { results?: ApiPost[]; next?: string | null };

async function getPublishedPosts(kind: string): Promise<ApiPost[]> {
  const apiBase = getServerPortalApiBase();
  if (!apiBase) throw new Error("[sitemap] Portal API URL is not configured");

  const firstUrl = `${apiBase.replace(/\/+$/, "")}/content/${kind}/`;
  let origin: string;
  try {
    origin = new URL(firstUrl).origin;
  } catch {
    throw new Error("[sitemap] Invalid Portal API URL");
  }
  const posts: ApiPost[] = [];
  const visited = new Set<string>();
  let nextUrl: string | null = firstUrl;

  while (nextUrl && visited.size < 1000 && posts.length < 49000) {
    if (visited.has(nextUrl)) break;
    visited.add(nextUrl);

    try {
      const response = await fetch(nextUrl, { cache: "no-store", signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json() as ApiPage | ApiPost[];
      if (Array.isArray(payload)) {
        posts.push(...payload);
        break;
      }

      if (!Array.isArray(payload?.results)) throw new Error("Invalid API response");
      posts.push(...payload.results);
      if (!payload.next) break;

      const resolved: URL = new URL(payload.next, nextUrl);
      if (resolved.origin !== origin) {
        // DRF may return its public proxy origin while the server uses an internal API URL.
        if (resolved.pathname !== new URL(firstUrl).pathname) throw new Error("Unexpected pagination path");
        const localPage = new URL(firstUrl);
        localPage.search = resolved.search;
        nextUrl = localPage.toString();
        continue;
      }
      nextUrl = resolved.toString();
    } catch (error) {
      throw new Error(`[sitemap] Failed to load ${kind} from ${new URL(firstUrl).origin}. Check the portal API server and configured port.`, { cause: error });
    }
  }

  return posts;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: SITE_URL },
    { url: `${SITE_URL}/about` },
    { url: `${SITE_URL}/contact` },
    { url: `${SITE_URL}/privacy` },
    { url: `${SITE_URL}/terms` },
    { url: `${SITE_URL}/disclaimer` },
    { url: `${SITE_URL}/feedback` },
    { url: `${SITE_URL}/updates` },
    { url: `${SITE_URL}/sitemap` },
    { url: `${SITE_URL}/tags` },
  ];

  const enabled = getPortalFeatureConfig();
  const activeCategories = categories.filter((category) => enabled[category.feature]);

  const seen = new Set(entries.map(entry => entry.url));
  const tags = new Set<string>();
  const results = await Promise.allSettled(activeCategories.map(async category => ({ category, posts: await getPublishedPosts(category.kind) })));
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
      if (typeof post.slug !== "string" || !post.slug.trim()) continue;
      const url = `${SITE_URL}${category.path}/${encodeURIComponent(post.slug)}`;
      if (seen.has(url)) continue;
      seen.add(url);
      for (const tag of Array.isArray(post.meta_keywords) ? post.meta_keywords : []) {
        if (typeof tag !== "string") continue;
        const slug = tag.normalize("NFKD").toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
        if (slug) tags.add(slug);
      }
      const lastModifiedValue = post.updated_at || post.published_at;
      const lastModified = lastModifiedValue
        ? new Date(lastModifiedValue)
        : undefined;
      entries.push({
        url,
        ...(lastModified && !Number.isNaN(lastModified.getTime())
          ? { lastModified }
          : {}),
      });
      if (entries.length >= 49990) return entries;
    }
  }

  for (const tag of tags) {
    if (entries.length >= 49990) break;
    const url = `${SITE_URL}/tags/${encodeURIComponent(tag)}`;
    if (!seen.has(url)) { seen.add(url); entries.push({ url }); }
  }
  return entries;
}
