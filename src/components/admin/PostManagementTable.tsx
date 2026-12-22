"use client";
import { useState } from "react";
import { PostSeoAuditModal, type SeoAuditTarget } from "./PostSeoAuditModal";
import type { ReactNode } from "react";
import { formatAuthorName } from "../../lib/format-author-name";

const HEADINGS = ["Post", "Views", "Category", "Author", "Status", "Activity", "Published", "Last Changed", "Actions", "SEO Score"];
const WIDTHS = [20, 5, 8, 9, 12, 5, 10, 10, 15, 6];

export function PostTableColumns() {
  return <><colgroup>{WIDTHS.map((width,index) => <col key={index} style={{width: width + "%"}}/>)}</colgroup>
    <thead><tr>{HEADINGS.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead></>;
}

export function SeoScore({ score, onOpen }: { score?: number | null; onOpen?: () => void }) {
  if (typeof score !== "number" || !Number.isFinite(score)) return onOpen?<button type="button" className="seo-audit-score-button" aria-label="Open post audit" onClick={onOpen}>Audit</button>:<span aria-label="SEO score unavailable">—</span>;
  const value = Math.max(0, Math.min(100, score));
  const tone = value >= 70 ? "good" : value >= 40 ? "warning" : "poor";
  const ring = <span className="admin-table-seo" data-tone={tone} title={value + "/100 · saved English weighted SEO checklist · provisional"}>
    <svg viewBox="0 0 42 42" width="48" height="48" role="img" aria-label={"SEO score " + value + " out of 100"}>
      <circle cx="21" cy="21" r="17" stroke="currentColor" className="admin-table-seo-track" strokeWidth="2.7" fill="none"/>
      <circle cx="21" cy="21" r="17" stroke="currentColor" strokeWidth="2.7" fill="none" pathLength="100" strokeDasharray={value + " 100"} strokeLinecap="round" transform="rotate(-90 21 21)"/>
      <text x="21" y="25.8" textAnchor="middle" fontSize="14" fontWeight="700" fill="currentColor">{value}</text>
    </svg>
  </span>;
  return onOpen?<button type="button" className="seo-audit-score-button" aria-label={"View SEO audit, score "+value+" out of 100"} onClick={onOpen}>{ring}</button>:ring;
}

type TableRow = {
  key: string | number; title: string; slug: string; views?: number; author?: string; revisionAuthor?: string; publisher?: string | null;
  category: ReactNode; status: ReactNode; activity: ReactNode; published: ReactNode; updated: ReactNode;
  selection?: ReactNode; actions: ReactNode; seo?: number | null; subtitle?: string; auditTarget?: SeoAuditTarget;
};

function ManagementDate({ value }: { value: ReactNode }) {
  if (typeof value !== "string") return <>{value}</>;
  const match = value.match(/^(.+?)[, ]+([0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?(?:\s*[ap]m)?)$/i);
  return match ? <><span>{match[1]}</span><span>{match[2]}</span></> : <>{value}</>;
}

export function PostManagementTable({ rows }: { rows: TableRow[] }) {
  const [audit,setAudit]=useState<SeoAuditTarget|null>(null);
  return <><table className="admin-post-table admin-post-table-stable admin-management-table" aria-label="Post management">
    <PostTableColumns/>
    <tbody>{rows.map(row => <tr key={row.key}>
      <td><div className="admin-post-select-row">{row.selection}<div><strong>{row.title || row.slug}</strong><small>{row.auditTarget ? (row.auditTarget.kind==="post"?"Post ID #":"Submission ID #")+row.auditTarget.id+" · " : ""}/{row.slug}{row.subtitle ? " · " + row.subtitle : ""}</small></div></div></td>
      <td className="admin-post-views">{typeof row.views === "number" ? row.views.toLocaleString("en-IN") : "—"}</td>
      <td>{row.category}</td><td className="admin-post-author" title={row.publisher ? "Published by: " + formatAuthorName(row.publisher) : undefined}>{formatAuthorName(row.author)}{row.revisionAuthor && row.revisionAuthor !== row.author && <small className="admin-post-revision-author">Revision: {formatAuthorName(row.revisionAuthor)}</small>}</td><td>{row.status}</td><td>{row.activity}</td>
      <td className="admin-management-date"><ManagementDate value={row.published}/></td><td className="admin-management-date"><ManagementDate value={row.updated}/></td><td><div className="admin-row-actions">{row.actions}</div></td>
      <td><SeoScore score={row.seo} onOpen={row.auditTarget?()=>setAudit(row.auditTarget!):undefined}/></td>
    </tr>)}</tbody>
  </table>{audit&&<PostSeoAuditModal key={audit.kind+audit.id} target={audit} onClose={()=>setAudit(null)}/>}</>;
}
