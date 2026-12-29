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

import { type ComponentProps, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { beginPortalProgress, clearPortalProgress, needsListingProgress, animatePortalProgress, setPortalProgressRoute } from "../../../lib/portal-progress";
import { getDisabledFeatureForPath } from "../../../features/category-access";
import Link from "next/link";
import { AnalyticsConsent } from "../../analytics/AnalyticsConsent";
import { DashboardShell } from "shivanya-shell";
import { AuthProvider, useAuth } from "shivanya-auth";
import type { Language } from "shivanya-i18n";
import { GoogleAnalytics, sendPublicGa4Event } from "../../analytics/GoogleAnalytics";
import { ga4LinkEvent } from "../../../lib/ga4-link-events";
import { PortalActivityTracker } from "../../analytics/PortalActivityTracker";
import SiteMobileFooter from "./footer/SiteMobileFooter";
import { PortalHeader } from "./header/PortalHeader";
import dynamic from "next/dynamic";
import { StaffAccessLoading } from "../../admin/StaffAccessLoading";
import { staffRouteAccess, allowPublicAccountAnalytics } from "../../../lib/staff-route-access";
import { getPortalNavigation } from "./sidebar/PortalSidebar";
import { PortalDataProvider, usePortalData, type PortalData } from "../data/portal-data";
import { unpackCatalogue, type PackedCatalogue } from "../../../lib/portal-refresh";
import { getPortalApiUrl } from "../category/CategoryGrid";
import {
  trackPublicView,
  authenticatedFetch,
  getAnalyticsVisitorId,
  setAuthRefreshHandler,
  getRouteAttribution,
  trackOutboundClick,
} from "../../../lib/authenticated-fetch";
import { publicRouteLocale, publicNavigationHref, publicAnalyticsLanguage } from "../../../lib/public-locale";
import { browserLanguage, detectVisitorLanguage, getRegistrationLanguage, isPortalLanguage, persistLanguage, readSavedLanguage } from "../../../lib/visitor-language";
import { PortalAuthProvider } from "../context/PortalAuthContext";
import {
  PortalLanguageProvider,
  usePortalLanguage,
} from "../context/PortalLanguageContext";

// The staff-only welcome is rendered only after a verified staff session.
const StaffWelcome = dynamic(() => import("../../staff/StaffWelcome"), { ssr: false });

// Keep navigation links crawlable and clickable; avoid speculative server work for every visible menu item.
function PortalNavigationLink(props: ComponentProps<typeof Link>) {
  const pathname = usePathname();
  const locale = pathname ? publicRouteLocale(pathname) : null;
  const href = typeof props.href === "string" ? publicNavigationHref(props.href, locale, process.env.NEXT_PUBLIC_PORTAL_LOCALIZED_ROUTES === "1") : props.href;
  return <Link {...props} href={href} prefetch={false} />;
}

function PortalShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, isAuthenticated, refreshUser, client } = useAuth();
  const staffAccountId = !loading && isAuthenticated && user?.id != null && user.roles?.includes("admin") !== true ? String(user.id) : null;
  const [staffAccess, setStaffAccess] = useState<{ accountId: string; checkKey: string; available: boolean; verified?: boolean; welcomePending: boolean; name: string; permissions?: string[] } | null>(null);
  const [staffAccessRevision, setStaffAccessRevision] = useState(0);
  const staffCheckKey = (pathname ?? "") + ":" + staffAccessRevision;
  const staffGate = staffRouteAccess(pathname, loading, staffAccountId, staffCheckKey, staffAccess);
  useEffect(() => {
    if (staffGate === "redirect") router.replace("/");
  }, [staffGate, router]);
  // A successful acknowledgement must also win over any earlier in-flight access response.
  const completedWelcomes = useRef(new Set<string>());

  // One shared access and onboarding check for all website routes.
  useEffect(() => {
    if (staffAccountId === null) return;
    let controller: AbortController | null = null;
    const check = () => {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      void authenticatedFetch(getPortalApiUrl("staff/access/"), { signal: request.signal, cache: "no-store" })
        .then(async response => response.ok ? response.json() : null)
        .then(result => {
          if (!request.signal.aborted) setStaffAccess({
            accountId: staffAccountId,
            checkKey: staffCheckKey,
            available: result?.available === true,
            verified: typeof result?.available === "boolean",
            permissions: Array.isArray(result?.permissions) ? result.permissions.filter((value: unknown): value is string => typeof value === "string") : [],
            welcomePending: result?.available === true && result?.welcome_pending === true && !completedWelcomes.current.has(staffAccountId),
            name: typeof result?.display_name === "string" ? result.display_name : "",
          });
        })
        .catch(() => {
          if (!request.signal.aborted) setStaffAccess({ accountId: staffAccountId, checkKey: staffCheckKey, available: false, welcomePending: false, name: "" });
        });
    };
    check();
    // Silent access revalidation only; do not refetch on every window focus.
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") check(); }, 300000);
    return () => { controller?.abort(); window.clearInterval(timer); };
  }, [staffAccountId, staffCheckKey]);
  const disabledFeature = getDisabledFeatureForPath(pathname || "");
  const { data } = usePortalData();
  // Render the original bar during SSR too, before the first client effects can run.
  const [progressActive, setProgressActive] = useState(false);
  const navigationProgress = useRef<(() => void) | null>(null);
  const destination = useRef<string | null>(null);
  const navigationTimer = useRef<number | undefined>(undefined);
  const lastPath = useRef(pathname);
  const finishNavigation = useRef<() => void>(() => {});
  useEffect(() => {
    const finish = () => {
      navigationProgress.current?.();
      navigationProgress.current = null;
      destination.current = null;
      window.clearTimeout(navigationTimer.current);
    };
    finishNavigation.current = finish;
    const start = (path: string) => {
      const previous = navigationProgress.current;
      navigationProgress.current = beginPortalProgress("*");
      previous?.();
      destination.current = path;
      window.clearTimeout(navigationTimer.current);
      navigationTimer.current = window.setTimeout(finish, 45000);
    };
    const onNavigate = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return;
      const next = new URL(anchor.href, window.location.href);
      if (next.origin !== window.location.origin || next.pathname === window.location.pathname) return;
      start(next.pathname);
    };
    const onPop = () => {
      if (window.location.pathname !== lastPath.current) start(window.location.pathname);
    };
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) finish(); };
    const onOffline = () => { finish(); clearPortalProgress(); };
    window.addEventListener("offline", onOffline);
    document.addEventListener("click", onNavigate, true);
    window.addEventListener("popstate", onPop);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("click", onNavigate, true);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("pageshow", onPageShow);
      finish();
    };
  }, []);
  useLayoutEffect(() => {
    setPortalProgressRoute(pathname || "/");
  }, [pathname]);
  useLayoutEffect(() => {
    if (!needsListingProgress(pathname || "/", data.loading, data.jobsReady, Boolean(data.error) && !data.loading)) return;
    return beginPortalProgress(pathname || "/");
  }, [pathname, data.loading, data.jobsReady, data.error]);

  useEffect(() => {
    const changed = lastPath.current !== pathname;
    lastPath.current = pathname;
    if (!navigationProgress.current) return;
    if (!changed && destination.current !== pathname) return;
    // Redirects also commit a destination. Never wait forever for the original URL.
    destination.current = pathname;
    finishNavigation.current();
  }, [pathname]);

  useLayoutEffect(() => {
    const shell = document.querySelector<HTMLElement>(".shivanya-dashboard-shell");
    if (shell) return animatePortalProgress(shell, setProgressActive);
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
  const routeLocale = process.env.NEXT_PUBLIC_PORTAL_LOCALIZED_ROUTES === "1" && pathname ? publicRouteLocale(pathname) : null;
  const hasAccount = Boolean(user);
  const accountLanguage = user?.settings?.language;
  const lastTrackedPath = useRef<string | null>(null);
  const lastAdminPath = useRef<string | null>(null);
  const lastStaffPath = useRef<string | null>(null);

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
    if (routeLocale || loading || !user?.settings?.language) return;

    setLanguage(user.settings.language);
  }, [routeLocale, loading, user?.settings?.language, setLanguage]);

  // Only a browser without a saved language is eligible for automatic selection.
  // Wait for authentication; do not overwrite an account or a manual selection.
  useEffect(() => {
    if (routeLocale || loading || languageReady) return;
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
  }, [routeLocale, loading, languageReady, hasAccount, accountLanguage, pathname, setLanguage]);

  // Preserve existing persistence, but do not save the provisional English
  // before a first-visit lookup or a stored preference has been resolved.
  useEffect(() => {
    if (routeLocale || !languageReady) return;
    persistLanguage(language);
  }, [language, languageReady, routeLocale]);

  // Record each public route visit for website-wide analytics.
  useEffect(() => {
    if (loading || !pathname || lastTrackedPath.current === pathname) return;
    lastTrackedPath.current = pathname;
    if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname === "/staff" || pathname.startsWith("/staff/")) return;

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
        language: publicAnalyticsLanguage(pathname, document.documentElement.lang || "en", process.env.NEXT_PUBLIC_PORTAL_LOCALIZED_ROUTES === "1"),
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

  // Staff navigation is measured only after verified workspace access.
  useEffect(() => {
    const staffRoute = pathname === "/staff" || pathname?.startsWith("/staff/");
    if (!staffRoute || !staffAccountId) {
      lastStaffPath.current = null;
      return;
    }
    if (loading || !pathname || staffGate !== "allowed") return;
    const key = staffAccountId + ":" + pathname;
    if (lastStaffPath.current === key) return;
    const visitorId = getAnalyticsVisitorId();
    if (!visitorId) return;
    lastStaffPath.current = key;
    void authenticatedFetch(getPortalApiUrl("website-views/"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitor_id: visitorId, path: pathname }),
      keepalive: true,
    }).catch(() => {
      // Internal analytics must not interrupt navigation.
    });
  }, [pathname, loading, staffAccountId, staffGate]);

  // Admin navigation is separate from public traffic and never retries as a guest.
  useEffect(() => {
    const adminRoute = pathname !== "/admin/live" && !pathname?.startsWith("/admin/live/") && pathname !== "/admin/terminal" && !pathname?.startsWith("/admin/terminal/") && (pathname === "/admin" || pathname?.startsWith("/admin/"));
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
    if (!pathname || pathname.startsWith("/admin") || pathname === "/staff" || pathname.startsWith("/staff/")) return;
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
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const gaEvent = ga4LinkEvent(anchor.href, window.location.origin, anchor.dataset.ga4Purpose, anchor.hasAttribute("download"));
      if (gaEvent) sendPublicGa4Event(gaEvent);
      if (!anchor.hasAttribute("download")) trackOutboundClick(getPortalApiUrl("outbound-clicks/"), anchor);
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

  const verifiedStaff = staffAccountId !== null && staffAccess?.accountId === staffAccountId && staffAccess.available ? staffAccess : null;
  const navigation = getPortalNavigation(language, loading ? null : user, verifiedStaff !== null);

  const allowGa4 = allowPublicAccountAnalytics(loading, isAuthenticated, user?.roles?.includes("admin") === true, staffAccountId, staffCheckKey, staffAccess);

  // Dedicated terminal intentionally omits the normal site navigation and shell.
  if (pathname === "/admin/terminal" || (process.env.NODE_ENV === "development" && (pathname === "/admin/live" || pathname === "/admin/live/demo"))) return <>{children}</>;

  return (
    <>
    <GoogleAnalytics accountEligible={allowGa4} />
    <DashboardShell
      className={progressActive ? "portal-content-progress-active" : undefined}
      branding={{
        name: "SHIVANYAMS",
        subtitle: "Your Digital Partner",
        src: "/images/logo/logo-128.webp",
        alt: "SHIVANYAMS",
        href: "/",
      }}
      navigation={navigation}
      pathname={pathname}
      linkComponent={PortalNavigationLink}
      headerEnd={<PortalHeader />}
      sidebarFooter={<SiteMobileFooter />}
      sidebarWidth={245}
      contentPadding={0}
    >
      {!disabledFeature && (staffGate === "public" || staffGate === "allowed") ? children : null}
      {!disabledFeature && (staffGate === "checking" || staffGate === "redirect") && <StaffAccessLoading pathname={pathname} redirecting={staffGate === "redirect"}/>}
      {verifiedStaff?.welcomePending && !disabledFeature && (staffGate === "public" || staffGate === "allowed") && (
        <StaffWelcome
          key={verifiedStaff.accountId}
          name={verifiedStaff.name}
          onComplete={() => {
            completedWelcomes.current.add(verifiedStaff.accountId);
            setStaffAccess(current => current?.accountId === verifiedStaff.accountId ? { ...current, welcomePending: false } : current);
            if (pathname !== "/staff") router.push("/staff");
          }}
          onAccessLost={() => {
            setStaffAccess(current => current?.accountId === verifiedStaff.accountId ? { ...current, available: false, welcomePending: false } : current);
            setStaffAccessRevision(value => value + 1);
          }}
        />
      )}
    </DashboardShell>
    </>
  );
}

export function PortalLayout({
  children,
  initialLanguage,
  initialData,
  initialConsent,
}: {
  children: ReactNode;
  initialLanguage: Language;
  initialConsent?: "pending" | "accepted" | "rejected";
  initialData?: PackedCatalogue | null;
}) {
  const decodedData = useMemo(() => initialData ? unpackCatalogue<PortalData>(initialData) : null, [initialData]);
  const authConfig = {
    baseUrl: process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:8000",
    mode: "cookie" as const,
    getRegistrationLanguage,
    // Enable only after the matching Auth backend and SDK are available.
    sessionProbePath: process.env.NEXT_PUBLIC_AUTH_SESSION_PROBE === "1"
      ? "auth/session-availability/"
      : undefined,
  };

  return (
    <AuthProvider config={authConfig}>
      <PortalAuthProvider>
        <PortalDataProvider initialData={decodedData}>
          <PortalLanguageProvider initialLanguage={initialLanguage}>
            <PortalShell>{children}</PortalShell>
            <AnalyticsConsent initialConsent={initialConsent} />
            <PortalActivityTracker />
          </PortalLanguageProvider>
        </PortalDataProvider>
      </PortalAuthProvider>
    </AuthProvider>
  );
}
