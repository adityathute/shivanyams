"use client";
import { useEffect, useId, useRef, useState } from "react";
import { DownloadIcon } from "shivanya-ui";
import { downloadCertificate } from "./achievement-export";
import { ModalCloseButton } from "../admin/ModalCloseButton";
import { RefreshGlyph } from "../admin/RefreshGlyph";
import { StaffWelcomeCelebration, StaffWelcomeOutsideFireworks, WelcomeLaurel } from "../staff/StaffWelcomeCelebration";
import { AchievementBadge } from "./AchievementBadge";
import { achievementTier, achievementTierLabel } from "./achievement-medal";
import { fmt, day, type Milestone, type Scope } from "./achievement-types";
import "../../styles/legacy/app/staff/staff-welcome.css";

export function AchievementCelebrationDialog({record,title,scope,busy,error,onDismiss}:{record:Milestone;title:string;scope:Scope;busy:boolean;error:string;onDismiss:()=>Promise<void>}){
  const dialog=useRef<HTMLDialogElement>(null),panel=useRef<HTMLDivElement>(null);
  const titleId=useId(),descriptionId=useId();
  useEffect(()=>{
    const element=dialog.current;
    if(element&&!element.open)element.showModal();
    return()=>{if(element?.open)element.close();};
  },[]);
  const [downloading,setDownloading]=useState(false);
  const [downloadError,setDownloadError]=useState("");
  const downloadPending=useRef(false);
  const dismiss=()=>{if(!busy&&!downloadPending.current)void onDismiss();};
  async function saveCertificate(){
    if(busy||downloadPending.current)return;
    downloadPending.current=true;setDownloading(true);setDownloadError("");
    try{
      // Older backend responses omit these fields. Never substitute guessed certificate data.
      if(typeof record.measured_value!=="number"||typeof record.historical!=="boolean"||record.achieved_date===undefined||record.tracking_start===undefined||record.elapsed_days===undefined||typeof record.evidence!=="string")throw new Error("Complete certificate data is unavailable. Reload achievements after updating the server.");
      const svg=panel.current?.querySelector<SVGSVGElement>(".achievement-celebration-trophy .achievement-medal svg");
      if(!svg)throw new Error("Achievement trophy is unavailable.");
      await downloadCertificate(record,title,scope,svg);
    }catch(failure){setDownloadError(failure instanceof Error?failure.message:"Certificate unavailable.");}
    finally{downloadPending.current=false;setDownloading(false);}
  }
  return <dialog ref={dialog} className="staff-welcome-dialog achievement-celebration-dialog" aria-labelledby={titleId} aria-describedby={descriptionId} onCancel={event=>{event.preventDefault();dismiss();}}>
    <StaffWelcomeOutsideFireworks dialog={dialog} panel={panel}/>
    <div ref={panel} className="staff-welcome-panel" data-tier={achievementTier(record.threshold)}>
      <div className="achievement-celebration-close"><ModalCloseButton label="Dismiss achievement" disabled={busy||downloading} onClick={dismiss}/></div>
      <StaffWelcomeCelebration emblem={<div className="achievement-celebration-trophy"><AchievementBadge value={record.threshold}/></div>}/>
      <div className="staff-welcome-content">
        <div className="staff-welcome-kicker">NEW MILESTONE UNLOCKED</div>
        <h2 id={titleId}>Congratulations!</h2>
        <div className="achievement-celebration-tier">{achievementTierLabel(record.threshold)} Achievement</div>
        <div className="staff-welcome-name"><WelcomeLaurel/><strong>{fmt(record.threshold)}</strong><WelcomeLaurel right/></div>
        <h3>{title}</h3>
        <p id={descriptionId}>Celebrate this verified milestone. Every achievement brings us closer to our next goal.</p>
        <div className="staff-welcome-journey">First observed: {day(record.observed_at)} · Record #{record.id}</div>
        {error&&<p className="staff-welcome-error" role="alert">{error}</p>}
        {downloadError&&<p className="staff-welcome-error" role="alert">{downloadError}</p>}
        <div className="achievement-celebration-footer-actions">
          <button type="button" autoFocus className="staff-welcome-done achievement-celebration-dismiss" disabled={busy||downloading} aria-busy={busy} onClick={dismiss}>{busy?<><RefreshGlyph size={16} spinning/> Dismissing…</>:"Dismiss"}</button>
          <button type="button" className="staff-welcome-start achievement-celebration-download" disabled={busy||downloading} aria-busy={downloading} onClick={()=>void saveCertificate()}>{downloading?<RefreshGlyph size={16} spinning/>:<DownloadIcon size={16}/>}<span>{downloading?"Preparing…":"Download certificate"}</span></button>
        </div>
        <div className="staff-welcome-footer"><span>ONE TEAM · ONE VISION · SHIVANYAMS</span></div>
      </div>
    </div>
  </dialog>;
}
