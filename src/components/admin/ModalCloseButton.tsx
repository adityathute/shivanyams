"use client";
import { CloseIcon, IconButton } from "shivanya-ui";

export function ModalCloseButton({onClick,disabled=false,label="Close",className=""}:{onClick:()=>void;disabled?:boolean;label?:string;className?:string}){
  return <IconButton type="button" size="lg" variant="ghost" iconRotateOnHover className={"portal-modal-close "+className} aria-label={label} title={label} disabled={disabled} onClick={onClick}><CloseIcon/></IconButton>;
}
