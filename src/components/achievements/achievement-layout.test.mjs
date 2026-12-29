import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const dashboard=read("./AchievementsDashboard.tsx"), progress=read("./AchievementProgress.tsx"), timeline=read("./AchievementTimeline.tsx"), skeleton=read("./AchievementLoadingSkeleton.tsx"), css=read("./achievements.css");
test("overview, earned milestones, progress, history and settings appear in order",()=>{
 const markers=['className="admin-post-panel achievement-hero"','{celebration&&<section','className="admin-post-panel achievement-latest"','Progress and next milestones','Achievement history','Milestone growth speed','Achievement calendar','{admin&&<AchievementAdminSettings'];
 for(let i=1;i<markers.length;i++)assert.ok(dashboard.indexOf(markers[i])>dashboard.indexOf(markers[i-1]),markers[i]);
 assert.match(dashboard,/onSearch=\{applySearch\}/);
 assert.match(dashboard,/showHistory=historyChoice\?\?!mobile/);
 assert.match(dashboard,/onClick=\{\(\)=>setSelected\(latest\)\}/);
});
test("three metric states remain distinct and original percentage stays unchanged",()=>{
 assert.match(progress,/highest_unlocked:earned/);
 assert.match(progress,/<small>Unlocked<\/small>/);
 assert.match(progress,/<small>Current<\/small>/);
 assert.match(progress,/<small>Next target<\/small>/);
 assert.match(progress,/value\/next\*100/);
 assert.match(progress,/metric.evidence/);
 assert.match(progress,/day\(metric.measured_at\)/);
});
test("history and skeleton share SDK auto table, details and responsive styles",()=>{
 assert.match(timeline,/<ManagementAutoTable/);
 assert.match(skeleton,/ACHIEVEMENT_HISTORY_COLUMNS.map/);
 assert.match(skeleton,/length: 4/);
 assert.match(timeline,/onOpen\(record\)/);
 assert.match(timeline,/record.achieved_date\?\?record.observed_at/);
 assert.match(css,/achievement-compact-dashboard .achievement-grid\{grid-template-columns:repeat\(4/);
 assert.match(css,/achievement-compact-dashboard .achievement-grid\{grid-template-columns:repeat\(2/);
 assert.match(css,/achievement-compact-dashboard .achievement-grid\{grid-template-columns:minmax\(0,1fr\)/);
 assert.match(css,/backdrop-filter:blur\(6px\)/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});

test("calendar opens history on mobile and latest historical record is identified",()=>{
 assert.match(dashboard,/setMonth\(item.display_date.slice\(0,7\)\);setPage\(1\);setSelected\(null\);setHistoryChoice\(true\)/);
 assert.match(dashboard,/latest.historical\?"Latest historical milestone"/);
});
