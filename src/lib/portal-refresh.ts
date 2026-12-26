/* File Location: shivanyams/src/lib/portal-refresh.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2); read-only.
 * Repository Commit: 6ecd7790fa13c6ad3f30ca343c999c25cc443240
 * Cleanup Status: Cleanup Pending
 * Step 1: revision-keyed bounded cache, admin-route policy, snapshot completeness and shared view-count overlay. UI/SDK/custom/CSS: 0; runtime verification pending.
 * Cleanup Info: Coalesce concurrent public-data refreshes and preserve one trailing mutation refresh per active pass. UI/SDK/CSS: 0. Local verification pending.
 */
import type { Item, ItemType, PortalData } from "../components/portal/data/portal-data";

/** Retain only the first linked examination schedule used by admit listing
 * priority and badges. Other related-article data remains detail-only. */
export function compactAdmitListingRelations(relations: Item["related_posts"]): Item["related_posts"] {
  const exam = relations?.find(row => row.post.category?.slug === "exams" && row.post.examination_summary);
  const summary = exam?.post.examination_summary;
  if (!exam || !summary) return undefined;
  return [{
    relation_type: exam.relation_type,
    sort_order: exam.sort_order,
    post: {
      id: exam.post.id,
      slug: exam.post.slug,
      category: { slug: "exams" },
      examination_summary: {
        event_date: summary.event_date,
        important_dates: (summary.important_dates || []).map(row =>
          compactListingDetail(row, ["description_en", "description_mr", "description_hi"])),
      },
    },
  }];
}

export function createPortalRefreshCoordinator(check: (allowFallback: boolean) => Promise<void>) {
  let active: Promise<void> | null = null;
  let invalidated = false;

  function refresh(allowFallback = true): Promise<void> {
    if (active) return active;

    async function drain() {
      try {
        await check(allowFallback);
        while (invalidated) {
          invalidated = false;
          await check(true);
        }
      } finally {
        invalidated = false;
        active = null;
      }
    }

    // Set the shared promise before invoking even a synchronously throwing check.
    active = Promise.resolve().then(drain);
    return active;
  }

  function invalidate(): Promise<void> {
    if (active) {
      invalidated = true;
      return active;
    }
    return refresh();
  }

  return { refresh, invalidate };
}

export function reuseUnchangedRows<T>(current: T[], next: T[], key: (row: T) => string): T[] {
  if (current === next) return current;
  const previous = new Map(current.map((row) => [key(row), row]));
  const resolved = next.map((row) => {
    const old = previous.get(key(row));
    return old && (old === row || JSON.stringify(old) === JSON.stringify(row)) ? old : row;
  });
  return current.length === resolved.length && resolved.every((row, index) => row === current[index]) ? current : resolved;
}

// A route marker controls public-data work only; it is not an authorization check.
export const PORTAL_DATA_REQUEST_HEADER = "x-shivanya-public-data";

/** Informational pages and post details do not need the full SSR catalogue.
 * Client-side catalogue refresh remains enabled for public navigation/search.
 * Preserve listing/search/home SSR behavior and keep private routes excluded.
 */
const INFORMATIONAL_ROUTES = new Set([
  "about", "contact", "privacy", "terms", "disclaimer", "feedback", "unsubscribe",
]);
export function shouldEmbedPublicPortalData(pathname: string | null): boolean {
  if (isPortalPreviewRoute(pathname) || !shouldLoadPublicPortalData(pathname)) return false;
  const segments = (pathname || "/").split("/").filter(Boolean);
  if (segments.length === 1 && INFORMATIONAL_ROUTES.has(segments[0])) return false;
  return !(
    segments.length === 2 &&
    ["jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools"].includes(segments[0])
  );
}

export function isPortalPreviewRoute(pathname: string | null): boolean {
  return ["/admin/preview", "/staff/preview"].some(prefix => pathname === prefix || pathname?.startsWith(prefix + "/"));
}

export function shouldLoadPublicPortalData(pathname: string | null): boolean {
  const path = pathname || "/";
  const admin = path === "/admin" || path.startsWith("/admin/");

  const staff = path === "/staff" || path.startsWith("/staff/");
  return !staff && !admin && path.replace(/\/+$/, "") !== "/search";
}

