import "./ContentAuditEvidence.css";

export type ContentAuditEvidenceRow = {
  issues: string; words_en: number; words_mr: number; words_hi: number;
  source_links: number; invalid_links: number; government_domain_links?: number;
  structured_dates: number; structured_documents: number; repeated_passages: number;
  repeated_with: string; repeated_examples: string; duplicate_metadata: string; similar_posts: string;
  seo_failed_checks: string; current_tags: string; tag_issues: string; suggested_existing_tags: string; link_evidence: string;
};
function items(value: string) { return (value || "").split(" | ").map(text=>text.trim()).filter(Boolean); }

export function ContentAuditEvidence({row,comparison=true}:{row:ContentAuditEvidenceRow;comparison?:boolean}) {
  const issues=items(row.issues), seo=items(row.seo_failed_checks);
  const metrics=[
    ["Words · EN / MR / HI", [row.words_en,row.words_mr,row.words_hi].join(" / ")],
    ["Source links", row.source_links], ["Invalid link syntax",row.invalid_links],
    ["Government domains",row.government_domain_links??"—"],
    ["Dates / Documents",row.structured_dates+" / "+row.structured_documents],
    ...(comparison?[["Repeated passages",row.repeated_passages]]:[]),
  ];
  const evidence=[
    ["Link evidence",row.link_evidence],
    ...(comparison?[["Related post IDs",row.repeated_with],["Repeated text examples",row.repeated_examples],["Duplicate metadata",row.duplicate_metadata],["Similar posts",row.similar_posts]]:[]),
  ].filter(([,value])=>Boolean(value));
  return <div className="content-audit-evidence">
    <dl className="cae-metrics">{metrics.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <div className="cae-findings">
      <section className="cae-card"><h4>Editorial findings <span>{issues.length}</span></h4>{issues.length?<ul className="cae-issue-list">{issues.map((text,i)=><li key={i}>{text}</li>)}</ul>:<p className="cae-muted">No editorial flags reported.</p>}</section>
      <section className="cae-card"><h4>SEO failed checks <span>{seo.length}</span></h4>{seo.length?<ul className="cae-issue-list">{seo.map((text,i)=><li key={i}>{text}</li>)}</ul>:<p className="cae-muted">No failed SEO checks reported.</p>}</section>
      <section className="cae-card cae-tags"><h4>Tags</h4><div className="cae-tag-group"><small>Current tags</small>{items(row.current_tags).length?<div className="cae-tag-list">{items(row.current_tags).map((tag,i)=><span key={i}>{tag}</span>)}</div>:<p className="cae-muted">No tags.</p>}</div><div className="cae-tag-group"><small>Tag issues</small>{items(row.tag_issues).length?<ul className="cae-issue-list">{items(row.tag_issues).map((text,i)=><li key={i}>{text}</li>)}</ul>:<p className="cae-muted">No tag flags reported.</p>}</div>{row.suggested_existing_tags&&<div className="cae-tag-group"><small>Suggested existing tags</small><div className="cae-tag-list">{items(row.suggested_existing_tags).map((tag,i)=><span key={i}>{tag}</span>)}</div></div>}</section>
    </div>
    {evidence.length>0&&<section className="cae-card"><h4>Additional evidence</h4><dl className="cae-extra">{evidence.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{items(value).map((text,i)=><p key={i}>{text}</p>)}</dd></div>)}</dl></section>}
  </div>;
}
