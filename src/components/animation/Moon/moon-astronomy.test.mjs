/* File Location: shivanyams/src/components/animation/Moon/moon-astronomy.test.mjs
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: 6c606fca7317ee39aa48c5dfd8ede0023c8d60fa
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Node test coverage for real phase/horizon calculations and SVG geometry. No UI or CSS.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { SearchMoonPhase } from "astronomy-engine";
import { calculateMoon, illuminatedPath } from "./moon-astronomy.mjs";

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
