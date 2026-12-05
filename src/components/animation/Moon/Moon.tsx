/* File Location: shivanyams/src/components/animation/Moon/Moon.tsx
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: 1699ac370b89eb53273a8bd19456abf346636e3e
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Procedural Moon retains real phase, horizon visibility and observer calculations; altitude and azimuth now drive responsive desktop orbit coordinates. Mobile fixed positioning preserved. Geometry checked; browser/build pending.
 */
"use client";

import "./../../../styles/legacy/components/animation/Moon/Moon.css";
import { useEffect, useId, useLayoutEffect, useState, type CSSProperties } from "react";
import { calculateMoon, illuminatedPath, REFERENCE_OBSERVER } from "./moon-astronomy.mjs";

type MoonState = ReturnType<typeof calculateMoon>;

export function Moon({ previewDate = "", previewPhase = "" }: { previewDate?: string; previewPhase?: string }) {
  const clipId = useId();
  const [location, setLocation] = useState(REFERENCE_OBSERVER);
  const [moon, setMoon] = useState<MoonState | null>(null);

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
      const result = calculateMoon(Number.isFinite(selected.getTime()) ? selected : new Date(), location);
      if (previewPhase !== "") {
        const phase = Number(previewPhase);
        const fraction = (1 - Math.cos(phase * Math.PI / 180)) / 2;
        setMoon({ ...result, phase, fraction, path: illuminatedPath(fraction), rotation: phase > 180 ? 180 : 0, visible: fraction > 0.005 });
      } else {
        setMoon(result);
      }
    };
    update();
    const timer = window.setInterval(update, 60_000);
    const visible = () => { if (!document.hidden) update(); };
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("pageshow", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("pageshow", update);
    };
  }, [location, previewDate, previewPhase]);

  const altitude = Math.max(0, Math.min(90, moon?.altitude ?? 0));
  const azimuth = (moon?.azimuth ?? 180) * Math.PI / 180;
  const style = {
    "--moon-illumination": moon?.fraction ?? 0,
    "--moon-orbit-x": 0.5 + 0.25 * Math.sin(azimuth),
    "--moon-orbit-y": 1 - altitude / 90,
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
        </g>
      </svg>
    </div>
  );
}
