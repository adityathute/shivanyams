"use client";
import { ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";
import {useEffect,useState} from "react";
import Link from "next/link";
import AdminContactMessagesPage from "../../../admin/contact-messages/AdminContactMessagesPage";
import AdminCommentsPage from "../../../admin/comments/AdminCommentsPage";
import AdminQuestionsPage from "../../../admin/questions/AdminQuestionsPage";
import AdminReportsPage from "../../../admin/reports/AdminReportsPage";
import AdminTagsPage from "../../../admin/tags/AdminTagsPage";
import { ArrowLeftIcon, EditIcon } from "shivanya-ui";
import {useParams} from "next/navigation";
import {authenticatedFetch} from "../../../../lib/authenticated-fetch";
import {getPortalApiUrl} from "../../../../components/portal/category/CategoryGrid";
import {AdminLoadingSkeleton} from "../../../../components/admin/AdminLoadingSkeleton";
import "../../../../styles/legacy/app/admin/admin.css";
type Data={rows:{id:string|number;title:string;status:string;detail?:string}[];total:number;page_size:number;read_only:boolean};
export default function Page(){
 const params=useParams<{feature:string}>();
 return params.feature==="tags" ? <AdminTagsPage staff /> : params.feature==="contact-messages" ? <AdminContactMessagesPage staff /> : params.feature==="comments" ? <AdminCommentsPage staff /> : params.feature==="questions" ? <AdminQuestionsPage staff /> : params.feature==="reports" ? <AdminReportsPage staff /> : <FeatureQueue key={params.feature}/>;
}
function FeatureQueue(){
 const params=useParams<{feature:string}>();
 const feature=params.feature;
 const [page,setPage]=useState(1);
 const [pageSize,setPageSize]=useState(15);
 const [revision,setRevision]=useState(0);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const [selected,setSelected]=useState<Data["rows"][number]|null>(null);
 const [value,setValue]=useState("");
 async function save(){if(busy||!selected||!value.trim())return;setBusy(true);setNotice("");try{const response=await authenticatedFetch(getPortalApiUrl("staff/features/"+encodeURIComponent(feature)+"/"),{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:selected.id,value})});if(!response.ok)throw new Error("Action failed ("+response.status+").");setSelected(null);setRevision(v=>v+1);setNotice("Saved.");}catch(error){setNotice(error instanceof Error?error.message:"Action failed.");}finally{setBusy(false);}}
 const [result,setResult]=useState<{key:string;data?:Data;error?:string}|null>(null);
 const key=feature+":"+page+":"+pageSize+":"+revision;
 useEffect(()=>{const controller=new AbortController();void(async()=>{try{const response=await authenticatedFetch(getPortalApiUrl("staff/features/"+encodeURIComponent(feature)+"/?page="+page+"&page_size="+pageSize),{signal:controller.signal,cache:"no-store"});if(!response.ok)throw new Error("Access unavailable ("+response.status+").");const data:Data=await response.json();if(!controller.signal.aborted)setResult({key,data});}catch(error){if(!controller.signal.aborted)setResult({key,error:error instanceof Error?error.message:"Unable to load."});}})();return()=>controller.abort();},[feature,page,pageSize,key]);
 const current=result?.key===key?result:null;
 const data=current?.data;
 return <main className="admin-page"><div className="admin-shell"><header className="admin-topbar"><div><span className="admin-eyebrow">SHIVANYAMS</span><h1 style={{textTransform:"capitalize"}}>{feature === "contact-messages" ? "Contact" : feature.replaceAll("-"," ")}</h1><p>Delegated actions are limited to explicitly assigned permissions and categories.</p></div><div className="admin-top-actions"><Link className="admin-secondary-button management-back-button" href="/staff"><ArrowLeftIcon size={16}/><span className="management-back-full">Manage Site</span><span className="management-back-short">Back</span></Link><button className="admin-secondary-button" disabled={!current||busy} onClick={()=>setRevision(v=>v+1)}><RefreshGlyph size={16} spinning={!current}/><span>Refresh</span></button></div></header><section className="admin-post-panel">{notice&&<p role="status">{notice}</p>}{selected&&<div className="admin-post-panel" style={{padding:16}}><h2>{selected.title}</h2>{feature==="comments"||feature==="reports"?<select aria-label="Status" value={value} onChange={event=>setValue(event.target.value)}>{(feature==="comments"?["pending","approved","rejected","hidden"]:["reviewed","dismissed"]).map(status=><option key={status}>{status}</option>)}</select>:<textarea aria-label={feature==="tags"?"Comma-separated tags":"Reply or answer"} rows={4} value={value} maxLength={2000} onChange={event=>setValue(event.target.value)}/>}<div className="admin-top-actions"><button className="admin-secondary-button" disabled={busy} onClick={()=>setSelected(null)}>Cancel</button><button className="admin-primary-button" disabled={busy||!value.trim()} onClick={()=>void save()}>{busy?"Saving…":"Save"}</button></div></div>}{!current?<AdminLoadingSkeleton/>:current.error?<p className="admin-error" role="alert">{current.error}</p>:data&&<><div className="admin-table-wrap" role="region" aria-label="Feature records" tabIndex={0}><table className="admin-post-table"><thead><tr><th>Item</th><th>Details</th><th>Status</th>{!data.read_only&&<th>Actions</th>}</tr></thead><tbody>{data.rows.map(row=><tr key={row.id}><td>{row.title}</td><td style={{whiteSpace:"normal",overflowWrap:"anywhere"}}>{row.detail||"—"}</td><td>{row.status}</td>{!data.read_only&&<td><button type="button" className="admin-secondary-button" disabled={busy} onClick={()=>{setSelected(row);setValue(feature==="tags"?row.detail||"":feature==="comments"?"approved":feature==="reports"?"reviewed":"");}}><EditIcon size={16}/><span>Manage</span></button></td>}</tr>)}</tbody></table></div>{!data.rows.length&&<div className="admin-empty">No records.</div>}<div className="admin-table-footer"><span>{data.total?(page-1)*data.page_size+1:0}–{Math.min(page*data.page_size,data.total)} of {data.total} results</span><div className="admin-pagination"><ManagementPageSize value={pageSize} options={[10,15,25,30,50,100]} onChange={size=>{setPageSize(size);setPage(1);}}/><ManagementPaginationNav page={page} pages={Math.max(1,Math.ceil(data.total/data.page_size))} onPage={setPage}/></div></div></>}</section></div></main>;
}
