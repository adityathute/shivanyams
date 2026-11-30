"use client";

import { useEffect, useRef } from "react";

/** Direction-aware sticky columns, bounded by the contact/feedback layout. */
export function useContactStickyLayout() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layout = ref.current;
    if (!layout) return;
    const columns = Array.from(layout.children).filter((child): child is HTMLElement => child instanceof HTMLElement);
    const media = window.matchMedia("(min-width: 1151px)");
    let parent = layout.parentElement;
    while (parent && parent !== document.body && !/(auto|scroll|hidden|overlay)/.test(getComputedStyle(parent).overflowY)) parent = parent.parentElement;
    const root = parent && parent !== document.body && parent !== document.documentElement ? parent : null;
    const target = root ?? window;
    const read = () => root ? root.scrollTop : window.scrollY;
    let last = read();
    let frame = 0;
    const offsets = columns.map(() => 0);
    const update = () => {
      frame = 0;
      const y = read();
      const delta = y - last;
      last = y;
      const rect = layout.getBoundingClientRect();
      const viewport = root ? root.clientHeight : document.documentElement.clientHeight;
      const viewportTop = root ? root.getBoundingClientRect().top + root.clientTop : 0;
      columns.forEach((column, index) => {
        if (!media.matches) {
          offsets[index] = 0;
          column.style.removeProperty("--contact-sticky-offset");
          return;
        }
        const height = column.offsetHeight;
        const limit = Math.max(0, layout.clientHeight - height);
        const top = viewportTop + 16 - rect.top;
        const bottom = viewportTop + viewport - 16 - height - rect.top;
        let offset = offsets[index];
        if (height <= viewport - 32) offset = top;
        else if (delta > 0) offset = Math.max(offset, bottom);
        else if (delta < 0) offset = Math.min(offset, top);
        offset = Math.round(Math.max(0, Math.min(limit, offset)));
        if (offset !== offsets[index]) {
          offsets[index] = offset;
          column.style.setProperty("--contact-sticky-offset", `${offset}px`);
        }
      });
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    const observer = new ResizeObserver(schedule);
    observer.observe(layout);
    if (root) observer.observe(root);
    columns.forEach(column => observer.observe(column));
    target.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    media.addEventListener("change", schedule);
    update();
    return () => {
      observer.disconnect();
      target.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      media.removeEventListener("change", schedule);
      if (frame) window.cancelAnimationFrame(frame);
      columns.forEach(column => column.style.removeProperty("--contact-sticky-offset"));
    };
  }, []);
  return ref;
}