/** Only an initial document with usable SSR content can defer revalidation.
 * Navigation, empty/error snapshots, search and detail routes stay immediate. */
export function shouldDeferInitialPortalRefresh(pathname: string | null, initialPathname: string | null, data?: PortalData | null): boolean {
  if (pathname !== initialPathname || !data || data.loading || data.error) return false;
  if (pathname === "/") return data.items.length > 0 && !data.failedTypes?.length;
  if (pathname === "/videos") return data.videos.length > 0 && !data.failedTypes?.includes("video");
  return false;
}

// The revision is still checked independently before using a snapshot.
// Keep one unchanged revision in memory longer to avoid needless API reloads.
export const PORTAL_SNAPSHOT_MAX_AGE_MS = 5 * 60 * 1000;

export type PortalRefreshScope = "all" | "search" | "jobs" | "schemes" | "exams" | "admit-cards" | "results" | "guides" | "videos" | "tools";

/** Scope only exact category listings. Other public routes retain all their
 * existing catalogue dependencies, including global search and related posts. */
export function getPortalRefreshScope(pathname: string | null): PortalRefreshScope | null {
  if (!shouldLoadPublicPortalData(pathname)) return null;
  const path = (pathname || "/").replace(/\/+$/, "");
  if (path === "/search") return "search";
  switch (path) {
    case "/jobs": return "jobs";
    case "/schemes": return "schemes";
    case "/exams": return "exams";
    case "/admit-cards": return "admit-cards";
    case "/results": return "results";
    case "/guides": return "guides";
    case "/videos": return "videos";
    case "/tools": return "tools";
    default: return "all";
  }
}

/** Replace only the requested type, including deletions, and preserve all
 * other rows. A failed scoped request keeps its previous usable rows. */
/** Exact category requests can carry only their own SSR catalogue. */
export function publicSnapshotCategory(pathname: string | null): Exclude<PortalRefreshScope, "all" | "search"> | undefined {
  const scope = getPortalRefreshScope(pathname);
  return scope && scope !== "all" && scope !== "search" ? scope : undefined;
}

export function mergeScopedPortalData(current: PortalData, next: PortalData, type: ItemType): PortalData {
  const failed = Boolean(next.failedTypes?.includes(type));
  const items = failed ? current.items : [
    ...current.items.filter(item => item.type !== type),
    ...next.items.filter(item => item.type === type),
  ].sort((a, b) => b.date.localeCompare(a.date));
  return {
    ...next,
    items,
    videos: type === "video" && !failed ? next.videos : current.videos,
    jobsReady: type === "job" && !failed ? next.jobsReady : current.jobsReady,
    jobsComplete: type === "job" ? !failed && next.jobsComplete : current.jobsComplete,
    searchReady: false,
    snapshotRevision: undefined,
    failedTypes: [...new Set([
      ...(current.failedTypes || []).filter(previous => previous !== type),
      ...(next.failedTypes || []),
    ])],
  };
}

export function isCompletePortalPage(count: number, remaining: number, hasNext: boolean): boolean {
  return !hasNext && count <= remaining;
}

/** Remove long detail-only text from the initial listing snapshot, without
 * changing the complete search index or the full detail/API response. */
export function compactListingDetail<T extends object>(
  detail: T,
  fields: readonly string[],
): T {
  const result = { ...detail };
  for (const key of fields) delete (result as Record<string, unknown>)[key];
  return result;
}

/** Homepage-only projection: retain listing dates in original order,
 * including uncertain dates. Full detail and category data stay unchanged. */
