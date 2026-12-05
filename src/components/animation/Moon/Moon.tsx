/* File Location: shivanyams/src/components/animation/Moon/Moon.tsx
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: c78adaa1aaac9ed1c3a0e1343961a666fc8e424f
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared observer and minute-aligned visual refresh; procedural Moon phases, lunar eclipse stage shading, independent coordinates and existing preview controls. Original Moon artwork shared by normal and eclipse states; translucent copper eclipse tint preserves original surface markings. No SDK UI needed for decorative SVG.
 */
"use client";

import "./../../../styles/legacy/components/animation/Moon/Moon.css";
import { useEffect, useId, useLayoutEffect, useState, type CSSProperties } from "react";
import { calculateSky, illuminatedPath, REFERENCE_OBSERVER } from "./moon-astronomy.mjs";

export type SkyState = ReturnType<typeof calculateSky>;
type MoonState = SkyState["moon"];

// One clock and one observer for both celestial bodies. No automatic permission prompt.
export function useSky(previewDate = "", previewPhase = "", previewScene = "auto", eclipseDemo = "", demoProgress = .5) {
  const [location, setLocation] = useState(REFERENCE_OBSERVER);
  const [sky, setSky] = useState<SkyState | null>(null);

  useEffect(() => {
    let active = true;
    if (navigator.permissions && navigator.geolocation) {
      void navigator.permissions.query({ name: "geolocation" }).then(permission => {
        if (active && permission.state === "granted") {
          navigator.geolocation.getCurrentPosition(position => {
            if (active) setLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude });
          }, () => {}, { maximumAge: 300_000, timeout: 5000 });
        }
      }).catch(() => {});
    }
    return () => { active = false; };
  }, []);

  useLayoutEffect(() => {
    const update = () => {
      const selected = previewDate ? new Date(previewDate) : new Date();
      if (!previewDate && previewScene !== "auto") selected.setHours(previewScene === "dawn" ? 6 : previewScene === "day" ? 12 : previewScene === "sunset" ? 18 : 23, 0, 0, 0);
      const result = calculateSky(Number.isFinite(selected.getTime()) ? selected : new Date(), location);
      // Scene-only preview tests the original rising, high and setting endpoints.
      if (!previewDate && previewScene !== "auto") {
        const x = previewScene === "dawn" ? 0 : previewScene === "sunset" ? 1 : .5;
        result.sun = { ...result.sun, x, y: previewScene === "day" ? 0 : 1, visible: previewScene !== "night" };
        result.solar = null;
        result.lunar = null;
      }
      if (previewPhase !== "") {
        const phase = Number(previewPhase);
        const fraction = (1 - Math.cos(phase * Math.PI / 180)) / 2;
        result.moon = { ...result.moon, phase, fraction, path: illuminatedPath(fraction), rotation: phase > 180 ? 180 : 0, visible: fraction > 0.005, x: .25, y: .15 };
        result.solar = null;
        result.lunar = null;
      }
      // Explicit demonstration only; live sky always uses the observer's astronomy.
      if (eclipseDemo === "solar" || eclipseDemo === "annular") {
        const offset = (demoProgress - .5) * 220;
        const radius = eclipseDemo === "annular" ? 39 : 52;
        const coverage = Math.max(0, 1 - Math.abs(offset) / 100) * (eclipseDemo === "annular" ? .61 : 1);
        result.sun = { ...result.sun, x: .5, y: .28, visible: true };
        result.moon = { ...result.moon, visible: false };
        result.scene = "day";
        result.lunar = null;
        result.solar = { kind: (eclipseDemo === "annular" ? "annular" : "total") as NonNullable<SkyState["solar"]>["kind"], stage: Math.abs(offset) < 2 ? (eclipseDemo === "annular" ? "annular" : "total") : "partial", coverage, x: 50 + offset, y: 50, radius };
      } else if (eclipseDemo === "lunar" || eclipseDemo === "penumbral") {
        const strength = Math.max(0, 1 - Math.abs(demoProgress - .5) * 2);
        const total = eclipseDemo === "lunar" && strength > .85;
        result.scene = "night";
        result.sun = { ...result.sun, visible: false };
        result.moon = { ...result.moon, visible: true, x: .5, y: .28, fraction: 1, phase: 180, path: illuminatedPath(1), rotation: 0 };
        result.solar = null;
        result.lunar = { kind: (eclipseDemo === "lunar" ? "total" : "penumbral") as NonNullable<SkyState["lunar"]>["kind"], stage: total ? "total" : eclipseDemo === "lunar" && strength > .2 ? "partial" : "penumbral", coverage: eclipseDemo === "lunar" ? strength : 0, penumbra: strength, side: demoProgress < .5 ? -1 : 1 };
      }
      setSky(previous => previous && JSON.stringify(previous) === JSON.stringify(result) ? previous : result);
    };
    update();
    const live = !previewDate && previewScene === "auto" && !previewPhase && !eclipseDemo;
    const timer = live ? window.setInterval(() => { if (!document.hidden) update(); }, 60000) : undefined;
    const visible = () => { if (!document.hidden) update(); };
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("pageshow", update);
    return () => {
      if (timer !== undefined) window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("pageshow", update);
    };
  }, [location, previewDate, previewPhase, previewScene, eclipseDemo, demoProgress]);

  return sky;
}

export function Moon({ moon, eclipse }: { moon?: MoonState; eclipse?: SkyState["lunar"] }) {
  const clipId = useId();
  const copperId = `${clipId}-copper`;
  const total = eclipse?.stage === "total";
  const style = {
    "--moon-illumination": (moon?.fraction ?? 0) * (total ? .03 : eclipse ? 1 - eclipse.penumbra * .55 : 1),
    "--moon-orbit-x": moon?.x ?? .5,
    "--moon-orbit-y": moon?.y ?? .5,
  } as CSSProperties;
  return (
    <div className="moon moon-astronomical" data-visible={moon?.visible ? "true" : "false"} style={style}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <clipPath id={clipId}><path d={moon?.path ?? ""} transform={`rotate(${moon?.rotation ?? 0} 50 50)`} /></clipPath>
          <radialGradient id={copperId} cx="24%" cy="19%" r="86%">
            <stop stopColor="#efb58d" /><stop offset=".55" stopColor="#c87958" /><stop offset="1" stopColor="#985044" />
          </radialGradient>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <circle cx="50" cy="50" r="50" fill="#f3f5ff" />
          <g fill="#b4c2de" opacity=".35">
            <circle cx="27" cy="32" r="11" />
            <circle cx="62" cy="68" r="8" />
            <circle cx="72" cy="25" r="6" />
            <circle cx="34" cy="73" r="4" />
          </g>
          {eclipse && (
            <g>
              <circle cx="50" cy="50" r="50" fill="#62515a" opacity={eclipse.penumbra * .16} />
              {total ? (
                <circle cx="50" cy="50" r="50" fill={`url(#${copperId})`} opacity=".55" style={{ mixBlendMode: "multiply" }} />
              ) : eclipse.stage === "partial" ? (
                <circle cx={50 + eclipse.side * (116 - 112 * eclipse.coverage)} cy="50" r="66" fill={`url(#${copperId})`} opacity=".55" style={{ mixBlendMode: "multiply" }} />
              ) : null}
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
