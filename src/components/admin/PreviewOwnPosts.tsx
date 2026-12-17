"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {Select} from "shivanya-ui";
import {API_URL} from "../portal/category/CategoryGrid";
import {adminFetch} from "../../app/admin/admin-utils";
import {PreviewStatusBadges} from "./PreviewStatusBadges";
import {previewHref,sidebarDashboard} from "../../lib/preview-navigation";
import {staffDate} from "../staff/StaffPostBadges";
const statuses=[["all","All Posts"],["published","Published"],["draft","Draft"],["pending_review","Under Review"],["approved","Approved"],["changes_requested","Changes Requested"],["rejected","Rejected"],["archived","Archived"]];
type Row={row_kind:"post"|"submission";row_id:number;row_title:string;row_slug:string;row_category:string;row_status:string;row_changed:string;content_version?:string;working_version?:string};
type Payload={total:number;rows:Row[]};
export function PreviewOwnPosts({admin,currentKey,back,initialStatus,revision=0}:{admin:boolean;currentKey:string;back:string;initialStatus?:string|null;revision?:number}){
  const [status,setStatus]=useState(statuses.some(([value])=>value===initialStatus)?initialStatus!:"all");
  const [result,setResult]=useState<{key:string;data?:Payload;error?:string}|null>(null);
  const key=status+":"+revision+":"+admin;
  useEffect(()=>{
    const controller=new AbortController();
    void adminFetch(API_URL+(admin?"/admin/preview-posts/":"/staff/preview-posts/")+"?"+new URLSearchParams({status}),{cache:"no-store",signal:controller.signal}).then(async response=>{
      if(!response.ok)throw new Error("Unable to load your posts.");
      const data:Payload=await response.json();
      if(!controller.signal.aborted)setResult({key,data});
    }).catch(error=>{if(!controller.signal.aborted)setResult({key,error:error instanceof Error?error.message:"Unable to load posts."});});
    return ()=>controller.abort();
  },[admin,status,key]);
  const current=result?.key===key?result:null;
  return <section className="panelin post-sidebar-category preview-own-posts">
    <div className="post-sidebar-category-heading preview-own-heading"><strong>My Posts</strong><Select size="sm" value={status} onChange={event=>setStatus(event.target.value)} options={statuses.map(([value,label])=>({value,label}))} aria-label="Filter my posts"/></div>
    <div className="preview-own-meta"><span>Last Changed</span><Link className="post-sidebar-category-count" href={sidebarDashboard(!admin,status)}>{current?.data?current.data.total+" Posts":"—"}</Link></div>
    <div className="post-sidebar-category-list">
      {current?.data?.rows.map(row=>{
        const path=admin?"/admin/preview/"+row.row_category+"/"+encodeURIComponent(row.row_slug):"/staff/preview/"+row.row_kind+"/"+row.row_id;
        const active=currentKey===row.row_kind+":"+row.row_id;
        return <Link key={row.row_kind+":"+row.row_id} className={"preview-own-row"+(active?" current":"")} aria-current={active?"page":undefined} href={previewHref(path,back,status)}>
          <strong>{row.row_title||row.row_slug}</strong><PreviewStatusBadges status={row.row_status} version={row.content_version} workingVersion={row.working_version} unpublished={row.row_status==="published"&&!!row.working_version&&row.working_version!==row.content_version}/><small>{staffDate(row.row_changed)}</small>
        </Link>;
      })}
      {current?.error?<p role="alert">{current.error}</p>:!current?<p role="status">Loading your posts…</p>:!current.data?.rows.length?<p>No posts found.</p>:null}
    </div>
    {current?.data&&current.data.total>0&&<div className="preview-own-meta">Showing {current.data.rows.length} of {current.data.total} posts</div>}
  </section>;
}
