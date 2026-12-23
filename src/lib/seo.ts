/* File Location: shivanyams/src/lib/seo.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 387c5b5fc7cb569f6bf71530a502edd921c03422
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Step 1: bounded anonymous SSR cache keyed by current content revision; preserve full client pagination on incomplete snapshots, overlay current view counts. Metadata/detail fetch policy unchanged. UI/SDK/custom/CSS: 0.
 * Cleanup Info: Removed unused getPublicCategoryItems wrapper only; active public pagination, post mapping, SSR data, video filters, metadata and caching unchanged. UI/SDK/CSS: 0. Local checks pending.
 */
import type { Metadata } from "next";
import { isPublicVideoAvailable, getVideoThumbnail, validVideoUrl } from "./video-availability";
import { cookies, headers } from "next/headers";
import { PUBLIC_LOCALE_HEADER, isPublicLocale } from "./public-locale";
import { localizedListingText, type ListingMetadataKey } from "./localized-listing-seo";
import { localizedPostText, localizedPreviewPolicy } from "./localized-post-seo";
import { notFound } from "next/navigation";
import { cache } from "react";
import { isPortalCategoryEnabled } from "../features/category-access";
import { mapPost } from "./portal-content";
import { compactHomeListingItem, PORTAL_SNAPSHOT_MAX_AGE_MS, applyViewCounts, createBoundedPublicCache, createRevisionSnapshotCache, createScopedRevisionSnapshotCache, isCompletePortalPage, mapWithConcurrency, compactListingDetail, compactAdmitListingRelations, SCHEME_LISTING_DETAIL_FIELDS_TO_OMIT } from "./portal-refresh";
import type { ApiPost, Item, ItemType, PortalData, Video } from "../components/portal/data/portal-data";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.shivanyams.com"
).replace(/\/+$/, "");

type ContentKind =
  | "jobs"
  | "schemes"
  | "exams"
  | "admit-cards"
  | "results"
  | "guides"
  | "videos"
  | "tools";

const categoryDetails: Record<ContentKind, { title: string; description: string; path: string }> = {
  jobs: {
    title: "Latest Government and Public Sector Jobs in India",
    description: "Explore government and public-sector job notifications, vacancies, qualifications, eligibility, important dates and official application links in India.",
    path: "/jobs",
  },
  schemes: {
    title: "Government Schemes, Benefits and Eligibility",
    description: "Explore government schemes in India, their benefits, eligibility criteria, application process, required documents and official sources for public assistance.",
    path: "/schemes",
  },
  exams: {
    title: "Government Exam Notifications and Exam Dates",
    description: "Find government examination notifications, schedules, eligibility, exam patterns, application information and official updates for recruitment and entrance exams.",
    path: "/exams",
  },
  "admit-cards": {
    title: "Latest Exam Admit Cards and Hall Tickets",
    description: "Find examination admit card release updates, hall ticket download links, exam dates, instructions and official sources for recruitment and entrance examinations.",
    path: "/admit-cards",
  },
  results: {
    title: "Latest Government Exam Results and Merit Lists",
    description: "Check government and recruitment examination results, merit lists, result notices, important dates and official links for accessing published exam results.",
    path: "/results",
  },
  guides: {
    title: "Government Service Guides and Online Tutorials",
    description: "Read practical step-by-step guides for applications, identity documents, government services and everyday online processes in English, Marathi and Hindi.",
    path: "/guides",
  },
  videos: {
    title: "Helpful Videos for Government and Digital Services",
    description: "Watch helpful tutorials about government schemes, applications, documents and digital services, with practical guidance for completing everyday online tasks.",
    path: "/videos",
  },
  tools: {
    title: "Free Online PDF, Image and Everyday Digital Tools",
    description: "Use free online tools for PDF documents, images, signatures, QR codes and calculations to simplify everyday digital tasks and public-service applications.",
    path: "/tools",
  },
};

