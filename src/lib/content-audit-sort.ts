/** Sort the filtered audit catalogue before pagination without mutating the report. */
export type AuditSortField = "priority" | "repeated" | "tags";
export type AuditSort = {field:AuditSortField;direction:"descending"|"ascending"} | null;
type AuditMetricRow = {priority:string;repeated_passages:number;tag_count:number};
export function nextAuditSort(current:AuditSort,field:AuditSortField):AuditSort {
  if(current?.field!==field)return {field,direction:"descending"};
  return current.direction==="descending"?{field,direction:"ascending"}:null;
}
export function auditSortDirection(current:AuditSort,field:AuditSortField){
  return current?.field===field?current.direction:"none";
}
const priorityRank:Readonly<Record<string,number>>={"High":3,"Review":2,"No flags":1};
export function sortAuditRows<T extends AuditMetricRow>(rows:readonly T[],sort:AuditSort):readonly T[]{
  if(!sort)return rows;
  const metric=(row:T)=>sort.field==="priority"?(priorityRank[row.priority]??NaN):sort.field==="repeated"?row.repeated_passages:row.tag_count;
  return [...rows].sort((a,b)=>{
    const left=metric(a),right=metric(b);
    if(!Number.isFinite(left))return Number.isFinite(right)?1:0;
    if(!Number.isFinite(right))return -1;
    return sort.direction==="descending"?right-left:left-right;
  });
}
