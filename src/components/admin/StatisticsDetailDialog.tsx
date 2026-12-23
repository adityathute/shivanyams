"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import "./StatisticsDetailDialog.css";

export type DetailField = { label: string; value: ReactNode };
export type DetailSection = { label: string; fields: DetailField[]; extra?: ReactNode };

export function StatisticsDetailDialog({ title, subtitle, initials, metrics = [], sections, onDismiss }: {
  title: string; subtitle: string; initials?: string; metrics?: DetailField[]; sections: DetailSection[]; onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [active, setActive] = useState(0);
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const previous = document.activeElement;
    node.showModal();
    return () => {
      node.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);
  const section = sections[Math.min(active, sections.length - 1)];
  return <dialog ref={dialog} className="statistics-record-modal statistics-profile-dialog" aria-labelledby={id}
    onCancel={event => { event.preventDefault(); onDismiss(); }}
    onClick={event => { if (event.target === event.currentTarget) onDismiss(); }}>
    <section className="statistics-modal-inner">
      <header className="statistics-modal-header">
        <div className="statistics-profile-heading">
          <span className="statistics-profile-avatar" aria-hidden="true">{initials || "ST"}</span>
          <div><span>{subtitle}</span><h2 id={id}>{title}</h2></div>
        </div>
        <button type="button" aria-label="Close details" className="statistics-modal-close" onClick={onDismiss}>×</button>
      </header>
      {metrics.length > 0 && <dl className="statistics-profile-metrics">{metrics.map((field,index)=><div key={index}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}</dl>}
      <nav className="statistics-profile-tabs" aria-label="Record detail sections">
        {sections.map((entry,index)=><button type="button" key={entry.label} aria-pressed={index===active} onClick={()=>setActive(index)}>{entry.label}</button>)}
      </nav>
      <div className="statistics-modal-body">
        {section && <section aria-label={section.label} className="statistics-profile-section">
          {section.fields.length > 0 && <dl className="statistics-profile-fields">{section.fields.map((field,index)=><div key={index}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}</dl>}
          {section.extra}
          {!section.fields.length && !section.extra && <p className="admin-statistics-note">No additional information recorded for this section.</p>}
        </section>}
      </div>
    </section>
  </dialog>;
}
