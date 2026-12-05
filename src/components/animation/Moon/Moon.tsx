/* File Location: shivanyams/src/components/animation/Moon/Moon.tsx
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: c78adaa1aaac9ed1c3a0e1343961a666fc8e424f
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared observer and five-second sky refresh; procedural Moon phases, lunar eclipse stage shading, independent coordinates and existing preview controls. No SDK UI needed for decorative SVG.
 */
"use client";

import "./../../../styles/legacy/components/animation/Moon/Moon.css";
import { useEffect, useId, useLayoutEffect, useState, type CSSProperties } from "react";
import { calculateSky, illuminatedPath, REFERENCE_OBSERVER } from "./moon-astronomy.mjs";

export type SkyState = ReturnType<typeof calculateSky>;
type MoonState = SkyState["moon"];

// One clock and one observer for both celestial bodies. No automatic permission prompt.
export function useSky(previewDate = "", previewPhase = "", previewScene = "auto") {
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
      // Keep simultaneous daylight discs distinguishable in the decorative projection.
      if (result.sun.visible && result.moon.visible && Math.abs(result.sun.x - result.moon.x) < .34 && Math.abs(result.sun.y - result.moon.y) < .65) {
        result.moon.x = result.sun.x < .5 ? .95 : .05;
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
  }, [location, previewDate, previewPhase, previewScene]);

  return sky;
}

export function Moon({ moon, eclipse }: { moon?: MoonState; eclipse?: SkyState["lunar"] }) {
  const clipId = useId();
  const style = {
    "--moon-illumination": moon?.fraction ?? 0,
    "--moon-orbit-x": moon?.x ?? .5,
    "--moon-orbit-y": moon?.y ?? .5,
  } as CSSProperties;
  return (
    <div className="moon moon-astronomical" data-visible={moon?.visible ? "true" : "false"} style={style}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <clipPath id={clipId}><path d={moon?.path ?? ""} transform={`rotate(${moon?.rotation ?? 0} 50 50)`} /></clipPath>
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
              <circle cx="50" cy="50" r="50" fill="#624e59" opacity={eclipse.penumbra * .32} />
              {eclipse.stage === "total" ? (
                <circle cx="50" cy="50" r="50" fill="#a43c23" opacity=".92" />
              ) : eclipse.stage === "partial" ? (
                <circle cx={50 + eclipse.side * (116 - 112 * eclipse.coverage)} cy="50" r="66" fill="#512c2a" opacity=".91" />
              ) : null}
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
