/* File Location: shivanyams/src/components/admin/AnimatedNumber.tsx
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: a3865b24dcae82706936f874712c6b5d0e0f2fbb
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: One app-local counter component extracted verbatim from four admin pages; no SDK replacement verified. SDK UI: 0; CSS selectors: 0; fragment-only output. Opt-in continuous mode starts at actual cached value and animates increases/decreases; existing replay mode retained. Browser animation regression pending.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { formatAdminCompactNumber as formatCompactNumber } from "../../lib/format-number";

export function AnimatedNumber({ value, replayKey = 0, fromCurrent = false }: { value: number; replayKey?: number; fromCurrent?: boolean }) {
  return fromCurrent ? <ContinuousNumber value={value} /> : <ReplayNumber value={value} replayKey={replayKey} />;
}

function ReplayNumber({ value, replayKey }: { value: number; replayKey: number }) {
  const [displayValue, setDisplayValue] = useState(0);
  const [previousAnimation, setPreviousAnimation] = useState(() => [value, replayKey] as const);
  if (!Object.is(previousAnimation[0], value) || previousAnimation[1] !== replayKey) {
    setPreviousAnimation([value, replayKey]);
    setDisplayValue(0);
  }

  useEffect(() => {
    const target = Number.isFinite(value) ? Math.max(0, value) : 0;
    if (target === 0) return;
    let frame = 0;
    let startTime = 0;
    const duration = 850;
    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      setDisplayValue(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = window.requestAnimationFrame(animate);
    };
    frame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frame);
  }, [value, replayKey]);

  return <>{formatCompactNumber(displayValue)}</>;
}

// Opt-in mode for live statistics: initialize at real data and animate only changes.
function ContinuousNumber({ value }: { value: number }) {
  const target = Number.isFinite(value) ? Math.max(0, value) : 0;
  const [displayValue, setDisplayValue] = useState(target);
  const displayed = useRef(target);
  useEffect(() => {
    const start = displayed.current;
    if (start === target) return;
    let frame = 0;
    let startTime: number | undefined;
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 850;
    const animate = (timestamp: number) => {
      startTime ??= timestamp;
      const progress = duration === 0 ? 1 : Math.min((timestamp - startTime) / duration, 1);
      const next = Math.round(start + (target - start) * (1 - Math.pow(1 - progress, 3)));
      displayed.current = next;
      setDisplayValue(next);
      if (progress < 1) frame = window.requestAnimationFrame(animate);
    };
    frame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frame);
  }, [target]);
  return <>{formatCompactNumber(displayValue)}</>;
}
