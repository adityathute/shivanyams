/*
 * File Location: shivanyams/src/components/portal/layout/PortalLayout.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 242c8dc67ae4fe9bee727b883d9a0100b808eed7
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Cleanup Pending. Portal layout reuses SDK DashboardShell, AuthProvider and shared portal providers. Session refresh, language persistence, analytics tracking and nested auth-provider behavior require integration verification; legacy PortalShell CSS has extensive historical overrides. BackToTop now mounts only inside eligible public post details; shell no longer mounts it globally. Existing DashboardShell unchanged. New scoped CSS in BackToTop.css; browser verification pending. Revalidate both anonymous and signed-in browser states on activation; no new UI/CSS; browser verification pending.
 */
"use client";

import "./../../../styles/legacy/components/portal/layout/PortalShell.css";

import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { beginPortalProgress, getPortalProgress, setPortalProgressRoute, subscribePortalProgress } from "../../../lib/portal-progress";
import { getDisabledFeatureForPath } from "../../../features/category-access";
import Link from "next/link";
import { AnalyticsConsent } from "../../analytics/AnalyticsConsent";
import { DashboardShell } from "shivanya-shell";
import { AuthProvider, useAuth } from "shivanya-auth";
import type { Language } from "shivanya-i18n";
import { GoogleAnalytics } from "../../analytics/GoogleAnalytics";
import SiteMobileFooter from "./footer/SiteMobileFooter";
import { PortalHeader } from "./header/PortalHeader";
import { getPortalNavigation } from "./sidebar/PortalSidebar";
import { PortalDataProvider, usePortalData, type PortalData } from "../data/portal-data";
import { getPortalApiUrl } from "../category/CategoryGrid";
import {
  trackPublicView,
  authenticatedFetch,
  getAnalyticsVisitorId,
  setAuthRefreshHandler,
  getRouteAttribution,
  trackOutboundClick,
} from "../../../lib/authenticated-fetch";
import { browserLanguage, detectVisitorLanguage, isPortalLanguage, readSavedLanguage } from "../../../lib/visitor-language";
import { PortalAuthProvider } from "../context/PortalAuthContext";
import {
  PortalLanguageProvider,
  usePortalLanguage,
} from "../context/PortalLanguageContext";

function PortalShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, refreshUser, client } = useAuth();
  const disabledFeature = getDisabledFeatureForPath(pathname || "");
  const { data } = usePortalData();
  const navigationProgress = useRef<(() => void) | null>(null);
  const destination = useRef<string | null>(null);
  const committed = useRef(false);
  const navigationTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    const finish = () => {
      navigationProgress.current?.();
      navigationProgress.current = null;
      destination.current = null;
      committed.current = false;
      window.clearTimeout(navigationTimer.current);
    };
    const onNavigate = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return;
      const next = new URL(anchor.href, window.location.href);
      if (next.origin !== window.location.origin || next.pathname === window.location.pathname) return;
      finish();
      destination.current = next.pathname;
      navigationProgress.current = beginPortalProgress("*");
      navigationTimer.current = window.setTimeout(finish, 120000);
    };
    document.addEventListener("click", onNavigate, true);
    return () => {
      document.removeEventListener("click", onNavigate, true);
      finish();
    };
  }, []);
  useLayoutEffect(() => {
    setPortalProgressRoute(pathname || "/");
    if (destination.current === pathname) committed.current = true;
  }, [pathname]);

  useEffect(() => {
    if (!committed.current || !navigationProgress.current) return;
    const listing = /^\/(?:jobs|schemes|exams|examination|admit-cards|results|guides|videos|tools|search)?\/?$/.test(pathname || "/");
    if (listing && data.loading) return;
    // Child effects register required detail requests before this frame.
    const frame = window.requestAnimationFrame(() => {
      navigationProgress.current?.();
      navigationProgress.current = null;
      destination.current = null;
      committed.current = false;
      window.clearTimeout(navigationTimer.current);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, data.loading]);

  useEffect(() => {
    const sync = () => {
      document.querySelector(".shivanya-dashboard-shell")?.classList.toggle("portal-content-progress-active", getPortalProgress());
    };
    const unsubscribe = subscribePortalProgress(sync);
    sync();
    return () => {
      unsubscribe();
      document.querySelector(".shivanya-dashboard-shell")?.classList.remove("portal-content-progress-active");
    };
  }, []);


  useEffect(() => {
    if (disabledFeature) router.replace("/jobs");
  }, [disabledFeature, router]);

  // Register the SDK-owned refresh method before child data effects run.
  // This makes portal 401 retries share AuthClient.refreshPromise with /auth/me.
  useLayoutEffect(() => {
    setAuthRefreshHandler(() => client.refresh());
    return () => setAuthRefreshHandler(null);
  }, [client]);
  const { language, setLanguage } = usePortalLanguage();
  const [languageReady, setLanguageReady] = useState(false);
  const hasAccount = Boolean(user);
  const accountLanguage = user?.settings?.language;
  const lastTrackedPath = useRef<string | null>(null);
  const lastAdminPath = useRef<string | null>(null);

  // Revalidate the shared cookie session when this application becomes active.
  // Avoid duplicate focus/visibility events and do not rotate tokens eagerly.
  useEffect(() => {
    if (loading) return;
    let pending = false;
    let lastCheck = 0;
    const resumeSession = async () => {
      if (document.visibilityState !== "visible" || pending) return;
      const now = Date.now();
      if (now - lastCheck < 1000) return;
      lastCheck = now;
      pending = true;
      try {
        await refreshUser();
      } finally {
        pending = false;
      }
    };
    const onResume = () => {
      void resumeSession();
    };
    document.addEventListener("visibilitychange", onResume);
    window.addEventListener("focus", onResume);
    return () => {
      document.removeEventListener("visibilitychange", onResume);
      window.removeEventListener("focus", onResume);
    };
  }, [loading, refreshUser]);

  // A saved account preference takes precedence once authentication is loaded.
  useEffect(() => {
    if (loading || !user?.settings?.language) return;

    setLanguage(user.settings.language);
  }, [loading, user?.settings?.language, setLanguage]);

  // Only a browser without a saved language is eligible for automatic selection.
  // Wait for authentication; do not overwrite an account or a manual selection.
  useEffect(() => {
    if (loading || languageReady) return;
    const controller = new AbortController();
    const initialize = async () => {
      // Defer initialization until after the effect; cleanup cancels stale work.
      await Promise.resolve();
      if (controller.signal.aborted) return;
      const saved = readSavedLanguage();
      if (isPortalLanguage(accountLanguage) || saved || hasAccount ||
          pathname === "/admin" || pathname?.startsWith("/admin/")) {
        if (isPortalLanguage(accountLanguage)) setLanguage(accountLanguage);
        else if (saved) setLanguage(saved);
        setLanguageReady(true);
        return;
      }
      let detected: Language | null = null;
      try {
        detected = await detectVisitorLanguage(getPortalApiUrl("visitor-language/"), controller.signal);
      } catch {
        // Missing API configuration must not prevent rendering.
      }
      if (controller.signal.aborted) return;
      setLanguage(readSavedLanguage() ?? detected ?? browserLanguage(navigator.languages || [navigator.language]));
      setLanguageReady(true);
    };
    void initialize();
    return () => controller.abort();
  }, [loading, languageReady, hasAccount, accountLanguage, pathname, setLanguage]);

  // Preserve existing persistence, but do not save the provisional English
  // before a first-visit lookup or a stored preference has been resolved.
  useEffect(() => {
    if (!languageReady) return;
    document.documentElement.lang = language;

    try {
      localStorage.setItem("shivanya-language", language);
      document.cookie = `shivanya-language=${language}; Path=/; Max-Age=31536000; SameSite=Lax`;
    } catch {}
  }, [language, languageReady]);

  // Record each public route visit for website-wide analytics.
  useEffect(() => {
    if (loading || !pathname || lastTrackedPath.current === pathname) return;
    lastTrackedPath.current = pathname;
    if (pathname === "/admin" || pathname.startsWith("/admin/")) return;

    const visitorId = getAnalyticsVisitorId();
    if (!visitorId) return;

    const userAgent = navigator.userAgent;
    const device = /ipad|tablet/i.test(userAgent)
      ? "tablet"
      : /mobile|android|iphone/i.test(userAgent)
        ? "mobile"
        : "desktop";
    const csrfToken = document.cookie
      .split("; ")
      .find((cookie) => cookie.startsWith("csrftoken="))
      ?.split("=")[1];

    void trackPublicView(getPortalApiUrl("website-views/"), {
      method: "POST",
      credentials: "include",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
        ...(csrfToken ? { "X-CSRFToken": decodeURIComponent(csrfToken) } : {}),
      },
      body: JSON.stringify({
        visitor_id: visitorId,
        path: pathname,
        ...getRouteAttribution(),
        language: document.documentElement.lang || "en",
        device,
      }),
    })
      .then((response) => {
        if (!response.ok)
          throw new Error(`Website view tracking failed (${response.status}).`);
      })
      .catch((error) => {
        console.warn("Website view tracking failed:", error);
      });
  }, [pathname, loading]);

  // Admin navigation is separate from public traffic and never retries as a guest.
  useEffect(() => {
    const adminRoute = pathname === "/admin" || pathname?.startsWith("/admin/");
    if (!adminRoute || !user) {
      lastAdminPath.current = null;
      return;
    }
    if (loading || !pathname || lastAdminPath.current === pathname) return;
    lastAdminPath.current = pathname;
    const visitorId = getAnalyticsVisitorId();
    if (!visitorId) return;
    void authenticatedFetch(getPortalApiUrl("website-views/"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitor_id: visitorId, path: pathname }),
      keepalive: true,
    }).catch(() => {
      // Analytics must not interrupt navigation.
    });
  }, [pathname, loading, user]);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    const onOutbound = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        (event.type === "auxclick" ? event.button !== 1 : event.button !== 0)
      )
        return;
      const anchor =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.hasAttribute("download")
      )
        return;
      trackOutboundClick(getPortalApiUrl("outbound-clicks/"), anchor);
    };
    document.addEventListener("click", onOutbound);
    document.addEventListener("auxclick", onOutbound);
    return () => {
      document.removeEventListener("click", onOutbound);
      document.removeEventListener("auxclick", onOutbound);
    };
  }, [pathname]);

  // Keep the desktop navigation in step with main-page scrolling in both directions.
  // The SDK shell gives main content and navigation separate scroll containers.
  useEffect(() => {
    const main = document.querySelector<HTMLElement>(
      ".shivanya-dashboard-shell .shivanya-shell-body > .shivanya-shell-main",
    );
    const nav = document.querySelector<HTMLElement>(
      ".shivanya-dashboard-shell .shivanya-shell-desktop-sidebar .shivanya-shell-nav",
    );
    if (!main || !nav) return;

    let previousTop = main.scrollTop;
    const onScroll = () => {
      const nextTop = main.scrollTop;
      const delta = nextTop - previousTop;
      previousTop = nextTop;
      if (window.matchMedia("(max-width: 767px)").matches) return;
      if (nextTop <= 0) {
        nav.scrollTop = 0;
      } else if (delta !== 0) {
        nav.scrollTop += delta;
      }
    };
    main.addEventListener("scroll", onScroll, { passive: true });
    return () => main.removeEventListener("scroll", onScroll);
  }, []);

  const navigation = getPortalNavigation(language, loading ? null : user);

  return (
    <DashboardShell
      branding={{
        name: "SHIVANYAMS",
        subtitle: "Your Digital Partner",
        src: "/images/logo/logo-128.webp",
        alt: "SHIVANYAMS",
        href: "/",
      }}
      navigation={navigation}
      pathname={pathname}
      linkComponent={Link}
      headerEnd={<PortalHeader />}
      sidebarFooter={<SiteMobileFooter />}
      sidebarWidth={245}
      contentPadding={0}
    >
      {disabledFeature ? null : children}
    </DashboardShell>
  );
}

export function PortalLayout({
  children,
  initialLanguage,
  initialData,
}: {
  children: ReactNode;
  initialLanguage: Language;
  initialData?: PortalData | null;
}) {
  return (
    <AuthProvider
      config={{
        baseUrl:
          process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:8000",
        mode: "cookie",
      }}
    >
      <PortalAuthProvider>
        <PortalDataProvider initialData={initialData}>
          <PortalLanguageProvider initialLanguage={initialLanguage}>
            <PortalShell>{children}</PortalShell>
            <AnalyticsConsent />
            <GoogleAnalytics />
          </PortalLanguageProvider>
        </PortalDataProvider>
      </PortalAuthProvider>
    </AuthProvider>
  );
}
