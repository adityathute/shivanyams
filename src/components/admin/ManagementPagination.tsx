"use client";

import { useState, type ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon, Select } from "shivanya-ui";
import { managementPageRange, managementNavState } from "@/lib/management-pagination-state";
import "./ManagementPagination.css";

function BoundaryIcon({last=false}:{last?:boolean}={}){
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={last?"m6 6 6 6-6 6m7-12 6 6-6 6":"m11 6-6 6 6 6m7-12-6 6 6 6"}/></svg>;
}

type Props={page?:number;pages?:number;disabled?:boolean;canPrevious?:boolean;canNext?:boolean;onPage?:(page:number)=>void;onPrevious?:()=>void;onNext?:()=>void;};

/** One-based navigation. An unknown total never enables a speculative Last jump. */
export function ManagementPaginationNav({page=1,pages,disabled=false,canPrevious,canNext,onPage,onPrevious,onNext}:Props={}){
  const {atFirst,atLast,canJumpLast}=managementNavState(page,pages,disabled,canPrevious,canNext);
  const jump=(next:number)=>onPage?.(next);
  return <div className="management-pagination-nav" role="group" aria-label="Pagination navigation">
    <button type="button" className="management-page-button management-page-boundary" aria-label="First page" title="First page" disabled={atFirst||!onPage} onClick={()=>jump(1)}><BoundaryIcon/></button>
    <button type="button" className="management-page-button" aria-label="Previous page" disabled={atFirst||(!onPage&&!onPrevious)} onClick={()=>onPrevious?onPrevious():jump(page-1)}><ChevronLeftIcon size={14} decorative/><span>Previous</span></button>
    <span className="management-page-position" aria-live={disabled?"off":"polite"}>{disabled?"— / —":page+" / "+(pages??"—")}</span>
    <button type="button" className="management-page-button" aria-label="Next page" disabled={atLast||(!onPage&&!onNext)} onClick={()=>onNext?onNext():jump(page+1)}><span>Next</span><ChevronRightIcon size={14} decorative/></button>
    <button type="button" className="management-page-button management-page-boundary" aria-label="Last page" title={pages===undefined?"Last page unavailable until total is known":"Last page"} disabled={!canJumpLast||!onPage} onClick={()=>{if(pages!==undefined)jump(pages);}}><BoundaryIcon last/></button>
  </div>;
}

export function ManagementPageSize({value,options,onChange,disabled=false}:{value:number;options:readonly number[];onChange:(size:number)=>void;disabled?:boolean}){
  return <div className="management-page-size"><span>Rows per page</span><Select size="sm" aria-label="Rows per page" value={String(value)} disabled={disabled} options={options.map(size=>({value:String(size),label:String(size)}))} onChange={event=>onChange(Number(event.target.value))}/></div>;
}

/** Paginate already-loaded tables without changing their data fetch or export. */
export function ManagementLocalTable<T>({rows,children,pinnedRows=0}:{rows:readonly T[];children:(visible:T[])=>ReactNode;pinnedRows?:number}){
  const [page,setPage]=useState(1);
  const [size,setSize]=useState(15);
  const range=managementPageRange(rows.length,size,page);
  return <>{children(rows.slice(range.start,range.end))}<div className="admin-table-footer management-local-pagination"><span>{range.first}–{range.end} of {rows.length} results{pinnedRows>0?" · "+pinnedRows+" summary row":""}</span><div className="admin-pagination"><ManagementPageSize value={size} options={[15,30,50,100]} onChange={value=>{setSize(value);setPage(1);}}/><ManagementPaginationNav page={range.page} pages={range.pages} onPage={setPage}/></div></div></>;
}
