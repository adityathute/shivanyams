"use client";
import { ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";
import {useEffect,useState} from "react";
import Link from "next/link";
import {ArrowLeftIcon,Select} from "shivanya-ui";
import {authenticatedFetch} from "../../lib/authenticated-fetch";
import {getPortalApiUrl} from "../portal/category/CategoryGrid";
import {StaffListSkeleton,StaffLoadingFooter} from "./AdminLoadingSkeleton";
import {PostSeoAuditModal,type SeoAuditTarget} from "./PostSeoAuditModal";
import "../../styles/legacy/app/admin/admin.css";

type Row={id:number;title_en:string;slug:string;category__slug:string;updated_at:string};
type Data={rows:Row[];total:number;page:number;page_size:number;categories:string[]};
export default function StaffContentWorkspace({seo=false}:{seo?:boolean}){
 const [search,setSearch]=useState("");
 const [query,setQuery]=useState("");
 const [category,setCategory]=useState("");
 const [page,setPage]=useState(1);
 const [pageSize,setPageSize]=useState(15);
 const [revision,setRevision]=useState(0);
 const [result,setResult]=useState<{key:string;data:Data|null;error:string}|null>(null);
 const [target,setTarget]=useState<SeoAuditTarget|null>(null);
 const params=new URLSearchParams({page:String(page),page_size:String(pageSize),q:query,category}).toString();
 const key=params+":"+revision;
 useEffect(()=>{const controller=new AbortController();void(async()=>{try{const response=await authenticatedFetch(getPortalApiUrl("staff/content-hub/?"+params),{signal:controller.signal,cache:"no-store"});if(!response.ok)throw new Error("Content access unavailable ("+response.status+").");const data:Data=await response.json();if(!controller.signal.aborted)setResult({key,data,error:""});}catch(error){if(!controller.signal.aborted)setResult({key,data:null,error:error instanceof Error?error.message:"Unable to load posts."});}})();return()=>controller.abort();},[key,params]);
 const current=result?.key===key?result:null;
 const data=current?.data;
 return <main className="admin-page"><div className="admin-shell"><header className="admin-topbar"><div><span className="admin-eyebrow">SHIVANYAMS</span><h1>{seo?"SEO":"Content Hub"}</h1><p>Published content in your assigned categories.</p></div><div className="admin-top-actions"><Link href="/staff" className="admin-secondary-button management-back-button"><ArrowLeftIcon size={16}/><span className="management-back-full">Manage Site</span><span className="management-back-short">Back</span></Link>{seo&&<Link href="/staff/seo/content-audit" className="admin-secondary-button">Content Audit</Link>}{seo&&<Link href="/staff/seo/corrections" className="admin-secondary-button">My SEO Corrections</Link>}<button type="button" className="admin-secondary-button" aria-label="Refresh posts" disabled={!current} onClick={()=>setRevision(v=>v+1)}><RefreshGlyph size={16} spinning={!current}/></button></div></header><section className="admin-post-panel"><div className="admin-panel-heading"><h2>Published posts</h2></div><form className="admin-filters" onSubmit={event=>{event.preventDefault();setQuery(search);setPage(1);}}><ManagementSearch type="search" placeholder="Search posts..." aria-label="Search posts" value={search} onValueChange={value=>setSearch(value)} maxLength={200}/><button className="admin-secondary-button" type="submit">Search</button><Select size="sm" aria-label="Category" value={category} onChange={event=>{setCategory(event.target.value);setPage(1);}} options={[{value:"",label:"All categories"},...(data?.categories??result?.data?.categories??[]).map(value=>({value,label:value}))]}/></form>{!current?<><StaffListSkeleton headings={["Post","Category","Updated","Actions"]} actions={seo?2:1}/><StaffLoadingFooter/></>:current.error?<p role="alert" className="admin-error">{current.error}</p>:data&&<><div className="admin-table-wrap" role="region" aria-label="Published posts" tabIndex={0}><table className="admin-post-table" style={{minWidth:600}}><thead><tr><th>Post</th><th>Category</th><th>Updated</th><th>Actions</th></tr></thead><tbody>{data.rows.map(row=><tr key={row.id}><td><strong>{row.title_en}</strong><small>Post ID #{row.id} · /{row.slug}</small></td><td>{row.category__slug}</td><td>{new Date(row.updated_at).toLocaleDateString("en-IN")}</td><td><div className="admin-row-actions"><Link href={"/staff/preview/post/"+row.id}>Preview</Link>{seo&&<button type="button" onClick={()=>setTarget({kind:"post",id:row.id,title:row.title_en})}>SEO Audit</button>}</div></td></tr>)}</tbody></table></div>{!data.rows.length&&<div className="admin-empty">No published posts found.</div>}<div className="admin-table-footer"><span>{data.total? (page-1)*data.page_size+1:0}–{Math.min(page*data.page_size,data.total)} of {data.total} results</span><div className="admin-pagination"><ManagementPageSize value={pageSize} options={[10,15,25,30,50,100]} onChange={size=>{setPageSize(size);setPage(1);}}/><ManagementPaginationNav page={page} pages={Math.max(1,Math.ceil(data.total/data.page_size))} onPage={setPage}/></div></div></>}</section></div>{target&&<PostSeoAuditModal target={target} onClose={()=>{setTarget(null);setRevision(v=>v+1);}}/>}</main>;
}
