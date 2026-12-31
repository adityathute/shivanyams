import type { Row, PageDetails } from "./terminal-types";
import { mergeRecent, matchesTraffic, type TrafficFilter } from "./terminal-filters";

export type DemoSpeed="idle"|"slow"|"fast"|"heavy"|"fullHeavy"|"peak";
export const speeds:Record<DemoSpeed,number>={idle:0,slow:0.25,fast:3,heavy:12,fullHeavy:100,peak:10000};
export const demoModes:readonly {id:DemoSpeed;label:string}[]=[{id:"idle",label:"Idle · 0/s"},{id:"slow",label:"Slow · 0.25/s"},{id:"fast",label:"Fast · 3/s"},{id:"heavy",label:"Heavy · 12/s"},{id:"fullHeavy",label:"Full Heavy · 100/s"},{id:"peak",label:"Peak · 10,000/s"}];

// Elapsed visible time drives the count, not the number of timer callbacks.
export function demoBudget(elapsedMs:number,pace:number,remainder:number){
 const available=Math.max(0,elapsedMs)*pace/1000+remainder;
 const events=Math.floor(available);
 return {events,remainder:available-events};
}
const samples=[
 ["Homepage","/","public","Google"],["Guide — How to Download Aadhaar Card","/guides/aadhaar-card-download","public","Internal"],
 ["Admin — Achievements","/admin/achievements","admin",null],["Job — MPSC Recruitment 2026","/jobs/mpsc-recruitment-2026","registered","WhatsApp"],
 ["Tag — Maharashtra Government Jobs","/tags/maharashtra-government-jobs","public","Google"],["All Schemes","/schemes","search_bot",null],
 ["Tool — Age Calculator","/tools/age-calculator","public","Internal"],["Staff — Editor","/staff/editor","staff",null],
 ["Scheme — Ladki Bahin Yojana","/schemes/ladki-bahin-yojana","public","Google"],["Admit Card — IBPS Office Assistant","/admit-cards/ibps-office-assistant","public","Bing"],
 ["All Guides","/guides","ai_bot",null],["Result — Examination Result","/results/examination-result","public","Internal"],
 ["Video — MahaDBT Application Guide","/videos/mahadbt-application-guide","public","YouTube"],["Exam — MPSC Examination Schedule","/exams/mpsc-examination-schedule","registered","Google"],
 ["Contact Us","/contact","other_bot",null],["All Updates","/updates","unknown",null]
] as const;
export function createDemo(){
 const recentByKind=new Map<string,Row[]>();
 let id=0,total=0;const pages=new Map<string,{views:number;ips:Set<string>;visitors:Set<string>;registered:Set<string>;refs:Map<string,number>}>(),users=new Map<string,number>();
 function next():Row{
  const [page,path,traffic,referrer]=samples[id%samples.length];id++;total++;
  const human=traffic==="public"||traffic==="registered",identity=human?"visitor-"+(id%9):traffic==="admin"||traffic==="staff"?traffic:null;
  const ip=human?"192.0.2."+(id%9+1):null;
  let details=pages.get(path);if(!details){details={views:0,ips:new Set(),visitors:new Set(),registered:new Set(),refs:new Map()};pages.set(path,details);}
  details.views++;if(ip)details.ips.add(ip);if(identity){details.visitors.add(identity);users.set(identity,(users.get(identity)??0)+1);if(traffic==="registered")details.registered.add(identity);}
  if(referrer)details.refs.set(referrer,(details.refs.get(referrer)??0)+1);
  const user_views=identity?users.get(identity)??1:null;
  const row:Row={id:"demo:"+id,time:new Date().toISOString(),page,path,traffic,agent:traffic==="search_bot"?"Googlebot":traffic==="ai_bot"?"OAI-SearchBot":"",verification:"simulated",ip,referrer,user_views,total_views:details.views,event_page_views:details.views,event_user_views:user_views};
  const history=recentByKind.get(traffic)??[];history.push(row);if(history.length>100)history.shift();recentByKind.set(traffic,history);
  return row;
 }
 function advance(events:number):Row|null{
  let latest:Row|null=null;
  for(let i=0;i<events;i++)latest=next();
  return latest;
 }
 function recent(filter:TrafficFilter):Row[]{
  return mergeRecent([],Array.from(recentByKind.values()).flat(),filter);
 }
 function latestMatching(filter:TrafficFilter):Row|null{
  let latest:Row|null=null;
  for(const [kind,history] of recentByKind){if(!matchesTraffic(kind,filter))continue;const row=history[history.length-1];if(row&&(!latest||Number(row.id.split(":")[1])>Number(latest.id.split(":")[1])))latest=row;}
  return latest;
 }
 function details(row:Row):PageDetails{
  const data=pages.get(row.path??"");
  return {page:row.page,path:row.path,total_views:data?.views??0,unique_ips:data?.ips.size??0,unique_visitors:data?.visitors.size??0,registered_visitors:data?.registered.size??0,referrers:[...(data?.refs??new Map<string,number>())].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([name,views])=>({name,views}))};
 }
 return {next,advance,recent,latestMatching,details,total:()=>total};
}
