import assert from "node:assert/strict";
import {test} from "node:test";
import {readDashboardState,safeDashboardReturn,sidebarDashboard,previewHref} from "./preview-navigation";
test("preview return stays on the originating dashboard",()=>{
  assert.equal(safeDashboardReturn("https://example.com",true,"/staff"),"/staff");
  assert.equal(safeDashboardReturn("/admin?scope=all",true,"/staff"),"/staff");
  const back=safeDashboardReturn("/staff?scope=all&page=3&status=published&q=exam",true,"/staff");
  const state=readDashboardState(new URLSearchParams(back.split("?")[1]),true);
  assert.equal(state.scope,"all");assert.equal(state.page,3);assert.equal(state.q,"exam");assert.equal(state.status,"published");
  assert.equal(sidebarDashboard(true,"draft"),"/staff?scope=mine&status=draft&page=1&sort=updated");
});

test("editor and historical preview preserve safe workspace return",()=>{
  const back="/staff?scope=all&page=3&q=exam";
  const href=previewHref("/staff/editor?submission=12",back,"draft",2);
  const params=new URLSearchParams(href.split("?")[1]);
  assert.equal(params.get("submission"),"12");assert.equal(params.get("back"),back);
  assert.equal(params.get("sidebar_status"),"draft");assert.equal(params.get("sidebar_page"),"2");
  assert.equal(safeDashboardReturn("/staff/submissions",true,"/staff"),"/staff/submissions");
  assert.equal(safeDashboardReturn("/admin/staff/review",false,"/admin"),"/admin/staff/review");
  assert.equal(safeDashboardReturn("/staff/submissions?target=123",true,"/staff"),"/staff");
});

test("edited sidebar filter survives navigation without introducing unsupported dashboard filters",()=>{
  const href=previewHref("/admin/preview/jobs/example","/admin","edited",2);
  assert.equal(new URLSearchParams(href.split("?")[1]).get("sidebar_status"),"edited");
  assert.equal(sidebarDashboard(false,"edited"),"/admin/posts?scope=all&status=edited&page=1&sort=updated");
});

test("admin post route preserves legacy filters and rejects external returns",()=>{
  for (const path of ["/admin", "/admin/posts"]) {
    const back=safeDashboardReturn(path+"?scope=mine&page=3&q=exam",false,"/admin");
    assert.ok(back.startsWith("/admin/posts?"));
    const state=readDashboardState(new URLSearchParams(back.split("?")[1]),false);
    assert.equal(state.scope,"mine");assert.equal(state.page,3);assert.equal(state.q,"exam");
  }
  assert.equal(safeDashboardReturn("https://example.com",false,"/admin"),"/admin/posts");
  assert.equal(safeDashboardReturn("/admin/posts-evil",false,"/admin"),"/admin/posts");
});
