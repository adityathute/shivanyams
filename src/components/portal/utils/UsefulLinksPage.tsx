/* File Location: shivanyams/src/components/portal/utils/UsefulLinksPage.tsx
 * Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
 * Repository Commit: 4f8ff95476869332e9a582716ad78776681bc029
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Useful Links directory; runtime verification pending.
 */
"use client";

import { useState } from "react";
import { ArrowRightIcon, LinkIcon } from "shivanya-ui";
import { usePortalLanguage } from "../context/PortalLanguageContext";
import { getBaseText } from "../../../i18n/dictionaries/base";
import { PortalFooter } from "../layout/footer/PortalFooter";
import { PortalEmptyState } from "../category/PortalEmptyState";
import { useImportantLinks } from "./useImportantLinks";
import { withOutboundUtm } from "./outbound-utm";
import "../../../styles/legacy/components/portal/saved/SavedPostsPage.css";
import "../../../styles/legacy/components/portal/home/UpdatesSection.css";
import "./UsefulLinksPage.css";

const copy = {
  en: { eyebrow: "SHIVANYAMS • DISCOVER", description: "Find useful government and public service websites in one place.", loading: "Loading links…", empty: "No useful links available yet.", failed: "Unable to load useful links.", count: "Links" },
  mr: { eyebrow: "SHIVANYAMS • शोधा", description: "उपयुक्त शासकीय आणि सार्वजनिक सेवा संकेतस्थळे एकाच ठिकाणी पहा.", loading: "लिंक्स लोड होत आहेत…", empty: "सध्या उपयुक्त लिंक्स उपलब्ध नाहीत.", failed: "लिंक्स लोड करता आल्या नाहीत.", count: "लिंक्स" },
  hi: { eyebrow: "SHIVANYAMS • खोजें", description: "उपयोगी सरकारी और सार्वजनिक सेवा वेबसाइटें एक ही जगह देखें।", loading: "लिंक लोड हो रहे हैं…", empty: "अभी कोई उपयोगी लिंक उपलब्ध नहीं है।", failed: "लिंक लोड नहीं हो सके।", count: "लिंक" },
};

export function UsefulLinksPage() {
  const { language } = usePortalLanguage();
  const { links, getLinkTitle, loading, failed } = useImportantLinks(true);
  const [requestedPage, setRequestedPage] = useState(1);
  const pageSize = 15;
  const text = copy[language];
  const title = getBaseText("usefulLinks", language);
  const safeLinks = links.filter(link => {
    try { const url = new URL(link.url); return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password; }
    catch { return false; }
  });

  const pageCount = Math.max(1, Math.ceil(safeLinks.length / pageSize));
  const page = Math.min(requestedPage, pageCount);
  const visibleLinks = safeLinks.slice((page - 1) * pageSize, page * pageSize);
  const pagination = {
    en: { previous: "Previous", next: "Next", page: "Page", showing: "Showing" },
    mr: { previous: "मागील", next: "पुढील", page: "पृष्ठ", showing: "दर्शवित आहे" },
    hi: { previous: "पिछला", next: "अगला", page: "पृष्ठ", showing: "दिखा रहे हैं" },
  }[language];

  return (
    <>
    <div className="saved-page related-saved-page updates-directory-page useful-links-directory">
      <header className="portal-page-heading saved-page-heading">
        <span className="saved-eyebrow">{text.eyebrow}</span>
        <h1>{title}</h1>
        <p>{text.description}</p>
      </header>
      <section className="panelin important-panel useful-links-directory-panel">
        <div className="section-heading">
          <h2>{title}</h2>
          {!loading && <span>{safeLinks.length} {text.count}</span>}
        </div>
        {loading ? <p role="status" className="useful-links-directory-status">{text.loading}</p> : safeLinks.length === 0 ?
          <PortalEmptyState title={failed ? text.failed : text.empty} icon={<LinkIcon />} /> :
          <div className="useful-links-directory-grid">
            {visibleLinks.map(link => (
              <a key={link.id} className="important-link useful-links-directory-item" href={withOutboundUtm(link.url, "directory")} data-useful-link-id={link.id} target="_blank" rel="noopener noreferrer">
                <LinkIcon size={20} />
                <div className="useful-links-directory-name"><strong>{getLinkTitle(link, language)}</strong><small>{new URL(link.url).hostname}</small></div>
                <ArrowRightIcon size={15} />
              </a>
            ))}
          </div>}
        {!loading && pageCount > 1 && (
          <div className="updates-admin-pagination admin-table-footer">
            <span>{pagination.showing} {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, safeLinks.length)} / {safeLinks.length}</span>
            <div className="admin-pagination">
              <button type="button" disabled={page === 1} onClick={() => setRequestedPage(page - 1)}>{pagination.previous}</button>
              <span aria-live="polite">{pagination.page} {page} / {pageCount}</span>
              <button type="button" disabled={page === pageCount} onClick={() => setRequestedPage(page + 1)}>{pagination.next}</button>
            </div>
          </div>
        )}
      </section>
    </div>
    <PortalFooter />
    </>
  );
}
