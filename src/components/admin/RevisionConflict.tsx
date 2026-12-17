"use client";

import {useRef,useState} from "react";

type Choice="live"|"draft";
export type Conflict={blocked:boolean;message:string;token?:string;fields?:{key:string;draft:unknown;live:unknown;live_exists:boolean}[]};
function format(value:unknown) {return typeof value==="string"?value:JSON.stringify(value,null,2)??"Not present";}

export function RevisionConflict({conflict,canUpdate,busy,onUpdate}:{conflict:Conflict;canUpdate:boolean;busy:boolean;onUpdate:(choices:Record<string,Choice>)=>Promise<void>}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [choices,setChoices]=useState<Record<string,Choice>>({});
  const fields=conflict.fields??[];
  return <div className="preview-conflict">
    <div className="preview-conflict-copy" role="status"><svg className="preview-conflict-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10.3 3.9 2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/></svg><div><strong>Base revision outdated</strong><p>{conflict.message}</p></div></div>
    {!conflict.blocked && <button type="button" className="portal-preview-button" onClick={()=>dialog.current?.showModal()}>Compare Changes</button>}
    <dialog ref={dialog} className="preview-conflict-dialog" aria-label="Compare draft and current post">
      <header><strong>Compare Changes</strong><button className="portal-preview-button" type="button" disabled={busy} onClick={()=>dialog.current?.close()}>Close</button></header>
      <p>Choose which value to keep for each differing field. Lists and structured sections are compared as complete fields. Your previous saved revision stays in history.</p>
      {!canUpdate && <p>This revision is locked or read-only. An administrator must return an approved revision for changes before the author can update it.</p>}
      {fields.map(field=><fieldset key={field.key}>
        <legend>{field.key.replaceAll("_"," ")}</legend>
        <div className="preview-conflict-values">
          <div>{canUpdate?<label><input type="radio" name={field.key} checked={choices[field.key]==="live"} onChange={()=>setChoices(prev=>({...prev,[field.key]:"live"}))}/> Keep current</label>:<strong>Current</strong>}<pre>{field.live_exists?format(field.live):"Not present"}</pre></div>
          <div>{canUpdate?<label><input type="radio" name={field.key} checked={choices[field.key]==="draft"} onChange={()=>setChoices(prev=>({...prev,[field.key]:"draft"}))}/> Keep draft</label>:<strong>Saved draft</strong>}<pre>{format(field.draft)}</pre></div>
        </div>
      </fieldset>)}
      {!fields.length && <p>No differing supplied fields. You can update the base without changing content.</p>}
      {canUpdate && <footer><button type="button" className="portal-preview-button primary" disabled={busy||fields.some(field=>!choices[field.key])} onClick={()=>{if(window.confirm("Save a new private draft using these choices? An under-review revision will need to be submitted again."))void onUpdate(choices).then(()=>dialog.current?.close());}}>{busy?"Updating…":"Update Revision"}</button></footer>}
    </dialog>
  </div>;
}
