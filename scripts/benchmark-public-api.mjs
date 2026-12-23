// Bounded local anonymous GET benchmark. No production target or write routes.
import { performance } from "node:perf_hooks";
const args = process.argv.slice(2);
if (args.length > 1) throw new Error("Usage: node scripts/benchmark-public-api.mjs [local-api-base]");
const base = new URL((args[0] || "http://127.0.0.1:8001/api/v1/portal").replace(/\/+$/, "") + "/");
if (base.protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(base.hostname) ||
    base.username || base.password || base.search || base.hash || base.pathname !== "/api/v1/portal/") {
  throw new Error("Only the local portal API is allowed.");
}
const categories = ["jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools"];
const endpoints = [
  { name: "revision", path: "content-revision/", kind: "revision" },
  ...categories.map(category => ({ name: category, path: "content/" + category + "/?compact=1&ssr=1&page_size=" + (category === "jobs" ? 50 : 20), kind: "list" })),
];
const headers = { accept: "application/json", "user-agent": "ShivanyaMS-Local-API-Benchmark/1.0" };
async function request(endpoint) {
  const started = performance.now();
  let status = 0, bytes = 0, error = "";
  try {
    const response = await fetch(new URL(endpoint.path, base), {
      method: "GET", headers, redirect: "error", signal: AbortSignal.timeout(15000),
    });
    status = response.status;
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error("HTTP " + status);
    }
    if (!/application\/json/i.test(response.headers.get("content-type") || "")) {
      await response.body?.cancel();
      throw new Error("Expected JSON");
    }
    const body = await response.text();
    bytes = Buffer.byteLength(body);
    const data = JSON.parse(body);
    if (endpoint.kind === "revision") {
      if (typeof data?.revision !== "string" || !/^[a-f0-9]{64}$/.test(data.revision)) throw new Error("Invalid revision");
    } else if (!Array.isArray(data) && (!Array.isArray(data?.results) || !Number.isSafeInteger(data.count) || data.count < 0)) {
      throw new Error("Invalid list");
    }
    return { endpoint: endpoint.name, status, bytes, ms: performance.now() - started, error, data };
  } catch (cause) {
    error = cause?.name === "TimeoutError" ? "Timeout (15s)" : String(cause.message);
    return { endpoint: endpoint.name, status, bytes, ms: performance.now() - started, error };
  }
}
function percentile(sorted, p) { return sorted.length ? sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)] : null; }
function round(value) { return value === null ? null : +value.toFixed(1); }
function summary(results) {
  const times = results.map(row => row.ms).sort((a, b) => a - b);
  const ok = results.filter(row => !row.error).length;
  return { requests: results.length, ok, failures: results.length - ok,
    avgMs: round(times.reduce((sum, ms) => sum + ms, 0) / times.length),
    p50Ms: round(percentile(times, 0.5)), p95Ms: round(percentile(times, 0.95)),
    maxMs: round(times.at(-1) ?? null), decodedKB: round(results.reduce((sum, row) => sum + row.bytes, 0) / 1024) };
}
console.log("Local API:", base.href, "| anonymous GET, 15s per-request timeout");
console.log("Warm-up and endpoint validation (not counted in throughput)");
let preflightFailed = false;
const warm = [];
for (const endpoint of endpoints) {
  const { data: _data, ...result } = await request(endpoint);
  warm.push(result);
  if (result.error) preflightFailed = true;
}
console.table(warm.map(row => ({ endpoint: row.endpoint, status: row.status, ms: round(row.ms), decodedKB: round(row.bytes / 1024), error: row.error })));
if (preflightFailed) {
  console.error("Preflight failed. No concurrent load generated.");
  process.exitCode = 1;
} else {
  // Mixed SSR list/revision workload. Each level has exactly 64 requests,
  // max 32 simultaneous fetches, no retries, and stops escalating on errors.
  const levels = [1, 2, 4, 8, 16, 32];
  const stages = [], all = [];
  for (const concurrency of levels) {
    const results = [];
    let next = 0;
    const started = performance.now();
    await Promise.all(Array.from({ length: concurrency }, async () => {
      while (next < 64) {
        const index = next++;
        const { data: _data, ...result } = await request(endpoints[index % endpoints.length]);
        results.push(result);
      }
    }));
    const seconds = (performance.now() - started) / 1000;
    const stats = summary(results);
    const stage = { concurrency, ...stats, seconds: round(seconds), successfulRps: round(stats.ok / seconds) };
    stages.push(stage);
    all.push(...results.map(row => ({ ...row, concurrency })));
    console.log("Completed concurrency", concurrency, JSON.stringify(stage));
    if (stats.failures) {
      console.error("Stopping escalation after failed requests.");
      process.exitCode = 1;
      break;
    }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  console.log("Concurrency summary (latency includes response download and JSON parsing):");
  console.table(stages);
  console.log("Endpoint summary across tested concurrency levels:");
  console.table(endpoints.map(endpoint => ({ endpoint: endpoint.name, ...summary(all.filter(row => row.endpoint === endpoint.name)) })));
  const failures = all.filter(row => row.error);
  if (failures.length) console.table(failures.slice(0, 20).map(row => ({ concurrency: row.concurrency, endpoint: row.endpoint, status: row.status, ms: round(row.ms), error: row.error })));
  console.log("Local mixed read benchmark only. Not a sustained-load, production Gunicorn, cache-hit, CPU/memory or daily-user capacity test.");
}
