/*
 * File Location: shivanyams/src/components/portal/utils/useImportantLinks.ts
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: a3e802f7ba90b45a1d57fd180d9672e768de93fd
 * Both repositories are read-only references.
 */
"use client";

import { useEffect, useState } from "react";
import type { Language } from "../category/CategoryGrid";
import { getPortalApiUrl } from "../category/CategoryGrid";
import { authenticatedFetch } from "../../../lib/authenticated-fetch";

export interface ImportantLink {
  id: number;
  name_en: string;
  name_mr: string;
  name_hi: string;
  url: string;
  sort_order: number;
  click_count?: number;
  is_active?: boolean;
  active?: boolean;
}

interface ImportantLinksResponse {
  results?: ImportantLink[];
}

interface ImportantLinksCache {
  links: ImportantLink[];
  cachedAt: number;
}

const CACHE_KEY = "shivanyams:important-links:v3";
// Refresh popularity frequently while preserving cached display.
const CACHE_TTL = 60 * 1000;

let memoryCache: ImportantLinksCache | null = null;
let requestInFlight: Promise<ImportantLink[]> | null = null;

function readStoredCache(): ImportantLinksCache | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(CACHE_KEY) ?? window.sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<ImportantLinksCache>;
    if (!Array.isArray(parsed.links) || typeof parsed.cachedAt !== "number") {
      window.localStorage.removeItem(CACHE_KEY);
      window.sessionStorage.removeItem(CACHE_KEY);
      return null;
    }

    return { links: parsed.links as ImportantLink[], cachedAt: parsed.cachedAt };
  } catch {
    return null;
  }
}

function writeCache(links: ImportantLink[]) {
  const cache = { links, cachedAt: Date.now() };
  memoryCache = cache;

  try {
    const serialized = JSON.stringify(cache);
    window.localStorage.setItem(CACHE_KEY, serialized);
    window.sessionStorage.setItem(CACHE_KEY, serialized);
  } catch {
    // The in-memory cache still works when browser storage is unavailable.
  }
}

function getCachedLinks() {
  if (memoryCache) return memoryCache;
  memoryCache = readStoredCache();
  return memoryCache;
}

function fetchImportantLinks(): Promise<ImportantLink[]> {
  if (requestInFlight) return requestInFlight;

  requestInFlight = (async () => {
    try {
      const response = await authenticatedFetch(getPortalApiUrl("important-links/"));

      if (!response.ok) {
        throw new Error(`Failed to fetch important links: ${response.status}`);
      }

      const payload: ImportantLink[] | ImportantLinksResponse = await response.json();
      const data = Array.isArray(payload) ? payload : (payload.results ?? []);
      const activeLinks = data.filter((link) => link.is_active ?? link.active ?? false);

      writeCache(activeLinks);
      return activeLinks;
    } finally {
      requestInFlight = null;
    }
  })();

  return requestInFlight;
}

export function useImportantLinks(rankByClicks = false) {
  const [links, setLinks] = useState<ImportantLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let mounted = true;
    const cached = getCachedLinks();

    if (cached) {
      queueMicrotask(() => { if (mounted) { setLinks(cached.links); setLoading(false); } });
    }

    const refresh = () => {
      void fetchImportantLinks()
        .then(nextLinks => { if (mounted) { setLinks(nextLinks); setFailed(false); } })
        .catch(error => { if (mounted) setFailed(true); console.error("Important links loading failed:", error); })
        .finally(() => { if (mounted) setLoading(false); });
    };
    if (!cached || Date.now() - cached.cachedAt >= CACHE_TTL) refresh();
    const onFocus = () => { if (!memoryCache || Date.now() - memoryCache.cachedAt >= CACHE_TTL) refresh(); };
    window.addEventListener("focus", onFocus);
    window.addEventListener("shivanyams:outbound-click", refresh);
    const timer = rankByClicks ? window.setInterval(onFocus, CACHE_TTL) : undefined;
    return () => {
      mounted = false;
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("shivanyams:outbound-click", refresh);
      if (timer !== undefined) window.clearInterval(timer);
    };
  }, [rankByClicks]);

  function getLinkTitle(link: ImportantLink, language: Language) {
    return {
      en: link.name_en,
      mr: link.name_mr,
      hi: link.name_hi,
    }[language] || link.name_en || link.name_mr || link.name_hi;
  }

  const sorted = [...links].sort((a, b) => (rankByClicks ? (b.click_count ?? 0) - (a.click_count ?? 0) : 0) || a.sort_order - b.sort_order || a.name_en.localeCompare(b.name_en));
  return { links: sorted, getLinkTitle, loading, failed };
}
