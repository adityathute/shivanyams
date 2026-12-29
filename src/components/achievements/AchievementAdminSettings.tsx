"use client";
import { useEffect, useState } from "react";
import { ChevronDownIcon, Select, Input, Table, SettingsIcon, HistoryIcon, ClipboardIcon, CheckIcon } from "shivanya-ui";
import { ManagementAutoTable } from "@/components/admin/ManagementAutoTable";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import "@/components/admin/ManagementSegmentedTabs.css";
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
 const [tab,setTab]=useState<"rules"|"corrections"|"audit">("rules");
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
  if(!rule||busy||reason.trim().length<5||!Number.isInteger(Number(first))||Number(first)<1||Number(first)>1e12)return;setBusy(true);setError("");
  try{await request("settings/",AbortSignal.timeout(20000),{scope:rule.scope,metric:rule.key,enabled,first:Number(first),reason});setReason("");setRevision(n=>n+1);onChange();}
  catch(err){setError(String(err));}finally{setBusy(false);}
 }
 async function lookup(){
  if(busy||!/^\d+$/.test(recordId))return;setBusy(true);setError("");setRecord(null);
  try{setRecord(await request<Correction>("corrections/?record="+encodeURIComponent(recordId),AbortSignal.timeout(20000)));}
  catch(err){setError(String(err));}finally{setBusy(false);}
 }
 async function correct(){
  if(!record||busy||correctionReason.trim().length<5)return;setBusy(true);setError("");
  try{await request("corrections/",AbortSignal.timeout(20000),{record:record.record.id,action:record.valid?"invalidate":"restore",reason:correctionReason});setRecord(await request<Correction>("corrections/?record="+record.record.id,AbortSignal.timeout(20000)));setCorrectionReason("");onChange();}
  catch(err){setError(String(err));}finally{setBusy(false);}
 }
 function resetRule(){if(rule){setEnabled(rule.enabled);setFirst(String(rule.first));}setReason("");}
 const tabs=[{id:"rules",label:"Milestone Rules",short:"Rules",Icon:SettingsIcon},{id:"corrections",label:"Corrections",short:"Corrections",Icon:ClipboardIcon},{id:"audit",label:"Audit Log",short:"Audit Log",Icon:HistoryIcon}] as const;
 return <section className="admin-post-panel achievement-settings-panel"><div className="admin-panel-heading"><div><h2 className="achievement-section-title"><SettingsIcon size={17}/> Administrator settings and corrections</h2><p>Manage achievement rules and corrections</p></div><button type="button" className="admin-secondary-button achievement-settings-toggle" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><span>{open?"Close settings":"Manage achievements"}</span><ChevronDownIcon size={16}/></button></div>{open&&<div className="achievement-settings-body achievement-settings-compact">
 <nav className="management-segmented-tabs achievement-settings-tabs" aria-label="Achievement settings sections">{tabs.map(({id,label,short,Icon})=><button key={id} type="button" aria-pressed={tab===id} onClick={()=>setTab(id)}><Icon size={15}/><span className="segment-label-full">{label}</span><span className="segment-label-short">{short}</span></button>)}</nav>
 {error&&<p className="admin-error" role="alert">{error}</p>}
 {tab==="rules"&&<section className="achievement-settings-card"><h3>Milestone rules</h3><p className="achievement-settings-note">Rule changes affect future reconciliation; existing achievements remain in history. Starting threshold is a minimum on the fixed automatic 1 / 2.5 / 5 progression.</p>
 {!data&&!error?<div className="achievement-settings-loading" role="status" aria-label="Loading milestone rules"><span className="admin-post-placeholder"/><span className="admin-post-placeholder"/></div>:<div className="achievement-admin-fields achievement-rule-fields"><div className="achievement-rule-select"><Select label="Metric" fullWidth disabled={busy} value={choice} options={[{value:"",label:"Select rule"},...(data?.rules??[]).map(item=>({value:item.scope+":"+item.key,label:item.scope+" · "+item.title}))]} onChange={event=>{const item=data?.rules.find(row=>row.scope+":"+row.key===event.target.value);setChoice(event.target.value);setReason("");if(item){setEnabled(item.enabled);setFirst(String(item.first));}}}/></div>
 {rule&&<><div className="achievement-rule-options"><Input fullWidth type="number" label="Minimum threshold" min="1" max="1000000000000" step="1" disabled={busy} value={first} onChange={event=>setFirst(event.target.value)}/><div className="achievement-rule-status"><span>Milestone status</span><label><input type="checkbox" disabled={busy} checked={enabled} onChange={event=>setEnabled(event.target.checked)}/> Enable new milestones</label></div></div><Input fullWidth label="Reason for change" maxLength={500} disabled={busy} value={reason} onChange={event=>setReason(event.target.value)}/><div className="achievement-settings-actions"><button type="button" className="admin-secondary-button" disabled={busy} onClick={resetRule}>Cancel</button><button className="admin-primary-button" type="button" disabled={busy||reason.trim().length<5||!Number.isInteger(Number(first))||Number(first)<1||Number(first)>1e12} onClick={()=>void save()}><CheckIcon size={15}/> Save rule</button></div></>}
 </div>}</section>}
 {tab==="corrections"&&<section className="achievement-settings-card"><h3>Find achievement record</h3><p className="achievement-settings-note">Review, invalidate or restore a verified achievement.</p><ManagementSearch label="Record ID" placeholder="Enter record ID..." inputMode="numeric" value={recordId} disabled={busy} onValueChange={value=>{setRecordId(value);setRecord(null);setCorrectionReason("");}} onSearch={()=>void lookup()} searchDisabled={!/^\d+$/.test(recordId)}/>
 {!record&&!busy&&<div className="achievement-settings-empty"><ClipboardIcon size={25}/><strong>Find an existing achievement</strong><p>Record details and correction history will appear here.</p></div>}{busy&&!record&&<div className="achievement-settings-loading" role="status" aria-label="Loading achievement record"><span className="admin-post-placeholder"/><span className="admin-post-placeholder"/></div>}
 {record&&<div className="achievement-record-result"><p>#{record.record.id} · {record.scope} · {fmt(record.record.threshold)} {record.record.metric} · <strong data-tone={record.valid?"green":"red"}>{record.valid?"Valid":"Invalidated"}</strong></p><p>{record.record.evidence}</p><div className="achievement-admin-fields"><Input fullWidth label="Correction reason" maxLength={500} disabled={busy} value={correctionReason} onChange={event=>setCorrectionReason(event.target.value)}/><button type="button" className="admin-secondary-button" disabled={busy||correctionReason.trim().length<5} onClick={()=>void correct()}>{record.valid?"Invalidate achievement":"Restore achievement"}</button></div>{record.corrections.map((item,i)=><p key={i}>{day(item.created_at)} · {item.action} · {item.reason} · Admin {item.actor}</p>)}</div>}
 </section>}
 {tab==="audit"&&<section className="achievement-settings-card"><div className="achievement-audit-heading"><h3>Recent rule audit</h3>{data&&<small>{fmt(data.audit.length)} records</small>}</div>{!data&&!error&&<div className="achievement-settings-loading" role="status" aria-label="Loading audit log"><span className="admin-post-placeholder"/><span className="admin-post-placeholder"/></div>}{data?.audit.length===0&&<div className="achievement-settings-empty"><HistoryIcon size={25}/><strong>No rule changes recorded</strong><p>Future rule changes will appear here.</p></div>}{!!data?.audit.length&&<ManagementAutoTable label="Achievement rule audit"><Table.Head><Table.Row>{["Date","Metric","Before","After","Reason","Administrator"].map(title=><Table.HeaderCell key={title}>{title}</Table.HeaderCell>)}</Table.Row></Table.Head><Table.Body>{data.audit.map((item,i)=><Table.Row key={i}><Table.Cell>{day(item.created_at)}</Table.Cell><Table.Cell><span className="achievement-table-text">{item.scope} / {item.metric}</span></Table.Cell><Table.Cell>{item.before.enabled?"Enabled":"Disabled"}<small>{fmt(item.before.first)}</small></Table.Cell><Table.Cell><span data-tone={item.after.enabled?"green":"red"}>{item.after.enabled?"Enabled":"Disabled"}</span><small>{fmt(item.after.first)}</small></Table.Cell><Table.Cell><span className="achievement-table-text">{item.reason}</span></Table.Cell><Table.Cell><span className="achievement-table-text">{item.actor}</span></Table.Cell></Table.Row>)}</Table.Body></ManagementAutoTable>}</section>}
 </div>}</section>;
}
