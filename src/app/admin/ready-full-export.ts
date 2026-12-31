// A short-lived in-memory cache for manual redownload after client-side navigation.
type ReadyExport={account:string;blob:Blob;expires:number};
let ready:ReadyExport|null=null;
let expiry:ReturnType<typeof setTimeout>|undefined;
export function clearReadyExport(){
  ready=null;
  if(expiry!==undefined)clearTimeout(expiry);
  expiry=undefined;
}
export function rememberReadyExport(account:string,blob:Blob){
  clearReadyExport();
  ready={account,blob,expires:Date.now()+10*60*1000};
  expiry=setTimeout(clearReadyExport,10*60*1000);
}
export function readReadyExport(account:string){
  if(ready&&(ready.account!==account||Date.now()>=ready.expires))clearReadyExport();
  return ready?.blob??null;
}
export function onceDownload(trigger:()=>void){
  let sent=false;
  return ()=>{if(sent)return false;sent=true;trigger();return true;};
}
export function requestZipDownload(url:string){
  const anchor=document.createElement("a");
  anchor.href=url;anchor.download="shivanyams-full-export.zip";
  document.body.appendChild(anchor);
  try{anchor.click();}finally{anchor.remove();}
}
