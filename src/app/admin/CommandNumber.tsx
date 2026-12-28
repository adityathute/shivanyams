"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { AnimatedNumber as SDKAnimatedNumber } from "shivanya-ui";
import { ResponsiveNumber } from "@/components/admin/ResponsiveNumber";

const MotionDuration = createContext(0);

export function CommandNumberMotion({ children }: { children: ReactNode }) {
  const [duration, setDuration] = useState(0);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setDuration(preference.matches ? 0 : 600);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  return <MotionDuration.Provider value={duration}>{children}</MotionDuration.Provider>;
}

/** SDK animation, retaining the existing width-aware full/compact count display. */
export function CommandNumber({ value, decimals = 0, suffix = "", prefix = "" }: {
  value: number | null | undefined; decimals?: number; suffix?: string; prefix?: string;
}) {
  const duration = useContext(MotionDuration);
  if (typeof value !== "number" || !Number.isFinite(value)) return <>—</>;
  const formatted = (n: number) => decimals || suffix || prefix
    ? prefix + n.toLocaleString("en-IN", { maximumFractionDigits: decimals }) + suffix
    : <ResponsiveNumber value={n}/>;
  return <SDKAnimatedNumber className="command-animated-number" value={value} duration={duration}
    decimalPlaces={decimals} animateOnMount={false} format={formatted}/>;
}

/** A clock is not a decimal counter: roll each changed digit, including 59 -> 00. */
export function RollingClock({ value }: { value: string }) {
  return <span className="command-clock-roll" aria-label={value}>
    {Array.from(value, (digit, index) => digit === ":" ? <span key={index} aria-hidden="true">:</span>
      : <span className="command-clock-digit" key={index} aria-hidden="true"><span key={digit}>{digit}</span></span>)}
  </span>;
}
