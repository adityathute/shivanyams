/* File Location: shivanyams/src/app/layout.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 09d3fd0b9875b918e3be1085fd367a0f502876b1
 * Both repositories are read-only references.
 */
// Cleanup Status: Cleanup Pending
// Step 1: omit initial public catalogue on ordinary admin requests; preserve PortalLayout (one app-local component), native html/head/body/script/link, no direct SDK components or CSS changes. CSS imports: globals.css, shivanya-ui/styles, portal-base.css, organized/index.css. Browser/build pending.
// Cleanup Information: Next Script loads the trusted scene bootstrap after hydration rather than rendering a beforeInteractive script element during client reconciliation. Existing metadata, theme, language, providers and styles retained. First-paint scene timing requires browser verification.

import type { ReactNode } from "react";
import type { Metadata } from "next";
import Script from "next/script";
import { cookies, headers } from "next/headers";
import type { Language } from "shivanya-i18n";
import { PortalLayout } from "../components/portal/layout/PortalLayout";
import { getPublicPortalData } from "../lib/seo";
import { PORTAL_DATA_REQUEST_HEADER, packCatalogue } from "../lib/portal-refresh";
import { CSS_MODE } from "../styles/css.config";
import { SKY_PALETTE_BOOTSTRAP } from "../components/portal/home/hero-sky-palette";
import { HOME_SCENE_BOOTSTRAP } from "../components/portal/home/hero-scene-config";
import "./../styles/legacy/app/globals.css";
import "shivanya-ui/styles";
import "./../styles/legacy/app/portal-base.css";
import "./../styles/organized/index.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.shivanyams.com",
  ),
  title: {
    default: "SHIVANYAMS | Government Jobs, Schemes & Public Updates",
    template: "%s | SHIVANYAMS",
  },
  description:
    "Find the latest government job notifications, schemes, examination updates, results, admit cards and useful public-service guides.",
  applicationName: "SHIVANYAMS",
  other: {
    "google-adsense-account": "ca-pub-5281001529230934",
  },
  manifest: "/manifest.webmanifest",
  alternates: { types: { "application/rss+xml": "/rss.xml" } },
  icons: {
    // One browser-tab icon avoids conflicting choices and stale ICO selection.
    icon: [{ url: "/favicons/v2/favicon-32x32.png?v=3", sizes: "32x32", type: "image/png" }],
    apple: [{ url: "/favicons/v2/favicon-180x180.png?v=3", sizes: "180x180", type: "image/png" }],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    siteName: "SHIVANYAMS",
    title: "SHIVANYAMS | Government Jobs, Schemes & Public Updates",
    description:
      "Find government jobs, schemes, exam updates, results, admit cards and useful public-service guides.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "SHIVANYAMS | Government Jobs, Schemes & Public Updates",
    description:
      "Find government jobs, schemes, exam updates, results, admit cards and useful public-service guides.",
  },
};

const supportedLanguages: Language[] = ["en", "mr", "hi"];

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [cookieStore, requestHeaders] = await Promise.all([
    cookies(),
    headers(),
  ]);
  const initialPortalData =
    requestHeaders.get(PORTAL_DATA_REQUEST_HEADER) === "skip"
      ? null
      : await getPublicPortalData();

  const savedLanguage = cookieStore.get("shivanya-language")?.value;

  const initialLanguage: Language = supportedLanguages.includes(
    savedLanguage as Language,
  )
    ? (savedLanguage as Language)
    : "en";

  const initialTheme = "light";

  return (
    <html
      lang={initialLanguage}
      data-theme={initialTheme}
      data-home-scene="day"
      data-css-mode={CSS_MODE}
      data-scroll-behavior="smooth"
      style={{ colorScheme: initialTheme }}
      suppressHydrationWarning
    >
      <body>
        <Script
          strategy="afterInteractive"
          id="shivanyams-home-scene-bootstrap"
          dangerouslySetInnerHTML={{
            __html: HOME_SCENE_BOOTSTRAP + SKY_PALETTE_BOOTSTRAP,
          }}
        />
        <PortalLayout
          initialLanguage={initialLanguage}
          initialData={initialPortalData ? packCatalogue(initialPortalData) : null}
        >
          {children}
        </PortalLayout>
      </body>
    </html>
  );
}
