"use client";

import { useEffect, useRef, useState } from "react";
import { formatAdminFullNumber, formatAdminCompactNumber } from "../../lib/format-number";
import "./ResponsiveNumber.css";

/** Keep the full number in the layout. Observe its intrinsic width and the
 * actual constrained width; compact only when the full text cannot fit.
 * Neither the observer nor its state changes the measured layout. */
export function ResponsiveNumber({ value }: { value: number | null | undefined }) {
  const full = formatAdminFullNumber(value);
  const compact = formatAdminCompactNumber(value);
  const outer = useRef<HTMLSpanElement>(null);
  const measure = useRef<HTMLSpanElement>(null);
  const [needsCompact, setNeedsCompact] = useState(false);

  useEffect(() => {
    const container = outer.current;
    const text = measure.current;
    if (!container || !text || typeof ResizeObserver === "undefined") return;
    let available = 0;
    let required = 0;
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        if (entry.target === container) available = entry.contentRect.width;
        if (entry.target === text) required = entry.contentRect.width;
      }
      if (available > 0 && required > 0) setNeedsCompact(required > available + 0.5);
    });
    observer.observe(container);
    observer.observe(text);
    return () => observer.disconnect();
  }, []);

  const shortened = needsCompact && full !== compact;
  return <span ref={outer} className="admin-responsive-number" title={full}>
    <span ref={measure} className="admin-responsive-number-full" style={{visibility:shortened?"hidden":undefined}} aria-hidden="true">{full}</span>
    {shortened && <span className="admin-responsive-number-compact" aria-hidden="true">{compact}</span>}
    <span className="admin-responsive-number-accessible">{full}</span>
  </span>;
}
