/*
 * File Location: shivanyams/src/components/portal/layout/PortalLayout.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 0bf2f18fbb6f03a181fa328a772cbaec057fe6e7
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Cleanup Pending. Portal layout reuses SDK DashboardShell, AuthProvider and shared portal providers. Session refresh, language persistence, analytics tracking and nested auth-provider behavior require integration verification; legacy PortalShell CSS has extensive historical overrides. Adds one shared BackToTop component for public routes; admin excluded. Existing DashboardShell unchanged. New scoped CSS in BackToTop.css; browser verification pending.
 */
"use client";

import "./../../../styles/legacy/components/portal/layout/PortalShell.css";

import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getDisabledFeatureForPath } from "../../../features/category-access";
import Link from "next/link";

import { DashboardShell } from "shivanya-shell";
import { AuthProvider, useAuth } from "shivanya-auth";
import type { Language } from "shivanya-i18n";

import SiteMobileFooter from "./footer/SiteMobileFooter";
import { PortalHeader } from "./header/PortalHeader";
import { BackToTop } from "./BackToTop";
import { getPortalNavigation } from "./sidebar/PortalSidebar";
import { PortalDataProvider, type PortalData } from "../data/portal-data";
import { getPortalApiUrl } from "../category/CategoryGrid";
import { trackPublicView, refreshAuthSession, setAuthRefreshHandler } from "../../../lib/authenticated-fetch";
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
  const lastTrackedPath = useRef<string | null>(null);
  const lastSessionCheck = useRef<number | null>(null);

  // Refresh the HttpOnly session after the tab has been idle. This prevents
  // the first interaction after returning from failing with an expired token.
  useEffect(() => {
    let active = true;
    if (lastSessionCheck.current === null) lastSessionCheck.current = Date.now();

    const resumeSession = async () => {
      if (document.visibilityState !== "visible" || !user) return;

      const now = Date.now();
      if (now - (lastSessionCheck.current ?? now) < 60_000) return;
      lastSessionCheck.current = now;

      const refreshed = await refreshAuthSession();
      if (active && refreshed) {
        await refreshUser();
      }
    };

    document.addEventListener("visibilitychange", resumeSession);
    window.addEventListener("focus", resumeSession);

    return () => {
      active = false;
      document.removeEventListener("visibilitychange", resumeSession);
      window.removeEventListener("focus", resumeSession);
    };
  }, [user, refreshUser]);

  // A saved account preference takes precedence once authentication is loaded.
  useEffect(() => {
    if (loading || !user?.settings?.language) return;

    setLanguage(user.settings.language);
  }, [loading, user?.settings?.language, setLanguage]);

  // Keep the browser preference in sync for logged-in and anonymous visitors.
  useEffect(() => {
    document.documentElement.lang = language;

    try {
      localStorage.setItem("shivanya-language", language);
      document.cookie = `shivanya-language=${language}; Path=/; Max-Age=31536000; SameSite=Lax`;
    } catch {}
  }, [language]);

  // Record each public route visit for website-wide analytics.
  useEffect(() => {
    if (!pathname || lastTrackedPath.current === pathname) return;
    lastTrackedPath.current = pathname;
    if (pathname.startsWith("/admin")) return;

    let visitorId = "";
    try {
      visitorId = localStorage.getItem("shivanyams-visitor-id") || "";
      if (!visitorId) {
        visitorId = typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `visitor-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        localStorage.setItem("shivanyams-visitor-id", visitorId);
      }
    } catch {
      return;
    }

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
        referrer_url: document.referrer,
        language: document.documentElement.lang || "en",
        device,
      }),
    }).then((response) => {
      if (!response.ok) throw new Error(`Website view tracking failed (${response.status}).`);
    }).catch((error) => {
      if (lastTrackedPath.current === pathname) lastTrackedPath.current = null;
      console.warn("Website view tracking failed:", error);
    });
  }, [pathname]);

  const navigation = getPortalNavigation(language, loading ? null : user);

  return (
    <DashboardShell
      branding={{
        name: "SHIVANYAMS",
        subtitle: "Your Digital Partner",
        src: "/shiv-logo.png",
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
      {!disabledFeature && !pathname?.startsWith("/admin") && <BackToTop key={pathname} language={language} />}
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
          </PortalLanguageProvider>
        </PortalDataProvider>
      </PortalAuthProvider>
    </AuthProvider>
  );
}
