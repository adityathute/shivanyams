"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { API_URL } from "../portal/category/CategoryGrid";
import { adminFetch } from "../../app/admin/admin-utils";
import "../../styles/legacy/app/staff/staff-welcome.css";

const COLORS = ["#963bff", "#ffc857", "#3185fc", "#37c899", "#ec70ae"];
const PARTICLES = Array.from({ length: 40 }, (_, index) => {
  const side = Math.floor(index / 20);
  const n = index % 20;
  const angle = Math.PI * 2 * n / 20;
  const distance = 34 + (n * 13 % 65);
  return {
    "--burst-left": side ? "88%" : "12%",
    "--burst-x": Math.cos(angle) * distance + "px",
    "--burst-y": Math.sin(angle) * distance + "px",
    "--burst-rotation": n * 67 + "deg",
    "--burst-delay": .7 + side * .28 + (n % 3) * .04 + "s",
    "--burst-color": COLORS[index % COLORS.length],
  } as CSSProperties;
});

export default function StaffWelcome({ name, onComplete, onAccessLost, preview=false, registration }: { name: string; onComplete: () => void; onAccessLost: () => void; preview?:boolean; registration?:{email:string;onManage:()=>void} }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef<AbortController | null>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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
    <div className="staff-welcome-glow" aria-hidden="true" />
    <div className="staff-welcome-fireworks" aria-hidden="true"><i/><i/></div>
    <div className="staff-welcome-confetti" aria-hidden="true">{PARTICLES.map((style, index) => <span key={index} style={style} />)}</div>
    <div className="staff-welcome-icon" aria-hidden="true">
      <svg width="42" height="42" viewBox="0 0 48 48" fill="none">
        <path d="M13 25l7 7 16-18" stroke="white" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M11 8v8M7 12h8M37 31v8M33 35h8" stroke="#e7d4ff" strokeWidth="2.5" strokeLinecap="round"/>
      </svg>
    </div>
    <div className="staff-welcome-kicker">{registration?"TEAM MANAGEMENT":"YOUR NEW JOURNEY"}</div>
    {registration?<><h2 id={titleId}>Staff added successfully!</h2><h3>{name}</h3><p id={descriptionId}>{registration.email}</p><div className="staff-welcome-summary"><div><span>Account status</span><strong>Inactive</strong></div><div><span>Permissions</span><strong>0</strong></div><div><span>Categories</span><strong>0</strong></div></div><p>Configure permissions and activate access to complete staff setup.</p><button type="button" autoFocus className="staff-welcome-start" onClick={registration.onManage}>Manage Permissions <span aria-hidden="true">→</span></button><button type="button" className="staff-welcome-done" onClick={onComplete}>Done</button></>:<>
    <h2 id={titleId}>Congratulations!</h2>
    <h3>Welcome to ShivanyaMS</h3>
    <div className="staff-welcome-name">{name.trim()||"Staff Member"}</div>
    <p id={descriptionId}>You&apos;re officially part of our team. Together, we&apos;ll create, grow and make a difference.</p>
    <p className="staff-welcome-journey">Your staff access is ready</p>
    {preview&&<p className="staff-welcome-preview-note">Preview only · No account or welcome status changes</p>}
    {error && <p className="staff-welcome-error" role="alert">{error}</p>}
    <button type="button" autoFocus className="staff-welcome-start" disabled={busy} onClick={() => void start()}>{busy ? "Getting ready…" : <>Get Started <span aria-hidden="true">→</span></>}</button>
    <div className="staff-welcome-footer">ONE TEAM · ONE VISION · SHIVANYAMS</div></>}
  </dialog>;
}