const featureKey: Record<ContentKind, string> = {
  jobs: "jobs",
  schemes: "schemes",
  exams: "exams",
  "admit-cards": "admit-cards",
  results: "results",
  guides: "guides",
  videos: "videos",
  tools: "tools",
};

function metadataForDisabledCategory(path: string): Metadata {
  return {
    alternates: { canonical: path },
    robots: { index: false, follow: false },
  };
}

export function getStaticPageMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      url: path,
      title,
      description,
      siteName: "SHIVANYAMS",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

function baseCategoryPageMetadata(kind: ContentKind): Metadata {
  const category = categoryDetails[kind];
  if (!isPortalCategoryEnabled(featureKey[kind])) {
    return metadataForDisabledCategory(category.path);
  }

  return {
    title: category.title,
    description: category.description,
    alternates: { canonical: category.path },
    openGraph: {
      type: "website",
      url: category.path,
      title: category.title,
      description: category.description,
      siteName: "SHIVANYAMS",
    },
    twitter: {
      card: "summary_large_image",
      title: category.title,
      description: category.description,
    },
  };
}

async function applyLocalizedListingMetadata(meta: Metadata, key: ListingMetadataKey): Promise<Metadata> {
  const locale = await requestPublicLocale();
  const translated = localizedListingText(key, locale);
  if (!translated) return meta;
  return {
    ...meta, ...translated,
    robots: { index: false, follow: true },
    openGraph: { ...meta.openGraph, ...translated },
    twitter: { ...meta.twitter, ...translated },
  };
}

export async function getCategoryPageMetadata(kind: ContentKind): Promise<Metadata> {
  const meta = baseCategoryPageMetadata(kind);
  return isPortalCategoryEnabled(featureKey[kind]) ? applyLocalizedListingMetadata(meta, kind) : meta;
}

export function getHomePageMetadata(): Promise<Metadata> {
  return applyLocalizedListingMetadata(getStaticPageMetadata(
    "Government Jobs, Schemes & Public Updates",
    "Latest government job notifications, schemes, examination updates, results, admit cards and useful public-service guides.",
    "/",
  ), "home");
}

async function requestPublicLocale() {
  if (process.env.NEXT_PUBLIC_PORTAL_LOCALIZED_ROUTES !== "1") return null;
  const locale = (await headers()).get(PUBLIC_LOCALE_HEADER);
  return isPublicLocale(locale) ? locale : null;
}

async function guideLanguage() {
  const routeLocale = await requestPublicLocale();
  if (routeLocale) return routeLocale;
  const value = (await cookies()).get("shivanya-language")?.value;
  return value === "mr" || value === "hi" ? value : "en";
}

export async function getGuideListingMetadata(): Promise<Metadata> {
  const meta = await getCategoryPageMetadata("guides");
  if (await requestPublicLocale()) return meta;
  if (!isPortalCategoryEnabled("guides")) return meta;
  const language = await guideLanguage();
  const titles = {
    en: categoryDetails.guides.title,
    mr: "सरकारी सेवा, ऑनलाइन अर्ज आणि उपयुक्त मार्गदर्शक",
    hi: "सरकारी सेवाओं, ऑनलाइन आवेदन और उपयोगी मार्गदर्शिकाएं",
  };
  const descriptions = {
    en: categoryDetails.guides.description,
    mr: "सरकारी अर्ज, आधार व इतर कागदपत्रे, ऑनलाइन सेवा आणि दैनंदिन डिजिटल कामांसाठी मराठीत टप्प्याटप्प्याने उपयुक्त मार्गदर्शन व माहिती वाचा.",
    hi: "सरकारी आवेदन, आधार और अन्य दस्तावेज़, ऑनलाइन सेवाओं तथा रोजमर्रा के डिजिटल कार्यों के लिए हिंदी में चरणबद्ध उपयोगी मार्गदर्शन और जानकारी पढ़ें।",
  };
  const title = titles[language];
  const description = descriptions[language];
  return {
    ...meta, title, description, openGraph: { ...meta.openGraph, title, description },
    twitter: { ...meta.twitter, title, description }
  };
}

