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
import { usePathname } from "next/navigation";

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

// Keep the last successful response in memory only. Every mount, navigation
// and tab return revalidates; concurrent consumers share one request.
// Directory links rarely change; preserve immediate mount, focus and outbound-click refresh.
const REFRESH_INTERVAL = 60000;
let memoryCache: ImportantLink[] | null = null;
let requestInFlight: Promise<ImportantLink[]> | null = null;
const listeners = new Set<(links: ImportantLink[]) => void>();
let refreshTimer: number | undefined;

function fetchImportantLinks(): Promise<ImportantLink[]> {
  if (requestInFlight) return requestInFlight;
  requestInFlight = (async () => {
    try {
      const response = await fetch(getPortalApiUrl("important-links/"), {
        cache: "no-store",
        credentials: "omit",
      });
      if (!response.ok) throw new Error(`Failed to fetch important links: ${response.status}`);
      const payload: ImportantLink[] | ImportantLinksResponse = await response.json();
      const data = Array.isArray(payload) ? payload : payload.results;
      if (!Array.isArray(data)) throw new Error("Invalid important links response");
      const activeLinks = data.filter(link => link.is_active ?? link.active ?? false);
      memoryCache = activeLinks;
      listeners.forEach(listener => listener(activeLinks));
      return activeLinks;
    } finally {
      requestInFlight = null;
    }
  })();
  return requestInFlight;
}

function refreshImportantLinks() {
  if (document.visibilityState !== "visible") return;
  void fetchImportantLinks().catch(error => console.error("Important links loading failed:", error));
}

export function useImportantLinks(rankByClicks = false, enabled = true, live = true, initialLinks?: ImportantLink[]) {
  const pathname = usePathname();
  const [links, setLinks] = useState<ImportantLink[]>(() => initialLinks ?? []);
  const [loading, setLoading] = useState(initialLinks === undefined);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let mounted = true;
    const receive = (nextLinks: ImportantLink[]) => {
      if (mounted) { setLinks(nextLinks); setLoading(false); setFailed(false); }
    };
    if (live) listeners.add(receive);
    if (initialLinks === undefined && memoryCache !== null) {
      const cached = memoryCache;
      queueMicrotask(() => receive(cached));
    }
    void fetchImportantLinks().then(receive).catch(error => {
      if (mounted) { setFailed(true); setLoading(false); }
      console.error("Important links loading failed:", error);
    });

    if (live && listeners.size === 1) {
      window.addEventListener("focus", refreshImportantLinks);
      window.addEventListener("shivanyams:outbound-click", refreshImportantLinks);
      document.addEventListener("visibilitychange", refreshImportantLinks);
      refreshTimer = window.setInterval(refreshImportantLinks, REFRESH_INTERVAL);
    }
    return () => {
      mounted = false;
      if (!live) return;
      listeners.delete(receive);
      if (listeners.size === 0) {
        window.removeEventListener("focus", refreshImportantLinks);
        window.removeEventListener("shivanyams:outbound-click", refreshImportantLinks);
        document.removeEventListener("visibilitychange", refreshImportantLinks);
        window.clearInterval(refreshTimer);
        refreshTimer = undefined;
      }
    };
  }, [pathname, enabled, live, initialLinks]);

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
