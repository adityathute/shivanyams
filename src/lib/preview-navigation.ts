const statuses = ["all","draft","pending_review","changes_requested","approved","published","rejected","archived"];
const categories = ["all","jobs","schemes","exams","admit-cards","results","guides","videos","tools"];
const sorts = ["updated","updated_oldest","newest","oldest","title","views","visitors"];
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
    sort: choose("sort",staff?sorts.filter(v=>v!=="views"&&v!=="visitors"):sorts,"updated"),
    q:(params.get("q")||"").slice(0,200),
    page:Number.isSafeInteger(rawPage)&&rawPage>0?Math.min(rawPage,100000):1,
    page_size:Number(choose("page_size",["10","15","25","50"],"15")),
  };
}
export function safeDashboardReturn(raw:string|null, staff:boolean, fallback:string) {
  const path=staff?"/staff":"/admin";
  if (!raw || !(raw===path || raw.startsWith(path+"?"))) return fallback;
  const state=readDashboardState(new URLSearchParams(raw.split("?")[1]||""),staff);
  return path+"?"+new URLSearchParams(Object.entries(state).map(([key,value])=>[key,String(value)])).toString();
}
export function previewHref(path:string,back:string,status?:string,page?:number) {
  const query=new URLSearchParams({back});
  if(status&&statuses.includes(status)) query.set("sidebar_status",status);
  if(page && Number.isSafeInteger(page) && page>1) query.set("sidebar_page",String(page));
  return path+"?"+query.toString();
}
export function sidebarDashboard(staff:boolean,status:string) {
  return (staff?"/staff":"/admin")+"?"+new URLSearchParams({scope:"mine",status,page:"1",sort:"updated"}).toString();
}
