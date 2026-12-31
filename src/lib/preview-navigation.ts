const statuses = ["all","edited","draft","pending_review","changes_requested","approved","published","rejected","archived"];
const categories = ["all","jobs","schemes","exams","admit-cards","results","guides","videos","tools"];
const sorts = ["updated","updated_oldest","newest","oldest","title","views","views_asc","seo_asc","seo_desc","audit_asc","audit_desc","visitors"];
export function readDashboardState(params:URLSearchParams, staff:boolean) {
  const choose = (name:string, values:string[], fallback:string) => {
    const value = params.get(name) ?? "";
    return values.includes(value) ? value : fallback;
  };
  const rawPage = Number(params.get("page") || 1);
  return {
    scope: choose("scope",["mine","all"],staff?"mine":"all") as "mine"|"all",
    status: choose("status",statuses,"all"), category: choose("category",categories,"all"),
    active: choose("active",["all","active","inactive"],"all"),
    changed: choose("changed",["all","1","7","30"],"all"),
    sort: choose("sort",staff?sorts.filter(v=>v!=="visitors"):sorts,"updated"),
    q:(params.get("q")||"").slice(0,200),
    page:Number.isSafeInteger(rawPage)&&rawPage>0?Math.min(rawPage,100000):1,
    page_size:Number(choose("page_size",["10","15","25","50"],"15")),
  };
}
export function safeDashboardReturn(raw:string|null, staff:boolean, fallback:string) {
  const path=staff?"/staff":"/admin/posts";
  if (staff && (raw === "/staff/submissions" || raw === "/staff/seo/content-audit")) return raw;
  if (!staff && (raw === "/admin/staff/review" || raw === "/admin/seo/content-audit")) return raw;
  if (!staff && raw && (raw === "/admin" || raw.startsWith("/admin?"))) raw = "/admin/posts" + raw.slice("/admin".length);
  if (!raw || !(raw===path || raw.startsWith(path+"?"))) return !staff && fallback === "/admin" ? path : fallback;
  const state=readDashboardState(new URLSearchParams(raw.split("?")[1]||""),staff);
  return path+"?"+new URLSearchParams(Object.entries(state).map(([key,value])=>[key,String(value)])).toString();
}
export function previewHref(path:string,back:string,status?:string,page?:number) {
  const [pathname, existing = ""] = path.split("?");
  const query=new URLSearchParams(existing);
  query.set("back",back);
  if(status&&(statuses.includes(status)||status==="edited")) query.set("sidebar_status",status);
  if(page && Number.isSafeInteger(page) && page>1) query.set("sidebar_page",String(page));
  return pathname+"?"+query.toString();
}
export function sidebarDashboard(staff:boolean,status:string) {
  return (staff?"/staff":"/admin/posts")+"?"+new URLSearchParams({scope:!staff&&status==="edited"?"all":"mine",status:staff&&status==="edited"?"draft":status,page:"1",sort:"updated"}).toString();
}

/** Store only scroll position; dashboard filter state stays in the validated URL. */
export function rememberDashboardPosition(back: string) {
  const staff = back.startsWith("/staff?");
  const safe = safeDashboardReturn(back,staff,staff?"/staff":"/admin/posts");
  if (window.location.pathname !== (staff?"/staff":"/admin/posts")) return;
  try {
    sessionStorage.setItem("shivanyams-dashboard-scroll:"+safe,String(window.scrollY));
    window.history.replaceState(window.history.state,"",safe);
  } catch { /* Storage may be disabled; explicit return links still work. */ }
}
export function restoreDashboardPosition(back: string) {
  const staff=back.startsWith("/staff?");
  const safe=safeDashboardReturn(back,staff,staff?"/staff":"/admin/posts");
  let frame=0;
  try {
    const key="shivanyams-dashboard-scroll:"+safe;
    const raw=sessionStorage.getItem(key);
    if(raw===null)return;
    const y=Number(raw);
    if(!Number.isFinite(y)||y<0){sessionStorage.removeItem(key);return;}
    frame=window.requestAnimationFrame(()=>{
      window.scrollTo({top:y,behavior:"instant"});
      sessionStorage.removeItem(key);
    });
  } catch { /* Normal browser navigation remains available. */ }
  return ()=>window.cancelAnimationFrame(frame);
}
