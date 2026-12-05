/* File Location: shivanyams/src/components/animation/Moon/moon-astronomy.mjs
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: c78adaa1aaac9ed1c3a0e1343961a666fc8e424f
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared real Sun/Moon hour-angle and altitude projection, local solar contact search and lunar contact search; phase geometry retained. Eclipse shadow rendering is illustrative, no network or new dependencies.
 */
import { Body, Observer, Equator, Horizon, Illumination, MoonPhase, SiderealTime, SearchLunarEclipse, SearchLocalSolarEclipse } from "astronomy-engine";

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

// Map hour angle and altitude onto a decorative east-to-west sky arc.
// The Sun's rising and setting endpoints are adjusted for latitude and declination.
/** @param {number} value */
const clamp01 = (value) => Math.max(0, Math.min(1, value));

/** @param {Date} date @param {Observer} observer @param {{ra:number,dec:number}} equator @param {number} altitude */
function orbitPosition(date, observer, equator, altitude) {
  const hourAngle = ((SiderealTime(date) * 15 + observer.longitude - equator.ra * 15 + 540) % 360) - 180;
  const latitude = observer.latitude * radians, dec = equator.dec * radians;
  const denominator = Math.cos(latitude) * Math.cos(dec);
  const cosH = denominator > 1e-10 ? -Math.tan(latitude) * Math.tan(dec) : 0;
  const limit = Math.max(1, Math.acos(Math.max(-1, Math.min(1, cosH))) / radians);
  const maximumAltitude = Math.max(1, 90 - Math.abs(observer.latitude - equator.dec));
  return { x: clamp01((hourAngle / limit + 1) / 2), y: clamp01(1 - altitude / maximumAltitude), hourAngle };
}

/** @type {{key:string,event:ReturnType<typeof SearchLunarEclipse>} | undefined} */
let lunarCache;
/** @type {{key:string,event:ReturnType<typeof SearchLocalSolarEclipse>} | undefined} */
let solarCache;
const DAY_MS = 86400000;

/** @param {Date} date @param {number} phase @param {boolean} visible */
function lunarEclipse(date, phase, visible) {
  if (!visible || Math.abs(phase - 180) > 6) return null;
  const key = date.toISOString().slice(0, 10);
  if (lunarCache?.key !== key) lunarCache = { key, event: SearchLunarEclipse(new Date(date.getTime() - DAY_MS)) };
  const event = lunarCache.event;
  const offset = (date.getTime() - event.peak.date.getTime()) / 60000;
  const distance = Math.abs(offset);
  if (distance > event.sd_penum) return null;
  const total = event.sd_total > 0 && distance <= event.sd_total;
  const partial = event.sd_partial > 0 && distance <= event.sd_partial;
  const stage = total ? "total" : partial ? "partial" : "penumbral";
  const coverage = total ? 1 : partial ? event.obscuration * clamp01((event.sd_partial - distance) / Math.max(0.001, event.sd_partial - event.sd_total)) : 0;
  return { kind: event.kind, stage, coverage, penumbra: clamp01(1 - distance / event.sd_penum), side: offset < 0 ? -1 : 1 };
}

/** @param {number} a @param {number} b @param {number} d */
function discCoverage(a, b, d) {
  if (d >= a + b) return 0;
  if (d <= Math.abs(a - b)) return Math.min(1, b * b / (a * a));
  const x = (d * d + a * a - b * b) / (2 * d);
  const y = Math.sqrt(Math.max(0, a * a - x * x));
  return clamp01((a * a * Math.acos(Math.max(-1, Math.min(1, x / a))) + b * b * Math.acos(Math.max(-1, Math.min(1, (d - x) / b))) - d * y) / (Math.PI * a * a));
}

/** @param {Date} date @param {Observer} observer @param {number} phase @param {{dist:number}} sun @param {{dist:number}} moon @param {{azimuth:number,altitude:number}} sh @param {{azimuth:number,altitude:number}} mh */
function solarEclipse(date, observer, phase, sun, moon, sh, mh) {
  if (sh.altitude <= 0 || Math.min(phase, 360 - phase) > 6) return null;
  const s = sh.altitude * radians, m = mh.altitude * radians;
  const delta = (mh.azimuth - sh.azimuth) * radians;
  const east = Math.cos(m) * Math.sin(delta);
  const up = Math.sin(m) * Math.cos(s) - Math.cos(m) * Math.sin(s) * Math.cos(delta);
  const separation = Math.atan2(Math.hypot(east, up), Math.sin(s) * Math.sin(m) + Math.cos(s) * Math.cos(m) * Math.cos(delta));
  if (separation > radians) return null;
  const key = date.toISOString().slice(0, 10) + "/" + observer.latitude + "/" + observer.longitude;
  if (solarCache?.key !== key) solarCache = { key, event: SearchLocalSolarEclipse(new Date(date.getTime() - DAY_MS), observer) };
  const event = solarCache.event;
  const now = date.getTime();
  if (now < event.partial_begin.time.date.getTime() || now > event.partial_end.time.date.getTime()) return null;
  const central = Boolean(event.total_begin && event.total_end && now >= event.total_begin.time.date.getTime() && now <= event.total_end.time.date.getTime());
  const stage = central ? event.kind : "partial";
  const sunRadius = Math.asin(695700 / (sun.dist * 149597870.7));
  const moonRadius = Math.asin(1737.4 / (moon.dist * 149597870.7));
  const angle = Math.atan2(-up, east);
  const distance = 50 * separation / sunRadius;
  return { kind: event.kind, stage, coverage: stage === "total" ? 1 : discCoverage(sunRadius, moonRadius, separation),
    x: 50 + distance * Math.cos(angle), y: 50 + distance * Math.sin(angle), radius: 50 * moonRadius / sunRadius };
}

/** @param {Date} date @param {{latitude:number,longitude:number}} location */
export function calculateSky(date, location = REFERENCE_OBSERVER) {
  const observer = new Observer(location.latitude, location.longitude, 0);
  const sunEquator = Equator(Body.Sun, date, observer, true, true);
  const moonEquator = Equator(Body.Moon, date, observer, true, true);
  const sh = Horizon(date, observer, sunEquator.ra, sunEquator.dec, "normal");
  const mh = Horizon(date, observer, moonEquator.ra, moonEquator.dec, "normal");
  const moon = calculateMoon(date, location);
  const sunOrbit = orbitPosition(date, observer, sunEquator, sh.altitude);
  const moonOrbit = orbitPosition(date, observer, moonEquator, mh.altitude);
  const sunVisible = sh.altitude >= -0.27;
  const solar = solarEclipse(date, observer, moon.phase, sunEquator, moonEquator, sh, mh);
  const lunar = lunarEclipse(date, moon.phase, moon.visible);
  const scene = sh.altitude < -6 ? "night" : sh.altitude >= 8 ? "day" : sunOrbit.hourAngle < 0 ? "dawn" : "sunset";
  return {
    scene,
    sun: { ...sunOrbit, altitude: sh.altitude, visible: sunVisible },
    moon: { ...moon, x: moonOrbit.x, y: moonOrbit.y, visible: moon.visible && !solar },
    solar, lunar,
  };
}

