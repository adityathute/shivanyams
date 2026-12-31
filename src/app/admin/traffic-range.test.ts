import { test } from "node:test";
import assert from "node:assert/strict";
import { advanceTrafficRange, initialTrafficRange, trafficBarGroups, formatTrafficAge } from "./traffic-range";

test("initial range reflects real activity", () => {
  for (const [minute, five, range] of [[30, 30, "60s"], [2, 10, "5m"], [1, 1, "1h"], [0, 0, "24h"]] as const) {
    assert.equal(advanceTrafficRange(initialTrafficRange(), "a", minute, five).range, range);
  }
});

test("three distinct consecutive samples are required to switch", () => {
  let state = advanceTrafficRange(initialTrafficRange(), "a", 0, 0);
  state = advanceTrafficRange(state, "b", 30, 30);
  assert.equal(state.range, "24h");
  assert.equal(advanceTrafficRange(state, "b", 30, 30), state);
  state = advanceTrafficRange(state, "c", 30, 30);
  assert.equal(state.range, "24h");
  state = advanceTrafficRange(state, "d", 30, 30);
  assert.equal(state.range, "60s");
  state = advanceTrafficRange(state, "e", 0, 0);
  state = advanceTrafficRange(state, "f", 30, 30);
  state = advanceTrafficRange(state, "g", 0, 0);
  assert.equal(state.range, "60s");
  assert.equal(state.consecutive, 1);
});

test("mini bars match the selected range and preserve real view totals", () => {
  const samples = Array.from({ length: 12 }, (_, i) => i + 1);
  const total = samples.reduce((a, b) => a + b, 0);
  for (const [range, width] of [["60s", 10], ["1h", 600], ["24h", 14400]] as const) {
    const bars = trafficBarGroups(range, samples, [0, 0, 0, 0, 0]);
    assert.equal(bars.count, 6);
    assert.equal(bars.seconds, width);
    assert.deepEqual(bars.values, [3, 7, 11, 15, 19, 23]);
    assert.equal(bars.values?.reduce((a, b) => a + b, 0), total);
  }
  assert.deepEqual(trafficBarGroups("5m", samples, [1, 2, 3, 4, 68]), { count: 5, seconds: 60, values: [1, 2, 3, 4, 68] });
  assert.equal(trafficBarGroups("24h").values, undefined);
  assert.equal(formatTrafficAge(14400), "4h");
  assert.equal(formatTrafficAge(600), "10m");
  assert.equal(formatTrafficAge(10), "10s");
});
