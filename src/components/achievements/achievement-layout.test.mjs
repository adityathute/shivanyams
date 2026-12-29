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
 assert.match(skeleton,/title:"Unlocked"/);
 assert.match(skeleton,/title:"Next targets"/);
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

test("growth uses responsive comparison without losing dates or forecast evidence",()=>{
 const growth=read("./AchievementGrowth.tsx");
 assert.match(dashboard,/<AchievementGrowth rows=\{report.growth\} labels=\{labels\}/);
 for(const field of ["previous.achieved_date","latest.achieved_date","days_between","rate_per_day","estimated_next_date","forecast_basis"])assert.ok(growth.includes(field));
 assert.match(growth,/<ManagementAutoTable/);
 assert.match(css,/achievement-growth-table\{display:none\}/);
 assert.match(css,/achievement-growth-mobile\{display:grid/);
});
test("administrator settings tabs keep all mutations, validation and audit data",()=>{
 const settings=read("./AchievementAdminSettings.tsx");
 for(const tab of ["rules","corrections","audit"])assert.ok(settings.includes('tab==="'+tab+'"'));
 assert.match(settings,/onSearch=\{\(\)=>void lookup\(\)\}/);
 assert.match(settings,/record.valid\?"invalidate":"restore"/);
 assert.match(settings,/reason.trim\(\).length<5/);
 assert.match(settings,/correctionReason.trim\(\).length<5/);
 assert.match(settings,/item.before.first/);
 assert.match(settings,/item.after.first/);
 assert.match(settings,/<ManagementAutoTable label="Achievement rule audit"/);
 assert.match(skeleton,/achievement-settings-toggle/);
});

test("achievement overview keeps semantic colors and mobile refresh glyphs",()=>{
 const compact=read("../../app/admin/management-compact.css");
 assert.equal((compact.match(/\.achievement-summary strong:not\(\[data-tone\]\)/g)||[]).length,2);
 assert.doesNotMatch(css,/achievement-reload>span\{display:none\}/);
 assert.match(css,/achievement-overview-actions>button>\.management-refresh-glyph\{display:inline-grid/);
 assert.match(css,/achievement-overview-heading\{\s*display:flex;flex-direction:row;flex-wrap:nowrap/);
 for(const tone of ["green","red","blue","purple"]){assert.ok(dashboard.includes('tone:"'+tone+'"'));assert.ok(skeleton.includes('tone:"'+tone+'"'));}
 assert.match(dashboard,/management-segmented-tabs achievement-scope-tabs/);
 assert.match(skeleton,/management-segmented-tabs achievement-scope-tabs/);
 assert.match(dashboard,/achievement-celebration-copy/);
 assert.match(dashboard,/achievement-celebration-actions/);
 assert.match(css,/achievement-celebration-actions\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(dashboard,/acknowledge\(\[celebrating.record.id\]\)/);
 assert.match(dashboard,/acknowledge\(report.unread_ids\)/);
});

test("premium certificate uses the exact displayed trophy and shared medal tiers",()=>{
 const medal=read("./achievement-medal.ts"),badge=read("./AchievementBadge.tsx"),exporter=read("./achievement-export.ts");
 assert.match(badge,/achievementTier\(value\)/);
 assert.match(exporter,/achievementTier\(record.threshold\)/);
 for(const name of ["bronze","silver","gold","platinum","diamond","legendary"])assert.ok(medal.includes(name));
 assert.match(exporter,/svg.cloneNode\(true\)/);
 assert.match(exporter,/ctx.drawImage\(medal/);
 assert.match(exporter,/canvas.width=2400;canvas.height=1600/);
 assert.match(exporter,/record.achieved_date\?\?record.observed_at/);
 assert.match(exporter,/record.measured_value/);
 assert.match(exporter,/Exact elapsed time unavailable/);
 assert.match(exporter,/titleLines\(ctx,title,1000\)/);
 assert.match(exporter,/Record #/);
 const dialog=dashboard.slice(dashboard.indexOf('<dialog ref={detailDialog}'));
 assert.doesNotMatch(dialog,/>Close<\/button>/);
 assert.match(dialog,/<ModalCloseButton/);
 assert.match(dialog,/achievement-certificate-download/);
 assert.match(dashboard,/await downloadCertificate\(record,labels\[record.metric\]\?\?record.metric,scope,svg\)/);
 assert.match(css,/achievement-detail-elapsed\{grid-column:1\/-1/);
});

test("overview has one scope-specific action and keeps mobile text",()=>{
 assert.match(dashboard,/admin&&scope==="website"\?<button className="admin-primary-button achievement-refresh-website"[\s\S]*?:<button className="admin-secondary-button achievement-reload"/);
 assert.match(skeleton,/showWebsiteRefresh\?<button[^>]*achievement-refresh-website[\s\S]*?:<button[^>]*achievement-reload/);
 assert.doesNotMatch(css,/achievement-refresh-label\{display:none/);
 assert.match(css,/achievement-refresh-label\{display:inline/);
});
test("celebrate opens earned trophy fireworks and acknowledges only on dismissal",()=>{
 const dialog=read("./AchievementCelebrationDialog.tsx"),scene=read("../staff/StaffWelcomeCelebration.tsx");
 assert.match(dashboard,/setCelebrating\(\{record:celebration,title:/);
 assert.match(dashboard,/if\(await acknowledge\(\[celebrating.record.id\]\)\)setCelebrating\(null\)/);
 assert.match(dashboard,/acknowledge\(report.unread_ids\)/);
 assert.match(dialog,/<StaffWelcomeOutsideFireworks dialog=\{dialog\} panel=\{panel\}/);
 assert.match(dialog,/<AchievementBadge value=\{record.threshold\}/);
 assert.match(dialog,/<ModalCloseButton label="Dismiss achievement"/);
 assert.match(dialog,/event.preventDefault\(\);dismiss\(\)/);
 assert.match(dialog,/error&&<p className="staff-welcome-error"/);
 assert.match(scene,/emblem\?\?<div className="staff-welcome-icon"/);
});

test("mobile refresh label and celebration certificate use complete authorized record",()=>{
 const dialog=read("./AchievementCelebrationDialog.tsx"),types=read("./achievement-types.ts");
 const service=read("../../../backend/apps/portal/achievement_services.py");
 for(const source of [dashboard,skeleton]){
  assert.match(source,/<span className="achievement-refresh-desktop">Refresh website totals<\/span>/);
  assert.match(source,/<span className="achievement-refresh-mobile">Refresh<\/span>/);
 }
 assert.match(css,/achievement-refresh-mobile\{display:inline\}/);
 assert.match(css,/achievement-refresh-desktop\{display:none\}/);
 assert.match(types,/latest_unread:Milestone\|null/);
 assert.match(service,/latest_unread = unread.order_by\("-observed_at", "-pk"\).first\(\)/);
 assert.match(service,/"latest_unread": serialize_record\(latest_unread\) if latest_unread else None/);
 assert.match(dashboard,/scope=\{celebrating.scope\}/);
 assert.match(dialog,/await downloadCertificate\(record,title,scope,svg\)/);
 assert.match(dialog,/achievement-celebration-trophy .achievement-medal svg/);
 assert.match(dialog,/typeof record.measured_value!=="number"/);
 assert.match(dialog,/onClick=\{\(\)=>void saveCertificate\(\)\}/);
 assert.match(dialog,/achievement-celebration-dismiss/);
 assert.match(dialog,/achievement-celebration-download/);
});
