import Link from "next/link";
import { auditCorrection, auditEditLink, type AuditTarget } from "./content-audit-actions";
import "./ContentAuditEvidence.css";

export type ContentAuditEvidenceRow = {
  audit_version?: number; audit_score?: number | null; priority?: string;
  editorial_notes?: string; quality_evidence?: string;
  image_references?:number; invalid_image_references?:number; missing_image_titles?:number; pdf_reference_candidates?:number; http_asset_references?:number; local_asset_references?:number; reused_image_references?:number; asset_evidence?:string;
  shared_narrative_pct_en?: number; shared_narrative_pct_mr?: number; shared_narrative_pct_hi?: number;
  seo_review_checks?: string; seo_unverified_checks?: string; seo_score?: number | null; seo_coverage?: number;
  issues: string; words_en: number; words_mr: number; words_hi: number;
  source_links: number; invalid_links: number; government_domain_links?: number;
  structured_dates: number; structured_documents: number; repeated_passages: number;
  repeated_with: string; repeated_examples: string; duplicate_metadata: string; similar_posts: string;
  seo_failed_checks: string; current_tags: string; tag_issues: string; suggested_existing_tags: string; link_evidence: string;
};
function items(value: string) { return (value || "").split(" | ").map(text=>text.trim()).filter(Boolean); }

export function auditScoreForRow(row: Pick<ContentAuditEvidenceRow, "audit_score" | "priority" | "issues">): number | null {
  if (typeof row.audit_score === "number" && Number.isFinite(row.audit_score)) return Math.max(0, Math.min(100, row.audit_score));
  const cap = row.priority === "High" ? 59 : row.priority === "Review" ? 95 : row.priority === "No flags" ? 100 : null;
  if (cap === null) return null;
  const distinct = new Set(items(row.issues)).size;
  return Math.max(0, Math.min(cap, 100 - 5 * distinct));
}

export type AuditCorrectionProps = {onCorrect?:(target:AuditTarget)=>void;editHref?:string};
function Corrections({findings,onCorrect,editHref}:{findings:string[]}&AuditCorrectionProps){
  return <ul className="cae-correction-list">{findings.map((issue,i)=>{
    const fix=auditCorrection(issue);
    return <li key={i}><strong>{issue}</strong><small>Where: {fix.field}</small><p>{fix.action}</p>
      {onCorrect?<button type="button" className="admin-secondary-button" onClick={()=>onCorrect(fix.target)}>Go to section</button>:editHref?<Link className="admin-secondary-button" href={auditEditLink(editHref,fix.target)}>Open editor section</Link>:null}
    </li>;
  })}</ul>;
}

