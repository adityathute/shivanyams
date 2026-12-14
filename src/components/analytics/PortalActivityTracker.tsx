"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { hasActivityConsent, useAnalyticsConsent } from "./AnalyticsConsent";
import { activityId, sendActivity } from "../../lib/portal-activity";
import { activeDelta, isActivityPath, playedPercent, scrollDepth, MAX_ACTIVITY_SECONDS } from "../../lib/activity-math";

export function PortalActivityTracker() {
  const path = usePathname();
  const { user, loading } = useAuth();
  const consent = useAnalyticsConsent();
  const account = user?.id ?? "";
  const admin = user?.roles?.includes("admin") === true;

  useEffect(() => {
    if (loading || admin || consent !== "accepted" || !path || !isActivityPath(path)) return;
    const id = activityId();
    if (!id) return;
    const started = performance.now();
    let tick = started, lastInteraction = started, activeMs = 0, lastObserved = started;
    let visible = document.visibilityState === "visible";
    let scroll: number | null = null, video: number | null = null, lastSent = "";
    let stopped = false;
    const main = () => document.querySelector<HTMLElement>(".shivanya-shell-main");
    const accrue = () => {
      const now = performance.now();
      const delta = activeDelta(tick, now, lastInteraction, visible);
      activeMs += delta;
      if (delta > 0) lastObserved = tick + delta;
      tick = now;
    };
    const interact = () => {
      accrue();
      lastInteraction = performance.now();
      if (visible) lastObserved = lastInteraction;
    };
    const onScroll = (event: Event) => {
      const node = main();
      const target = event.target;
      if (target !== node && target !== document && target !== document.documentElement) return;
      interact();
      const scroller = node && node.scrollHeight > node.clientHeight ? node : document.scrollingElement;
      if (scroller) {
        const depth = scrollDepth(scroller.scrollTop, scroller.scrollHeight, scroller.clientHeight);
        if (depth !== null) scroll = Math.max(scroll ?? 0, depth);
      }
    };
    const onVideo = (event: Event) => {
      if (!path.startsWith("/videos/") || !(event.target instanceof HTMLVideoElement) ||
          !event.target.closest(".portal-post-detail-video")) return;
      if (visible && !event.target.paused) interact();
      const progress = playedPercent(event.target.duration, event.target.played);
      if (progress !== null) video = Math.max(video ?? 0, progress);
    };
    const flush = (ended = false) => {
      if (stopped || !hasActivityConsent()) return;
      accrue();
      const elapsed = Math.min(MAX_ACTIVITY_SECONDS, Math.max(0, Math.floor((lastObserved - started) / 1000)));
      const active = Math.min(elapsed, Math.floor(activeMs / 1000));
      const sample = {id, kind:"page" as const, path, elapsed_seconds:elapsed, active_seconds:active,
        scroll_percent:scroll, video_percent:video, ended};
      const signature = JSON.stringify(sample);
      if (signature !== lastSent) {
        lastSent = signature;
        sendActivity(sample);
      }
      if (ended) stopped = true;
    };
    const onVisibility = () => {
      accrue();
      visible = document.visibilityState === "visible";
      if (visible) { lastInteraction = performance.now(); tick = lastInteraction; }
      else flush();
    };
    const onPageHide = (event: PageTransitionEvent) => flush(!event.persisted);
    const onSchemeClick = (event: MouseEvent) => {
      if (!path.startsWith("/schemes/") || event.defaultPrevented || (event.type === "auxclick" ? event.button !== 1 : event.button !== 0)) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement) || !anchor.closest(".shivanya-shell-main") || anchor.hasAttribute("download")) return;
      try {
        const target = new URL(anchor.href);
        if (!/^https?:$/.test(target.protocol) || target.origin === window.location.origin) return;
        const clickId = activityId();
        if (clickId) sendActivity({id:clickId,kind:"scheme_click",path});
      } catch { /* Ignore malformed links. */ }
    };
    flush();
    // Capture short real foreground visits before the regular heartbeat.
    const firstSample = window.setTimeout(() => { if (visible) flush(); }, 2000);
    const interval = window.setInterval(() => {
      if (visible) flush();
    }, 15_000);
    document.addEventListener("pointerdown", interact, {passive:true});
    document.addEventListener("keydown", interact);
    document.addEventListener("scroll", onScroll, {capture:true,passive:true});
    document.addEventListener("timeupdate", onVideo, true);
    document.addEventListener("ended", onVideo, true);
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("click", onSchemeClick);
    document.addEventListener("auxclick", onSchemeClick);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.clearTimeout(firstSample);
      window.clearInterval(interval);
      document.removeEventListener("pointerdown", interact);
      document.removeEventListener("keydown", interact);
      document.removeEventListener("scroll", onScroll, true);
      document.removeEventListener("timeupdate", onVideo, true);
      document.removeEventListener("ended", onVideo, true);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("click", onSchemeClick);
      document.removeEventListener("auxclick", onSchemeClick);
      window.removeEventListener("pagehide", onPageHide);
      flush(true);
    };
  }, [path, loading, admin, account, consent]);
  return null;
}
