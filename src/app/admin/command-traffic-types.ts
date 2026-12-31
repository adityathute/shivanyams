import type { StatisticsPeriod } from "./statistics/statistics-api";

export const TRAFFIC_PERIODS = [
  ["today","Today"],["yesterday","Yesterday"],["7","Last 7 days"],["30","Last 30 days"],
  ["90","Last 3 months"],["180","Last 6 months"],["365","Last year"],["all","All time"],
] as const satisfies readonly (readonly [StatisticsPeriod,string])[];
export type TrafficPeriod = typeof TRAFFIC_PERIODS[number][0];
export const TRAFFIC_METRICS = ["views","visitors","registered","anonymous","registered_views","anonymous_views","post_views","post_visitors"] as const;
export type TrafficMetric = typeof TRAFFIC_METRICS[number];
export type TrafficCounts = Record<TrafficMetric,number>;
export type TrafficRow = TrafficCounts & { start:string|null; end:string; previous:TrafficCounts|null; growth:Record<TrafficMetric,number|null>; views_per_visitor:number|null };
export type TrafficBucket = TrafficCounts & { start:string; end:string; label:string; highlight:boolean };
export type TrafficReport = { checked_at:string; period:TrafficPeriod; periods:Record<TrafficPeriod,TrafficRow>; chart:{unit:"day"|"week"|"month"|"year"; context:boolean; buckets:TrafficBucket[]} };
export const CHART_MODES = [
  {value:"split",label:"Reg / Anon views"},
  {value:"views",label:"Website views"},
  {value:"visitors",label:"Visitor breakdown"},
  {value:"posts",label:"Post performance"},
  {value:"traffic",label:"Views + Visitors"},
] as const;
export type ChartMode = typeof CHART_MODES[number]["value"];
export const METRIC_LABELS: Record<TrafficMetric,string> = {views:"Website views",visitors:"Visitors",registered:"Registered visitors",anonymous:"Anonymous visitors",registered_views:"Registered views",anonymous_views:"Anonymous views",post_views:"Post views",post_visitors:"Post visitors"};

export function trafficChartMode(mode:ChartMode):{keys:TrafficMetric[];stacked:boolean} {
  switch(mode) {
    case "split":return {keys:["registered_views","anonymous_views"],stacked:true};
    case "visitors":return {keys:["registered","anonymous"],stacked:true};
    case "posts":return {keys:["post_views","post_visitors"],stacked:false};
    case "traffic":return {keys:["views","visitors"],stacked:false};
    default:return {keys:["views"],stacked:false};
  }
}
export function derivedTrafficGrowth(row:TrafficRow|undefined, metric:"ratio"|"share"):number|null {
  if (!row?.previous || !row.visitors || !row.previous.visitors) return null;
  const numerator = metric === "ratio" ? "views" : "registered";
  const current = row[numerator] / row.visitors;
  const previous = row.previous[numerator] / row.previous.visitors;
  return previous > 0 ? Math.round((current / previous - 1) * 1000) / 10 : null;
}

export function growthText(value:number|null|undefined) {
  if (value==null || !Number.isFinite(value)) return "—";
  return (value>0?"+":"")+value.toLocaleString("en-IN",{maximumFractionDigits:1})+"%";
}
export function comparisonLabel(period:TrafficPeriod) {
  return period==="today"?"vs yesterday at same IST time":period==="yesterday"?"vs preceding full day":period==="all"?"No previous all-time period":"vs previous equal period";
}
const stamp=(v:unknown):v is string=>typeof v==="string" && Number.isFinite(Date.parse(v));
function counts(value:unknown):value is TrafficCounts {
  if(!value || typeof value!=="object")return false;
  const row=value as TrafficCounts;
  return TRAFFIC_METRICS.every(key=>Number.isSafeInteger(row[key])&&row[key]>=0)
    && row.registered+row.anonymous===row.visitors && row.registered_views+row.anonymous_views===row.views;
}
export function validTrafficReport(value:unknown,period:TrafficPeriod):value is TrafficReport {
  if(!value||typeof value!=="object")return false;
  const v=value as TrafficReport;
  return v.period===period&&stamp(v.checked_at)&&!!v.periods&&TRAFFIC_PERIODS.every(([p])=>{
    const r=v.periods[p];
    return counts(r)&&stamp(r.end)&&(r.start===null||stamp(r.start))&&!!r.growth
      && TRAFFIC_METRICS.every(key=>r.growth[key]===null||Number.isFinite(r.growth[key]))
      && (r.previous===null||counts(r.previous))
      && (r.views_per_visitor===null||Number.isFinite(r.views_per_visitor));
  })&&!!v.chart&&["day","week","month","year"].includes(v.chart.unit)&&Array.isArray(v.chart.buckets)
    && v.chart.buckets.length<=65&&v.chart.buckets.every(b=>counts(b)&&stamp(b.start)&&stamp(b.end)&&typeof b.label==="string"&&typeof b.highlight==="boolean");
}
