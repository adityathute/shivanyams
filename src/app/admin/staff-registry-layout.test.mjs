import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const page=read("./staff/page.tsx"), skeleton=read("./staff/StaffRegistrySkeleton.tsx"), css=read("../../styles/legacy/app/admin/staff/staff.css"), route=read("../../components/admin/ManagementPageSkeleton.tsx");
test("staff registry uses SDK automatic tables and correct loading shapes",()=>{
 assert.equal((page.match(/<ManagementAutoTable label=/g)||[]).length,3);
 assert.match(page,/STAFF_REGISTRY_COLUMNS.staff/);
 assert.match(skeleton,/<ManagementAutoTable label=/);
 assert.match(route,/if\(kind==="staff"\)return <StaffRegistrySkeleton/);
 for(const kind of ["staff","posts","creators","activity"])assert.ok(page.includes('StaffRegistryRowsSkeleton kind="'+kind+'"'));
 assert.doesNotMatch(page,/className="admin-post-table staff-table"/);
});
test("staff registry header, names and icon actions are scoped",()=>{
 assert.doesNotMatch(page,/aria-label="Refresh"/);
 assert.match(page,/setRevision\(value => value \+ 1\)/);
 assert.match(page,/SettingsIcon size=\{16\}/);
 assert.match(page,/ChartBarIcon size=\{16\}/);
 assert.match(page,/UserPlusIcon size=\{16\}/);
 assert.match(page,/Unknown Account/);
 assert.doesNotMatch(page,/<small>\{row.auth_user_id\}/);
 assert.match(page,/CategoryLabel slug=\{row.category__slug\}/);
 assert.match(css,/staff-header-review\{grid-column:1;grid-row:1\}/);
 assert.match(css,/staff-header-statistics\{grid-column:2;grid-row:1\}/);
 assert.match(css,/staff-header-add\{grid-column:1\/-1;grid-row:2\}/);
 assert.match(css,/staff-registry-page .admin-secondary-button:is\(:hover,:focus-visible\)/);
});

test("staff registry mobile actions override the shared compact header flex cascade",()=>{
 const compact=read("./management-compact.css");
 assert.match(compact,/\.management-route\[data-workspace="admin"\] \.staff-registry-page \.admin-topbar\.management-compact-header>\.admin-top-actions\.staff-header-actions\{\s*display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(compact,/staff-header-review\{grid-column:1;grid-row:1\}/);
 assert.match(compact,/staff-header-statistics\{grid-column:2;grid-row:1\}/);
 assert.match(compact,/staff-header-add\{grid-column:1\/-1;grid-row:2\}/);
});

test("staff picker uses explicit topbar search and exact verification without pagination",()=>{
 const picker=read("./staff/StaffAccountPicker.tsx"), manage=read("./staff/ManageStaff.tsx"), search=read("../../components/admin/ManagementSearch.tsx");
 assert.match(picker,/onSearch=\{submit\}/);
 assert.match(picker,/target\?JSON.stringify\(\{identity:target\}\)/);
 assert.match(picker,/!target&&\(data.has_next\|\|page>1\)/);
 assert.match(search,/className="management-search-submit"/);
 assert.match(search,/event.key==="Enter"/);
 assert.match(manage,/auth_lookup:true/);
 assert.doesNotMatch(manage,/directoryPage/);
 assert.match(page,/auth_lookup: true/);
});
test("welcome preview and registration cannot acknowledge a staff welcome",()=>{
 const welcome=read("../../components/staff/StaffWelcome.tsx"), styles=read("../../styles/legacy/app/staff/staff-welcome.css");
 assert.match(page,/Preview Welcome/);
 assert.match(page,/<StaffWelcome preview/);
 assert.match(page,/if\(adding&&account\)setAdded\(account\)/);
 assert.ok(welcome.indexOf("if(preview||registration){onComplete();return;}")<welcome.indexOf('API_URL + "/staff/welcome/"'));
 assert.match(welcome,/<StaffWelcomeCelebration key=\{celebration\}/);
 assert.match(styles,/@keyframes staff-welcome-launch/);
 assert.match(styles,/prefers-reduced-motion:reduce/);
 assert.match(css,/staff-editor::backdrop\{[^}]*backdrop-filter:blur\(4px\)/);
});

test("premium welcome has responsive vector fireworks and replay without changing acknowledgement",()=>{
 const welcome=read("../../components/staff/StaffWelcome.tsx"), scene=read("../../components/staff/StaffWelcomeCelebration.tsx"), styles=read("../../styles/legacy/app/staff/staff-welcome.css");
 assert.match(welcome,/Replay celebration/);
 assert.match(welcome,/setCelebration\(value=>value\+1\)/);
 assert.match(welcome,/if\(preview\|\|registration\)\{onComplete\(\);return;\}/);
 assert.match(scene,/viewBox="0 0 520 180"/);
 assert.match(scene,/length:18/);
 assert.match(scene,/staff-welcome-trail/);
 assert.match(scene,/staff-welcome-confetti-piece/);
 assert.match(styles,/@keyframes staff-welcome-launch/);
 assert.match(styles,/@keyframes staff-welcome-confetti-fall/);
 assert.match(styles,/@media\(max-width:900px\)/);
 assert.match(styles,/@media\(max-width:480px\)/);
 assert.match(styles,/100dvh/);
 assert.match(styles,/prefers-reduced-motion:reduce/);
 assert.match(styles,/\[data-theme=dark\]/);
});

test("outside fireworks stay in the native modal top layer while its panel scrolls",()=>{
 const welcome=read("../../components/staff/StaffWelcome.tsx"),scene=read("../../components/staff/StaffWelcomeCelebration.tsx"),styles=read("../../styles/legacy/app/staff/staff-welcome.css");
 assert.match(welcome,/<StaffWelcomeOutsideFireworks key=\{celebration\} dialog=\{dialog\} panel=\{panel\}/);
 assert.match(welcome,/<div ref=\{panel\} className="staff-welcome-panel">/);
 assert.match(scene,/function outsideBursts/);
 assert.match(scene,/new ResizeObserver\(measure\)/);
 assert.match(scene,/resize.disconnect\(\)/);
 assert.match(styles,/\.staff-welcome-dialog\[open\]\{\s*position:fixed;inset:0/);
 assert.match(styles,/\.staff-welcome-outside-fireworks\{[^}]*pointer-events:none/);
 assert.match(styles,/\.staff-welcome-panel\{[\s\S]*?overflow:auto/);
 assert.match(styles,/backdrop-filter:blur\(8px\)/);
 assert.match(styles,/max-height:calc\(100dvh - 48px\)/);
 assert.match(scene,/if\(upper>=12\)/);
 assert.match(styles,/\.staff-welcome-outside-fireworks,\.staff-welcome-trail/);
});