export function compactHomeListingItem(item: Item): Item {
  const dateKinds = item.type === "job" || item.type === "examination" || item.type === "exam"
    ? ["application_start", "application_end"]
    : item.type === "admit" ? ["admit_card", "exam_date", "preliminary_exam", "main_exam", "other_exam"]
    : item.type === "result" ? ["result", "answer_key"] : [];
  const compact = { ...item };
  if (item.important_dates) {
    compact.important_dates = item.important_dates.filter(row => dateKinds.includes(row.date_type)).map(row => {
      const date: typeof row = { date_type: row.date_type, date_format: row.date_format, label_en: "" };
      for (const key of ["date", "time", "start_date", "end_date", "new_date", "new_time"] as const) {
        if (row[key] != null) date[key] = row[key];
      }
      return date;
    });
  }
  delete compact.editorial_attribution;
  delete compact.scheme_details;
  delete compact.examination_details;
  // Video keywords are visibly rendered on home. Other tags are restored
  // by browser catalogue revalidation for category filters and global search.
  if (item.type !== "video") compact.tags = [];
  delete compact.created_at;
  delete compact.updated_date;
  delete compact.comments_enabled;
  delete compact.organization;
  delete compact.organization_type;
  delete compact.location;
  delete compact.state;
  delete compact.country;
  if (item.result_details) {
    const { result_type, result_date, result_url, merit_list_url, scorecard_url, cut_off_url } = item.result_details;
    compact.result_details = { result_type, result_date, result_url, merit_list_url, scorecard_url, cut_off_url };
  }
  if (item.admit_card_details) {
    const { examination_date, release_date, download_url, login_url } = item.admit_card_details;
    compact.admit_card_details = { examination_date, release_date, download_url, login_url };
  }
  if (item.tool_details) compact.tool_details = { tool_key: item.tool_details.tool_key };
  return compact;
}

export const SCHEME_LISTING_DETAIL_FIELDS_TO_OMIT = [
  ...["benefits", "eligibility", "residence_requirements", "exclusions",
    "required_documents", "application_process", "selection_process",
    "disbursement", "renewal_process", "instructions", "office_details"]
    .flatMap(key => [key, key + "_mr", key + "_hi"]),
  "benefit_rows",
] as const;

/**
 * Lossless wire representation for the anonymous SSR catalogue. Reuse object
 * shapes instead of repeating property names on every post/date, and share
 * repeated long string values. No content or row limits are changed.
 * Only plain JSON-like data is supported (including undefined optional fields).
 */
type PackedCatalogueValue = string | number | boolean | null | undefined | PackedCatalogueValue[];

export type PackedCatalogue = {
  catalogueEncoding: 1;
  shapes: string[][];
  strings: string[];
  words?: string[];
  data: PackedCatalogueValue;
};

