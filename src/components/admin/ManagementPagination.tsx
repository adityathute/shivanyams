"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "shivanya-ui";
import "./ManagementPagination.css";

function BoundaryIcon({last=false}:{last?:boolean}={}){
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={last?"m6 6 6 6-6 6m7-12 6 6-6 6":"m11 6-6 6 6 6m7-12-6 6 6 6"}/></svg>;
}

type Props={page?:number;pages?:number;disabled?:boolean;canPrevious?:boolean;canNext?:boolean;onPage?:(page:number)=>void;onPrevious?:()=>void;onNext?:()=>void;};

/** One-based navigation. An unknown total never enables a speculative Last jump. */
export function ManagementPaginationNav({page=1,pages,disabled=false,canPrevious,canNext,onPage,onPrevious,onNext}:Props={}){
  const atFirst=disabled||page<=1||canPrevious===false;
  const atLast=disabled||(pages!==undefined&&page>=pages)||canNext===false;
  const jump=(next:number)=>onPage?.(next);
  return <div className="management-pagination-nav" role="group" aria-label="Pagination navigation">
    <button type="button" className="management-page-button management-page-boundary" aria-label="First page" title="First page" disabled={atFirst||!onPage} onClick={()=>jump(1)}><BoundaryIcon/></button>
    <button type="button" className="management-page-button" aria-label="Previous page" disabled={atFirst||(!onPage&&!onPrevious)} onClick={()=>onPrevious?onPrevious():jump(page-1)}><ChevronLeftIcon size={14} decorative/><span>Previous</span></button>
    <span className="management-page-position" aria-live={disabled?"off":"polite"}>{disabled?"— / —":page+" / "+(pages??"—")}</span>
    <button type="button" className="management-page-button" aria-label="Next page" disabled={atLast||(!onPage&&!onNext)} onClick={()=>onNext?onNext():jump(page+1)}><span>Next</span><ChevronRightIcon size={14} decorative/></button>
    <button type="button" className="management-page-button management-page-boundary" aria-label="Last page" title={pages===undefined?"Last page unavailable until total is known":"Last page"} disabled={atLast||pages===undefined||!onPage} onClick={()=>{if(pages!==undefined)jump(pages);}}><BoundaryIcon last/></button>
  </div>;
}
