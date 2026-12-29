"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { authenticatedFetch } from "@/lib/authenticated-fetch";
import { getPortalApiUrl } from "@/components/portal/category/CategoryGrid";
import "./live-terminal.css";

type Row={id:string;time:string;page:string;path:string|null;traffic:string;agent:string;verification:string;ip:string|null;referrer:string|null;user_views:number|null;total_views:number|null};
type Snapshot={revision:string;checked_at:string;rate:number;unchanged:boolean;rows?:Row[]};
const format=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
const number=new Intl.NumberFormat("en-IN");
const count=(n:number|null)=>n===null?"?":number.format(n);
const trafficLabels:Record<string,string>={public:"Public",registered:"Registered",admin:"Admin",staff:"Staff",search_bot:"Search bot",ai_bot:"AI bot",other_bot:"Other bot",unknown:"Unknown"};
function time(value:string){return format.format(new Date(value));}
function Traffic({row}:{row:Row}){return <span data-traffic={row.traffic} title={[trafficLabels[row.traffic]??"Unknown",row.agent,row.verification].filter(Boolean).join(" · ")}>{row.agent||trafficLabels[row.traffic]||"Unknown"}</span>;}

export function LiveTerminalLoading(){return <main className="live-terminal"><header><strong>&gt;_ SHIVANYAMS :: LIVE</strong><span>CONNECTING</span></header><p className="live-terminal-wait" role="status">Authenticating stream<span className="live-terminal-cursor">▌</span></p></main>;}
function Stream({account}:{account:string}){
 const router=useRouter(), viewport=useRef<HTMLDivElement>(null), tableHead=useRef<HTMLTableSectionElement>(null);
 const [rows,setRows]=useState<Row[]>([]),[capacity,setCapacity]=useState(15),[state,setState]=useState("CONNECTING"),[rate,setRate]=useState(0),[fresh,setFresh]=useState<Set<string>>(new Set());
 useEffect(()=>{
  const el=viewport.current,head=tableHead.current;if(!el||!head)return;
  const measure=()=>{const line=parseFloat(getComputedStyle(el).getPropertyValue("--terminal-row-height"))||32;setCapacity(Math.max(1,Math.min(100,Math.floor((el.clientHeight-head.offsetHeight-2)/line))));};
  const observer=new ResizeObserver(measure);observer.observe(el);observer.observe(head);measure();
  return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  const controller=new AbortController();let timer:number|undefined, running=false, revision="", ids=new Set<string>(), failures=0;
  const poll=async()=>{
   if(running||controller.signal.aborted||document.hidden)return;
   running=true;
   try{
    const url=getPortalApiUrl("admin/live-terminal/")+(revision?"?since="+encodeURIComponent(revision):"");
    const response=await authenticatedFetch(url,{signal:controller.signal,cache:"no-store"});
    if(controller.signal.aborted)return;
    if(response.status===401||response.status===403){setRows([]);setState("ACCESS DENIED");controller.abort();router.replace("/");return;}
    if(!response.ok)throw Error("stream");
    const data=await response.json() as Snapshot;
    if(controller.signal.aborted)return;
    if(typeof data.revision!=="string"||!Number.isFinite(data.rate)||(!data.unchanged&&!Array.isArray(data.rows)))throw Error("invalid stream");
    if(!data.unchanged&&data.rows){
      const incoming=data.rows.filter(row=>!ids.has(row.id));
      setFresh(new Set(revision?incoming.map(row=>row.id):[]));
      ids=new Set(data.rows.map(row=>row.id));setRows(data.rows);
      if(viewport.current)viewport.current.scrollTop=0;
    }
    revision=data.revision;setRate(data.rate);failures=0;setState("LIVE");
   }catch{if(!controller.signal.aborted){failures++;setState("RECONNECTING");}}
   finally{running=false;if(!controller.signal.aborted){window.clearTimeout(timer);timer=window.setTimeout(poll,failures?Math.min(30000,5000*failures):5000);}}
  };
  const resume=()=>{if(!document.hidden){window.clearTimeout(timer);void poll();}};
  void poll();document.addEventListener("visibilitychange",resume);
  return()=>{controller.abort();window.clearTimeout(timer);document.removeEventListener("visibilitychange",resume);};
 },[account,router]);
 const visible=rows.slice(0,capacity), heavy=rate>=5;
 return <main className="live-terminal" aria-label="Administrator live traffic terminal">
  <header><strong>&gt;_ SHIVANYAMS :: LIVE</strong><span className="live-terminal-status" data-state={state}><i/> {state}</span></header>
  <div className="live-terminal-info"><span>stream --latest={capacity} <b>{rate.toFixed(2)} views/s</b></span><span>LAST VIEW: <b>{rows[0]?time(rows[0].time)+" IST":"—"}</b></span></div>
  <div className="live-terminal-viewport" ref={viewport}>
   <table><colgroup><col className="lt-time"/><col className="lt-page"/><col className="lt-traffic"/><col className="lt-ip"/><col className="lt-ref"/><col className="lt-count"/></colgroup>
   <thead ref={tableHead}><tr>{["TIME IST","PAGE / POST","TRAFFIC","IP ADDRESS","REFERRER","VIEWS"].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead>
   <tbody>{visible.map(row=><tr key={row.id} className={fresh.has(row.id)?heavy?"lt-batch":"lt-incoming":undefined}>
    <td title={new Date(row.time).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})}>{time(row.time)}</td>
    <td className="lt-name" title={row.page+(row.path?" · "+row.path:"")} tabIndex={0}>{row.page}</td>
    <td><Traffic row={row}/></td><td title={row.ip??"IP not retained"}>{row.ip??"?"}</td><td title={row.referrer??"Referrer not retained"}>{row.referrer??"?"}</td>
    <td className="lt-views" title="Current recorded visitor views / destination views; ? = unavailable"><span>{count(row.user_views)}</span><i>/</i>{count(row.total_views)}</td>
   </tr>)}</tbody></table>
   {!visible.length&&<p className="live-terminal-wait">{state==="RECONNECTING"?"Stream unavailable; retrying":"Waiting for recorded traffic"}<span className="live-terminal-cursor">▌</span></p>}
  </div>
  <footer><span><span className="live-terminal-cursor">▌</span> {state==="LIVE"?"Listening for recorded events":state.toLowerCase()}</span><span>{visible.length}/{capacity} ROWS · DESC · ? UNKNOWN</span></footer>
 </main>;
}
export default function LiveTerminal(){
 const {user,loading}=useAuth();const router=useRouter();const admin=user?.roles?.includes("admin")===true;
 const account=admin&&user?.id!=null?String(user.id):null;
 useEffect(()=>{if(!loading&&!account)router.replace("/");},[loading,account,router]);
 if(loading||!account)return <LiveTerminalLoading/>;
 return <Stream key={account} account={account}/>;
}
