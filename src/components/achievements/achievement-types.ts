export type Scope = "website" | "team" | "personal";
export type Metric = {key:string;title:string;category:string;first:number;value:number|null;next:number|null;highest_unlocked:number|null;evidence:string;measured_at:string|null};
export type Milestone = {id:number;metric:string;threshold:number;measured_value:number;observed_at:string;achieved_date:string|null;tracking_start:string|null;elapsed_days:number|null;evidence:string;historical:boolean};
export type Report = {scope:Scope;checked_at:string|null;metrics:Metric[];unlocked:number;history:Milestone[];page:number;page_size:number;unread_count:number;unread_ids:number[];latest_unread:{id:number;metric:string;threshold:number;observed_at:string}|null;contributors?:{auth_user_id:string;display_name:string}[]};
export const fmt = (value:number|null|undefined) => value == null ? "Not available" : value.toLocaleString("en-IN");
export const day = (value:string|null|undefined) => !value ? "Not known" : new Date(value.length === 10 ? value + "T00:00:00+05:30" : value).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Kolkata"});
