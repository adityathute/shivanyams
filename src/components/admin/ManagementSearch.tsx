"use client";
import { useId, useRef, type InputHTMLAttributes } from "react";
import { SearchIcon, CloseIcon } from "shivanya-ui";
import "./ManagementSearch.css";

type Props=Omit<InputHTMLAttributes<HTMLInputElement>,"value"|"onChange"|"className"> & {value?:string;className?:string;label?:string;onValueChange?:(value:string)=>void};

/** Post Management's search presentation, with the caller's original filtering rules. */
export function ManagementSearch({value="",className="",label,onValueChange,id,disabled,type="search",...props}:Props){
  const generatedId=useId();
  const inputId=id??generatedId;
  const input=useRef<HTMLInputElement>(null);
  const box=<div className={"portal-topbar-search management-search"+(!label&&className?" "+className:"")} role="search">
    <SearchIcon size={17} aria-hidden="true"/>
    <input {...props} id={inputId} ref={input} type={type} value={value} disabled={disabled} onChange={event=>onValueChange?.(event.target.value)}/>
    {value&&!disabled&&<button type="button" className="portal-search-clear" aria-label={label?"Clear "+label.toLowerCase():"Clear search"} onClick={()=>{onValueChange?.("");input.current?.focus();}}><CloseIcon size={16} aria-hidden="true"/></button>}
  </div>;
  return label?<div className={"management-search-field "+className}><label htmlFor={inputId}>{label}</label>{box}</div>:box;
}
