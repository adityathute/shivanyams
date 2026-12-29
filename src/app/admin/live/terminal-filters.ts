// A view-only filter: global counters and stream ingestion are never changed.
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
