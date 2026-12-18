"use client";
import { useEffect, useState } from "react";
import { ChevronDownIcon, Select, Input } from "shivanya-ui";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import { API_URL } from "../portal/category/CategoryGrid";
import { day, fmt } from "./achievement-types";

type Rule={scope:string;key:string;title:string;category:string;enabled:boolean;first:number};
type Audit={scope:string;metric:string;actor:string;before:{enabled:boolean;first:number};after:{enabled:boolean;first:number};reason:string;created_at:string};
type Correction={record:{id:number;metric:string;threshold:number;evidence:string};scope:string;valid:boolean;corrections:{action:string;reason:string;actor:string;created_at:string}[]};
async function request<T>(path:string,signal:AbortSignal,data?:unknown):Promise<T>{
 const response=await authenticatedFetch(API_URL+"/achievements/"+path,{signal,cache:"no-store",...(data===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)})});
 if(!response.ok)throw new Error("Request failed ("+response.status+").");
 return response.json() as Promise<T>;
}
export function AchievementAdminSettings({onChange}:{onChange:()=>void}){
 const [open,setOpen]=useState(false),[revision,setRevision]=useState(0);
 const [data,setData]=useState<{rules:Rule[];audit:Audit[]}|null>(null);
 const [choice,setChoice]=useState(""),[enabled,setEnabled]=useState(true),[first,setFirst]=useState("1"),[reason,setReason]=useState("");
 const [recordId,setRecordId]=useState(""),[record,setRecord]=useState<Correction|null>(null),[correctionReason,setCorrectionReason]=useState("");
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{
  if(!open)return;
  const controller=new AbortController();
  request<{rules:Rule[];audit:Audit[]}>("settings/",controller.signal).then(value=>{if(!controller.signal.aborted)setData(value);}).catch(err=>{if(!controller.signal.aborted)setError(String(err));});
  return()=>controller.abort();
 },[open,revision]);
 const rule=data?.rules.find(item=>item.scope+":"+item.key===choice);
 async function save(){
  if(!rule||busy)return;setBusy(true);setError("");
  try{await request("settings/",AbortSignal.timeout(20000),{scope:rule.scope,metric:rule.key,enabled,first:Number(first),reason});setReason("");setRevision(n=>n+1);onChange();}
  catch(err){setError(String(err));}finally{setBusy(false);}
 }
 async function lookup(){
  if(busy)return;setBusy(true);setError("");setRecord(null);
  try{setRecord(await request<Correction>("corrections/?record="+encodeURIComponent(recordId),AbortSignal.timeout(20000)));}
  catch(err){setError(String(err));}finally{setBusy(false);}
 }
 async function correct(){
  if(!record||busy)return;setBusy(true);setError("");
  try{await request("corrections/",AbortSignal.timeout(20000),{record:record.record.id,action:record.valid?"invalidate":"restore",reason:correctionReason});setRecord(await request<Correction>("corrections/?record="+record.record.id,AbortSignal.timeout(20000)));setCorrectionReason("");onChange();}
  catch(err){setError(String(err));}finally{setBusy(false);}
 }
 return <section className="admin-post-panel"><div className="admin-panel-heading"><h2>Administrator settings and corrections</h2><button type="button" className="admin-secondary-button achievement-settings-toggle" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><span>{open?"Close settings":"Manage achievements"}</span><ChevronDownIcon size={16}/></button></div>{open&&<div className="achievement-settings-body">
 <p className="achievement-settings-note">Rule changes affect future reconciliation; existing achievements remain in history. Starting threshold is a minimum on the fixed automatic 1 / 2.5 / 5 progression.</p>
 {error&&<p role="alert">{error}</p>}
 <div className="achievement-settings-grid"><section className="achievement-settings-card"><h3>Milestone rules</h3><p className="achievement-settings-note">Select a metric to configure future milestones.</p><div className="achievement-admin-fields achievement-rule-fields"><div className="achievement-rule-select"><Select label="Metric" fullWidth value={choice} options={[{value:"",label:"Select rule"},...(data?.rules??[]).map(item=>({value:item.scope+":"+item.key,label:item.scope+" · "+item.title}))]} onChange={event=>{const item=data?.rules.find(row=>row.scope+":"+row.key===event.target.value);setChoice(event.target.value);if(item){setEnabled(item.enabled);setFirst(String(item.first));}}}/></div>
 {rule&&<><label><input type="checkbox" checked={enabled} onChange={event=>setEnabled(event.target.checked)}/> Enable new milestones</label><label>Minimum threshold<input type="number" min="1" max="1000000000000" step="1" value={first} onChange={event=>setFirst(event.target.value)}/></label><label>Reason<input maxLength={500} value={reason} onChange={event=>setReason(event.target.value)}/></label><button className="admin-primary-button" type="button" disabled={busy||reason.trim().length<5||!Number.isInteger(Number(first))||Number(first)<1||Number(first)>1e12} onClick={()=>void save()}>Save rule</button></>}
 </div></section><section className="achievement-settings-card"><h3>Correction by record ID</h3><p className="achievement-settings-note">Find an existing achievement to review or correct its record.</p><div className="achievement-admin-fields achievement-record-fields"><Input fullWidth label="Record ID" placeholder="Enter record ID" value={recordId} onChange={event=>{setRecordId(event.target.value);setRecord(null);}}/><button type="button" className="admin-secondary-button" disabled={busy||!/^\d+$/.test(recordId)} onClick={()=>void lookup()}>Find record</button></div>
 {record&&<div className="achievement-record-result"><p>#{record.record.id} · {record.scope} · {fmt(record.record.threshold)} {record.record.metric} · {record.valid?"Valid":"Invalidated"}</p><p>{record.record.evidence}</p><div className="achievement-admin-fields"><label>Correction reason<input maxLength={500} value={correctionReason} onChange={event=>setCorrectionReason(event.target.value)}/></label><button type="button" className="admin-secondary-button" disabled={busy||correctionReason.trim().length<5} onClick={()=>void correct()}>{record.valid?"Invalidate achievement":"Restore achievement"}</button></div>{record.corrections.map((item,i)=><p key={i}>{day(item.created_at)} · {item.action} · {item.reason} · Admin {item.actor}</p>)}</div>}
 </section></div><section className="achievement-settings-audit"><h3>Recent rule audit</h3>{data?.audit.length===0&&<p className="achievement-settings-note">No rule changes recorded.</p>}{data?.audit.map((item,i)=><p key={i}>{day(item.created_at)} · {item.scope}/{item.metric} · {item.before.enabled?"Enabled":"Disabled"} / {fmt(item.before.first)} → {item.after.enabled?"Enabled":"Disabled"} / {fmt(item.after.first)} · {item.reason} · Admin {item.actor}</p>)}
 </section></div>}</section>;
}
