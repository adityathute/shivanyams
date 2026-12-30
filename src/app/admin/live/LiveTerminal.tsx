"use client";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { authenticatedFetch } from "@/lib/authenticated-fetch";
import { getPortalApiUrl } from "@/components/portal/category/CategoryGrid";
import { count, type PageDetails, type Row, type Snapshot } from "./terminal-types";
import { createDemo, speeds, demoModes, demoBudget, type DemoSpeed } from "./terminal-demo";
import { TerminalPageDetails } from "./TerminalPageDetails";
import { compareRecent, mergeRecent, moreTrafficOptions, type TrafficFilter } from "./terminal-filters";
import "./live-terminal.css";

const format=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
const dateTime=new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
const trafficLabels:Record<string,string>={public:"Public",registered:"Registered",admin:"Admin",staff:"Staff",search_bot:"Search bot",ai_bot:"AI bot",other_bot:"Other bot",unknown:"Unknown"};
function time(value:string){return format.format(new Date(value));}
function Brand(){return <strong className="lt-brand"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m7 6-6 6 6 6m10-12 6 6-6 6m-3-16-4 20"/></svg> SHIVANYAMS</strong>;}
function Traffic({row}:{row:Row}){return <span data-traffic={row.traffic} title={[trafficLabels[row.traffic]??"Unknown",row.agent,row.verification].filter(Boolean).join(" · ")}>{row.agent||trafficLabels[row.traffic]||"Unknown"}</span>;}
export function LiveTerminalLoading(){return <main className="live-terminal"><header><Brand/><span>CONNECTING</span></header><p className="live-terminal-wait" role="status">Authenticating stream<span className="live-terminal-cursor">▌</span></p></main>;}
function Stream({account,demo}:{account:string;demo:boolean}){
 const router=useRouter(), viewport=useRef<HTMLDivElement>(null), tableHead=useRef<HTMLTableSectionElement>(null);
 const [rows,setRows]=useState<Row[]>([]),[capacity,setCapacity]=useState(15),[state,setState]=useState("CONNECTING"),[rate,setRate]=useState(0),[total,setTotal]=useState<number|null>(null),[fresh,setFresh]=useState(""),[duration,setDuration]=useState(350);
 const [speed,setSpeed]=useState<DemoSpeed>("slow"),[selected,setSelected]=useState<{row:Row;demoDetails?:PageDetails}|null>(null);
 const [filter,setFilter]=useState<TrafficFilter>("all");
 const [history,setHistory]=useState<{filter:TrafficFilter;rows:Row[]}|null>(null);
 const [historyState,setHistoryState]=useState<"loading"|"ready"|"error">("ready");
 const filterRef=useRef<TrafficFilter>("all");
 const simulator=useRef<ReturnType<typeof createDemo>|null>(null),speedRef=useRef(speed);
 const previousPositions=useRef<Map<string,number>>(new Map());
 useLayoutEffect(()=>{
  const positions=previousPositions.current;previousPositions.current=new Map();
  if(!positions.size||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  viewport.current?.querySelectorAll<HTMLTableRowElement>("tbody tr[data-event-id]").forEach(row=>{
   const old=positions.get(row.dataset.eventId??"");if(old===undefined)return;
   const delta=old-row.getBoundingClientRect().top;if(delta&&row.animate)row.animate([{transform:"translateY("+delta+"px)"},{transform:"translateY(0)"}],{duration,easing:"cubic-bezier(.2,.8,.2,1)"});
  });
 },[rows,duration]);
 useEffect(()=>{speedRef.current=speed;},[speed]);
 // Keep the primary stream and site totals independent. Only the selected category
 // requests historical backfill, with its own revision, abort and refresh cycle.
 useEffect(()=>{
  if(demo||filter==="all")return;
  const controller=new AbortController();let timer:number|undefined,running=false,revision="";
  const load=async()=>{
   if(running||controller.signal.aborted||document.hidden)return;
   running=true;
   try{
    const url=getPortalApiUrl("admin/live-terminal/")+"?traffic="+encodeURIComponent(filter)+(revision?"&since="+encodeURIComponent(revision):"");
    const response=await authenticatedFetch(url,{signal:controller.signal,cache:"no-store"});
    if(controller.signal.aborted)return;
    if(response.status===401||response.status===403){setHistory(null);setSelected(null);setRows([]);controller.abort();router.replace("/");return;}
    if(!response.ok)throw Error("history");
    const data=await response.json() as Snapshot;
    if(controller.signal.aborted)return;
    if(typeof data.revision!=="string"||(!data.unchanged&&!Array.isArray(data.rows)))throw Error("history");
    if(!data.unchanged&&data.rows)setHistory({filter,rows:data.rows});
    revision=data.revision;setHistoryState("ready");
   }catch{if(!controller.signal.aborted)setHistoryState("error");}
   finally{running=false;if(!controller.signal.aborted)timer=window.setTimeout(load,5000);}
  };
  const resume=()=>{if(!document.hidden){window.clearTimeout(timer);void load();}};
  void load();document.addEventListener("visibilitychange",resume);
  return()=>{controller.abort();window.clearTimeout(timer);document.removeEventListener("visibilitychange",resume);};
 },[account,demo,filter,router]);
 useEffect(()=>{
  const el=viewport.current,head=tableHead.current;if(!el||!head)return;
  const measure=()=>{const line=parseFloat(getComputedStyle(el).getPropertyValue("--terminal-row-height"))||32;setCapacity(Math.max(1,Math.min(100,Math.floor((el.clientHeight-head.offsetHeight-2)/line))));};
  const observer=new ResizeObserver(measure);observer.observe(el);observer.observe(head);measure();
  return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  const controller=new AbortController();let pollTimer:number|undefined,revealTimer:number|undefined,demoTimer:number|undefined,running=false,revision="",ids=new Set<string>(),failures=0;
  let queue:Row[]=[],snapshot:Row[]=[],displayedTotal=0,targetTotal=0,initialized=false;
  const reveal=()=>{
   if(controller.signal.aborted||document.hidden||!queue.length){revealTimer=undefined;return;}
   const row=queue.shift()!;
   const delay=Math.max(35,Math.min(650,Math.floor(3500/Math.max(1,queue.length+1))));
   const motion=demo?Math.min(300,Math.floor(850/Math.max(.25,speeds[speedRef.current]))):Math.min(300,delay);
   previousPositions.current=new Map(Array.from(viewport.current?.querySelectorAll<HTMLTableRowElement>("tbody tr[data-event-id]")??[]).map(el=>[el.dataset.eventId??"",el.getBoundingClientRect().top]));
   setDuration(motion);setFresh(row.id);
   const current={...row,total_views:row.event_page_views??row.total_views,user_views:row.event_user_views??row.user_views};
   displayedTotal++;setTotal(displayedTotal);
   setRows(old=>[current,...old.filter(item=>item.id!==row.id)].slice(0,100));
   if(viewport.current)viewport.current.scrollTop=0;
   if(queue.length)revealTimer=window.setTimeout(reveal,delay);
   else{
    revealTimer=undefined;
    if(!demo){displayedTotal=targetTotal;setTotal(targetTotal);setRows(snapshot);}
   }
  };
  const startReveal=()=>{if(revealTimer===undefined&&queue.length&&!document.hidden)revealTimer=window.setTimeout(reveal,0);};
  const accept=(data:Snapshot)=>{
   setRate(data.rate);setState(demo?"DEMO":"LIVE");
   if(data.unchanged||!data.rows||typeof data.total!=="number")return;
   snapshot=data.rows;targetTotal=data.total;
   if(!initialized){initialized=true;displayedTotal=targetTotal;setTotal(targetTotal);setRows(snapshot);ids=new Set(snapshot.map(r=>r.id));return;}
   const incoming=snapshot.filter(row=>!ids.has(row.id)).reverse();
   ids=new Set(snapshot.map(r=>r.id));queue=[...queue,...incoming].slice(-100);
   // A bounded snapshot can omit events at extreme rates. Reconcile the baseline
   // rather than inventing rows; every available queued event advances by one.
   displayedTotal=targetTotal-queue.length;setTotal(displayedTotal);
   if(queue.length)startReveal();else setRows(snapshot);
  };
  const poll=async()=>{
   if(running||controller.signal.aborted||document.hidden)return;
   running=true;
   try{
    const url=getPortalApiUrl("admin/live-terminal/")+(revision?"?since="+encodeURIComponent(revision):"");
    const response=await authenticatedFetch(url,{signal:controller.signal,cache:"no-store"});
    if(controller.signal.aborted)return;
    if(response.status===401||response.status===403){setRows([]);setHistory(null);setSelected(null);setState("ACCESS DENIED");controller.abort();router.replace("/");return;}
    if(!response.ok)throw Error("stream");
    const data=await response.json() as Snapshot;
    if(controller.signal.aborted)return;
    if(typeof data.revision!=="string"||!Number.isFinite(data.rate)||(!data.unchanged&&(!Array.isArray(data.rows)||!Number.isFinite(data.total))))throw Error("invalid stream");
    accept(data);revision=data.revision;failures=0;
   }catch{if(!controller.signal.aborted){failures++;setState("RECONNECTING");}}
   finally{running=false;if(!controller.signal.aborted)pollTimer=window.setTimeout(poll,failures?Math.min(30000,5000*failures):5000);}
  };
  let demoClock=performance.now(),demoRemainder=0,previousSpeed=speedRef.current;
  const runDemo=()=>{
   if(controller.signal.aborted)return;
   const now=performance.now(),mode=speedRef.current,pace=speeds[mode];
   const changed=mode!==previousSpeed;
   const elapsed=changed||document.hidden?0:Math.min(now-demoClock,1000);
   demoClock=now;previousSpeed=mode;
   if(changed||document.hidden)demoRemainder=0;
   setRate(pace);
   if(!document.hidden&&pace&&simulator.current){
    const budget=demoBudget(elapsed,pace,demoRemainder);
    demoRemainder=budget.remainder;
    const row=simulator.current.advance(budget.events);
    if(row){
     const activeFilter=filterRef.current;
     const filtered=activeFilter==="all"?null:simulator.current.latestMatching(activeFilter);
     if(filtered)setHistory(old=>({filter:activeFilter,rows:mergeRecent([filtered],old?.filter===activeFilter?old.rows:[],activeFilter)}));
     // Every generated view contributes to totals. At stress rates, render only
     // the most recent event per display tick, never enqueue thousands of DOM rows.
     const motion=pace>=100?25:Math.min(300,Math.floor(850/pace));
     if(pace<100)previousPositions.current=new Map(Array.from(viewport.current?.querySelectorAll<HTMLTableRowElement>("tbody tr[data-event-id]")??[]).map(el=>[el.dataset.eventId??"",el.getBoundingClientRect().top]));
     else previousPositions.current=new Map();
     displayedTotal=simulator.current.total();
     setDuration(motion);setFresh(filtered?.id??row.id);setTotal(displayedTotal);
     setRows(old=>[row,...old].slice(0,100));
     if(viewport.current)viewport.current.scrollTop=0;
    }
   }
   demoTimer=window.setTimeout(runDemo,pace>=100?40:50);
  };
  const resume=()=>{if(demo){demoClock=performance.now();demoRemainder=0;return;}if(!document.hidden){startReveal();window.clearTimeout(pollTimer);void poll();}};
  if(demo){
   simulator.current=createDemo();simulator.current.advance(1600);const sample=simulator.current.recent("all");
   displayedTotal=simulator.current.total();setRows(sample);setTotal(displayedTotal);setState("DEMO");runDemo();
  }else void poll();
  document.addEventListener("visibilitychange",resume);
  return()=>{controller.abort();window.clearTimeout(pollTimer);window.clearTimeout(revealTimer);window.clearTimeout(demoTimer);document.removeEventListener("visibilitychange",resume);};
 },[account,demo,router]);
 const backfill=history?.filter===filter?history.rows:[];
 // Real backfill must not reveal events ahead of the primary sequential stream.
 const oldest=rows[rows.length-1];
 const older=demo?backfill:backfill.filter(row=>!oldest||compareRecent(row,oldest)>=0);
 const visible=state==="ACCESS DENIED"?[]:filter==="all"?rows.slice(0,capacity):mergeRecent(rows,older,filter,capacity);
 const changeFilter=(next:TrafficFilter)=>{
  if(next===filter)return;
  previousPositions.current=new Map();filterRef.current=next;setFilter(next);
  setHistory(demo&&next!=="all"&&simulator.current?{filter:next,rows:simulator.current.recent(next)}:null);
  setHistoryState(!demo&&next!=="all"?"loading":"ready");
  if(viewport.current)viewport.current.scrollTop=0;
 };
 return <main className="live-terminal" aria-label="Administrator live traffic terminal" style={{"--lt-motion":duration+"ms"} as CSSProperties}>
  <header className="lt-main-header"><Brand/>
   <div className="live-terminal-info"><span><b>{rate.toFixed(2)}</b> views/s</span><span>TOTAL VIEWS: <b>{count(total)}</b></span><span>LAST VIEW: <b>{rows[0]?dateTime.format(new Date(rows[0].time))+" IST":"-"}</b></span></div>
  <div className="lt-traffic-filters" role="group" aria-label="Filter recent traffic">
   <button type="button" aria-pressed={filter==="all"} onClick={()=>changeFilter("all")}>All Views</button>
   <button type="button" aria-pressed={filter==="public"} onClick={()=>changeFilter("public")}>Public Views</button>
   <div className="lt-filter-select" data-active={filter!=="all"&&filter!=="public"}>
    <select aria-label="More traffic filters" value={filter==="all"||filter==="public"?"":filter} onChange={event=>{const next=moreTrafficOptions.find(option=>option.id===event.target.value);if(next)changeFilter(next.id);}}>
     <option value="" disabled>More</option>
     {moreTrafficOptions.map(option=><option value={option.id} key={option.id}>{option.label}</option>)}
    </select>
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m2 4 4 4 4-4"/></svg>
   </div>
  </div>
  <span className="live-terminal-status" data-state={state}><i/> {state}</span></header>
  {demo&&<div className="lt-demo-controls"><span>LOCAL SIMULATION · NO ANALYTICS WRITES</span>{demoModes.map(mode=><button type="button" key={mode.id} aria-pressed={speed===mode.id} onClick={()=>setSpeed(mode.id)}>{mode.label}</button>)}{speeds[speed]>=100&&<span className="lt-demo-sampling">STRESS MODE · SAMPLED ROWS / FULL SIMULATED COUNTS</span>}</div>}
  <div className="live-terminal-viewport" ref={viewport}>
   <table><colgroup><col className="lt-time"/><col className="lt-page"/><col className="lt-traffic"/><col className="lt-ip"/><col className="lt-ref"/><col className="lt-count"/><col className="lt-count"/></colgroup>
   <thead ref={tableHead}><tr>{["TIME IST","PAGE / POST","TRAFFIC","IP ADDRESS","REFERRER","PAGE VIEWS","USER VIEWS"].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead>
   <tbody>{visible.map(row=><tr key={row.id} data-event-id={row.id} data-kind={row.traffic} className={fresh===row.id?"lt-incoming":undefined} onClick={()=>setSelected({row,demoDetails:demo?simulator.current?.details(row):undefined})}>
    <td title={dateTime.format(new Date(row.time))+" IST"}>{time(row.time)}</td>
    <td className="lt-name"><button type="button" title={row.page+(row.path?" · "+row.path:"")} onClick={event=>{event.stopPropagation();setSelected({row,demoDetails:demo?simulator.current?.details(row):undefined});}}>{row.page}</button></td>
    <td><Traffic row={row}/></td><td title={row.ip??"IP not retained"}>{row.ip??"-"}</td><td title={row.referrer??"Referrer not retained"}>{row.referrer??"-"}</td>
    <td className="lt-page-views">{count(row.total_views)}</td><td className="lt-user-views">{count(row.user_views)}</td>
   </tr>)}</tbody></table>
   {!visible.length&&<p className="live-terminal-wait">{state==="RECONNECTING"?"Stream unavailable; retrying":filter==="all"?"Waiting for recorded traffic":historyState==="loading"?"Loading matching records":historyState==="error"?"Matching history unavailable; retrying":"No matching recorded events; listening"}<span className="live-terminal-cursor">▌</span></p>}
  </div>
  <footer><span><span className="live-terminal-cursor">▌</span> {demo?"Simulated traffic":state==="LIVE"?"Listening for recorded events":state.toLowerCase()}</span><span>{visible.length} Rows</span></footer>
  {selected&&<TerminalPageDetails key={selected.row.id} row={selected.row} onClose={()=>setSelected(null)} demoDetails={selected.demoDetails}/>} 
 </main>;
}
export default function LiveTerminal({demo=false}:{demo?:boolean}){
 const {user,loading}=useAuth();const router=useRouter();const admin=user?.roles?.includes("admin")===true;
 const account=admin&&user?.id!=null?String(user.id):null;
 useEffect(()=>{if(!loading&&!account)router.replace("/");},[loading,account,router]);
 if(loading||!account)return <LiveTerminalLoading/>;
 return <Stream key={account+(demo?":demo":"")} account={account} demo={demo&&process.env.NODE_ENV==="development"}/>;
}
