"use client";

/** Identical compact, side-by-side sorting arrows for both post tables. */
export function PostSortHeader({label,direction="none",onClick,disabled=false}:{label:string;direction?:"ascending"|"descending"|"none";onClick?:()=>void;disabled?:boolean}){
  return <th scope="col" aria-sort={direction}><button type="button" disabled={disabled} className="admin-post-sort-header" data-active={direction!=="none"} title={label+" · click to change order"} onClick={onClick}><span>{label}</span><svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path opacity={direction==="descending"?.25:1} d="M3.5 10V2M1 4.5 3.5 2 6 4.5"/><path opacity={direction==="ascending"?.25:1} d="M10.5 2v8M8 7.5l2.5 2.5L13 7.5"/></svg></button></th>;
}
