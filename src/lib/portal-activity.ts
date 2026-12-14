"use client";

import { getPortalApiUrl } from "../components/portal/category/CategoryGrid";
import { hasActivityConsent } from "../components/analytics/AnalyticsConsent";
import { getAnalyticsVisitorId, trackPublicView } from "./authenticated-fetch";
import type { Utility } from "../components/tools/utilities";
import { isActivityPath } from "./activity-math";

type Sample = {
  id: string; kind: "page" | "tool" | "scheme_click" | "guide_complete" | "youtube_sample"; path?: string; tool_key?: Utility;
  elapsed_seconds?: number; active_seconds?: number; scroll_percent?: number | null;
  video_percent?: number | null; ended?: boolean;
};

export function activityId() {
  try { return crypto.randomUUID(); } catch { return null; }
}

export function sendActivity(sample: Sample) {
  // No analytics request is permitted to interrupt user operations.
  try {
    if (!hasActivityConsent()) return;
    const visitorId = getAnalyticsVisitorId();
    if (!visitorId) return;
    void trackPublicView(getPortalApiUrl("portal-activity/"), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...sample, consent: "activity-v1", visitor_id: visitorId }),
      keepalive: true,
    }).catch(() => {});
  } catch { /* Optional analytics is best effort. */ }
}

export function recordToolSuccess(tool: Utility) {
  if (typeof window === "undefined" || !isActivityPath(window.location.pathname) ||
      !hasActivityConsent()) return;
  const id = activityId();
  if (id) sendActivity({ id, kind: "tool", tool_key: tool });
}
