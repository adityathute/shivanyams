"use client";

import { useEffect, useId, useState } from "react";
import { ClipboardIcon, SearchIcon, ShieldCheckIcon } from "shivanya-ui";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { API_URL } from "@/components/portal/category/CategoryGrid";
import { adminFetch } from "../admin-utils";

export type StaffAccount={auth_user_id:string;display_name:string;email:string;registered:boolean};
type Directory={available:boolean;reason?:string;page:number;count?:number;has_next:boolean;rows:StaffAccount[]};
export function accountDisplayName(name:string){
  const value=name.trim();
  return value?(value===value.toLocaleLowerCase()?value.replace(/(^|\s)\p{L}/gu,letter=>letter.toLocaleUpperCase()):value):"Unknown Account";
}

export function StaffAccountPicker({target,enabled,selected,onSelect}:{target?:string;enabled:boolean;selected:StaffAccount|null;onSelect:(account:StaffAccount|null)=>void}){
  const group=useId();
  const [input,setInput]=useState("");
  const [query,setQuery]=useState("");
  const [page,setPage]=useState(1);
  const [attempt,setAttempt]=useState(0);
  const body=enabled?(target?JSON.stringify({identity:target}):query?JSON.stringify({q:query,page}):null):null;
  const key=body===null?null:body+"#"+attempt;
  const [result,setResult]=useState<{key:string;data?:Directory;error?:string}|null>(null);
  useEffect(()=>{
    if(!body||!key)return;
    const controller=new AbortController();
    adminFetch(API_URL+"/admin/staff/accounts/",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body,signal:controller.signal})
      .then(async response=>{const data=await response.json();if(!response.ok)throw new Error("Account lookup failed. Please try again.");if(!controller.signal.aborted)setResult({key,data});})
      .catch(()=>{if(!controller.signal.aborted)setResult({key,error:"Account lookup unavailable. Please try again."});});
    return ()=>controller.abort();
  },[body,key]);
  if(!enabled)return null;
  const current=result?.key===key?result:null;
  const data=current?.data;
  const loading=key!==null&&!current;
  const error=current?.error||(data&&!data.available?(data.reason||"Auth account lookup unavailable."):"");
  const rows=data?.available?data.rows:[];
  function edit(value:string){setInput(value);setQuery("");setPage(1);onSelect(null);}
  function submit(){const value=input.trim();if(value.length<2)return;onSelect(null);setPage(1);setQuery(value);setAttempt(n=>n+1);}
  return <section className="staff-account-picker staff-account-lookup">
    <div className="staff-account-picker-heading"><h3>{target?<ShieldCheckIcon size={17}/>:<ClipboardIcon size={17}/>} {target?"Verify existing account":"Choose an existing Auth account"}</h3><p>Active, email-verified non-admin accounts only.</p></div>
    {!target&&<ManagementSearch aria-label="Search name or email" placeholder="Search name or email..." value={input} onValueChange={edit} onSearch={submit} searchDisabled={input.trim().length<2} maxLength={200}/>}
    {!key&&<div className="staff-account-empty"><SearchIcon size={24}/><strong>Find your new staff member</strong><span>Enter a name or email address to search.</span></div>}
    {loading&&<div className="staff-manage-loading" role="status" aria-label="Loading eligible accounts" aria-busy="true"><div className="staff-account-option"><span className="staff-manage-bone staff-account-radio-bone"/><span className="staff-manage-bone-stack"><span className="staff-manage-bone staff-account-name-bone"/><span className="staff-manage-bone staff-account-email-bone"/></span></div></div>}
    {error&&<div className="admin-error" role="alert">{error}<button type="button" className="admin-secondary-button staff-account-retry" onClick={()=>{onSelect(null);setAttempt(n=>n+1);}}>Retry</button></div>}
    {data?.available&&<>
      {!target&&<p className="staff-account-result-count" role="status">{data.count??rows.length} eligible accounts found</p>}
      {rows.length===0&&<p role="status">{target?"This account is no longer eligible or could not be found.":"No matching eligible accounts."}</p>}
      {rows.map(row=><label className="staff-account-option" key={row.auth_user_id}><input type="radio" name={group} checked={selected?.auth_user_id===row.auth_user_id} onChange={()=>onSelect(row)}/><span><strong>{accountDisplayName(row.display_name)}</strong><small>{row.email}</small></span></label>)}
      {!target&&(data.has_next||page>1)&&<div className="staff-directory-pagination"><ManagementPaginationNav page={page} pages={Math.max(1,Math.ceil((data.count??0)/15))} onPage={next=>{onSelect(null);setPage(next);}}/></div>}
    </>}
  </section>;
}
