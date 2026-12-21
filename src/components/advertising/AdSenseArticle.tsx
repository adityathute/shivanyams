"use client";

import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ADSENSE_PUBLISHER_ID, ADSENSE_TAG_ID, ADSENSE_TAG_URL,
  getAdSenseConfig, isAdSenseArticlePath, isAdSenseEligibleLocation,
} from "../../lib/adsense-policy";

const config = getAdSenseConfig({
  enabled: process.env.NEXT_PUBLIC_ADSENSE_ENABLED,
  cmpReady: process.env.NEXT_PUBLIC_ADSENSE_CMP_READY,
  slotId: process.env.NEXT_PUBLIC_ADSENSE_SLOT_ID,
});

type AdQueue = unknown[] & { pauseAdRequests?: number };
type GoogleConsentQueue = { push: (entry: { CONSENT_DATA_READY: () => void }) => unknown };
type AdsWindow = Window & {
  adsbygoogle?: AdQueue;
  googlefc?: { callbackQueue?: GoogleConsentQueue };
};

function getAdQueue(host: AdsWindow): AdQueue {
  return host.adsbygoogle ?? (host.adsbygoogle = []);
}

function hasOtherAdSenseTag(): boolean {
  return Array.from(document.scripts).some(script =>
    script.id !== ADSENSE_TAG_ID && script.src.includes("/pagead/js/adsbygoogle.js"));
}

function ensureAdSenseTag(): void {
  if (document.getElementById(ADSENSE_TAG_ID)) return;
  const script = document.createElement("script");
  script.id = ADSENSE_TAG_ID;
  script.async = true;
  script.crossOrigin = "anonymous";
  script.src = ADSENSE_TAG_URL;
  document.head.appendChild(script);
}

function AdSenseArticleSlot({ slotId, language }: { slotId: string; language: string }) {
  const pathname = usePathname() ?? "";
  const search = useSearchParams()?.toString() ?? "";
  const routeKey = `${pathname}?${search}`;
  const [consentReadyRoute, setConsentReadyRoute] = useState<string | null>(null);
  const slot = useRef<HTMLModElement | null>(null);
  const pushedElement = useRef<HTMLModElement | null>(null);
  const eligible = isAdSenseArticlePath(pathname) && search === "";

  // Google's certified Privacy & messaging CMP supplies the advertising
  // consent signals. Analytics acceptance never starts this integration.
  // Pause new requests until the CMP reports that its decision is available.
  useLayoutEffect(() => {
    if (!eligible || !isAdSenseEligibleLocation(window.location) ||
        window.location.pathname !== pathname || hasOtherAdSenseTag()) return;
    const host = window as AdsWindow;
    getAdQueue(host).pauseAdRequests = 1;
    let active = true;
    host.googlefc ??= {};
    const callbackQueue = host.googlefc.callbackQueue ??= new Array<{ CONSENT_DATA_READY: () => void }>();
    callbackQueue.push({
      CONSENT_DATA_READY: () => {
        if (active && window.location.pathname === pathname &&
            isAdSenseEligibleLocation(window.location)) {
          // Ready does not mean consent was granted. Google uses the actual
          // CMP/TCF/GPP signals to determine whether and how ads may be served.
          setConsentReadyRoute(routeKey);
        }
      },
    });
    ensureAdSenseTag();
    return () => {
      active = false;
      getAdQueue(host).pauseAdRequests = 1;
    };
  }, [eligible, pathname, routeKey]);

  const ready = eligible && consentReadyRoute === routeKey;
  useEffect(() => {
    const element = slot.current;
    if (!ready || !element || !isAdSenseEligibleLocation(window.location) ||
        window.location.pathname !== pathname || hasOtherAdSenseTag()) return;
    const host = window as AdsWindow;
    const queue = getAdQueue(host);
    try {
      queue.pauseAdRequests = 0;
      if (pushedElement.current !== element) {
        pushedElement.current = element;
        queue.push({});
      }
    } catch {
      // Do not retry an initialized slot or interrupt article rendering.
      getAdQueue(host).pauseAdRequests = 1;
    }
    return () => { getAdQueue(host).pauseAdRequests = 1; };
  }, [ready, pathname, routeKey]);

  if (!ready) return null;
  const label = language === "mr" ? "जाहिरात" : language === "hi" ? "विज्ञापन" : "Advertisement";
  return (
    <aside aria-label={label} style={{ marginBlock: 24 }}>
      <ins
        ref={slot}
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={ADSENSE_PUBLISHER_ID}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}

export function AdSenseArticle({ language }: { language: string }) {
  if (!config) return null;
  return (
    <Suspense fallback={null}>
      <AdSenseArticleSlot slotId={config.slotId} language={language} />
    </Suspense>
  );
}
