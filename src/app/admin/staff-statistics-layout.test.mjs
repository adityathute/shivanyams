import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const panel=read("../../components/admin/StaffStatisticsPanel.tsx");
const skeleton=read("../../components/admin/AdminLoadingSkeleton.tsx");
const chart=read("../../components/admin/StaffContributionTimeline.tsx");
const css=read("../../styles/legacy/app/staff/staff-statistics.css");
const autoTable=read("../../components/admin/ManagementAutoTable.tsx");
const autoCss=read("../../components/admin/ManagementAutoTable.css");
test("staff statistics keeps approved sequence and all data columns",()=>{
  const order=["Contributions in selected period","<StaffContributionTimeline","Review performance","Current submission status","Category contributions","Individual staff reports","Contribution activity"];
  for(let i=1;i<order.length;i++)assert.ok(panel.indexOf(order[i])>panel.indexOf(order[i-1]));
  for(const label of ["All time","Created in period","Now published","Performed by"])assert.ok(panel.includes(label));
  assert.match(panel,/admin && identity === undefined/);
  assert.match(panel,/ManagementLocalTable/);
  assert.match(panel,/ManagementPaginationNav/);
});
test("staff timeline uses real buckets and accessible chart controls",()=>{
  for(const source of ["rows=data.rows","rows.reduce","aria-pressed","tabIndex={0}","onFocus","onClick","data.recent_only","visible.map","ResizeObserver"])assert.ok(chart.includes(source));
  assert.match(chart,/mode==="bar"/);
  assert.match(chart,/polyline/);
  assert.match(css,/prefers-reduced-motion:reduce/);
});
test("loading sequence and shared compact layout match",()=>{
  const personal=skeleton.slice(skeleton.indexOf('{kind==="personal"?'));
  const order=["Contributions in selected period","<StaffTimelineHeading","Review performance","Current submission status","Category contributions","Individual staff reports","Contribution activity"];
  for(let i=1;i<order.length;i++)assert.ok(personal.indexOf(order[i])>personal.indexOf(order[i-1]));
  assert.match(personal,/showContributors&&/);
  assert.ok(personal.includes('...(admin?["Performed by"]:[])'));
  assert.match(css,/staff-report-loading \{display:contents\}/);
  assert.match(css,/gap:12px/);
  assert.match(panel,/categoryConfig\[normalizeCategorySlug\(slug\)\]/);
});

test("review performance fits seven desktop cards and report link has scoped hover and focus",()=>{
  assert.match(panel,/staff-review-performance/);
  assert.match(skeleton,/staff-review-performance/);
  assert.match(css,/\.staff-review-performance \.staff-stat-metrics \{grid-template-columns:repeat\(7,minmax\(0,1fr\)\)\}/);
  assert.match(css,/\.staff-stat-metrics \{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(panel,/staff-view-report-button.*auth_user_id=/);
  assert.match(css,/staff-view-report-button:is\(:hover,:focus-visible\)/);
  assert.match(css,/staff-view-report-button:focus-visible \{outline:/);
  assert.match(css,/\[data-theme=dark\] .*staff-view-report-button/);
  assert.match(css,/staff-view-report-button \{transition:none\}/);
});

test("staff statistics center and color all KPI values without shrinking animated numbers",()=>{
  assert.equal((panel.match(/tone: "(?:blue|cyan|purple|indigo|green|orange|red|gray)"/g)||[]).length,17);
  assert.match(panel,/strong data-color=\{item.tone\}/);
  assert.match(chart,/strong data-kind=\{s.key\}/);
  assert.match(css,/\[data-kind="submitted"\] \{ --series: #7c3aed; \}/);
  assert.match(css,/font-size:inherit;color:inherit;font-weight:inherit/);
  assert.match(css,/font-size:28px;font-weight:700/);
  assert.match(css,/div>strong \{font-size:24px\}/);
  assert.match(css,/staff-timeline-heading \{display:grid;grid-template-columns:minmax\(0,1fr\) auto/);
  assert.match(skeleton,/staff-stat-value-placeholder/);
  assert.match(panel,/staff-stat-count/);
});

test("staff reports reuse the SDK table with native intrinsic sizing and matching skeletons",()=>{
  assert.equal((panel.match(/<ManagementAutoTable label=/g)||[]).length,4);
  assert.equal((skeleton.match(/<StaffStatisticsTableSkeleton headings=/g)||[]).length,4);
  assert.match(autoTable,/import \{ Table \} from "shivanya-ui"/);
  assert.match(autoTable,/size="sm" density="compact"/);
  assert.match(autoCss,/width:max-content;min-width:100%;table-layout:auto/);
  assert.match(autoCss,/overflow-x:auto/);
  assert.doesNotMatch(css,/min-width:\s*(?:520|150)px/);
  assert.match(panel,/formatStaffName\(row.display_name\)/);
  assert.match(panel,/request_changes:"Changes Requested"/);
  assert.match(panel,/ACTION_COLORS\[row.action\]/);
});

test("staff reports display names without raw account IDs or avatars",()=>{
  assert.match(panel,/Creator: \{formatStaffName\(row.creator_name/);
  assert.match(panel,/formatStaffName\(row.actor_name/);
  assert.match(panel,/Performed by/);
  assert.doesNotMatch(panel,/\{row.actor_auth_id\}|Creator: \{row.submission__author_auth_id\}/);
  assert.doesNotMatch(panel,/"Account " \+ (identity|row.author_auth_id)/);
  assert.match(panel,/Unknown Account/);
  assert.match(panel,/Historical Account/);
  assert.doesNotMatch(panel,/<(?:img|Avatar)\b/);
});
