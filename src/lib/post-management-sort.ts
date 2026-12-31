/** Shared three-state post table sorting, independent of pagination. */
export type PostSortField = "views" | "seo" | "audit";
const cycles: Record<PostSortField, readonly [string,string]> = {views:["views","views_asc"],seo:["seo_asc","seo_desc"],audit:["audit_asc","audit_desc"]};
export function nextPostSort(current:string,field:PostSortField){
  const [first,second]=cycles[field];
  return current===first?second:current===second?"updated":first;
}
export function postSortDirection(current:string,field:PostSortField):"ascending"|"descending"|"none"{
  const [first,second]=cycles[field];
  return current===first?(field==="views"?"descending":"ascending"):current===second?(field==="views"?"ascending":"descending"):"none";
}
export function comparePostMetric(a:number|null|undefined,b:number|null|undefined,descending:boolean){
  if(typeof a!=="number"||!Number.isFinite(a))return typeof b==="number"&&Number.isFinite(b)?1:0;
  if(typeof b!=="number"||!Number.isFinite(b))return -1;
  return (descending?-1:1)*(a-b);
}
export const postMetricSortOptions=[
  {value:"views",label:"Most views"},{value:"views_asc",label:"Fewest views"},
  {value:"seo_asc",label:"SEO score: lowest"},{value:"seo_desc",label:"SEO score: highest"},
  {value:"audit_asc",label:"Audit score: lowest"},{value:"audit_desc",label:"Audit score: highest"},
];
