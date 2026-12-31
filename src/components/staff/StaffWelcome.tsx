"use client";

import { useEffect, useId, useRef, useState } from "react";
import { StaffWelcomeCelebration, StaffWelcomeOutsideFireworks, WelcomeLaurel } from "./StaffWelcomeCelebration";
import { API_URL } from "../portal/category/CategoryGrid";
import { adminFetch } from "../../app/admin/admin-utils";
import "../../styles/legacy/app/staff/staff-welcome.css";

export default function StaffWelcome({ name, onComplete, onAccessLost, preview=false, registration }: { name: string; onComplete: () => void; onAccessLost: () => void; preview?:boolean; registration?:{email:string;onManage:()=>void} }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const pending = useRef<AbortController | null>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [celebration, setCelebration] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => {
      pending.current?.abort();
      pending.current = null;
      if (element?.open) element.close();
    };
  }, []);

  async function start() {
    if(preview||registration){onComplete();return;}
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");
    try {
      const response = await adminFetch(API_URL + "/staff/welcome/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (response.status === 401 || response.status === 403) {
        onAccessLost();
        throw new Error("Your staff access could not be verified. Please try again.");
      }
      if (!response.ok) throw new Error("Unable to save your welcome. Please try again.");
      const data = await response.json();
      if (data.welcome_pending !== false) throw new Error("Unable to confirm your welcome. Please try again.");
      if (!controller.signal.aborted) onComplete();
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Unable to save your welcome. Please try again.");
    } finally {
      if (!controller.signal.aborted) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  return <dialog ref={dialog} className={"staff-welcome-dialog"+(registration?" staff-welcome-registration":"")} aria-labelledby={titleId} aria-describedby={descriptionId}
    onCancel={event => { event.preventDefault(); if (!busy) void start(); }}>
    {!registration&&<StaffWelcomeOutsideFireworks key={celebration} dialog={dialog} panel={panel}/>}
    <div ref={panel} className="staff-welcome-panel">
    <div className="staff-welcome-waves" aria-hidden="true">
      <svg viewBox="0 0 560 100" preserveAspectRatio="none" focusable="false"><path d="M0 42Q75 5 161 53T338 60T560 25V100H0Z" fill="currentColor" opacity=".13"/><path d="M0 70Q91 38 181 76T372 67T560 47V100H0Z" fill="currentColor" opacity=".19"/><path d="M0 84Q85 59 173 91T379 78T560 75V100H0Z" fill="currentColor" opacity=".13"/></svg>
    </div>
    <StaffWelcomeCelebration key={celebration}/>
    <div className="staff-welcome-content">
      <div className="staff-welcome-kicker">{registration?"TEAM MANAGEMENT":"YOUR NEW JOURNEY"}</div>
      {registration?<><h2 id={titleId}>Staff added successfully!</h2><h3>{name}</h3><p id={descriptionId}>{registration.email}</p><div className="staff-welcome-summary"><div><span>Account status</span><strong>Inactive</strong></div><div><span>Permissions</span><strong>0</strong></div><div><span>Categories</span><strong>0</strong></div></div><p>Configure permissions and activate access to complete staff setup.</p><button type="button" autoFocus className="staff-welcome-start" onClick={registration.onManage}>Manage Permissions <span aria-hidden="true">→</span></button><button type="button" className="staff-welcome-done" onClick={onComplete}>Done</button></>:<>
      <h2 id={titleId}>Congratulations!</h2>
      <h3>Welcome to ShivanyaMS</h3>
      <div className="staff-welcome-name"><WelcomeLaurel/><strong>{name.trim()||"Staff Member"}</strong><WelcomeLaurel right/></div>
      <p id={descriptionId}>You&apos;re officially part of our team. Together, we&apos;ll create, grow and make a difference.</p>
      <div className="staff-welcome-journey"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></svg><span>Your staff access is ready</span></div>
      {preview&&<div className="staff-welcome-preview-note"><span>Preview only · No account or welcome status changes</span><button type="button" className="staff-welcome-replay" onClick={()=>setCelebration(value=>value+1)}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 1 3 6.7M3 12V5m0 7h7"/></svg>Replay celebration</button></div>}
      {error && <p className="staff-welcome-error" role="alert">{error}</p>}
      <button type="button" autoFocus className="staff-welcome-start" disabled={busy} onClick={() => void start()}>{busy ? "Getting ready…" : <>Get Started <span aria-hidden="true">→</span></>}</button>
      <div className="staff-welcome-footer"><span>ONE TEAM · ONE VISION · SHIVANYAMS</span></div></>}
    </div>
    </div>
  </dialog>;
}
