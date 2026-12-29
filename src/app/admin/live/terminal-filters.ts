// A view-only filter: global counters and stream ingestion are never changed.
import type { Row } from "./terminal-types";
export const moreTrafficOptions = [
 {id:"bots",label:"All Bots"},
 {id:"admin",label:"Admin"},
 {id:"staff",label:"Staff"},
 {id:"registered",label:"Registered Users"},
 {id:"search_bot",label:"Search Bots"},
 {id:"ai_bot",label:"AI Bots"},
 {id:"other_bot",label:"Other Bots"},
 {id:"unknown",label:"Unknown Traffic"},
] as const;
export type TrafficFilter="all"|"public"|typeof moreTrafficOptions[number]["id"];
export function matchesTraffic(traffic:string,filter:TrafficFilter):boolean {
 if(filter==="all")return true;
 if(filter==="public")return traffic==="public"||traffic==="registered";
 if(filter==="bots")return traffic==="search_bot"||traffic==="ai_bot"||traffic==="other_bot";
 if(filter==="unknown")return !["public","registered","admin","staff","search_bot","ai_bot","other_bot"].includes(traffic);
 return traffic===filter;
}

export function compareRecent(a:Row,b:Row):number{
 const time=Date.parse(b.time)-Date.parse(a.time);
 if(time)return time;
 // Preserve server microsecond ordering even when Date.parse rounds to milliseconds.
 const micros=(value:string)=>Number((value.match(/\.(\d+)/)?.[1]??"").padEnd(6,"0").slice(0,6));
 const fraction=micros(b.time)-micros(a.time);if(fraction)return fraction;
 const [aSource,aId]=a.id.split(":"),[bSource,bId]=b.id.split(":");
 return aSource===bSource?Number(bId)-Number(aId):bSource.localeCompare(aSource);
}
export function mergeRecent(primary:Row[],history:Row[],filter:TrafficFilter,limit=100):Row[]{
 const unique=new Map<string,Row>();
 for(const row of history)if(matchesTraffic(row.traffic,filter))unique.set(row.id,row);
 for(const row of primary)if(matchesTraffic(row.traffic,filter))unique.set(row.id,row);
 return [...unique.values()].sort(compareRecent).slice(0,limit);
}
