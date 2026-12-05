/* File Location: shivanyams/src/components/animation/Moon/Moon.tsx
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: c78adaa1aaac9ed1c3a0e1343961a666fc8e424f
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared observer and five-second sky refresh; procedural Moon phases, lunar eclipse stage shading, independent coordinates and existing preview controls. Original normal Moon artwork restored; textured copper surface restricted to lunar eclipses. No SDK UI needed for decorative SVG.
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
      setSky(result);
    };
    update();
    const timer = window.setInterval(() => { if (!document.hidden && !previewDate) update(); }, 5000);
    const visible = () => { if (!document.hidden) update(); };
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("pageshow", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("pageshow", update);
    };
  }, [location, previewDate, previewPhase, previewScene, eclipseDemo, demoProgress]);

  return sky;
}

export function Moon({ moon, eclipse }: { moon?: MoonState; eclipse?: SkyState["lunar"] }) {
  const clipId = useId();
  const surfaceId = `${clipId}-surface`;
  const copperId = `${clipId}-copper`;
  const noiseId = `${clipId}-noise`;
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
          <radialGradient id={surfaceId} cx="38%" cy="30%" r="75%">
            <stop stopColor="#eae8df" /><stop offset=".72" stopColor="#b9b9b4" /><stop offset="1" stopColor="#71777c" />
          </radialGradient>
          <radialGradient id={copperId} cx="24%" cy="19%" r="86%">
            <stop stopColor="#d79a60" /><stop offset=".45" stopColor="#99502f" /><stop offset="1" stopColor="#30151c" />
          </radialGradient>
          <filter id={noiseId}>
            <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="4" seed="19" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          {!eclipse || (!eclipse.penumbra && !eclipse.coverage) ? (
            <>
              <circle cx="50" cy="50" r="50" fill="#f3f5ff" />
              <g fill="#b4c2de" opacity=".35">
                <circle cx="27" cy="32" r="11" />
                <circle cx="62" cy="68" r="8" />
                <circle cx="72" cy="25" r="6" />
                <circle cx="34" cy="73" r="4" />
              </g>
            </>
          ) : (
            <>
              <circle cx="50" cy="50" r="50" fill={`url(#${total ? copperId : surfaceId})`} />
              <g fill={total ? "#391c1b" : "#656970"} opacity=".48">
                <path d="M17 19 Q27 9 39 17 L43 28 35 37 22 35 13 29Z M42 24 Q55 15 66 25 L69 37 57 44 43 39 37 32Z M59 42 Q73 33 82 45 L83 58 70 64 57 55Z M16 48 Q29 37 38 48 L43 59 32 70 19 65 12 57Z M40 68 Q51 58 61 66 L65 77 52 86 39 79Z" />
              </g>
              <g fill={total ? "#d08a56" : "#dddcd4"} stroke={total ? "#57291e" : "#777b7e"} strokeWidth=".7" opacity=".55">
                {[[29,72,4.5],[58,58,3.8],[76,26,3],[45,82,2.7],[18,39,2.1],[68,79,2.4],[38,13,2]].map(([x,y,r]) => <circle key={x} cx={x} cy={y} r={r} />)}
              </g>
              <rect width="100" height="100" filter={`url(#${noiseId})`} opacity=".18" style={{ mixBlendMode: "multiply" }} />
              {!total && (
                <g>
                  <circle cx="50" cy="50" r="50" fill="#62515a" opacity={eclipse.penumbra * .32} />
                  {eclipse.stage === "partial" && <circle cx={50 + eclipse.side * (116 - 112 * eclipse.coverage)} cy="50" r="66" fill="#4e2520" opacity=".82" style={{ mixBlendMode: "multiply" }} />}
                </g>
              )}
            </>
          )}
        </g>
      </svg>
    </div>
  );
}
