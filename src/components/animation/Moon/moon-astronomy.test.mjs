/* File Location: shivanyams/src/components/animation/Moon/moon-astronomy.test.mjs
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: c78adaa1aaac9ed1c3a0e1343961a666fc8e424f
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Node tests for lunar geometry, actual sunrise-to-sunset projection, local solar and lunar eclipse contacts and observer visibility.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { SearchMoonPhase, SearchLocalSolarEclipse, SearchLunarEclipse, Observer } from "astronomy-engine";
import { calculateMoon, illuminatedPath, calculateSky } from "./moon-astronomy.mjs";

test("actual astronomical phase events match rendered illumination", () => {
  for (const [phase, fraction] of [[0, 0], [90, .5], [180, 1], [270, .5]]) {
    const event = SearchMoonPhase(phase, new Date("2026-12-01T00:00:00Z"), 35);
    assert.ok(event);
    const moon = calculateMoon(event.date);
    assert.ok(Math.abs(moon.fraction - fraction) < .015);
  }
});

test("visibility follows observer horizon and illumination during a full day", () => {
  let above = 0, below = 0;
  for (let hour = 0; hour < 24; hour++) {
    const moon = calculateMoon(new Date(Date.UTC(2026, 11, 5, hour)));
    assert.equal(moon.visible, moon.altitude > 0 && moon.fraction > .005);
    if (moon.visible) above++; else below++;
    assert.ok(Number.isFinite(moon.rotation));
  }
  assert.ok(above > 0 && below > 0);
});

test("observer changes altitude, not lunar phase", () => {
  const date = new Date("2026-12-05T00:00:00Z");
  const a = calculateMoon(date, {latitude: 19.7515, longitude: 75.7139});
  const b = calculateMoon(date, {latitude: -19.7515, longitude: -104.2861});
  assert.equal(a.fraction, b.fraction);
  assert.notEqual(a.visible, b.visible);
});

test("continuous illuminated path has valid endpoints and quarter shape", () => {
  assert.equal(illuminatedPath(0), "");
  assert.match(illuminatedPath(.5), /L50 0 Z$/);
  assert.match(illuminatedPath(1), /A50 50 0 1 1/);
  for (let i = 1; i <= 100; i++) assert.ok(!/NaN|Infinity/.test(illuminatedPath(i/100)));
});

test("Sun rises in the east lane, culminates, then sets in the west lane", () => {
  const samples = Array.from({ length: 24 }, (_, hour) => calculateSky(new Date(Date.UTC(2026, 11, 5, hour))).sun).filter(sun => sun.visible);
  assert.ok(samples.length > 8);
  assert.ok(samples[0].x < .2);
  assert.ok(samples.at(-1).x > .8);
  assert.ok(Math.min(...samples.map(sun => sun.y)) < .05);
  for (let i = 1; i < samples.length; i++) assert.ok(samples[i].x > samples[i - 1].x);
});

test("local solar eclipse is active at Iceland peak but not an hour before contact or in Maharashtra", () => {
  const location = { latitude: 64.15, longitude: -21.94 };
  const event = SearchLocalSolarEclipse(new Date("2026-08-11T00:00:00Z"), new Observer(location.latitude, location.longitude, 0));
  const peak = calculateSky(event.peak.time.date, location);
  assert.equal(peak.solar?.stage, "total");
  assert.equal(peak.solar?.coverage, 1);
  assert.equal(peak.moon.visible, false);
  assert.equal(calculateSky(new Date(event.partial_begin.time.date.getTime() - 3600000), location).solar, null);
  assert.equal(calculateSky(event.peak.time.date).solar, null);
});

test("lunar eclipse is visible only above local horizon and within contacts", () => {
  const event = SearchLunarEclipse(new Date("2026-03-02T00:00:00Z"));
  const location = { latitude: 35.68, longitude: 139.69 };
  const peak = calculateSky(event.peak.date, location);
  assert.equal(peak.lunar?.stage, "total");
  assert.equal(peak.lunar?.coverage, 1);
  assert.equal(calculateSky(event.peak.date, {latitude: 0, longitude: -40}).lunar, null);
  assert.equal(calculateSky(new Date(event.peak.date.getTime() + 6 * 3600000), location).lunar, null);
});

test("real celestial positions stay within normalized projection for different observers", () => {
  for (const location of [{latitude: 19.75, longitude: 75.71}, {latitude: 64.15, longitude: -21.94}, {latitude: -33.87, longitude: 151.2}]) {
    for (let hour = 0; hour < 24; hour++) {
      const sky = calculateSky(new Date(Date.UTC(2026, 11, 5, hour)), location);
      for (const body of [sky.sun, sky.moon]) {
        assert.ok(body.x >= 0 && body.x <= 1 && body.y >= 0 && body.y <= 1);
      }
    }
  }
});