export function ContentAuditEvidence({row,comparison=true,onCorrect,editHref}:{row:ContentAuditEvidenceRow;comparison?:boolean}&AuditCorrectionProps) {
  const issues=items(row.issues), seo=items(row.seo_failed_checks), reviews=items(row.seo_review_checks??""), unverified=items(row.seo_unverified_checks??"");
  const auditScore=auditScoreForRow(row);
  const actionProps={onCorrect,editHref};
  const advice=items(row.editorial_notes??"");
  const metrics=[
    ...(auditScore!==null?[["Audit score",auditScore+" / 100"]]:[]),
    ["Words · EN / MR / HI", [row.words_en,row.words_mr,row.words_hi].join(" / ")],
    ["Source links", row.source_links], ["Invalid link syntax",row.invalid_links],
    ["Government domains",row.government_domain_links??"—"],
    ["Dates / Documents",row.structured_dates+" / "+row.structured_documents],
    ...(typeof row.image_references==="number"?[["Saved image references",row.image_references],["Invalid image URLs",row.invalid_image_references??0],["Missing image titles",row.missing_image_titles??0],["PDF URL candidates",row.pdf_reference_candidates??0],["HTTP / local references",`${row.http_asset_references??0} / ${row.local_asset_references??0}`],...(comparison?[["Reused image URLs (informational)",row.reused_image_references??0]]:[])]:[]),
    ...(comparison?[["Cross-post repeated passages",row.repeated_passages]]:[]),
    ...(comparison&&typeof row.shared_narrative_pct_en==="number"?[["Shared substantial text · EN / MR / HI", [row.shared_narrative_pct_en,row.shared_narrative_pct_mr,row.shared_narrative_pct_hi].map(n=>`${n??0}%`).join(" / ")]]:[]),
  ];
  const evidence=[
    ["Link evidence",row.link_evidence],
    ["Image and source asset evidence",row.asset_evidence??""],
    ["Text quality evidence",row.quality_evidence??""],
    ...(comparison?[["Related post IDs",row.repeated_with],["Repeated text examples",row.repeated_examples],["Duplicate metadata",row.duplicate_metadata],["Similar posts",row.similar_posts]]:[]),
  ].filter(([,value])=>Boolean(value));
  return <div className="content-audit-evidence">
    {auditScore!==null&&<p className="cae-muted">Internal advisory score: 5 points deducted per distinct finding; High priority capped at 59, Review at 95. A score of 100 means no scoring flags, not verified facts or Google approval. Non-scoring observations may still require review.</p>}
    {typeof row.audit_version==="number"?<p className="cae-muted">Audit evidence version V{row.audit_version}</p>:<p className="cae-muted">Saved evidence has no row version; refresh for current checks.</p>}
    <dl className="cae-metrics">{metrics.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {typeof row.image_references==="number"&&<p className="cae-muted">Asset evidence checks saved fields only. Image absence or reuse is not a duplicate-content defect. PDF candidates are URL hints, not verified files; check links, relevance, rights and actual rendered accessibility separately.</p>}
    <div className="cae-findings">
      <section className="cae-card"><h4>Editorial findings <span>{issues.length}</span></h4>{issues.length?<Corrections findings={issues} {...actionProps}/>:<p className="cae-muted">No editorial flags reported.</p>}</section>
      <section className="cae-card"><h4>SEO failed checks <span>{seo.length}</span></h4>{seo.length?<Corrections findings={seo} {...actionProps}/>:<p className="cae-muted">No failed SEO checks reported.</p>}</section>
      <section className="cae-card cae-tags"><h4>Tags <span>{items(row.current_tags).length}</span></h4><div className="cae-tag-group"><small>Current tags</small>{items(row.current_tags).length?<div className="cae-tag-list">{items(row.current_tags).map((tag,i)=><span key={i}>{tag}</span>)}</div>:<p className="cae-muted">No tags.</p>}</div><div className="cae-tag-group"><small>Tag issues</small>{items(row.tag_issues).length?<Corrections findings={items(row.tag_issues)} {...actionProps}/>:<p className="cae-muted">No tag flags reported.</p>}</div>{(onCorrect||editHref)&&<div className="cae-tag-actions">{onCorrect?<button type="button" className="admin-secondary-button" onClick={()=>onCorrect(auditCorrection("Review portal tags").target)}>Manage tags in editor</button>:editHref?<Link className="admin-secondary-button" href={auditEditLink(editHref,auditCorrection("Review portal tags").target)}>Manage tags in editor</Link>:null}</div>}{row.suggested_existing_tags&&<div className="cae-tag-group"><small>Suggested existing tags</small><div className="cae-tag-list">{items(row.suggested_existing_tags).map((tag,i)=><span key={i}>{tag}</span>)}</div></div>}</section>
    </div>
    {row.editorial_notes&&<section className="cae-card"><h4>Non-scoring editorial and SEO advice <span>{advice.length}</span></h4><p className="cae-muted">Review these observations separately from the score. They are not proof of low value, incorrect facts, AI authorship or policy violations.</p><Corrections findings={advice} {...actionProps}/></section>}
    {comparison&&typeof row.shared_narrative_pct_en==="number"&&<p className="cae-muted">Shared text is the proportion of distinct substantial passage words found in at least three posts, not the percentage of AI-generated content or proof of copying.</p>}
    {reviews.length>0&&<section className="cae-card"><h4>SEO improvements <span>{reviews.length}</span></h4><Corrections findings={reviews} {...actionProps}/></section>}
    <section className="cae-card cae-manual"><h4>Manual editorial verification — not verified</h4><p className="cae-muted">Not automatically verified — no score can certify these checks.</p><ul className="cae-issue-list">{["Original, useful explanation beyond the source notice","All official links and PDFs open and match the notice","Eligibility, vacancies, fees, deadlines and revisions match the authority","English, Marathi and Hindi preserve the same facts","AI-assisted drafting was manually fact-checked; no invented experience, draft instructions or generic filler","Each page has a distinct practical purpose; retain necessary shared official facts","The rendered page is complete, readable, accessible and has the intended canonical and indexing policy","Tools function as described; videos play and have useful supporting context"].map(item=><li key={item}>{item}</li>)}</ul>{unverified.length>0&&<details><summary>Unverified SEO checks ({unverified.length})</summary><Corrections findings={unverified} {...actionProps}/></details>}<p className="cae-muted">A no-flags report does not guarantee Google Search or AdSense approval.</p></section>
    {evidence.length>0&&<section className="cae-card"><h4>Additional evidence</h4><dl className="cae-extra">{evidence.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{items(value).map((text,i)=><p key={i}>{text}</p>)}</dd></div>)}</dl></section>}
  </div>;
}
