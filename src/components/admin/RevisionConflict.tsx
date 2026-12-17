"use client";

import {useRef,useState} from "react";
import {createPortal} from "react-dom";
import {ConfirmDialog} from "shivanya-ui";

type Choice="live"|"draft";
export type Conflict={blocked:boolean;message:string;token?:string;fields?:{key:string;draft:unknown;live:unknown;live_exists:boolean;base?:unknown;base_exists?:boolean;base_known?:boolean}[];automatic_fields?:string[];base_known?:boolean};
function format(value:unknown) {return typeof value==="string"?value:JSON.stringify(value,null,2)??"Not present";}

export function RevisionConflict({conflict,canUpdate,busy,onUpdate}:{conflict:Conflict;canUpdate:boolean;busy:boolean;onUpdate:(choices:Record<string,Choice>)=>Promise<boolean>}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [choices,setChoices]=useState<Record<string,Choice>>({});
  const [updateFailed,setUpdateFailed]=useState(false);
  const [confirmOpen,setConfirmOpen]=useState(false);
  const fields=conflict.fields??[];
  const selected=fields.filter(field=>choices[field.key]).length;
  return <div className="preview-conflict">
    <div className="preview-conflict-copy" role="status"><svg className="preview-conflict-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10.3 3.9 2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/></svg><div><strong>Base revision outdated</strong><p>{conflict.message}</p></div></div>
    {!conflict.blocked && <button type="button" className="portal-preview-button" onClick={()=>dialog.current?.showModal()}>Compare Changes</button>}
    {typeof document !== "undefined" && createPortal(<dialog ref={dialog} className="preview-conflict-dialog" aria-labelledby="revision-compare-title" onCancel={event=>{if(busy)event.preventDefault();}}>
      <header><div><h2 id="revision-compare-title">Compare Changes</h2><p>{fields.length} differing {fields.length===1?"field":"fields"}</p></div><button className="portal-preview-button" type="button" disabled={busy} onClick={()=>dialog.current?.close()}>Close</button></header>
      <div className="preview-conflict-body"><p>Choose which value to keep for conflicting fields. Non-overlapping changes are retained automatically. Lists and structured sections are compared as complete fields. Your previous saved revision stays in history.</p>
      {!!conflict.automatic_fields?.length && <p>{conflict.automatic_fields.length} non-conflicting draft fields will be retained automatically.</p>}
      {conflict.base_known===false && <p>Original base is unavailable for this historical revision. Review each difference manually.</p>}
      {!canUpdate && <p>This revision is locked or read-only. An administrator must return an approved revision for changes before the author can update it.</p>}
      {fields.map(field=><fieldset key={field.key}>
        <legend>{field.key.replaceAll("_"," ").replace(/^./,letter=>letter.toUpperCase())}</legend>
        {field.base_known && <div className="preview-conflict-option"><strong>Original base</strong><pre>{field.base_exists?format(field.base):"Not present"}</pre></div>}
        <div className="preview-conflict-values">
          <div className={"preview-conflict-option"+(choices[field.key]==="live"?" selected":"")}>{canUpdate?<label><input type="radio" disabled={busy} name={field.key} checked={choices[field.key]==="live"} onChange={()=>setChoices(prev=>({...prev,[field.key]:"live"}))}/> Keep current</label>:<strong>Current</strong>}<pre>{field.live_exists?format(field.live):"Not present"}</pre></div>
          <div className={"preview-conflict-option"+(choices[field.key]==="draft"?" selected":"")}>{canUpdate?<label><input type="radio" disabled={busy} name={field.key} checked={choices[field.key]==="draft"} onChange={()=>setChoices(prev=>({...prev,[field.key]:"draft"}))}/> Keep draft</label>:<strong>Saved draft</strong>}<pre>{format(field.draft)}</pre></div>
        </div>
      </fieldset>)}
      {!fields.length && <p>No differing supplied fields. You can update the base without changing content.</p>}
      {updateFailed && <p role="alert" className="preview-conflict-failure">Revision could not be updated. Close and refresh the preview before trying again.</p>}</div>
      {canUpdate && <footer><span>{selected} of {fields.length} fields selected</span><button type="button" className="portal-preview-button primary" disabled={busy||fields.some(field=>!choices[field.key])} onClick={()=>{dialog.current?.close();setConfirmOpen(true);}}>{busy?"Updating…":"Update Revision"}</button></footer>}
    </dialog>,document.body)}
    <ConfirmDialog open={confirmOpen} title="Update revision?" message="Save a new private draft using these choices? An under-review or previously approved revision will need to be submitted again." confirmText="Update Revision" cancelText="Cancel" loading={busy} onCancel={()=>{if(!busy){setConfirmOpen(false);dialog.current?.showModal();}}} onConfirm={()=>{if(busy)return;void onUpdate(choices).then(success=>{setConfirmOpen(false);if(!success){setUpdateFailed(true);dialog.current?.showModal();}});}}/>
  </div>;
}
