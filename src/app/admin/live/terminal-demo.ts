import type { Row, PageDetails } from "./terminal-types";

export type DemoSpeed="idle"|"slow"|"fast"|"heavy";
export const speeds:Record<DemoSpeed,number>={idle:0,slow:0.25,fast:3,heavy:12};
const samples=[
 ["Homepage","/","public","Google"],["Guide — How to Download Aadhaar Card","/guides/aadhaar-card-download","public","Internal"],
 ["Admin — Achievements","/admin/achievements","admin",null],["Job — MPSC Recruitment 2026","/jobs/mpsc-recruitment-2026","registered","WhatsApp"],
 ["Tag — Maharashtra Government Jobs","/tags/maharashtra-government-jobs","public","Google"],["All Schemes","/schemes","search_bot",null],
 ["Tool — Age Calculator","/tools/age-calculator","public","Internal"],["Staff — Editor","/staff/editor","staff",null],
 ["Scheme — Ladki Bahin Yojana","/schemes/ladki-bahin-yojana","public","Google"],["Admit Card — IBPS Office Assistant","/admit-cards/ibps-office-assistant","public","Bing"],
 ["All Guides","/guides","ai_bot",null],["Result — Examination Result","/results/examination-result","public","Internal"],
 ["Video — MahaDBT Application Guide","/videos/mahadbt-application-guide","public","YouTube"],["Exam — MPSC Examination Schedule","/exams/mpsc-examination-schedule","registered","Google"],
 ["Contact Us","/contact","other_bot",null]
] as const;
export function createDemo(){
 let id=0,total=0;const pages=new Map<string,{views:number;ips:Set<string>;visitors:Set<string>;registered:Set<string>;refs:Map<string,number>}>(),users=new Map<string,number>();
 function next():Row{
  const [page,path,traffic,referrer]=samples[id%samples.length];id++;total++;
  const human=traffic==="public"||traffic==="registered",identity=human?"visitor-"+(id%9):traffic==="admin"||traffic==="staff"?traffic:null;
  const ip=human?"192.0.2."+(id%9+1):null;
  let details=pages.get(path);if(!details){details={views:0,ips:new Set(),visitors:new Set(),registered:new Set(),refs:new Map()};pages.set(path,details);}
  details.views++;if(ip)details.ips.add(ip);if(identity){details.visitors.add(identity);users.set(identity,(users.get(identity)??0)+1);if(traffic==="registered")details.registered.add(identity);}
  if(referrer)details.refs.set(referrer,(details.refs.get(referrer)??0)+1);
  const user_views=identity?users.get(identity)??1:null;
  return {id:"demo:"+id,time:new Date().toISOString(),page,path,traffic,agent:traffic==="search_bot"?"Googlebot":traffic==="ai_bot"?"OAI-SearchBot":"",verification:"simulated",ip,referrer,user_views,total_views:details.views,event_page_views:details.views,event_user_views:user_views};
 }
 function details(row:Row):PageDetails{
  const data=pages.get(row.path??"");
  return {page:row.page,path:row.path,total_views:data?.views??0,unique_ips:data?.ips.size??0,unique_visitors:data?.visitors.size??0,registered_visitors:data?.registered.size??0,referrers:[...(data?.refs??new Map<string,number>())].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([name,views])=>({name,views}))};
 }
 return {next,details,total:()=>total};
}