function getText(...values: (string | undefined)[]): string {
  return values.find((value) => Boolean(value?.trim()))?.trim() || "";
}

function getKeywords(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const keywords = value.filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
  return keywords.length ? keywords : undefined;
}

export function getServerPortalApiBase(): string {
  return (process.env.PORTAL_API_URL?.trim() || process.env.NEXT_PUBLIC_PORTAL_API_URL?.trim() || process.env.NEXT_PUBLIC_API_URL?.trim() || (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8001/api/v1/portal" : "")).replace(/\/+$/, "");
}

type PublicPostResult = ApiPost | null | undefined;
const publicArticleCache = createBoundedPublicCache<PublicPostResult>(60_000, 128, 16 * 1024 * 1024);

async function loadPublicPost(apiBase: string, kind: ContentKind, slug: string): Promise<PublicPostResult> {

  try {
    const url = `${apiBase.replace(/\/+$/, "")}/content/${kind}/${encodeURIComponent(slug)}/`;
    // Anonymous only: never forward viewer cookies or authorization.
    const response = await fetch(url, { cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(15000) });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const post = await response.json() as ApiPost;
    if (!post?.slug) throw new Error("Invalid post response");
    return kind === "videos" && !isPublicVideoAvailable(post) ? null : post;
  } catch (error) {
    console.warn("[seo] Public post API unavailable:", kind, error);
    return undefined;
  }
}

const fetchPublicPost = cache(async (kind: ContentKind, slug: string): Promise<PublicPostResult> => {
  const apiBase = getServerPortalApiBase();
  if (!apiBase) return undefined;
  const load = () => loadPublicPost(apiBase, kind, slug);
  if (process.env.NODE_ENV === "development") return load();
  const version = await readPublicRevision(apiBase);
  // Do not serve old data when publication state cannot be checked.
  if (!version) return load();
  const post = await publicArticleCache(JSON.stringify([apiBase, version.revision, kind, slug]), load, value => Boolean(value));
  if (!post) return post;
  const count = version.view_counts[String(post.id)];
  return Number.isSafeInteger(count) && count >= 0 ? { ...post, views_count: count } : post;
});

const itemTypes: Record<ContentKind, ItemType> = {
  jobs: "job",
  schemes: "scheme",
  exams: "examination",
  "admit-cards": "admit",
  results: "result",
  guides: "guide",
  videos: "video",
  tools: "tool",
};

export async function getPublicPostItem(
  kind: ContentKind,
  slug: string,
): Promise<Item | null> {
  if (!isPortalCategoryEnabled(featureKey[kind])) return null;
  const post = await fetchPublicPost(kind, slug);
  if (post === null) notFound();
  if (post === undefined) throw new Error("Public post API unavailable");
  return post ? mapPost(post, itemTypes[kind]) : null;
}

async function fetchPublicPosts(
  kind: ContentKind,
  limit: number,
  includeAdmitSchedule = false,
): Promise<{ posts: ApiPost[]; complete: boolean } | null> {
  const apiBase = getServerPortalApiBase();
  if (!apiBase) return null;

  // Preserve the SSR row limit while avoiding five sequential job-list requests.
  // Older backends ignore page_size; existing pagination remains the fallback.
  const firstUrl = `${apiBase.replace(/\/+$/, "")}/content/${kind}/?compact=1${includeAdmitSchedule ? "" : "&ssr=1"}&page_size=${Math.min(limit, 50)}`;
  let origin: string;
  try {
    origin = new URL(firstUrl).origin;
  } catch {
    return null;
  }

  const posts: ApiPost[] = [];
  const visited = new Set<string>();
  let nextUrl: string | null = firstUrl;

  while (nextUrl && visited.size < 20 && posts.length < limit) {
    if (visited.has(nextUrl)) return null;
    visited.add(nextUrl);

    try {
      const response = await fetch(nextUrl, { cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(15000) });
      if (!response.ok) return null;
      const payload = await response.json() as ApiPost[] | { results?: ApiPost[]; next?: string | null };
      const remaining = limit - posts.length;
      if (Array.isArray(payload)) {
        posts.push(...payload.slice(0, remaining));
        return { posts, complete: isCompletePortalPage(payload.length, remaining, false) };
      }
      if (!payload || !Array.isArray(payload.results)) return null;
      if (payload.next != null && typeof payload.next !== "string") return null;

      posts.push(...payload.results.slice(0, remaining));
      if (!payload.next) return { posts, complete: isCompletePortalPage(payload.results.length, remaining, false) };
      if (posts.length >= limit) return { posts, complete: false };

      const resolved = new URL(payload.next, firstUrl);
      if (resolved.origin !== origin) {
        // DRF can emit a public URL while SSR is using the internal API origin.
        const localPage = new URL(firstUrl);
        if (resolved.pathname !== localPage.pathname) return null;
        localPage.search = resolved.search;
        nextUrl = localPage.toString();
      } else {
        nextUrl = resolved.toString();
      }
    } catch {
      return null;
    }
  }

  return { posts, complete: false };
}

const portalContentKinds: {
  kind: ContentKind;
  type: ItemType;
}[] = [
    { kind: "jobs", type: "job" },
    { kind: "schemes", type: "scheme" },
    { kind: "exams", type: "examination" },
    { kind: "admit-cards", type: "admit" },
    { kind: "results", type: "result" },
    { kind: "guides", type: "guide" },
    { kind: "videos", type: "video" },
    { kind: "tools", type: "tool" },
  ];

/**
 * Compact nullable properties in populated SSR detail objects only.
 * Keep arrays, empty strings, false and zero intact: listing filters and
 * multilingual fallbacks may depend on those values.
 */
function omitNullishDetailProperties<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((entry) => omitNullishDetailProperties(entry)) as T;
  }
  if (value === null || typeof value !== "object") return value;
  const compact: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (entry !== null && entry !== undefined) {
      compact[key] = omitNullishDetailProperties(entry);
    }
  }
  return compact as T;
}

