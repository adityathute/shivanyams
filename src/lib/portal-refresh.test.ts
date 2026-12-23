/* File Location: shivanyams/src/lib/portal-refresh.test.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2); read-only.
 * Repository Commit: 6ecd7790fa13c6ad3f30ca343c999c25cc443240
 * Cleanup Status: Cleanup Pending
 * Step 1: cache, route gating, completeness and view-count regressions. UI/SDK/custom/CSS: 0.
 * Cleanup Info: Deterministic refresh coordination and unchanged-row identity regression tests. UI/SDK/CSS: 0. Local verification pending.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { compactHomeListingItem, publicSnapshotCategory, shouldDeferInitialPortalRefresh, PORTAL_SNAPSHOT_MAX_AGE_MS, getPortalRefreshScope, mergeScopedPortalData, compactAdmitListingRelations, createBoundedPublicCache, applyViewCounts, createPortalRefreshCoordinator, createRevisionSnapshotCache, createScopedRevisionSnapshotCache, mapWithConcurrency, isCompletePortalPage, compactListingDetail, SCHEME_LISTING_DETAIL_FIELDS_TO_OMIT, packCatalogue, unpackCatalogue, reuseUnchangedRows, shouldEmbedPublicPortalData, shouldLoadPublicPortalData, isPortalPreviewRoute } from "./portal-refresh";

function deferred() {
  let finish!: () => void;
  const promise = new Promise<void>((resolve) => { finish = resolve; });
  return { promise, finish };
}

test("concurrent ordinary refreshes share one request", async () => {
  const gate = deferred();
  const calls: boolean[] = [];
  const coordinator = createPortalRefreshCoordinator(async (fallback) => {
    calls.push(fallback);
    await gate.promise;
  });
  const first = coordinator.refresh(false);
  assert.equal(coordinator.refresh(), first);
  assert.equal(coordinator.refresh(false), first);
  await Promise.resolve();
  assert.deepEqual(calls, [false]);
  gate.finish();
  await first;
  assert.deepEqual(calls, [false]);
});

test("mutation bursts during a refresh coalesce into one trailing foreground pass", async () => {
  const gate = deferred();
  const calls: boolean[] = [];
  const coordinator = createPortalRefreshCoordinator(async (fallback) => {
    calls.push(fallback);
    if (calls.length === 1) await gate.promise;
  });
  const first = coordinator.refresh(false);
  await Promise.resolve();
  for (let index = 0; index < 10; index++) assert.equal(coordinator.invalidate(), first);
  gate.finish();
  await first;
  assert.deepEqual(calls, [false, true]);
});

test("mutation during a trailing pass is not lost", async () => {
  const firstGate = deferred();
  const secondGate = deferred();
  const secondStarted = deferred();
  let calls = 0;
  const coordinator = createPortalRefreshCoordinator(async () => {
    calls++;
    if (calls === 1) await firstGate.promise;
    if (calls === 2) {
      secondStarted.finish();
      await secondGate.promise;
    }
  });
  const first = coordinator.refresh();
  coordinator.invalidate();
  firstGate.finish();
  await secondStarted.promise;
  coordinator.invalidate();
  secondGate.finish();
  await first;
  assert.equal(calls, 3);
});

test("idle mutation starts foreground refresh and rejected work releases the lock", async () => {
  let calls = 0;
  const coordinator = createPortalRefreshCoordinator(async (fallback) => {
    assert.equal(fallback, true);
    if (++calls === 1) throw new Error("failed");
  });
  await assert.rejects(coordinator.invalidate(), /failed/);
  await coordinator.invalidate();
  assert.equal(calls, 2);
});

test("unchanged rows and arrays retain identity while changed or reordered rows update", () => {
  const current = [{ id: "1", count: 2 }, { id: "2", count: 3 }];
  const key = (row: { id: string }) => row.id;
  assert.equal(reuseUnchangedRows(current, current, key), current);
  assert.equal(reuseUnchangedRows(current, current.map(row => ({ ...row })), key), current);
  const changed = { id: "2", count: 4 };
  const next = reuseUnchangedRows(current, [current[0], changed], key);
  assert.notEqual(next, current);
  assert.equal(next[0], current[0]);
  assert.equal(next[1], changed);
  const reversed = reuseUnchangedRows(current, [current[1], current[0]], key);
  assert.notEqual(reversed, current);
  assert.equal(reversed[0], current[1]);
  assert.equal(reversed[1], current[0]);
});

test("only ordinary admin routes skip public catalogue loading", () => {
  for (const path of ["/admin", "/admin/", "/admin/comments", "/admin/edit-post/jobs/example", "/staff", "/staff/", "/staff/posts"]) {
    assert.equal(shouldLoadPublicPortalData(path), false);
  }
  for (const path of [null, "/", "/jobs", "/search", "/administrator", "/ledger"]) {
    assert.equal(shouldLoadPublicPortalData(path), true);
  }
});

test("a capped or paginated snapshot cannot suppress the complete browser load", () => {
  assert.equal(isCompletePortalPage(20, 20, false), true);
  assert.equal(isCompletePortalPage(20, 20, true), false);
  assert.equal(isCompletePortalPage(21, 20, false), false);
  assert.equal(isCompletePortalPage(0, 20, false), true);
});

test("SSR listing projection keeps status, filters and official links without mutating full details", () => {
  const full = {
    government_level: "state",
    scheme_category: "education",
    scheme_type: "state",
    scheme_status: "active",
    application_url: "https://example.org/apply",
    benefits: "English benefit",
    benefits_mr: "Marathi benefit",
    benefits_hi: "Hindi benefit",
    benefit_rows: [{ name_en: "Amount" }],
    eligibility: "Eligibility",
  };
  const compact = compactListingDetail(full, SCHEME_LISTING_DETAIL_FIELDS_TO_OMIT);
  assert.deepEqual(compact, {
    government_level: "state",
    scheme_category: "education",
    scheme_type: "state",
    scheme_status: "active",
    application_url: "https://example.org/apply",
  });
  assert.equal(full.benefits, "English benefit");
  assert.equal(full.benefit_rows.length, 1);
  const guide = { article_type: "guide", source_url: "https://example.org", sections: [{ title_en: "Instructions" }] };
  assert.deepEqual(compactListingDetail(guide, ["sections"]), { article_type: "guide", source_url: "https://example.org" });
  assert.equal(guide.sections.length, 1);
});

test("catalogue concurrency limits active loads and preserves input order", async () => {
  const gates = Array.from({ length: 4 }, () => deferred());
  const started: number[] = [];
  let active = 0;
  let peak = 0;
  const pending = mapWithConcurrency([0, 1, 2, 3], 2, async (item) => {
    started.push(item);
    active++;
    peak = Math.max(peak, active);
    await gates[item].promise;
    active--;
    return item * 10;
  });
  assert.deepEqual(started, [0, 1]);
  gates[1].finish();
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual(started, [0, 1, 2]);
  gates[0].finish();
  gates[2].finish();
  gates[3].finish();
  assert.deepEqual(await pending, [0, 10, 20, 30]);
  assert.equal(peak, 2);
  assert.deepEqual(await mapWithConcurrency([], 2, async (item) => item), []);
  await assert.rejects(mapWithConcurrency([1], 0, async (item) => item), RangeError);
});

test("server cache coalesces one revision, expires and reloads changed revisions", async () => {
  let now = 0;
  let calls = 0;
  const gate = deferred();
  const read = createRevisionSnapshotCache<number>(15_000, () => now);
  const load = async () => { calls++; await gate.promise; return calls; };
  const first = read("rev-a", load, () => true);
  assert.equal(read("rev-a", load, () => true), first);
  gate.finish();
  assert.equal(await first, 1);
  assert.equal(await read("rev-a", load, () => true), 1);
  assert.equal(await read("rev-b", load, () => true), 2);
  now = 15_000;
  assert.equal(await read("rev-b", load, () => true), 3);
});

test("in-flight-only SSR reads coalesce concurrent requests without caching completed results", async () => {
  const read = createRevisionSnapshotCache<number | null>(0);
  const gate = deferred();
  let calls = 0;
  const load = async () => { calls++; await gate.promise; return calls; };
  const first = read("public", load, () => false);
  assert.equal(read("public", load, () => false), first);
  gate.finish();
  assert.equal(await first, 1);
  assert.equal(await read("public", load, () => false), 2);
  assert.equal(await read("public", async () => null, () => false), null);
  assert.equal(await read("public", load, () => false), 3);
});

test("failed or superseded server snapshots do not replace the active revision cache", async () => {
  const read = createRevisionSnapshotCache<string>(15_000);
  const oldGate = deferred();
  const old = read("old", async () => { await oldGate.promise; return "old"; }, () => true);
  assert.equal(await read("new", async () => "new", () => true), "new");
  oldGate.finish();
  await old;
  assert.equal(await read("new", async () => "unexpected", () => true), "new");
  await assert.rejects(read("failure", async () => { throw new Error("offline"); }, () => true), /offline/);
  assert.equal(await read("failure", async () => "partial", () => false), "partial");
  assert.equal(await read("failure", async () => "complete", () => true), "complete");
});

test("cached content uses fresh valid view counts without mutating the shared snapshot", () => {
  const rows = [{ id: "1", views_count: 2 }, { id: "2", views_count: 4 }];
  assert.equal(applyViewCounts(rows, { "1": 2, "2": -1 }), rows);
  const next = applyViewCounts(rows, { "1": 7, "2": 4 });
  assert.equal(next[0].views_count, 7);
  assert.equal(next[1], rows[1]);
  assert.equal(rows[0].views_count, 2);
});

test("detail pages omit the SSR catalogue without disabling client refresh", () => {
  const kinds = ["jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools"];
  for (const kind of kinds) {
    for (const path of [`/${kind}/published-post`, `/${kind}/published-post/`]) {
      assert.equal(shouldEmbedPublicPortalData(path), false, path);
      assert.equal(shouldLoadPublicPortalData(path), true, path);
    }
    assert.equal(shouldEmbedPublicPortalData(`/${kind}`), true);
    assert.equal(shouldEmbedPublicPortalData(`/${kind}/`), true);
  }
  for (const path of [null, "/", "/search", "/updates", "/useful-links", "/jobs/example/extra"]) {
    assert.equal(shouldEmbedPublicPortalData(path), true, String(path));
  }
  for (const path of ["/admin", "/admin/comments", "/staff", "/staff/posts"]) {
    assert.equal(shouldEmbedPublicPortalData(path), false, path);
  }
});

test("informational routes skip embedded catalogue but preserve browser refresh", () => {
  for (const path of ["/about", "/contact", "/privacy", "/terms", "/disclaimer", "/feedback", "/unsubscribe"]) {
    assert.equal(shouldEmbedPublicPortalData(path), false, path);
    assert.equal(shouldEmbedPublicPortalData(path + "/"), false, path);
    assert.equal(shouldLoadPublicPortalData(path), true, path);
  }
  for (const path of ["/", "/jobs", "/schemes", "/search", "/updates", "/tags"]) {
    assert.equal(shouldEmbedPublicPortalData(path), true, path);
  }
});

test("private previews skip public catalogue loading", () => {
  for (const path of ["/admin/preview/jobs/example", "/staff/preview/post/1", "/staff/preview/submission/2"]) {
    assert.equal(isPortalPreviewRoute(path), true);
    assert.equal(shouldLoadPublicPortalData(path), false);
    assert.equal(shouldEmbedPublicPortalData(path), false);
  }
  assert.equal(isPortalPreviewRoute("/staff"), false);
});

test("packed catalogue round trips multilingual data, nested arrays, missing fields and repeated strings", () => {
  const data = {
    items: [
      { id: "1", title: "मराठी योजना माहिती", summary: "मराठी योजना माहिती", dates: [{ date: "2026-12-22", new_time: null }], count: 0, active: false, missing: undefined },
      { id: "2", title: "हिंदी योजना जानकारी", summary: "", dates: [], count: 1, active: true },
    ],
    videos: [], loading: false, error: "", searchReady: false,
  };
  const packed = packCatalogue(data);
  assert.deepEqual(unpackCatalogue<typeof data>(packed), data);
  assert.deepEqual(unpackCatalogue(packCatalogue(null)), null);
  assert.deepEqual(unpackCatalogue(packCatalogue([-1, -2, 0, "$abc", true])), [-1, -2, 0, "$abc", true]);
});

test("shared catalogue shapes reduce serialized size without dropping rows or fields", () => {
  const items = Array.from({ length: 164 }, (_, i) => ({
    id: String(i), title: "Post " + i, title_mr: "महाराष्ट्र शासन योजना",
    title_hi: "महाराष्ट्र सरकारी योजना", date: "2026-12-22",
    important_dates: [{ date_type: "application_end", date_format: "single", label_en: "Application deadline", date: "2027-01-01" }],
    listingOnly: true, views_count: i,
  }));
  const data = { items, videos: [], loading: false, error: "" };
  const packed = packCatalogue(data);
  assert.deepEqual(unpackCatalogue(packed), data);
  assert.ok(JSON.stringify(packed).length < JSON.stringify(data).length * 0.8);
});


test("bounded public article cache coalesces requests and expires on time", async () => {
  let now = 0, calls = 0;
  const read = createBoundedPublicCache<number>(60, 2, 100, () => now);
  const load = async () => ++calls;
  const first = read("revision1:article", load, () => true);
  assert.equal(read("revision1:article", load, () => true), first);
  assert.equal(await first, 1);
  assert.equal(await read("revision1:article", load, () => true), 1);
  assert.equal(await read("revision2:article", load, () => true), 2);
  now = 60;
  assert.equal(await read("revision1:article", load, () => true), 3);
});

test("bounded public cache does not retain missing or failed results", async () => {
  const read = createBoundedPublicCache<number | null>(60, 2, 100);
  assert.equal(await read("missing", async () => null, Boolean), null);
  assert.equal(await read("missing", async () => 1, Boolean), 1);
  await assert.rejects(read("error", async () => { throw new Error("upstream"); }, Boolean));
  assert.equal(await read("error", async () => 2, Boolean), 2);
});

test("bounded public cache evicts old entries and rejects oversized entries", async () => {
  const read = createBoundedPublicCache<string>(60_000, 2, 20);
  await read("a", async () => "first", Boolean);
  await read("b", async () => "second", Boolean);
  await read("c", async () => "third", Boolean);
  assert.equal(await read("a", async () => "new", Boolean), "new");
  await read("large", async () => "x".repeat(30), Boolean);
  assert.equal(await read("large", async () => "small", Boolean), "small");
});


test("admit listing retains only inherited examination schedule", () => {
  const relations = [
    { relation_type: "result", post: { id: 1, slug: "result", category: { slug: "results" } } },
    { relation_type: "examination", sort_order: 2, post: {
      id: 2, slug: "exam", title_en: "Exam title", category: { slug: "exams" },
      examination_summary: { event_date: "2026-12-26", important_dates: [] },
    } },
    { relation_type: "examination", post: {
      id: 3, slug: "second-exam", category: { slug: "exams" },
      examination_summary: { event_date: "2026-12-28", important_dates: [] },
    } },
  ];
  assert.deepEqual(compactAdmitListingRelations(relations), [{
    relation_type: "examination", sort_order: 2,
    post: { id: 2, slug: "exam", category: { slug: "exams" },
      examination_summary: { event_date: "2026-12-26", important_dates: [] } },
  }]);
  assert.equal(compactAdmitListingRelations(relations.slice(0, 1)), undefined);
  assert.equal(compactAdmitListingRelations(undefined), undefined);
});


test("only exact category pages narrow browser refresh scope", () => {
  for (const kind of ["jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools"]) {
    assert.equal(getPortalRefreshScope("/" + kind), kind);
    assert.equal(getPortalRefreshScope("/" + kind + "/"), kind);
    assert.equal(getPortalRefreshScope("/" + kind + "/post-slug"), "all");
  }
  assert.equal(getPortalRefreshScope("/search"), "search");
  assert.equal(getPortalRefreshScope("/search/"), "search");
  assert.equal(getPortalRefreshScope("/"), "all");
  assert.equal(getPortalRefreshScope("/tags/topic"), "all");
  assert.equal(getPortalRefreshScope("/admin/posts"), null);
  assert.equal(getPortalRefreshScope("/staff"), null);
});

test("scoped refresh replaces only its category and never claims global search completeness", () => {
  type Data = Parameters<typeof mergeScopedPortalData>[0];
  const oldJob = { id: "1", type: "job", date: "2026-12-21" } as Data["items"][number];
  const oldVideo = { id: "2", type: "video", date: "2026-12-22" } as Data["items"][number];
  const oldGuide = { id: "3", type: "guide", date: "2026-12-20" } as Data["items"][number];
  const current: Data = { items: [oldVideo, oldJob, oldGuide], videos: [], loading: false, error: "", jobsReady: true, searchReady: true };
  const next: Data = { items: [], videos: [], loading: false, error: "", failedTypes: [], jobsReady: true, searchReady: false };
  const removed = mergeScopedPortalData(current, next, "video");
  assert.deepEqual(removed.items, [oldJob, oldGuide]);
  assert.equal(removed.jobsReady, true);
  assert.equal(removed.searchReady, false);
  const failed = mergeScopedPortalData(current, { ...next, failedTypes: ["video"], error: "offline" }, "video");
  assert.equal(failed.items, current.items);
  assert.deepEqual(failed.failedTypes, ["video"]);
  assert.equal(failed.searchReady, false);
});


test("only initial home and videos with usable SSR content defer revalidation", () => {
  type Data = NonNullable<Parameters<typeof shouldDeferInitialPortalRefresh>[2]>;
  const data: Data = { items: [{} as Data["items"][number]], videos: [{} as Data["videos"][number]], loading: false, error: "" };
  assert.equal(shouldDeferInitialPortalRefresh("/", "/", data), true);
  assert.equal(shouldDeferInitialPortalRefresh("/videos", "/videos", data), true);
  assert.equal(shouldDeferInitialPortalRefresh("/videos", "/", data), false);
  assert.equal(shouldDeferInitialPortalRefresh("/search", "/search", data), false);
  assert.equal(shouldDeferInitialPortalRefresh("/videos/slug", "/videos/slug", data), false);
  assert.equal(shouldDeferInitialPortalRefresh("/videos", "/videos", { ...data, videos: [] }), false);
  assert.equal(shouldDeferInitialPortalRefresh("/videos", "/videos", { ...data, failedTypes: ["video"] }), false);
  assert.equal(shouldDeferInitialPortalRefresh("/videos", "/videos", { ...data, error: "offline" }), false);
  assert.equal(shouldDeferInitialPortalRefresh("/", "/", { ...data, loading: true }), false);
  assert.equal(shouldDeferInitialPortalRefresh("/", "/", null), false);
});

test("unchanged revision snapshots survive the former one-minute expiry but still honor revisions and the five-minute bound", async () => {
  let now = 0;
  let loads = 0;
  const cache = createRevisionSnapshotCache<number>(PORTAL_SNAPSHOT_MAX_AGE_MS, () => now);
  const load = async () => ++loads;
  const accept = () => true;
  assert.equal(await cache("revision-a", load, accept), 1);
  now = 61_000;
  assert.equal(await cache("revision-a", load, accept), 1);
  assert.equal(await cache("revision-b", load, accept), 2);
  now += PORTAL_SNAPSHOT_MAX_AGE_MS;
  assert.equal(await cache("revision-b", load, accept), 3);
});


test("partial jobs snapshots stay visible without claiming completeness", () => {
  type Data = Parameters<typeof mergeScopedPortalData>[0];
  const job = { id: "1", type: "job", date: "2026-12-21" } as Data["items"][number];
  const current: Data = { items: [job], videos: [], loading: false, error: "", jobsReady: true, jobsComplete: false, searchReady: false };
  const decoded = unpackCatalogue<Data>(packCatalogue(current));
  assert.equal(decoded.jobsReady, true);
  assert.equal(decoded.jobsComplete, false);
  assert.equal(decoded.searchReady, false);
  const failed = mergeScopedPortalData(current, { items: [], videos: [], loading: false, error: "offline", failedTypes: ["job"], jobsReady: false, jobsComplete: false }, "job");
  assert.deepEqual(failed.items, [job]);
  assert.equal(failed.jobsReady, true);
  assert.equal(failed.jobsComplete, false);
  const complete = mergeScopedPortalData(current, { ...current, items: [job], jobsComplete: true }, "job");
  assert.equal(complete.jobsReady, true);
  assert.equal(complete.jobsComplete, true);
  assert.equal(complete.searchReady, false);
  const other = mergeScopedPortalData(current, { ...current, items: [], jobsComplete: true }, "guide");
  assert.equal(other.jobsComplete, false);
});


test("SSR category scope excludes unrelated routes and preserves global home and search", () => {
  for (const category of ["jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools"]) {
    assert.equal(publicSnapshotCategory("/" + category), category);
    assert.equal(publicSnapshotCategory("/" + category + "/"), category);
    assert.equal(publicSnapshotCategory("/" + category + "/example"), undefined);
  }
  for (const path of ["/", "/search", "/updates", "/admin", "/staff", "/about", null]) assert.equal(publicSnapshotCategory(path), undefined);
});


test("home projection preserves relevant dates and multilingual text without mutating full rows", () => {
  type Item = Parameters<typeof compactHomeListingItem>[0];
  const item = { type: "job", title_en: "Recruitment", title_mr: "भरती", title_hi: "भर्ती", summary_mr: "माहिती", important_dates: [
    { date_type: "application_end", date_format: "revised_with_time", label_en: "Deadline", old_date: "2026-12-23", new_date: "2026-12-31", new_time: "23:59", description_en: "Long prose" },
    { date_type: "fee_payment", date_format: "single", label_en: "Fee", date: "2026-12-29" },
    { date_type: "application_start", date_format: "tentative", label_en: "Tentative" },
  ] } as Item;
  const compact = compactHomeListingItem(item);
  assert.deepEqual(compact.important_dates, [
    { date_type: "application_end", date_format: "revised_with_time", label_en: "", new_date: "2026-12-31", new_time: "23:59" },
    { date_type: "application_start", date_format: "tentative", label_en: "" },
  ]);
  assert.equal(compact.title_mr, item.title_mr);
  assert.equal(compact.summary_mr, item.summary_mr);
  assert.equal(item.important_dates?.length, 3);
  assert.equal(item.important_dates?.[0].description_en, "Long prose");
  const admit = { ...item, type: "admit", important_dates: [
    { date_type: "exam_date", date_format: "range", label_en: "Exam", start_date: "2026-12-25", end_date: "2026-12-29" },
    { date_type: "exam_date", date_format: "tentative", label_en: "Tentative exam" },
  ] } as Item;
  assert.equal(compactHomeListingItem(admit).important_dates?.length, 2);
  assert.equal(compactHomeListingItem(admit).important_dates?.[0].start_date, "2026-12-25");
  assert.equal(compactHomeListingItem(admit).important_dates?.[1].date_format, "tentative");
});


test("homepage metadata projection retains workflow links, video keywords and tool icons", () => {
  type Item = Parameters<typeof compactHomeListingItem>[0];
  const base = { id: "1", title: "Post", category: "Results", description: "Summary", link: "https://example.org", date: "2026-12-21", tags: ["exam"], type: "result", created_at: "2026-12-20", published_at: "2026-12-21", updated_at: "2026-12-22", listingOnly: true } as Item;
  const result: Item = { ...base, result_details: { result_type: "answer_key", result_date: "2026-12-21", result_url: "https://example.org/result", scorecard_url: "https://example.org/score", examination_name: "Exam" } };
  const projected = compactHomeListingItem(result);
  assert.deepEqual(projected.tags, []);
  assert.equal(projected.result_details?.result_type, "answer_key");
  assert.equal(projected.result_details?.result_url, result.result_details?.result_url);
  assert.equal(projected.result_details?.scorecard_url, result.result_details?.scorecard_url);
  assert.equal(projected.result_details?.examination_name, undefined);
  assert.equal(projected.created_at, undefined);
  assert.equal(projected.published_at, base.published_at);
  assert.equal(projected.updated_at, base.updated_at);
  assert.deepEqual(result.tags, ["exam"]);
  assert.equal(result.result_details?.examination_name, "Exam");
  const admit: Item = { ...base, type: "admit", admit_card_details: { examination_date: "2026-12-29", release_date: "2026-12-21", login_url: "https://example.org/login", exam_name: "Exam" } };
  const compactAdmit = compactHomeListingItem(admit);
  assert.equal(compactAdmit.admit_card_details?.examination_date, "2026-12-29");
  assert.equal(compactAdmit.admit_card_details?.release_date, "2026-12-21");
  assert.equal(compactAdmit.admit_card_details?.login_url, admit.admit_card_details?.login_url);
  assert.equal(compactAdmit.admit_card_details?.exam_name, undefined);
  assert.deepEqual(compactHomeListingItem({ ...base, type: "video" }).tags, base.tags);
  const tool: Item = { ...base, type: "tool", tool_details: { tool_key: "age-calculator", configuration: { unused: true } } };
  assert.deepEqual(compactHomeListingItem(tool).tool_details, { tool_key: "age-calculator" });
  assert.equal(tool.tool_details?.configuration?.unused, true);
});


test("catalogue dictionary shares repeated short strings only when they save UTF-8 bytes", () => {
  const data = Array.from({ length: 218 }, (_, index) => ({
    id: String(index), date: "2026-12-23", category: "jobs", label: "भरती",
    unique: "unique-" + index, empty: "", active: false,
  }));
  const packed = packCatalogue(data);
  assert.deepEqual(unpackCatalogue(packed), data);
  assert.ok(packed.strings.includes("2026-12-23"));
  assert.ok(packed.strings.includes("भरती"));
  assert.ok(!packed.strings.includes("unique-0"));
  assert.ok(!packed.strings.includes(""));
  assert.deepEqual(unpackCatalogue(packCatalogue({ value: "$abc", missing: undefined })), { value: "$abc", missing: undefined });
});


test("Unicode word compaction is lossless for unique summaries and literal marker text", () => {
  const data = Array.from({ length: 100 }, (_, index) => ({
    id: index, summary_mr: "महाराष्ट्र शासन विद्यार्थ्यांसाठी आवश्यक कागदपत्रे आणि अर्ज प्रक्रिया " + index + " ~abc; ~~ ~0;",
    summary_hi: "महाराष्ट्र सरकार विद्यार्थियों के लिए आवश्यक दस्तावेज और आवेदन प्रक्रिया " + index,
    summary_en: "Unique application information " + index, other: undefined,
  }));
  const packed = packCatalogue(data);
  assert.ok(packed.words?.length);
  assert.deepEqual(unpackCatalogue(packed), data);
  assert.ok(new TextEncoder().encode(JSON.stringify(packed)).byteLength < new TextEncoder().encode(JSON.stringify(data)).byteLength);
});


test("scoped revision snapshots retain independent categories and coalesce concurrent loads", async () => {
  let now = 0;
  const read = createScopedRevisionSnapshotCache<string>(100, 3, () => now);
  const gate = deferred();
  let calls = 0;
  const load = async () => { calls++; await gate.promise; return "jobs"; };
  const jobs = read("jobs", "r1", load, () => true);
  const schemes = read("schemes", "r1", async () => "schemes", () => true);
  assert.equal(read("jobs", "r1", load, () => true), jobs);
  assert.equal(await schemes, "schemes");
  gate.finish();
  assert.equal(await jobs, "jobs");
  assert.equal(await read("jobs", "r1", load, () => true), "jobs");
  assert.equal(calls, 1);
  assert.equal(await read("schemes", "r1", async () => "unexpected", () => true), "schemes");
  now = 101;
  assert.equal(await read("jobs", "r1", async () => "expired", () => true), "expired");
});

test("scoped cache bounds retained scopes and isolates revisions and failed loads", async () => {
  const read = createScopedRevisionSnapshotCache<string>(100, 2, () => 0);
  const valid = (value: string) => value !== "failed";
  await read("jobs", "r1", async () => "old", valid);
  await read("schemes", "r1", async () => "schemes", valid);
  assert.equal(await read("jobs", "r2", async () => "failed", valid), "failed");
  assert.equal(await read("jobs", "r2", async () => "new", valid), "new");
  await read("guides", "r2", async () => "guides", valid);
  assert.equal(await read("schemes", "r2", async () => "reloaded", valid), "reloaded");
  assert.equal(await read("jobs", "r2", async () => "evicted", valid), "evicted");
});

test("unversioned scope reads coalesce in flight but never retain completed results", async () => {
  const read = createScopedRevisionSnapshotCache<string>(0, 2, () => 0);
  const gate = deferred();
  const jobs = read("jobs", "unversioned", async () => { await gate.promise; return "first"; }, () => false);
  const schemes = read("schemes", "unversioned", async () => "schemes", () => false);
  assert.equal(read("jobs", "unversioned", async () => "wrong", () => false), jobs);
  assert.equal(await schemes, "schemes");
  gate.finish();
  assert.equal(await jobs, "first");
  assert.equal(await read("jobs", "unversioned", async () => "fresh", () => false), "fresh");
});


test("expired successful snapshot can recover a failed same-revision refresh without extending its deadline", async () => {
  let now = 0;
  const read = createScopedRevisionSnapshotCache<string>(100, 2, () => now, 60);
  const valid = (value: string) => value !== "failed";
  await read("jobs", "r1", async () => "old", valid);
  now = 101;
  assert.equal(await read("jobs", "r1", async () => "failed", valid), "old");
  now = 159;
  assert.equal(await read("jobs", "r1", async () => "failed", valid), "old");
  now = 160;
  assert.equal(await read("jobs", "r1", async () => "failed", valid), "failed");
  assert.equal(await read("jobs", "r1", async () => "fresh", valid), "fresh");
});

test("same-revision recovery never uses another revision or scope", async () => {
  let now = 0;
  const read = createScopedRevisionSnapshotCache<string>(100, 2, () => now, 60);
  const valid = (value: string) => value !== "failed";
  await read("jobs", "r1", async () => "old", valid);
  now = 101;
  assert.equal(await read("jobs", "r2", async () => "failed", valid), "failed");
  assert.equal(await read("schemes", "r1", async () => "failed", valid), "failed");
  assert.equal(await read("jobs", "r2", async () => "new", valid), "new");
  now = 202;
  assert.equal(await read("jobs", "r1", async () => "failed", valid), "failed");
});
