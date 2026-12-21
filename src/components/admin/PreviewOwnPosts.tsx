"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {useAuth} from "shivanya-auth";
import {Select} from "shivanya-ui";
import {API_URL} from "../portal/category/CategoryGrid";
import {adminFetch} from "../../app/admin/admin-utils";
import {PreviewStatusBadges} from "./PreviewStatusBadges";
import {PreviewOwnRowsSkeleton} from "./PreviewLoadingSkeleton";
import {previewHref,sidebarDashboard} from "../../lib/preview-navigation";
import {staffDate} from "../staff/StaffPostBadges";
const statuses=[["all","All Posts"],["published","Published"],["draft","Draft"],["edited","Edited"],["pending_review","Under Review"],["approved","Approved"],["changes_requested","Changes Requested"],["rejected","Rejected"],["archived","Archived"]];
type Row={row_kind:"post"|"submission";row_id:number;row_title:string;row_slug:string;row_category:string;row_status:string;row_changed:string;content_version?:string;working_version?:string;live_version?:string|null;can_edit:boolean;preview_live?:boolean};
type Payload={total:number;rows:Row[];page:number;page_count:number};
export function PreviewOwnPosts({admin,currentKey,back,initialStatus,revision=0}:{admin:boolean;currentKey:string;back:string;initialStatus?:string|null;revision?:number}){
  const {user}=useAuth();
  const [status,setStatus]=useState(statuses.some(([value])=>value===initialStatus)?initialStatus!:"draft");
  const params=useSearchParams();
  const initialPage=Number(params.get("sidebar_page")||1);
  const [page,setPage]=useState(Number.isSafeInteger(initialPage)&&initialPage>0?Math.min(initialPage,100000):1);
  const [result,setResult]=useState<{key:string;data?:Payload;error?:string}|null>(null);
  const key=status+":"+page+":"+revision+":"+admin+":"+currentKey+":"+String(user?.id??"");
  useEffect(()=>{
    const controller=new AbortController();
    void adminFetch(API_URL+(admin?"/admin/preview-posts/":"/staff/preview-posts/")+"?"+new URLSearchParams({status,page:String(page)}),{cache:"no-store",signal:controller.signal}).then(async response=>{
      if(!response.ok)throw new Error("Unable to load your posts.");
      const data:Payload=await response.json();
      if(!controller.signal.aborted)setResult({key,data});
    }).catch(error=>{if(!controller.signal.aborted)setResult({key,error:error instanceof Error?error.message:"Unable to load posts."});});
    return ()=>controller.abort();
  },[admin,status,page,key]);
  const current=result?.key===key?result:null;
  function changeFilter(nextStatus:string,nextPage:number){setStatus(nextStatus);setPage(nextPage);const next=new URL(window.location.href);next.searchParams.set("sidebar_status",nextStatus);next.searchParams.set("sidebar_page",String(nextPage));window.history.replaceState(window.history.state,"",next.pathname+next.search);}
  return <section className="panelin post-sidebar-category preview-own-posts">
    <div className="post-sidebar-category-heading preview-own-heading"><strong>My Posts</strong><Select size="sm" value={status} onChange={event=>changeFilter(event.target.value,1)} options={statuses.map(([value,label])=>({value,label}))} aria-label="Filter my posts"/></div>
    <div className="preview-own-meta"><span>Last Changed</span><Link className="post-sidebar-category-count" href={sidebarDashboard(!admin,status)}>{current?.data?current.data.total+(current.data.total===1?" Post":" Posts"):<span className="portal-post-skeleton-line preview-own-count-skeleton" aria-label="Loading post count"/>}</Link></div>
    <div className="post-sidebar-category-list">
      {current?.data?.rows.map(row=>{
        const path=admin?(row.row_kind==="submission"?"/admin/preview/submission/"+row.row_id:"/admin/preview/"+row.row_category+"/"+encodeURIComponent(row.row_slug)+(row.preview_live?"?live=1":"")):"/staff/preview/"+row.row_kind+"/"+row.row_id;
        const edit=admin?(row.row_kind==="submission"?"/admin/staff/review?submission="+row.row_id:"/admin/edit-post/"+row.row_category+"/"+encodeURIComponent(row.row_slug)):(row.row_kind==="submission"?(row.row_status==="pending_review"?"/staff/submissions?submission="+row.row_id+"&edit=1":"/staff/editor?submission="+row.row_id):"/staff/editor?target="+row.row_id);
        const editable=row.can_edit===true;
        const active=currentKey===row.row_kind+":"+row.row_id;
        return <div key={row.row_kind+":"+row.row_id} className={"preview-own-row"+(active?" current":"")} aria-current={active?"true":undefined}>
          <div className="preview-own-row-content">
          <strong>{row.row_title||row.row_slug}</strong><PreviewStatusBadges status={row.row_status} version={["draft","edited"].includes(row.row_status)?row.working_version??row.content_version:row.content_version} liveVersion={row.live_version}/><small>{staffDate(row.row_changed)}</small></div>
          <div className="preview-own-row-actions"><Link className="preview-own-button" href={previewHref(path,back,status,current?.data?.page)}>Preview</Link>{editable?<Link className="preview-own-button" href={previewHref(edit,back,status,current?.data?.page)}>Edit</Link>:<button className="preview-own-button" disabled title="Editing is unavailable for this status">Edit</button>}</div>
        </div>;
      })}
      {current?.error?<p className="preview-own-message" role="alert">{current.error}</p>:!current?<PreviewOwnRowsSkeleton/>:!current.data?.rows.length?<p className="preview-own-message">No posts found.</p>:null}
    </div>
    {current?.data&&current.data.total>0&&<div className="preview-own-footer"><div className="preview-own-meta">Showing {(current.data.page-1)*20+1}–{(current.data.page-1)*20+current.data.rows.length} of {current.data.total} posts</div>{current.data.page_count>1&&<nav className="preview-own-pagination" aria-label="My posts pagination"><button className="preview-own-button" disabled={current.data.page<=1} onClick={()=>changeFilter(status,Math.max(1,current.data!.page-1))}>Previous</button><span>{current.data.page} / {current.data.page_count}</span><button className="preview-own-button" disabled={current.data.page>=current.data.page_count} onClick={()=>changeFilter(status,current.data!.page+1)}>Next</button></nav>}</div>}
  </section>;
}