type PublicPortalSnapshot = { data: PortalData; complete: boolean };
// A failed list refresh may reuse a previously successful snapshot only if
// the revision check succeeded and still matches. Never extend its lifetime
// on failure, and never use this path for unversioned reads.
const SAME_REVISION_RECOVERY_MS = 60_000;
const publicSnapshotCache = createScopedRevisionSnapshotCache<PublicPortalSnapshot>(
  PORTAL_SNAPSHOT_MAX_AGE_MS, 10, Date.now, SAME_REVISION_RECOVERY_MS,
);
const admitScheduleSnapshotCache = createRevisionSnapshotCache<PublicPortalSnapshot>(PORTAL_SNAPSHOT_MAX_AGE_MS, Date.now, SAME_REVISION_RECOVERY_MS);
// Share successful anonymous revision checks for at most five seconds.
// Never cache a failed revision or an unversioned fallback.
const publicRevisionInFlight = createRevisionSnapshotCache<Awaited<ReturnType<typeof fetchPublicRevision>>>(5_000);
const publicFallbackInFlight = createScopedRevisionSnapshotCache<PublicPortalSnapshot>(0, 10);

async function fetchPublicRevision(apiBase: string): Promise<{ revision: string; view_counts: Record<string, number> } | null> {
  try {
    const response = await fetch(`${apiBase}/content-revision/`, {
      cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const payload = await response.json();
    if (typeof payload?.revision !== "string" || !/^[a-f0-9]{64}$/.test(payload.revision)
      || !payload.view_counts || typeof payload.view_counts !== "object" || Array.isArray(payload.view_counts)) return null;
    return { revision: payload.revision, view_counts: payload.view_counts };
  } catch {
    return null;
  }
}

function readPublicRevision(apiBase: string) {
  if (process.env.NODE_ENV === "development") return fetchPublicRevision(apiBase);
  return publicRevisionInFlight(apiBase, () => fetchPublicRevision(apiBase), value => value !== null);
}

// Routine timing is development-only by default; explicit 1 enables diagnostics
// in production and explicit 0 disables routine logs in development.
function logPortalSsr(message: string, elapsedMs: number, failed: boolean, slowThresholdMs: number) {
  if (failed || elapsedMs >= slowThresholdMs) {
    console.warn("[portal-ssr] " + message);
  } else if (process.env.PORTAL_SSR_TIMING === "1" ||
    (process.env.NODE_ENV === "development" && process.env.PORTAL_SSR_TIMING !== "0")) {
    console.info("[portal-ssr] " + message);
  }
}

async function loadPublicPortalSnapshot(enabledKinds: typeof portalContentKinds, includeAdmitSchedule = false): Promise<PublicPortalSnapshot> {
  // Avoid a catalogue refresh occupying every API slot on small deployments.
  // Limit only SSR category loads; pagination and response contents stay intact.
  const results = await mapWithConcurrency(enabledKinds, 2, async (entry) => {
    const started = performance.now();
    const admitSchedule = includeAdmitSchedule && entry.kind === "admit-cards";
    const page = await fetchPublicPosts(entry.kind, admitSchedule ? 50 : entry.kind === "jobs" ? 100 : 20, admitSchedule);
    const elapsed = performance.now() - started;
    logPortalSsr(`${entry.kind}: ${Math.round(elapsed)} ms; rows=${page?.posts.length ?? 0}; success=${page !== null}`, elapsed, page === null, 1000);
    return { ...entry, page };
  });

  const items: Item[] = [];
  const videos: Video[] = [];
  const failedTypes: ItemType[] = [];

  results.forEach(({ type, page }) => {
    if (!page) {
      failedTypes.push(type);
      return;
    }

    page.posts.forEach((post) => {
      if (type === "video" && !isPublicVideoAvailable(post)) return;
      // SSR listing rows are not complete article objects. Browser catalogue
      // refresh restores the full fields and searchable content.
      const item: Item = { ...mapPost(post, type, false), listingOnly: true };
      delete item.body;
      delete item.body_en;
      delete item.body_mr;
      delete item.body_hi;
      delete item.faqs;
      delete item.required_documents;
      delete item.photo_requirements;
      delete item.signature_requirements;
      const admitRelations = includeAdmitSchedule && type === "admit"
        ? compactAdmitListingRelations(item.related_posts) : undefined;
      if (admitRelations) item.related_posts = admitRelations;
      else delete item.related_posts;
      delete item.important_links;
      delete item.job_details;
      delete item.article_guide_details;
      // Preserve date order and all actual date/time values for listing badges.
      if (item.important_dates) {
        item.important_dates = item.important_dates.map(row =>
          omitNullishDetailProperties(compactListingDetail(row, [
            "description_en", "description_mr", "description_hi",
          ])),
        );
      }
      // Retain category-specific filter, status and URL metadata. Remove
      // detail-page prose and nested examination tables from the listing only.
      const detailProse = (fields: string[]) =>
        fields.flatMap(key => [key, key + "_mr", key + "_hi"]);
      if (item.scheme_details) {
        item.scheme_details = omitNullishDetailProperties(
          compactListingDetail(item.scheme_details, SCHEME_LISTING_DETAIL_FIELDS_TO_OMIT),
        );
      }
      if (item.examination_details) {
        item.examination_details = omitNullishDetailProperties(
          compactListingDetail(item.examination_details, [
            ...detailProse(["eligibility", "application_fees", "application_process",
              "examination_centres", "exam_pattern", "syllabus", "instructions"]),
            "groups", "fees",
          ]),
        );
      }
      if (item.admit_card_details) {
        item.admit_card_details = omitNullishDetailProperties(
          compactListingDetail(item.admit_card_details, detailProse([
            "required_credentials", "download_instructions", "important_instructions",
          ])),
        );
      }
      if (item.result_details) {
        item.result_details = omitNullishDetailProperties(
          compactListingDetail(item.result_details, detailProse([
            "required_credentials", "download_instructions", "instructions",
          ])),
        );
      }
      if (item.tool_details) {
        const { instructions_en, instructions_mr, instructions_hi, ...listingToolDetails } = item.tool_details;
        void instructions_en;
        void instructions_mr;
        void instructions_hi;
        // Quick Use still receives the original configuration except for
        // multilingual instructional prose rendered only in the article.
        item.tool_details = {
          ...listingToolDetails,
          ...(listingToolDetails.configuration ? {
            configuration: compactListingDetail(listingToolDetails.configuration, ["instructions"]),
          } : {}),
        };
      }
      for (const key of [
        "scheme_details", "examination_details", "admit_card_details",
        "result_details", "tool_details",
      ] as const) {
        if (item[key] == null) delete item[key];
      }
      items.push(item);

      if (type === "video") {
        videos.push({
          id: item.id,
          slug: item.slug,
          title: item.title,
          title_en: item.title_en || "",
          title_mr: item.title_mr || "",
          title_hi: item.title_hi || "",
          url: validVideoUrl(post.video_details?.video_url) || validVideoUrl(post.video_details?.embed_url),
          embed_url: validVideoUrl(post.video_details?.embed_url),
          thumbnail: getVideoThumbnail(post),
          language: post.video_details?.available_languages?.join(", ") || "",
          views_count: item.views_count,
          date: item.date,
          published_at: post.published_at || "",
          updated_at: post.updated_at || "",
        });
      }
    });
  });

  return {
    data: {
      items: items.sort((a, b) => b.date.localeCompare(a.date)),
      videos,
      loading: false,
      error: "",
      failedTypes,
      searchReady: false,
      // A capped successful listing can render; search completeness remains separate.
      jobsComplete: results.some(({ type, page }) => type === "job" && page?.complete === true),
      jobsReady: results.some(
        ({ type, page }) =>
          type === "job" && page !== null
      ),
    },
    complete: results.every(({ page }) => page?.complete === true),
  };
}

export async function getPublicPortalData(includeAdmitSchedule = false, scope?: string, home = false): Promise<PortalData | null> {
  const apiBase = getServerPortalApiBase();
  if (!apiBase) return null;
  const scoped = portalContentKinds.some(({ kind }) => kind === scope);
  const enabledKinds = portalContentKinds.filter(({ kind }) => isPortalCategoryEnabled(kind) && (!scoped || kind === scope));

  // Read the revision before the lists. A concurrent publication is detected
  // by the next revision request; never label old data with a newer revision.
  const started = performance.now();
  const version = await readPublicRevision(apiBase);
  const revisionMs = performance.now() - started;
  const load = () => loadPublicPortalSnapshot(enabledKinds, scoped && includeAdmitSchedule);
  const snapshotScope = JSON.stringify([apiBase, enabledKinds.map(({ kind }) => kind), scoped && includeAdmitSchedule]);
  let snapshot = version
    ? await publicSnapshotCache(snapshotScope, version.revision, load, (value) => !value.data.failedTypes?.length)
    : await publicFallbackInFlight(snapshotScope, "unversioned", load, () => false);

  // Keep the shared homepage snapshot small. Only a direct admit-card listing
  // requests the larger, schedule-aware projection and caches it separately.
  const admitKinds = includeAdmitSchedule && !scoped ? enabledKinds.filter(({ kind }) => kind === "admit-cards") : [];
  if (admitKinds.length && version) {
    const admitSnapshot = await admitScheduleSnapshotCache(
      JSON.stringify([apiBase, version.revision, "admit-schedule"]),
      () => loadPublicPortalSnapshot(admitKinds, true),
      value => !value.data.failedTypes?.length,
    );
    if (!admitSnapshot.data.failedTypes?.length) {
      snapshot = {
        ...snapshot,
        data: {
          ...snapshot.data,
          items: [
            ...snapshot.data.items.filter(item => item.type !== "admit"),
            ...admitSnapshot.data.items,
          ].sort((a, b) => b.date.localeCompare(a.date)),
          failedTypes: snapshot.data.failedTypes?.filter(type => type !== "admit"),
        },
      };
    }
  }

  const elapsed = performance.now() - started;
  const failedTypes = snapshot.data.failedTypes ?? [];
  logPortalSsr(`revision=${Math.round(revisionMs)} ms; snapshot=${Math.round(elapsed - revisionMs)} ms; total=${Math.round(elapsed)} ms; revision_ok=${version !== null}; failed_types=${failedTypes.join(",") || "none"}`, elapsed, !version || failedTypes.length > 0, 2000);
  const data = home ? { ...snapshot.data, items: snapshot.data.items.map(compactHomeListingItem) } : snapshot.data;
  if (!version) return data;
  return {
    ...data,
    items: applyViewCounts(data.items, version.view_counts),
    videos: applyViewCounts(snapshot.data.videos, version.view_counts),
    // A compact SSR snapshot is not a complete searchable browser catalogue.
    ...(snapshot.complete && snapshot.data.searchReady !== false ? { snapshotRevision: version.revision } : {}),
  };
}

function capitalizeTitleWords(value: string): string {
  // Capitalize word initials without lowercasing existing acronyms or names.
  return value.replace(/(^|[\s\-–—/(:])([a-z])/g, (_, prefix: string, initial: string) => prefix + initial.toUpperCase());
}

export async function getPostPageMetadata(
  kind: ContentKind,
  slug: string,
): Promise<Metadata> {
  const path = `${categoryDetails[kind].path}/${encodeURIComponent(slug)}`;

  if (!isPortalCategoryEnabled(featureKey[kind])) {
    return metadataForDisabledCategory(path);
  }

  const post = await fetchPublicPost(kind, slug);
  if (post === undefined) throw new Error("Public post API unavailable");
  if (!post?.slug) {
    return {
      title: "Content not found",
      robots: { index: false, follow: false },
      alternates: { canonical: path },
    };
  }

  const routeLocale = await requestPublicLocale();
  const lang = routeLocale ?? (kind === "guides" ? await guideLanguage() : null);
  const localized = routeLocale ? localizedPostText(post, routeLocale) : null;
  const previewPolicy = localizedPreviewPolicy(path, routeLocale);
  const title = getText(...[
    localized?.title,
    lang ? post[`meta_title_${lang}`] : undefined,
    lang ? post[`title_${lang}`] : undefined,
    post.meta_title_en,
    post.title_en,
    post.title_mr,
    post.title_hi,
  ].map(value => value?.trim().replace(/(?:^|\s*\|\s*)SHIVANYAMS\s*$/i, "").trim()), categoryDetails[kind].title);
  const description = getText(
    localized?.description,
    lang ? post[`meta_description_${lang}`] : undefined,
    lang ? post[`summary_${lang}`] : undefined,
    post.meta_description_en,
    post.summary_en,
    post.summary_mr,
    post.summary_hi,
  ) || categoryDetails[kind].description;
  const keywords = getKeywords(post.meta_keywords);
  let image: string | undefined;
  const imageSource = kind === "videos" ? getVideoThumbnail(post) : post.featured_image_url;
  if (imageSource) {
    try {
      const parsedImage = new URL(imageSource, SITE_URL);
      image = ["http:", "https:"].includes(parsedImage.protocol) ? parsedImage.toString() : undefined;
    } catch {
      image = undefined;
    }
  }

  const displayTitle = kind === "tools" ? capitalizeTitleWords(title) : title;
  return {
    title: displayTitle,
    description,
    ...(keywords ? { keywords } : {}),
    ...(previewPolicy.noindex ? { robots: { index: false, follow: true } } : {}),
    alternates: { canonical: previewPolicy.canonical },
    openGraph: {
      type: "article",
      url: path,
      title: displayTitle,
      description,
      siteName: "SHIVANYAMS",
      ...(image ? { images: [{ url: image }] } : {}),
      ...(post.published_at ? { publishedTime: post.published_at } : {}),
      ...(post.updated_at ? { modifiedTime: post.updated_at } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: displayTitle,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}
