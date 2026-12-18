"use client";

import { AlertCircleIcon, CheckCircleIcon, ChevronDownIcon, ChevronUpIcon, InfoCircleIcon, MinusIcon, XCircleIcon } from "shivanya-ui";
import type { analyzePostSeo } from "./post-editor-seo";

export function PostEditorSeoAnalysis({seo}:{seo:ReturnType<typeof analyzePostSeo>}) {
  return <details className="post-editor-seo-disclosure"><summary><span>SEO Analysis · {seo.passed}/{seo.checks.length} passed · {seo.checks.filter(check=>["warning","failed","critical"].includes(check.status)).length} improvements</span><span className="post-editor-seo-disclosure-icons" aria-hidden="true"><ChevronDownIcon size={14} className="seo-disclosure-down"/><ChevronUpIcon size={14} className="seo-disclosure-up"/></span></summary><div className="post-editor-seo-analysis">
              <div className="post-editor-seo-heading"><h3>SEO Analysis</h3><small>{seo.passed} of {seo.checks.length} checks passed</small></div>
              <ul>
                {seo.checks.map(check => <li key={check.good} data-status={check.status}>
                  <span className="post-editor-seo-check-icon" aria-hidden="true">{check.status === "passed" ? <CheckCircleIcon size={18} decorative /> : check.status === "failed" || check.status === "critical" ? <XCircleIcon size={18} decorative /> : check.status === "warning" ? <AlertCircleIcon size={18} decorative /> : check.status === "not applicable" ? <MinusIcon size={18} decorative /> : <InfoCircleIcon size={18} decorative />}</span>
                  <span className="post-editor-seo-check-copy">{check.group}: {check.pass ? check.good : check.fix}</span>
                  <span className="post-editor-seo-check-meta"><span className="post-editor-seo-check-status">{check.status}</span><small>{check.weight} weight</small></span>
                </li>)}
              </ul>
              <small>Checks adapt to the post category. Public-page checks and editorial judgement remain unverified until evidence is available.</small>
            </div>
            </details>;
}
