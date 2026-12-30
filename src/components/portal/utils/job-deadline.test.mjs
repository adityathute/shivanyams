/* File Location: shivanyams/src/components/portal/utils/job-deadline.test.mjs
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 4775cd3348874e926728b065b4ff968e83cf2e5d
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Node regression cases for India-calendar deadlines and incomplete dates; UI/CSS: 0; CI execution pending. Extended deadline badges expire using the revised India deadline; historical dates retained.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

const source = await readFile(new URL("./job-deadline.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { sortAdmitCards, getJobApplicationDeadline, getJobDeadlineStatus, isJobDeadlineRevised, hasActiveExtendedDeadline, getWorkflowListingDate, getCurrentRecruitmentDeadline, getJobListingBadge, isHomepagePostVisible } = await import(
  "data:text/javascript;base64," + Buffer.from(outputText).toString("base64")
);

test("deadline badges follow India midnight regardless of local timezone", () => {
  const before = Date.parse("2026-12-01T18:29:59Z");
  const midnight = Date.parse("2026-12-01T18:30:00Z");
  assert.equal(getJobDeadlineStatus("2026-12-02", before), "soon");
  assert.equal(getJobDeadlineStatus("2026-12-02", midnight), "urgent");
  assert.equal(getJobDeadlineStatus("2026-12-02", Date.parse("2026-12-02T18:30:00Z")), "expired");
  assert.equal(getJobDeadlineStatus("2026-12-05", midnight), "soon");
  assert.equal(getJobDeadlineStatus("2026-12-06", midnight), "open");
  assert.equal(getJobDeadlineStatus("2026-02-30", midnight), "expired");
});

test("month-only dates and incomplete revisions or ranges never imply a deadline", () => {
  const item = (date_format, fields) => ({
    end_date: "2026-12-03",
    important_dates: [{ date_type: "application_end", date_format, ...fields }],
  });
  assert.equal(getJobApplicationDeadline(item("month_year", { date: "2026-12-01" })), "");
  assert.equal(getJobApplicationDeadline(item("revised", { date: "2026-12-01" })), "");
  assert.equal(getJobApplicationDeadline(item("revised", { new_date: "2026-12-04" })), "2026-12-04");
  assert.equal(getJobApplicationDeadline(item("range", { start_date: "2026-12-01" })), "");
  assert.equal(getJobApplicationDeadline(item("range", { end_date: "2026-12-05" })), "2026-12-05");
  assert.equal(getJobApplicationDeadline({ end_date: "2026-12-03" }), "2026-12-03");
});

test("Date Extended badge expires at the revised India deadline while history remains", () => {
  const item = (date_format, fields = {}) => ({
    type: "job",
    end_date: "2026-12-01",
    important_dates: [{ date_type: "application_end", date_format, old_date: "2026-12-01", new_date: "2026-12-03", ...fields }],
  });
  const before = Date.parse("2026-12-03T18:29:59Z");
  const after = Date.parse("2026-12-03T18:30:00Z");
  const revised = item("revised");
  assert.equal(hasActiveExtendedDeadline(revised, Date.parse("2026-12-02T00:00:00Z")), true);
  assert.equal(hasActiveExtendedDeadline(revised, before), true);
  assert.equal(hasActiveExtendedDeadline(revised, after), false);
  assert.equal(isJobDeadlineRevised(revised), true);
  assert.equal(getJobApplicationDeadline(revised), "2026-12-03");
  assert.equal(hasActiveExtendedDeadline(item("revised", { new_date: null }), before), false);
  assert.equal(hasActiveExtendedDeadline(item("revised", { new_date: "2026-02-30" }), before), false);
  assert.equal(hasActiveExtendedDeadline(item("single"), before), false);
  assert.equal(hasActiveExtendedDeadline({ end_date: "2026-12-05" }, before), false);
  const timed = item("revised_with_time", { new_time: "17:00:00" });
  assert.equal(hasActiveExtendedDeadline(timed, Date.parse("2026-12-03T11:29:59Z")), true);
  assert.equal(hasActiveExtendedDeadline(timed, Date.parse("2026-12-03T11:30:00Z")), false);
  assert.equal(hasActiveExtendedDeadline(item("revised_with_time", { new_time: "17:00" }), Date.parse("2026-12-03T11:30:01Z")), false);
  assert.equal(hasActiveExtendedDeadline(item("revised_with_time", { new_time: "25:00" }), before), false);
});


test("workflow listing dates use confirmed category-specific data", () => {
  const now = Date.parse("2026-12-03T08:00:00Z");
  const exam = { type: "examination", important_dates: [{ date_type: "application_end", date_format: "revised", new_date: "2026-12-05" }] };
  assert.equal(getWorkflowListingDate(exam, "en", now).label, "Date Extended");
  assert.equal(getWorkflowListingDate(exam, "mr", now).label, "मुदतवाढ");
  assert.equal(getWorkflowListingDate(exam, "en", Date.parse("2026-12-06T00:00:00Z")).status, "expired");
  assert.equal(getWorkflowListingDate({ type: "examination", important_dates: [{ date_type: "application_end", date_format: "tentative", date: "2026-12-05" }] }, "en", now), null);
  const admit = { type: "admit", important_dates: [{ date_type: "admit_card", date_format: "range", start_date: "2026-12-01", end_date: "2026-12-05" }] };
  assert.deepEqual(getWorkflowListingDate(admit, "en", now), { label: "Coming Soon", date: "2026-12-01", displayDate: undefined, status: "declared", extended: false, badgeTone: "secondary" });
  const released = { ...admit, admit_card_details: { download_url: "https://example.com/admit" } };
  assert.equal(getWorkflowListingDate(released, "en", now).label, "Admit Card Released");
  assert.equal(getWorkflowListingDate(released, "en", now).status, "open");
  assert.equal(getWorkflowListingDate({ type: "admit", admit_card_details: { release_date: "2026-12-01" } }, "en", now).label, "Coming Soon");
  assert.equal(getWorkflowListingDate({ type: "admit", important_dates: [{ date_type: "admit_card", date_format: "range", start_date: "2026-12-01" }] }, "en", now), null);
  const result = { type: "result", result_details: { result_date: "2026-12-01", result_url: "https://example.com/result" } };
  assert.equal(getWorkflowListingDate(result, "en", now).label, "Result Declared");
  assert.equal(getWorkflowListingDate(result, "hi", now).label, "रिजल्ट घोषित");
  assert.equal(getWorkflowListingDate({ type: "result", result_details: { result_date: "2026-12-01" } }, "en", now).label, "Result Awaited");
  assert.equal(getWorkflowListingDate({ type: "result", result_details: { result_date: "2026-12-05" } }, "en", now).status, "upcoming");
  assert.equal(getWorkflowListingDate({ type: "result", date: "2026-12-01" }, "en", now), null);
  assert.equal(getWorkflowListingDate({ type: "job", end_date: "2026-12-05" }, "en", now), null);
});


test("current recruitment uses confirmed open deadlines and India time", () => {
  const now = Date.parse("2026-12-03T08:00:00Z");
  const job = (end_date, extra = {}) => ({ type: "job", end_date, ...extra });
  assert.equal(getCurrentRecruitmentDeadline(job("2026-12-03"), now), "2026-12-03");
  assert.equal(getCurrentRecruitmentDeadline(job("2026-12-02"), now), "");
  assert.equal(getCurrentRecruitmentDeadline(job("2026-12-05", { start_date: "2026-12-04" }), now), "");
  assert.equal(getCurrentRecruitmentDeadline(job("2026-12-05", { important_dates: [{ date_type: "application_end", date_format: "tentative", date: "2026-12-05" }] }), now), "");
  const revised = job("2026-12-01", { important_dates: [{ date_type: "application_end", date_format: "revised_with_time", new_date: "2026-12-03", new_time: "17:00" }] });
  assert.equal(getCurrentRecruitmentDeadline(revised, now), "2026-12-03");
  assert.equal(getCurrentRecruitmentDeadline(revised, Date.parse("2026-12-03T11:30:00Z")), "");
  assert.equal(getCurrentRecruitmentDeadline({ type: "result", end_date: "2026-12-05" }, now), "");
});


test("jobs display exactly one priority badge for each deadline state", () => {
  const now = Date.parse("2026-12-15T06:00:00Z");
  const job = (date_format, fields) => ({ type: "job", important_dates: [{ date_type: "application_end", date_format, ...fields }] });
  const single = (date) => job("single", { date });
  assert.equal(getJobListingBadge(single("2026-12-10"), "en", now).kind, "closed");
  assert.equal(getJobListingBadge(single("2026-12-15"), "en", now).kind, "today");
  assert.equal(getJobListingBadge(single("2026-12-17"), "en", now).kind, "soon");
  assert.equal(getJobListingBadge(single("2026-12-25"), "en", now).kind, "last-date");
  const extended = job("revised", { old_date: "2026-12-10", new_date: "2026-12-17" });
  assert.equal(getJobListingBadge(extended, "en", now).kind, "extended");
  assert.equal(getJobListingBadge(extended, "mr", now).label, "मुदतवाढ");
  assert.equal(getJobListingBadge(job("revised", { old_date: "2026-12-10", new_date: "2026-12-15" }), "en", now).kind, "today");
  assert.equal(getJobListingBadge(job("month_year", { month: "December", year: "2026" }), "en", now), null);
});


test("jobs badge uses actual ISO date regex, not escaped backslashes", () => {
  const now = Date.parse("2026-12-15T06:00:00Z");
  const item = { type: "job", important_dates: [{ date_type: "application_end", date_format: "single", date: "2026-12-25" }] };
  assert.deepEqual(getJobListingBadge(item, "en", now), { label: "Last Date", status: "open", kind: "last-date" });
});


test("exam listing uses application end only and one five-state badge", () => {
  const now = Date.parse("2026-12-15T06:00:00Z");
  const exam = (format, fields) => ({ type: "examination", important_dates: [{ date_type: "application_end", date_format: format, ...fields }, { date_type: "exam_date", date_format: "single", date: "2027-01-20" }] });
  assert.equal(getWorkflowListingDate(exam("single", { date: "2026-12-25" }), "en", now).label, "Last Date");
  assert.equal(getWorkflowListingDate(exam("single", { date: "2026-12-17" }), "en", now).label, "Closing Soon");
  assert.equal(getWorkflowListingDate(exam("single", { date: "2026-12-15" }), "en", now).label, "Last Day Today");
  assert.equal(getWorkflowListingDate(exam("single", { date: "2026-12-10" }), "en", now).label, "Applications Closed");
  assert.equal(getWorkflowListingDate(exam("revised", { old_date: "2026-12-10", new_date: "2026-12-25" }), "en", now).label, "Date Extended");
  assert.equal(getWorkflowListingDate(exam("revised", { old_date: "2026-12-10", new_date: "2026-12-15" }), "mr", now).label, "आज शेवटचा दिवस");
  assert.equal(getWorkflowListingDate(exam("month_year", { month: "December", year: "2026" }), "en", now), null);
});

test("admit card badges prioritize confirmed exam schedules and valid release links", () => {
  const now = Date.parse("2026-12-03T08:00:00Z");
  const admit = (examDate) => ({ type: "admit", admit_card_details: { release_date: "2026-12-01", download_url: "https://example.com/admit", examination_date: examDate } });
  assert.equal(getWorkflowListingDate(admit("2026-12-02"), "en", now).label, "Exam Completed");
  assert.equal(getWorkflowListingDate(admit("2026-12-03"), "en", now).label, "Exam Today");
  assert.equal(getWorkflowListingDate(admit("2026-12-04"), "en", now).label, "Exam Tomorrow");
  assert.equal(getWorkflowListingDate(admit("2026-12-07"), "en", now).label, "Exam in 4 Days");
  assert.equal(getWorkflowListingDate(admit("2026-12-20"), "en", now).label, "Admit Card Released");
  assert.equal(getWorkflowListingDate({ type: "admit", admit_card_details: { release_date: "2026-12-04" } }, "en", now).label, "Admit Card Tomorrow");
  assert.equal(getWorkflowListingDate({ type: "admit", admit_card_details: { release_date: "2026-12-01", download_url: "javascript:alert(1)" } }, "en", now).label, "Coming Soon");
});

test("admit schedules compact runs of three or more without changing exam status", () => {
  const listing = (days, language = "en") => getWorkflowListingDate({
    type: "admit",
    important_dates: days.map(day => ({
      date_type: "exam_date", date_format: "single", date: `2026-12-${day}`,
    })),
  }, language, Date.parse("2026-12-16T05:00:00Z"));
  const run = listing([21, 18, 16, 14, 15, 17, 16]);
  assert.equal(run.displayDate, "14-18 & 21 Dec 2026");
  assert.equal(run.label, "Exam Today");
  assert.equal(listing([14, 15, 18, 21]).displayDate, "14, 15, 18 & 21 Dec 2026");
  assert.equal(listing([14, 15, 16, 19, 20, 21], "mr").displayDate, "14-16 & 19-21 डिसेंबर 2026");
  assert.equal(listing([14, 15], "hi").displayDate, "14 & 15 दिसंबर 2026");
});

const day = date => ({ date_type: "exam_date", date_format: "single", date });
const card = (id, ...important_dates) => ({ id, type: "admit", important_dates });
const noon = Date.parse("2026-12-14T12:00:00+05:30");

test("exam priority uses IST, next sitting, ongoing ranges and last completed date", () => {
  const rows = [
    { ...card(1, day("2026-09-13")), updated_at: "2026-12-14" },
    card(2, day("2026-12-06"), day("2026-12-13")),
    card(3, day("2026-12-19")), card(4, day("2026-12-14")),
    card(5, { date_type: "exam_date", date_format: "range", start_date: "2026-12-03", end_date: "2026-12-31" }),
    card(6, day("2026-12-07"), day("2026-12-16")),
    card(7, { ...day("2026-09-02"), date_format: "tentative" }),
  ];
  const ids = filter => sortAdmitCards(rows, filter, noon).map(row => row.id);
  assert.deepEqual(ids("exam-priority"), [4, 5, 6, 3, 7, 2, 1]);
  assert.deepEqual(ids("today"), [4]);
  assert.deepEqual(ids("ongoing"), [5]);
  assert.deepEqual(ids("upcoming"), [6, 3]);
  assert.deepEqual(ids("completed"), [2, 1]);
  assert.equal(rows[0].id, 1);
  assert.equal(sortAdmitCards(rows, "today", Date.parse("2026-12-13T18:29:59Z"))[0].id, 2);
});

test("availability respects inherited dates, revised schedules and download expiry", () => {
  const details = { release_date: "2026-12-01", login_url: "https://example.org/login" };
  const parent = { category: { slug: "exams" }, examination_summary: { important_dates: [day("2026-12-17")] } };
  const rows = [
    { ...card(1), related_posts: [{ post: parent }] },
    card(2, { ...day("2026-11-20"), date_format: "revised", new_date: "2026-12-15" }),
    card(3, day("2026-12-13")),
    card(4, day("2026-12-16"), { date_type: "admit_card", date_format: "range", start_date: "2026-12-01", end_date: "2026-12-12" }),
    { ...card(5, day("2026-12-19")), end_date: "2026-12-10" },
  ].map(row => ({ ...row, admit_card_details: details }));
  rows.push(card(6, day("2026-12-21")));
  assert.deepEqual(sortAdmitCards(rows, "available", noon).map(row => row.id), [2, 1]);
});

test("scheme deadlines and homepage filtering preserve open and unknown posts", () => {
 const now = Date.parse("2026-12-30T05:30:00Z");
 const scheme = date => ({type:"scheme", important_dates:[{date_type:"application_end",date_format:"single",date}]});
 assert.equal(getWorkflowListingDate(scheme("2027-07-31"),"en",now).label,"Last Date");
 assert.equal(getWorkflowListingDate(scheme("2026-12-31"),"en",now).label,"Closing Soon");
 assert.equal(isHomepagePostVisible(scheme("2026-12-29"),now),false);
 assert.equal(isHomepagePostVisible(scheme("2026-12-30"),now),true);
 assert.equal(isHomepagePostVisible({type:"scheme",scheme_details:{scheme_status:"ongoing"}},now),true);
 assert.equal(isHomepagePostVisible({type:"scheme",scheme_details:{scheme_status:"closed"}},now),false);
 assert.equal(isHomepagePostVisible({type:"job",end_date:"2026-12-29"},now),false);
 assert.equal(isHomepagePostVisible({type:"job",important_dates:[{date_type:"application_end",date_format:"single",date:"2026-12-30",time:"10:59"}]},now),false);
 assert.equal(isHomepagePostVisible({type:"admit",admit_card_details:{examination_date:"2026-12-27"}},now),false);
 assert.equal(isHomepagePostVisible({type:"admit",important_dates:[{date_type:"exam_date",date_format:"range",start_date:"2026-12-03",end_date:"2026-12-31"}]},now),true);
 assert.equal(isHomepagePostVisible({type:"result",end_date:"2026-12-01"},now),true);
});
