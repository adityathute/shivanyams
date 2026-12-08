/*
 * File Location: shivanyams/src/components/analytics/AnalyticsConsent.tsx
 * Purpose: Optional Google Analytics consent management.
 */

"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Button } from "shivanya-ui";

import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { getAnalyticsText } from "../../i18n/dictionaries/AnalyticsDictionary";

import "../../styles/legacy/components/analytics/AnalyticsConsent.css";

type Consent = "accepted" | "rejected" | "pending";

const STORAGE_KEY = "shivanyams-analytics-consent";
const CHANGE_EVENT = "shivanyams-analytics-consent-change";

const measurementId =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();

export const analyticsConfigured =
  process.env.NODE_ENV === "production" &&
  Boolean(measurementId && /^G-[A-Z0-9]+$/.test(measurementId));

let memoryConsent: Consent = "pending";

function getConsent(): Consent {
  try {
    const value = localStorage.getItem(STORAGE_KEY);

    if (value === "accepted" || value === "rejected") {
      return value;
    }
  } catch {}

  return memoryConsent;
}

function subscribe(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useAnalyticsConsent() {
  return useSyncExternalStore(
    subscribe,
    getConsent,
    (): Consent => "pending",
  );
}

function setConsent(value: "accepted" | "rejected") {
  memoryConsent = value;

  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {}

  if (value === "rejected" && measurementId) {
    Object.assign(window, {
      [`ga-disable-${measurementId}`]: true,
    });

    for (const cookie of document.cookie.split(";")) {
      const name = cookie.split("=")[0].trim();

      if (name === "_ga" || name.startsWith("_ga_")) {
        document.cookie =
          `${name}=; Max-Age=0; Path=/`;

        document.cookie =
          `${name}=; Max-Age=0; Path=/; Domain=.shivanyams.com`;
      }
    }
  }

  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function AnalyticsConsent({
  settings = false,
}: {
  settings?: boolean;
}) {
  const pathname = usePathname();
  const { language } = usePortalLanguage();
  const consent = useAnalyticsConsent();

  if (!analyticsConfigured || !pathname) return null;

  if (
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  ) {
    return null;
  }

  if (!settings && consent !== "pending") {
    return null;
  }

  const t = (key: Parameters<typeof getAnalyticsText>[0]) =>
    getAnalyticsText(key, language);

  return (
    <section
      className={
        settings
          ? "analytics-consent-settings"
          : "analytics-consent-banner"
      }
      aria-label={t("title")}
    >
      {!settings && <strong>{t("title")}</strong>}

      <p>{t("description")}</p>

      {settings ? (
        <p aria-live="polite">
          {t(consent)}
        </p>
      ) : (
        <a href="/privacy#analytics-settings">
          {t("privacy")}
        </a>
      )}

      <div className="analytics-consent-actions">
        <Button
          variant="primary"
          size="md"
          onClick={() => setConsent("rejected")}
        >
          {t("reject")}
        </Button>

        <Button
          variant="primary"
          size="md"
          onClick={() => setConsent("accepted")}
        >
          {t("accept")}
        </Button>
      </div>
    </section>
  );
}