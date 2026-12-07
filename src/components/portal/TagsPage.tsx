/*
 * File Location: shivanyams/src/components/portal/TagsPage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: e9f4ced68452c243530aaeeb64f917566cc76682
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Public Tags directory uses Next.js Link, app-local PortalEmptyState and SDK TagIcon (sidebar icon). Existing panel resize observer measures columns before client paint; loading shows four responsive chip rows and suppresses stale pagination. Tag aggregation and loaded pagination retained. Legacy CSS mapping and browser/build verification pending. Shared slugify imported with identical normalization; UI and CSS unchanged. Local verification pending.
 */
"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { slugify } from "../../lib/slugify";
import { TagIcon } from "shivanya-ui";
import { PortalEmptyState } from "./category/PortalEmptyState";
import { usePortalData } from "./data/portal-data";
import { usePortalLanguage } from "./context/PortalLanguageContext";
import { isPortalCategoryEnabled, getPortalCategoryForType } from "../../features/category-access";
import "../../styles/legacy/components/portal/saved/SavedPostsPage.css";
import "../../styles/legacy/components/portal/tags/TagsPage.css";

const copy = {
  en: {
    eyebrow: "SHIVANYAMS • DISCOVER",
    title: "Explore Tags",
    description: "Browse all tags used across jobs, schemes, articles and other content.",
    tags: "All tags",
    count: "tags",
    loading: "Loading tags...",
    empty: "No tags are available yet.",
    emptyDescription: "Tags will appear here when they are added to published posts.",
  },
  mr: {
    eyebrow: "SHIVANYAMS • शोधा",
    title: "टॅग शोधा",
    description: "नोकऱ्या, योजना, लेख आणि इतर माहितीमधील सर्व टॅग पहा.",
    tags: "सर्व टॅग",
    count: "टॅग",
    loading: "टॅग लोड होत आहेत...",
    empty: "अद्याप कोणतेही टॅग उपलब्ध नाहीत.",
    emptyDescription: "प्रकाशित पोस्टमध्ये जोडलेले टॅग येथे दिसतील.",
  },
  hi: {
    eyebrow: "SHIVANYAMS • खोजें",
    title: "टैग खोजें",
    description: "नौकरियों, योजनाओं, लेखों और अन्य सामग्री में उपयोग किए गए सभी टैग देखें।",
    tags: "सभी टैग",
    count: "टैग",
    loading: "टैग लोड हो रहे हैं...",
    empty: "अभी कोई टैग उपलब्ध नहीं है।",
    emptyDescription: "प्रकाशित पोस्ट में जोड़े गए टैग यहाँ दिखाई देंगे।",
  },
};

export function TagsPage() {
  const { data } = usePortalData();
  const { language } = usePortalLanguage();
  const text = copy[language];
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [skeletonColumns, setSkeletonColumns] = useState(1);
  const panelRef = useRef<HTMLElement | null>(null);

  const tags = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();
    data.items.filter((item) => isPortalCategoryEnabled(getPortalCategoryForType(item.type))).forEach((item) => {
      const seen = new Set<string>();
      (item.tags || []).forEach((rawTag) => {
        const label = rawTag.trim();
        const slug = slugify(label);
        if (!slug || seen.has(slug)) return;
        seen.add(slug);
        const current = counts.get(slug);
        counts.set(slug, {
          label: current?.label || label,
          count: (current?.count || 0) + 1,
        });
      });
    });
    return [...counts.entries()].sort(
      (a, b) => b[1].count - a[1].count || a[1].label.localeCompare(b[1].label),
    );
  }, [data.items]);

  const pageCount = Math.max(1, Math.ceil(tags.length / pageSize));
  const visibleTags = tags.slice((page - 1) * pageSize, page * pageSize);
  const firstTag = tags.length ? (page - 1) * pageSize + 1 : 0;
  const lastTag = Math.min(page * pageSize, tags.length);

  useLayoutEffect(() => {
    const updatePageSize = () => {
      const panel = panelRef.current;
      if (!panel) return;
      const width = panel.clientWidth;
      const top = panel.getBoundingClientRect().top;
      const availableHeight = Math.max(150, window.innerHeight - top - 150);
      const columns = Math.max(1, Math.floor((width - 36) / 155));
      setSkeletonColumns(columns);
      const rows = Math.max(1, Math.floor(availableHeight / 54));
      setPageSize(Math.max(1, columns * rows));
    };
    updatePageSize();
    window.addEventListener("resize", updatePageSize);
    const observer = typeof ResizeObserver !== "undefined" && panelRef.current
      ? new ResizeObserver(updatePageSize)
      : null;
    if (observer && panelRef.current) observer.observe(panelRef.current);
    return () => {
      window.removeEventListener("resize", updatePageSize);
      observer?.disconnect();
    };
  }, []);

  if (page > pageCount) {
    setPage(pageCount);
  }

  return (
    <div className="saved-page tags-directory-page">
      <header className="portal-page-heading saved-page-heading">
        <span className="saved-eyebrow">{text.eyebrow}</span>
        <h1>{text.title}</h1>
        <p>{text.description}</p>
      </header>

      <section ref={panelRef} className="updates-panel panel related-tag-suggestions" aria-busy={data.loading}>
        <div className="section-heading">
          <h2>{text.tags}</h2>
          <span>{data.loading ? <span className="tags-directory-heading-skeleton" aria-hidden="true" /> : `${tags.length} ${text.count}`}</span>
        </div>

        {data.loading ? (
          <div className="tags-directory-skeleton" role="status" aria-label={text.loading} style={{ gridTemplateColumns: `repeat(${skeletonColumns}, minmax(0, 1fr))` }}>
            {Array.from({ length: 4 * skeletonColumns }, (_, index) => (
              <span
                className="tags-directory-skeleton-chip"
                aria-hidden="true"
                key={index}
              />
            ))}
          </div>
        ) : visibleTags.length ? (
          <div className="related-tag-list">
            {visibleTags.map(([slug, tag]) => (
              <Link className="related-tag-chip" href={`/tags/${slug}`} key={slug}>
                <span className="related-tag-label">{tag.label}</span>
                <small>{tag.count}</small>
              </Link>
            ))}
          </div>
        ) : (
          <PortalEmptyState title={text.empty} description={text.emptyDescription} icon={<TagIcon />} />
        )}

        {!data.loading && tags.length > pageSize && (
          <div className="admin-table-footer tags-auto-pagination">
            <span>Showing {firstTag}–{lastTag} of {tags.length} tags</span>
            <div className="admin-pagination">
              <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
              <span>Page {page} of {pageCount}</span>
              <button type="button" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>Next</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
