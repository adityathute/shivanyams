/* File Location: shivanyams/src/components/portal/layout/BackToTop.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2)
 * Repository Commit: 0bf2f18fbb6f03a181fa328a772cbaec057fe6e7
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: One SDK IconButton with ArrowUpIcon, no custom button or dependency. CSS: src/styles/organized/components/portal/layout/BackToTop.css (7 selector-list blocks; 7 distinct, no duplicates; base, visible, hover, focus, icon, reduced motion). Browser verification pending. Keep the button higher on all screen sizes; adjust its offset above the visible footer without changing the scroll threshold, SDK button or footer markup.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpIcon, IconButton } from "shivanya-ui";
import { getBackToTopFooterOffset, shouldShowBackToTop } from "./back-to-top";
import "../../../styles/organized/components/portal/layout/BackToTop.css";

const labels = {
  en: "Back to top",
  mr: "पुन्हा वर जा",
  hi: "वापस ऊपर जाएँ",
} as const;

export function BackToTop({ language }: { language: keyof typeof labels }) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const scrollRootRef = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // DashboardShell scrolls its main element, not the browser window.
    const root = buttonRef.current?.closest<HTMLElement>(".shivanya-shell-main") ?? null;
    if (!root) return;
    scrollRootRef.current = root;
    let frame = 0;
    const update = () => {
      frame = 0;
      const show = shouldShowBackToTop(root.scrollTop, root.scrollHeight, root.clientHeight);
      setVisible(show);
      const footer = show ? root.querySelector<HTMLElement>(".footer-bottom, .site-mobile-footer")?.getBoundingClientRect() : undefined;
      const offset = footer ? getBackToTopFooterOffset(window.innerHeight, footer.top, footer.bottom) : 0;
      buttonRef.current?.style.setProperty("--portal-back-to-top-footer-offset", `${offset}px`);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    // The scroll root has a fixed viewport height; observe its page children
    // too so asynchronous content and expandable sections recalculate progress.
    const resize = new ResizeObserver(schedule);
    const observeContent = () => {
      resize.disconnect();
      resize.observe(root);
      for (const child of root.children) {
        if (child !== buttonRef.current) resize.observe(child);
      }
      schedule();
    };
    const mutation = new MutationObserver(observeContent);
    mutation.observe(root, { childList: true });
    observeContent();
    root.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      root.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      mutation.disconnect();
      resize.disconnect();
      window.cancelAnimationFrame(frame);
      scrollRootRef.current = null;
    };
  }, []);

  function scrollToTop() {
    const root = scrollRootRef.current;
    if (!root) return;
    if (window.location.hash) {
      const oldURL = window.location.href;
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL, newURL: window.location.href }));
    }
    root.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  const label = labels[language] || labels.en;

  return (
    <div ref={buttonRef} className="portal-back-to-top" data-visible={visible} aria-hidden={!visible}>
      <IconButton
        variant="solid"
        size="lg"
        className="portal-back-to-top-button"
        aria-label={label}
        title={label}
        tabIndex={visible ? 0 : -1}
        disabled={!visible}
        onClick={scrollToTop}
      >
        <ArrowUpIcon size={22} color="current" decorative />
      </IconButton>
    </div>
  );
}
