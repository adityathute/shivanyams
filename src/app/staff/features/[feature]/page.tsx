"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useParams} from "next/navigation";
import {authenticatedFetch} from "../../../../lib/authenticated-fetch";
import {getPortalApiUrl} from "../../../../components/portal/category/CategoryGrid";
import {AdminLoadingSkeleton} from "../../../../components/admin/AdminLoadingSkeleton";
import "../../../../styles/legacy/app/admin/admin.css";
type Data={rows:{id:string|number;title:string;status:string;detail?:string}[];total:number;page_size:number};
export default function Page(){
 const params=useParams<{feature:string}>();
 const feature=params.feature;
 const [page,setPage]=useState(1);
 const [revision,setRevision]=useState(0);
 const [result,setResult]=useState<{key:string;data?:Data;error?:string}|null>(null);
 const key=feature+":"+page+":"+revision;
 useEffect(()=>{const controller=new AbortController();void(async()=>{try{const response=await authenticatedFetch(getPortalApiUrl("staff/features/"+encodeURIComponent(feature)+"/?page="+page),{signal:controller.signal,cache:"no-store"});if(!response.ok)throw new Error("Access unavailable ("+response.status+").");const data:Data=await response.json();if(!controller.signal.aborted)setResult({key,data});}catch(error){if(!controller.signal.aborted)setResult({key,error:error instanceof Error?error.message:"Unable to load."});}})();return()=>controller.abort();},[feature,page,key]);
 const current=result?.key===key?result:null;
 const data=current?.data;
 return <main className="admin-page"><div className="admin-shell"><header className="admin-topbar"><div><span className="admin-eyebrow">SHIVANYAMS</span><h1 style={{textTransform:"capitalize"}}>{feature.replaceAll("-"," ")}</h1><p>Read-only delegated overview. Management actions remain administrator-only.</p></div><div className="admin-top-actions"><Link className="admin-secondary-button" href="/staff">Manage Site</Link><button className="admin-secondary-button" onClick={()=>setRevision(v=>v+1)}>Refresh</button></div></header><section className="admin-post-panel">{!current?<AdminLoadingSkeleton/>:current.error?<p className="admin-error" role="alert">{current.error}</p>:data&&<><div className="admin-table-wrap" role="region" aria-label="Feature records" tabIndex={0}><table className="admin-post-table"><thead><tr><th>Item</th><th>Details</th><th>Status</th></tr></thead><tbody>{data.rows.map(row=><tr key={row.id}><td>{row.title}</td><td style={{whiteSpace:"normal",overflowWrap:"anywhere"}}>{row.detail||"—"}</td><td>{row.status}</td></tr>)}</tbody></table></div>{!data.rows.length&&<div className="admin-empty">No records.</div>}<div className="admin-table-footer"><span>{data.total} records</span><div className="admin-pagination"><button disabled={page<=1} onClick={()=>setPage(v=>v-1)}>Previous</button><span>Page {page}</span><button disabled={page*data.page_size>=data.total} onClick={()=>setPage(v=>v+1)}>Next</button></div></div></>}</section></div></main>;
}
