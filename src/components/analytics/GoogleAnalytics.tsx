/*
 * File Location: shivanyams/src/components/analytics/GoogleAnalytics.tsx
 * Reference Repositories: shivanya-sdk 1.1.1 (sdk-v2); shivanya-auth 1.0.4 (auth-v2), read-only.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: GA4 route tracker; no UI/SDK components or CSS. Browser network/consent verification pending.
 */
"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { publicDataPath, publicAnalyticsLanguage } from "../../lib/public-locale";
import { analyticsConfigured, hasActivityConsent, useAnalyticsConsent } from "./AnalyticsConsent";

const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? "";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let gaScriptPromise: Promise<void> | null = null;

function loadGoogleAnalytics(): Promise<void> {
  if (gaScriptPromise) return gaScriptPromise;
  gaScriptPromise = new Promise<void>((resolve, reject) => {
    if (!window.gtag) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () {
        // Google tag commands must use the standard arguments-object queue.
        // eslint-disable-next-line prefer-rest-params -- Google tag command protocol.
        window.dataLayer?.push(arguments);
      };
      // Default is denied even for previously consenting visitors, until this
      // component explicitly grants analytics_storage.
      window.gtag("consent", "default", {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
      window.gtag("js", new Date());
      window.gtag("config", measurementId, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      });
    }
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Google Analytics script unavailable"));
    document.head.appendChild(script);
  }).catch((error) => {
    gaScriptPromise = null;
    throw error;
  });
  return gaScriptPromise;
}

// Tracking is limited to public paths; no query strings, fragments, user IDs,
// login details, or referrer URLs are included.
const PUBLIC_SECTIONS = [
  "/jobs", "/schemes", "/exams", "/examination", "/admit-cards",
  "/results", "/guides", "/videos", "/tools", "/updates", "/batch-examination",
];
const PUBLIC_PAGES = new Set([
  "/", "/about", "/privacy", "/terms", "/disclaimer", "/sitemap",
  "/useful-links", "/contact", "/feedback",
]);
function isPublicPath(path: string): boolean {
  return PUBLIC_PAGES.has(path) ||
    PUBLIC_SECTIONS.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

let eligiblePath: string | null = null;

export function sendPublicGa4Event(name: string, params: Record<string, string> = {}) {
  if (!analyticsConfigured || !hasActivityConsent() || eligiblePath !== window.location.pathname ||
      (window as unknown as Record<string, boolean>)[`ga-disable-${measurementId}`]) return;
  window.gtag?.("event", name, {
    ...params, send_to: measurementId,
    page_location: window.location.origin + window.location.pathname,
    page_path: window.location.pathname,
  });
}

export function GoogleAnalytics({ accountEligible }: { accountEligible: boolean }) {
  const pathname = usePathname();
  const preference = useAnalyticsConsent();
  const lastTracked = useRef<string | null>(null);

  useEffect(() => {
    if (!analyticsConfigured || !pathname) return;
    const localized = process.env.NEXT_PUBLIC_PORTAL_LOCALIZED_ROUTES === "1";
    const basePath = publicDataPath(pathname, localized) ?? pathname;
    const active = accountEligible && preference === "accepted" && isPublicPath(basePath);
    // Google code already injected cannot be unloaded on route transitions.
    (window as unknown as Record<string, boolean>)[`ga-disable-${measurementId}`] = !active;
    eligiblePath = null;
    if (!active) {
      lastTracked.current = null;
      return;
    }

    let cancelled = false;
    let observer: MutationObserver | undefined;
    let timer: number | undefined;
    void loadGoogleAnalytics().then(() => {
      if (cancelled) return;
      if (lastTracked.current === pathname) return;
      const send = (title: string) => {
        if (cancelled || !hasActivityConsent() || window.location.pathname !== pathname || lastTracked.current === pathname) return;
        observer?.disconnect();
        if (timer !== undefined) window.clearTimeout(timer);
        lastTracked.current = pathname;
        eligiblePath = pathname;
        window.gtag?.("consent", "update", {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
      window.gtag?.("event", "page_view", {
        send_to: measurementId,
        page_location: `${window.location.origin}${pathname}`,
        page_path: pathname,
        page_title: title,
        ...(localized ? { content_language: publicAnalyticsLanguage(pathname, document.documentElement.lang || "en", true) } : {}),
      });
      };
      // App Router metadata may stream after the pathname changes. Match
      // canonical metadata to the route before attributing the document title.
      const tryTitle = () => {
        const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
        const title = document.title.trim();
        if (canonical && title) {
          try {
            const canonicalPath = new URL(canonical.href).pathname;
            if (canonicalPath === pathname || canonicalPath === basePath) {
              send(title.slice(0, 300));
              return true;
            }
          } catch { /* Invalid metadata: use the safe route fallback. */ }
        }
        return false;
      };
      if (tryTitle()) return;
      observer = new MutationObserver(() => { tryTitle(); });
      observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["href"] });
      timer = window.setTimeout(() => {
        // Never attribute a previous route's title or send arbitrary query text.
        const segment = basePath.split("/").filter(Boolean).at(-1) || "Home";
        send(segment.replace(/[-_]+/g, " ").slice(0, 250) + " | SHIVANYAMS");
      }, 1500);
    }).catch(() => {
      // An ad blocker or network failure should not affect portal navigation.
    });
    return () => { cancelled = true; eligiblePath = null; observer?.disconnect(); if (timer !== undefined) window.clearTimeout(timer); };
  }, [pathname, preference, accountEligible]);

  return null;
}
