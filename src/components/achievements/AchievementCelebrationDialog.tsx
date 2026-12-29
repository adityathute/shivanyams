"use client";
import { useEffect, useId, useRef } from "react";
import { ModalCloseButton } from "../admin/ModalCloseButton";
import { RefreshGlyph } from "../admin/RefreshGlyph";
import { StaffWelcomeCelebration, StaffWelcomeOutsideFireworks, WelcomeLaurel } from "../staff/StaffWelcomeCelebration";
import { AchievementBadge } from "./AchievementBadge";
import { achievementTier, achievementTierLabel } from "./achievement-medal";
import { fmt, day, type Report } from "./achievement-types";
import "../../styles/legacy/app/staff/staff-welcome.css";

export function AchievementCelebrationDialog({record,title,busy,error,onDismiss}:{record:NonNullable<Report["latest_unread"]>;title:string;busy:boolean;error:string;onDismiss:()=>Promise<void>}){
  const dialog=useRef<HTMLDialogElement>(null),panel=useRef<HTMLDivElement>(null);
  const titleId=useId(),descriptionId=useId();
  useEffect(()=>{
    const element=dialog.current;
    if(element&&!element.open)element.showModal();
    return()=>{if(element?.open)element.close();};
  },[]);
  const dismiss=()=>{if(!busy)void onDismiss();};
  return <dialog ref={dialog} className="staff-welcome-dialog achievement-celebration-dialog" aria-labelledby={titleId} aria-describedby={descriptionId} onCancel={event=>{event.preventDefault();dismiss();}}>
    <StaffWelcomeOutsideFireworks dialog={dialog} panel={panel}/>
    <div ref={panel} className="staff-welcome-panel" data-tier={achievementTier(record.threshold)}>
      <div className="achievement-celebration-close"><ModalCloseButton label="Dismiss achievement" disabled={busy} onClick={dismiss}/></div>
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
        <button type="button" autoFocus className="staff-welcome-start" disabled={busy} aria-busy={busy} onClick={dismiss}>{busy?<><RefreshGlyph size={16} spinning/> Dismissing…</>:"Dismiss"}</button>
        <div className="staff-welcome-footer"><span>ONE TEAM · ONE VISION · SHIVANYAMS</span></div>
      </div>
    </div>
  </dialog>;
}