export function packCatalogue(value: unknown): PackedCatalogue {
  const counts = new Map<string, number>();
  const encoder = new TextEncoder();
  function count(entry: unknown): void {
    if (typeof entry === "string") {
      if (entry.length >= 4) counts.set(entry, (counts.get(entry) || 0) + 1);
    } else if (Array.isArray(entry)) {
      entry.forEach(count);
    } else if (entry && typeof entry === "object") {
      Object.values(entry).forEach(count);
    }
  }
  count(value);
  // Choose dictionary entries by their actual UTF-8 JSON size, including
  // reference overhead. Repeated short dates and multilingual labels can
  // save substantial space; unique strings remain literal.
  const strings: string[] = [];
  for (const [entry, n] of counts) {
    if (n < 2) continue;
    const literalBytes = encoder.encode(JSON.stringify(entry)).byteLength;
    const referenceBytes = JSON.stringify([-2, strings.length]).length;
    if (n * literalBytes > literalBytes + 1 + n * referenceBytes) strings.push(entry);
  }
  const stringIds = new Map(strings.map((entry, index) => [entry, index]));
  const shapes: string[][] = [];
  const shapeIds = new Map<string, number>();
  function encode(entry: unknown): PackedCatalogueValue {
    if (typeof entry === "string") {
      const id = stringIds.get(entry);
      return id === undefined ? entry : [-2, id];
    }
    if (entry == null || typeof entry === "number" || typeof entry === "boolean") {
      return entry as number | boolean | null | undefined;
    }
    if (Array.isArray(entry)) return [-1, ...entry.map(encode)];
    if (typeof entry !== "object" || Object.getPrototypeOf(entry) !== Object.prototype) {
      throw new TypeError("Unsupported catalogue value");
    }
    const keys = Object.keys(entry);
    const signature = JSON.stringify(keys);
    let id = shapeIds.get(signature);
    if (id === undefined) {
      id = shapes.length;
      shapes.push(keys);
      shapeIds.set(signature, id);
    }
    return [id, ...Object.values(entry).map(encode)];
  }
  const baseline: PackedCatalogue = { catalogueEncoding: 1, shapes, strings, data: encode(value) };

  // Reuse repeated Unicode words in literal strings (especially translated
  // summaries). The original string table and all values remain lossless.
  // Bound dictionary work and keep the baseline if total JSON bytes do not fall.
  const wordPattern = /[\p{L}\p{M}]{3,}/gu;
  const wordCounts = new Map<string, number>();
  function countWords(entry: PackedCatalogueValue): void {
    if (Array.isArray(entry)) {
      if (entry[0] !== -2) entry.slice(1).forEach(countWords);
    } else if (typeof entry === "string" && entry.length >= 24) {
      for (const word of entry.match(wordPattern) || []) {
        if (wordCounts.has(word) || wordCounts.size < 8192) wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
      }
    }
  }
  countWords(baseline.data);
  const bytes = (text: string) => encoder.encode(text).byteLength;
  const words = [...wordCounts].map(([word, n]) => ({ word, gain: n * (bytes(word) - 4) - bytes(JSON.stringify(word)) - 1 }))
    .filter(entry => entry.gain > 8)
    .sort((a, b) => b.gain - a.gain || a.word.localeCompare(b.word))
    .slice(0, 1024).map(entry => entry.word);
  if (!words.length) return baseline;
  const wordIds = new Map(words.map((word, index) => [word, index.toString(36)]));
  function compact(entry: PackedCatalogueValue): PackedCatalogueValue {
    if (Array.isArray(entry)) {
      return entry[0] === -2 ? entry : [entry[0], ...entry.slice(1).map(compact)];
    }
    if (typeof entry !== "string" || entry.length < 24) return entry;
    const encoded = entry.replace(/~/g, "~~").replace(wordPattern, word => {
      const id = wordIds.get(word);
      return id === undefined ? word : "~" + id + ";";
    });
    const tagged: PackedCatalogueValue = [-3, encoded];
    return bytes(JSON.stringify(tagged)) < bytes(JSON.stringify(entry)) ? tagged : entry;
  }
  const candidate: PackedCatalogue = { ...baseline, words, data: compact(baseline.data) };
  return bytes(JSON.stringify(candidate)) < bytes(JSON.stringify(baseline)) ? candidate : baseline;
}

export function unpackCatalogue<T>(packed: PackedCatalogue): T {
  function decode(entry: PackedCatalogueValue): unknown {
    if (!Array.isArray(entry)) return entry;
    const tag = entry[0];
    if (tag === -1) return entry.slice(1).map(decode);
    if (tag === -2) return packed.strings[entry[1] as number];
    if (tag === -3) return (entry[1] as string).replace(/~~|~([0-9a-z]+);/g, (token, id: string | undefined) => {
      if (token === "~~") return "~";
      const word = packed.words?.[Number.parseInt(id!, 36)];
      if (word === undefined) throw new Error("Invalid catalogue word reference");
      return word;
    });
    if (typeof tag !== "number" || !packed.shapes[tag]) throw new Error("Invalid catalogue shape");
    return Object.fromEntries(packed.shapes[tag].map((key, index) => [key, decode(entry[index + 1])]));
  }
  return decode(packed.data) as T;
}

