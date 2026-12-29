export type Row={id:string;time:string;page:string;path:string|null;traffic:string;agent:string;verification:string;ip:string|null;referrer:string|null;user_views:number|null;total_views:number|null;event_page_views?:number|null;event_user_views?:number|null};
export type Snapshot={revision:string;checked_at:string;rate:number;total?:number;unchanged:boolean;rows?:Row[]};
export type PageDetails={page:string;path:string|null;total_views:number;unique_ips:number|null;unique_visitors:number|null;registered_visitors:number|null;referrers:{name:string;views:number}[]};
export const number=new Intl.NumberFormat("en-IN");
export const count=(n:number|null|undefined)=>n==null?"-":number.format(n);
