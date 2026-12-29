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