/** Limit concurrent catalogue loads while preserving input order. */
export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  map: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new RangeError("Concurrency must be a positive integer.");
  }
  const results = new Array<R>(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await map(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

/** One bounded revision-keyed snapshot; optional bounded same-revision recovery for failed values. */
export function createRevisionSnapshotCache<T>(maxAgeMs: number, now: () => number = Date.now, sameRevisionRecoveryMs = 0) {
  let cached: { key: string; value: T; expiresAt: number } | null = null;
  let pending: { key: string; promise: Promise<T> } | null = null;
  return function read(key: string, load: () => Promise<T>, shouldCache: (value: T) => boolean): Promise<T> {
    if (cached?.key === key && now() < cached.expiresAt) return Promise.resolve(cached.value);
    if (pending?.key === key) return pending.promise;
    const promise: Promise<T> = Promise.resolve().then(load).then((value) => {
      if (pending?.promise === promise && shouldCache(value)) {
        cached = { key, value, expiresAt: now() + maxAgeMs };
        return value;
      }
      if (pending?.promise === promise && sameRevisionRecoveryMs > 0 && cached?.key === key
          && now() < cached.expiresAt + sameRevisionRecoveryMs) return cached.value;
      return value;
    }).finally(() => {
      if (pending?.promise === promise) pending = null;
    });
    pending = { key, promise };
    return promise;
  };
}

/** Independent bounded scope slots; each keeps the existing revision and
 * superseded-load semantics. Never reuse another scope's data. */
export function createScopedRevisionSnapshotCache<T>(maxAgeMs: number, maxScopes: number, now: () => number = Date.now, sameRevisionRecoveryMs = 0) {
  if (!Number.isSafeInteger(maxScopes) || maxScopes < 1) throw new RangeError("Invalid snapshot scope limit");
  const scopes = new Map<string, ReturnType<typeof createRevisionSnapshotCache<T>>>();
  return function read(scope: string, revision: string, load: () => Promise<T>, shouldCache: (value: T) => boolean): Promise<T> {
    let slot = scopes.get(scope);
    if (!slot) {
      slot = createRevisionSnapshotCache<T>(maxAgeMs, now, sameRevisionRecoveryMs);
      if (scopes.size >= maxScopes) {
        const oldest = scopes.keys().next().value;
        if (oldest !== undefined) scopes.delete(oldest);
      }
    } else {
      scopes.delete(scope);
    }
    scopes.set(scope, slot);
    return slot(revision, load, shouldCache);
  };
}

export function applyViewCounts<T extends { id: string; views_count?: number }>(rows: T[], counts: Record<string, number>): T[] {
  let changed = false;
  const next = rows.map((row) => {
    const count = counts[row.id];
    if (!Number.isSafeInteger(count) || count < 0 || count === row.views_count) return row;
    changed = true;
    return { ...row, views_count: count };
  });
  return changed ? next : rows;
}


/** Bounded process-local cache for anonymous public data only. No stale or
 * negative results, no persistent disk storage, and bounded in-flight keys. */
export function createBoundedPublicCache<T>(ttlMs: number, maxEntries: number, maxBytes: number, now = Date.now) {
  const entries = new Map<string, { value: T; expires: number; bytes: number }>();
  const pending = new Map<string, Promise<T>>();
  let bytes = 0;
  function remove(key: string) {
    const entry = entries.get(key);
    if (entry) { bytes -= entry.bytes; entries.delete(key); }
  }
  return function read(key: string, load: () => Promise<T>, valid: (value: T) => boolean): Promise<T> {
    const entry = entries.get(key);
    if (entry && now() < entry.expires) {
      entries.delete(key); entries.set(key, entry);
      return Promise.resolve(entry.value);
    }
    remove(key);
    const active = pending.get(key);
    if (active) return active;
    // Do not accumulate unbounded tracking state for distinct crawler URLs.
    if (pending.size >= maxEntries) return Promise.resolve().then(load);
    const promise = Promise.resolve().then(load).then(value => {
      if (!valid(value)) return value;
      const serialized = JSON.stringify(value);
      const size = new TextEncoder().encode(serialized).byteLength;
      if (size > Math.min(maxBytes, 512 * 1024)) return value;
      for (const [oldKey, old] of entries) if (now() >= old.expires) remove(oldKey);
      while (entries.size >= maxEntries || bytes + size > maxBytes) {
        const oldest = entries.keys().next().value;
        if (oldest === undefined) break;
        remove(oldest);
      }
      entries.set(key, { value, expires: now() + ttlMs, bytes: size });
      bytes += size;
      return value;
    }).finally(() => { pending.delete(key); });
    pending.set(key, promise);
    return promise;
  };
}
