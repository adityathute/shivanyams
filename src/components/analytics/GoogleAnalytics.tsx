/* File Location: shivanyams/src/components/analytics/GoogleAnalytics.tsx
 * Google Analytics 4 integration.
 */

"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

const measurementId =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();

export function GoogleAnalytics() {
  const pathname = usePathname();

  if (
    process.env.NODE_ENV !== "production" ||
    !measurementId ||
    !/^G-[A-Z0-9]+$/.test(measurementId) ||
    !pathname ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  ) {
    return null;
  }

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
      />

      <Script
        id="shivanyams-google-analytics"
        strategy="afterInteractive"
      >
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());

          gtag('consent', 'default', {
            analytics_storage: 'denied',
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied'
          });

          gtag('config', '${measurementId}', {
            send_page_view: false
          });
        `}
      </Script>
    </>
  );
}