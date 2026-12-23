/*
 * File Location: shivanyams/src/components/analytics/AnalyticsConsent.tsx
 * Reference Repositories: shivanya-sdk 1.1.1 (sdk-v2); shivanya-auth 1.0.4 (auth-v2), read-only.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Consent uses SDK Button (2 instances), one app-local component; scoped CSS in AnalyticsConsent.css. Browser verification pending.
 */
"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Button } from "shivanya-ui";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { getAnalyticsText } from "../../i18n/dictionaries/AnalyticsDictionary";
import "../../styles/legacy/components/analytics/AnalyticsConsent.css";

export type AnalyticsPreference = "accepted" | "rejected" | "pending";
type AnalyticsConsentSnapshot = AnalyticsPreference | "unresolved";
const STORAGE_KEY = "shivanyams-analytics-consent-v2";
const LEGACY_STORAGE_KEY = "shivanyams-analytics-consent";
const CHANGE_EVENT = "shivanyams-analytics-consent-change";
const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? "";

export const analyticsConfigured =
  process.env.NODE_ENV === "production" && /^G-[A-Z0-9]+$/.test(measurementId);

let memoryConsent: AnalyticsPreference = "pending";

function readConsent(): AnalyticsPreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "accepted" || stored === "rejected") return stored;
    // An older Google-only acceptance does not authorize new activity tracking.
    if (localStorage.getItem(LEGACY_STORAGE_KEY) === "rejected") return "rejected";
  } catch {
    // Browsers blocking storage can still choose for the current page.
  }
  return memoryConsent;
}

export function hasActivityConsent() {
  return typeof window !== "undefined" && readConsent() === "accepted";
}

function subscribe(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useAnalyticsConsent(serverSnapshot: AnalyticsConsentSnapshot = "unresolved"): AnalyticsConsentSnapshot {
  // Only the banner uses a server display hint. Tracking callers keep the unresolved default.
  return useSyncExternalStore<AnalyticsConsentSnapshot>(subscribe, readConsent, () => serverSnapshot);
}

function removeAnalyticsCookies() {
  // Remove first-party Google Analytics identifiers; never touch auth cookies.
  for (const item of document.cookie.split(";")) {
    const name = item.split("=")[0].trim();
    if (!/^_ga(?:_|$)/.test(name)) continue;
    document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
    document.cookie = `${name}=; Max-Age=0; Path=/; Domain=.shivanyams.com; SameSite=Lax`;
  }
}

function setConsent(value: "accepted" | "rejected") {
  memoryConsent = value;
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Keep the preference in memory when storage is unavailable.
  }

  try {
    // Essential UI preference only; never used to authorize analytics.
    document.cookie = `shivanyams-consent-ui=${value}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
  } catch { /* The existing local consent preference remains authoritative. */ }

  if (measurementId && value === "rejected") {
    // Rejection disables immediately. Only the account-aware tracker may
    // enable GA4 after acceptance and public-route eligibility checks.
    (window as unknown as Record<string, boolean>)[`ga-disable-${measurementId}`] = true;
    const gtag = (window as Window & { gtag?: (...args: unknown[]) => void }).gtag;
    gtag?.("consent", "update", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    removeAnalyticsCookies();
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function AnalyticsConsent({ settings = false }: { settings?: boolean; initialConsent?: AnalyticsConsentSnapshot }) {
  const pathname = usePathname();
  const { language } = usePortalLanguage();
  const preference = useAnalyticsConsent("unresolved");
  const isAdmin = pathname === "/admin" || pathname?.startsWith("/admin/") || pathname === "/staff" || pathname?.startsWith("/staff/");

  // Allow consent preference testing in development, without loading GA requests.
  if (!pathname || isAdmin || preference === "unresolved" || (!settings && preference !== "pending")) return null;
  const t = (key: Parameters<typeof getAnalyticsText>[0]) => getAnalyticsText(key, language);

  return (
    <section
      className={settings ? "analytics-consent-settings" : "analytics-consent-banner"}
      aria-label={t("title")}
      aria-live={settings ? "polite" : undefined}
    >
      {!settings && (
        <div className="analytics-consent-heading">
          <strong>{t("title")}</strong>
          <button
            type="button"
            className="analytics-consent-close"
            aria-label={t("close")}
            title={t("close")}
            onClick={() => setConsent("rejected")}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
      )}
      <p>{t("description")}</p>
      {settings ? (
        <p className="analytics-consent-status">{t(preference)}</p>
      ) : (
        <Link href="/privacy#analytics-settings" prefetch={false}>{t("privacy")}</Link>
      )}
      <div className="analytics-consent-actions">
        <Button variant="secondary" size="sm" onClick={() => setConsent("rejected")}>
          {t("reject")}
        </Button>
        <Button variant="primary" size="sm" onClick={() => setConsent("accepted")}>
          {t("accept")}
        </Button>
      </div>
    </section>
  );
}
