/* File Location: shivanyams/src/components/animation/Moon/moon-astronomy.mjs
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: 6c606fca7317ee39aa48c5dfd8ede0023c8d60fa
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Pure astronomical calculation using astronomy-engine 2.1.19. No UI or CSS. Reference observer fallback and phase geometry; automated tests provided.
 */
import { Body, Observer, Equator, Horizon, Illumination, MoonPhase } from "astronomy-engine";

// Approximate Maharashtra reference point; not the visitor's inferred location.
export const REFERENCE_OBSERVER = { latitude: 19.7515, longitude: 75.7139 };
const radians = Math.PI / 180;

/** @param {number} fraction */
export function illuminatedPath(fraction) {
  const f = Math.max(0, Math.min(1, fraction));
  if (f <= 0) return "";
  if (f >= 1) return "M50 0 A50 50 0 1 1 50 100 A50 50 0 1 1 50 0 Z";
  const rx = Math.abs(2 * f - 1) * 50;
  const terminator = rx < 0.000001 ? "L50 0" : `A${rx} 50 0 0 ${f > 0.5 ? 1 : 0} 50 0`;
  return `M50 0 A50 50 0 0 1 50 100 ${terminator} Z`;
}

/** @param {Date} date @param {{latitude:number,longitude:number}} location */
export function calculateMoon(date, location = REFERENCE_OBSERVER) {
  const observer = new Observer(location.latitude, location.longitude, 0);
  const moon = Equator(Body.Moon, date, observer, true, true);
  const sun = Equator(Body.Sun, date, observer, true, true);
  const mh = Horizon(date, observer, moon.ra, moon.dec, "normal");
  const sh = Horizon(date, observer, sun.ra, sun.dec, "normal");
  const m = mh.altitude * radians, s = sh.altitude * radians;
  const delta = (sh.azimuth - mh.azimuth) * radians;
  // Project the direction toward the Sun onto the local sky tangent plane.
  const east = Math.cos(s) * Math.sin(delta);
  const up = Math.sin(s) * Math.cos(m) - Math.cos(s) * Math.sin(m) * Math.cos(delta);
  const fraction = Illumination(Body.Moon, date).phase_fraction;
  return {
    fraction, phase: MoonPhase(date), altitude: mh.altitude, azimuth: mh.azimuth,
    rotation: Math.atan2(-up, east) / radians,
    visible: mh.altitude > 0 && fraction > 0.005,
    path: illuminatedPath(fraction),
  };
}
