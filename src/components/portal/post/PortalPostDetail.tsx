/*
 * File Location: shivanyams/src/components/portal/post/PortalPostDetail.tsx
 * Reference Repositories:
 *   shivanya-sdk (branch sdk-v2; shivanya-ui 1.1.1; checked commit 2328d98f78c231958c06d45f5c19b747d467ef8d)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 6d7d9a7a81e7bc4315c91f8229aa0969e1a7d212
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pendingup Pending
 * Cleanup Info: Full-width most-viewed VideosSection before the footer on public post details; related video language labels and badges reuse VideoCard formatting in center and sidebar; consistent bold requirement names and regular-weight document details; localized singular/plural education vacancy badge; job summary and heading icons; post name and number share education scroll and a persistent in-memory destination selection highlighting the heading and border until another post is selected or the page is refreshed. Native table buttons retained to preserve compact table styling; SDK Button reviewed. Job-only balanced section shortcuts use SDK Button and the existing section icons, conditional targets, translated compact labels for every shortcut and one persistent Royal Purple selection per displayed job. Tool posts retain title/summary/taxonomy, then render the enabled registered calculator in a full-width bordered section and localized admin instructions with numbered steps, guidelines, legacy text and separate optional note using existing NotesIcon and InfoCircleIcon; utilities.css provides lighter scoped light-mode amber/peach styling, vertically centered step badges, and a title-only 32px note icon with full-width description. Job shortcut keys remain unchanged; Center and right-sidebar Related Video(s) headings reuse the same count-aware heading renderer and video category icon red (#df3d4d); job shortcut label remains count-aware. Related Tools rows before Documents reuse shared modal and tool icon; conditional tools shortcut shares existing scroll and selection logic. Mobile odd shortcut counts fill the last row; desktop uses one row when the available content width permits, otherwise balanced rows; source order and scroll targets unchanged. Removed obsolete qualification-specific layout attributes. Six detail sections use shared responsive section and heading spacing; no JSX or interaction changes. UI audit: 35 distinct rendered component types; SDK (21): AdmitCardIcon, ResultIcon, Button, ArrowRightIcon, ChevronRightIcon, ExaminationIcon, LinkIcon, VideoIcon, FileTextIcon, UsersIcon, MonitorIcon, MapPinIcon, UserIcon, CalendarIcon, InfoCircleIcon, WalletIcon, NotesIcon, TableIcon, GuideIcon, ClipboardIcon, ToolsIcon; app-local (12): RelatedTools, UtilityWorkspace, VideosSection, CategoryGrid, CategoryBadge, PortalFooter, PortalContentNotFound, PostEngagementActions, PostCommentsSection, PostFAQSection, NewsletterSubscribeButton, PortalSidebarSkeleton; Next.js (2): Link, Image. CSS mapping: PortalPostDetail.css (535 selector-list blocks, 421 distinct, 114 repeat occurrences; whitespace-normalized count); UpdatesSection.css (151 blocks, 122 distinct, 29 repeat occurrences). Shared VideosSection.css layout and video card/language styling in organized VideoCard.css. Includes responsive repeats; full cascade and legacy component cleanup remain pending. Existing SDK icons and Button reused; existing UtilityWorkspace and utilities.css reused. Post headers retain the localized category badge, including Tools; sidebar tool rows use registered ToolIcon, including non-interactive tools. Embedded tools retain their own individual icons. Public linked-tool section uses localized Suggested Tool/Tools labels without changing relationship metadata. Right-sidebar Tools lists show up to eight most-viewed eligible tools with localized total count; current-post exclusion, other categories and layouts retained. Tool detail H1 retains the admin-entered title; browser tab formatting is handled separately in SEO metadata. Extended deadline badge expires using the revised India deadline; historical dates retained. Render exam-specific metadata, translated optional sections and reciprocal related posts. Existing common sections retained; browser verification pending. Job linked exam cards use only published exam summary dates; all parent exam-related dates hidden when linked, retained otherwise. Existing Link and SDK ArrowRightIcon retained; SDK Card reviewed, existing table wrapper reused for compact date semantics. Runtime verification pending. Exam posts reuse job summary grid, existing card/table/heading/shortcut styles and existing shared dates, links, requirements, tools and videos. Conditional linked recruitment/admit/result cards and independent groups, fees, patterns and translated sections. Legacy official website merged into links without duplication. No new UI types or CSS selectors; browser verification pending. Workflow detail pages revalidate on window focus and accept newer public list snapshots by update timestamp; admin previews and unrelated categories retain existing selection. No new UI or CSS selectors. Runtime verification pending. Compact linked exam cards show clickable title, localized type and exam dates only; all exam-related titles link to their target. Exam-only shortcut packing reuses existing SDK Button and shared styles. Existing job shortcuts and date separation retained. Browser verification pending. Linked exam card consumes the full published examination schedule without a second date-type filter; original parent filtering, localized date rendering and all existing UI/CSS mappings retained. No new UI or CSS selectors. Runtime verification pending. Admit Card and Result reuse Exams summary grid, compact shortcuts, multilingual instruction cards, date format renderer and grouped links (deduplicated legacy URLs), requirements and clickable related cards. No new SDK UI types or CSS selectors. Runtime pending. Job linked examination cards and direct child cards display published admit-card/result dates and links; unambiguous superseded expected dates hidden, multi-session schedules retained. Shared table/date/links CSS, no new UI types. Runtime pending. Shared post quick links use stable English URL fragments, history pushState and hash/popstate restoration after delayed content. Existing Job/Exam buttons retained; other categories use conditional shared section shortcuts and existing styles. No new CSS or SDK component types. Runtime verification pending. All seven related-post header navigation links use a dedicated borderless text style with SDK ChevronRightIcon; external action buttons and title links retained. Responsive dark/light and reduced-motion styles; browser verification pending. All seven linked-post headers now use one full-width Link with blue title and SDK ChevronRightIcon, no translated View labels or nested links. Job exam/child cards separated by 12px within each exam group. External date/link actions unchanged; browser verification pending. Existing SDK ExaminationIcon now used for Examination Details and its shortcut; existing CategoryBadge and canonical localized category titles reused before linked titles in all seven workflow headers. No new UI component type apart from ExaminationIcon; compact wrapping layout only. Browser verification pending. Shared localized Full Details label precedes existing chevron at all seven related-post headers; single Link per header, existing category badge and external action links retained. No new SDK or custom component types. Runtime verification pending. Linked exam header removes redundant exam-type subtitle and wrapper; actual exam detail metadata remains unchanged. Related exam, admit card and result table labels match Important Dates typography through scoped CSS. No new UI component types. Runtime verification pending. Shared quick-link URL fragments retain their public and legacy names while internal IDs prevent native anchor jumps. Initial hash navigation resets shell scroll before paint and after load, then animates after two frames; history, late content and reduced-motion support retained. No UI or CSS selector changes; browser verification pending. Shared linked workflow table renders dates first then active HTTP(S) links grouped by group_key, with duplicate destinations within a group removed and distinct saved purposes retained. Job linked exams and related exams share admit/result renderer. Main sections, mobile header and SDK components unchanged. Runtime pending. Job sequence now places vacancies/qualification before age and fee groups, then Important Dates, Important Links, connected Examination Details, Documents and Suggested Tools. Existing responsive measurement covers both summary grids; Quick Links follow date/link/exam order. Other categories keep original section positions and all hashes remain unchanged. No new UI components or CSS selectors. Runtime verification pending. Exams-only sequence and seven conditional quick links; new stable admit-card-details/result-details targets use existing hash animation and SDK category icons. Related updates follow Important Links, documents precede instructions/guides/tools. Other categories keep existing placement; scoped typography only. Runtime pending. Exams-only Important Dates moved directly before Important Links; shared date section markup, conditional visibility, hashes, quick links and other categories unchanged. No new UI or CSS selectors. Browser verification pending. Exam-only syllabus prefixes bolded without rewriting text; numbered application instructions retain saved numbering and multiline content with plain-text fallback. Pattern totals semantic row heading, group duration title and summary alignment improved. Existing SDK controls reused; no new component types. Runtime pending. Admit Cards only: related examination moved ahead of details, dates adjacent to links, published result after links, credentials/download then documents/instructions/guides/tools. Seven conditional shortcuts with existing SDK AdmitCardIcon and ResultIcon; hash targets retained. Reused examination typography and shared numbered instructions renderer; other category sequences retained. No new UI component types or CSS selectors; runtime verification pending. Removed duplicate GuideIcon in How to Download; result heading retains its single icon and localized label. No component or CSS count changes; browser verification pending. Results sequence places existing related recruitment/examination/admit card sections before result metadata, then dates/links, credentials/check instructions, documents, instructions/guides/tools, videos/comments/FAQs. Six conditional Results shortcuts; trophy heading and Details icon; numbered steps reuse existing renderer. Shared exam styling now covers all three workflow categories. Parent relation rules, hashes and other categories unchanged. Runtime verification pending. Dedicated scheme details, benefits, eligibility/exclusions, fees, legacy and structured documents, dates, links, application/approval/payment/renewal/instructions, support and related content. Seven conditional shortcuts; existing shared tables, grids, CSS, icons and numbered instructions reused. No new UI types or selectors. Runtime pending. Scheme benefits grid uses shared responsive measurement; visible state/district, support website and condition lists reuse existing components. Scheme rows render in an independent responsive grid; scheme-only inferred numbered steps, process paragraphs and notice/support styles; shared requirements omit entirely empty Type/Details columns. Existing SDK icons and shared renderers retained; no new SDK UI types. Runtime pending. GuideContentSection and GuideSectionImage render 12 section types using shared headings, tables, cards, numbered steps, icons, safe HTTPS image URLs and stable native section anchors. Legacy body preserved. Two new app-local components, no new SDK types. Runtime pending. Guide-only public redesign: compact reading/source metadata, collapsible numbered contents, distinct SDK AlertCircle/CheckCircle/Clock/Image/List icons, per-type lists, graceful image failures and no duplicate step captions. Two existing local renderers retained; one helper for icon selection. Runtime pending. Guide plain HTTP(S) URLs and Markdown-style links render as React anchors in body, steps, lists and table values; explicit notice markers bypass global list reset. First right-sidebar video thumbnail eager, other related videos remain lazy. No new dependencies or SDK components. Runtime pending. Existing shared BackToTop mounts only for loaded public posts in the six allowed categories, not previews or missing posts; no CSS changes. Runtime pending. Quick Links navigation excluded from Videos and Tools post details; other six categories and all existing content sections unchanged. No new UI/CSS selectors; runtime pending. GuideSectionIcon is a static module-level component rendering the same SDK icons, with unchanged size and color; replaces dynamic component selection to satisfy hooks lint. No CSS changes. Runtime pending. Removed duplicate FAQ translation key, retaining the effective long heading. Public JSON-LD adds breadcrumbs, conservative video metadata and WebPage for tools, suppresses expired/unknown job deadlines and preserves preview exclusion. Original video upload date unavailable; no invented dates. Runtime pending. Quick Use post analytics source tracking; runtime checks pending. All public categories refresh detail data in place on revision/focus/write; viewer-scoped requests, authoritative 404 and unchanged preview/workspace. No new UI types or CSS selectors. Runtime pending. Module encapsulation: REQUIRED_DOCUMENT_CATEGORY_LABELS are now private; implementation and internal references unchanged. No UI/CSS changes; local verification pending. Existing createPostSlug export delegates to identical shared slugify; UI/CSS unchanged. Shared detail/FAQ/tool localization helper preserves whitespace and fallback order. Shared post presentation helper; existing date and route policy retained; local regression pending. React E: stable selected-detail identity and ordered category grouping; regression verification pending.
 */
"use client";

import { qualificationLayout, requirementsByPost, splitRequirement, vacancyGroups } from "./vacancy-layout";
import { beginPortalProgress } from "../../../lib/portal-progress";
import { getPortalText } from "../../../i18n/dictionaries/portal-dictionary";
import { withOutboundUtm } from "../utils/outbound-utm";

import { schemeGovernmentLabels, schemeCategoryLabels, schemeStatusLabels, schemeModeLabels, schemeGovernment, schemeCategory } from "../../scheme/scheme-copy";
import { examTypeLabels, examModeLabels, examStatusLabels, examStageLabels, examApplicationModeLabels, examQuestionTypeLabels } from "../../examination/exam-copy";

import { useParams } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "shivanya-auth";
import Link from "next/link";
import { formatPublicPostDate, selectPostDetailItem, groupPostRows } from "../../../lib/post-presentation";
import Image from "next/image";
import { getArticleImageUrl } from "../../../lib/article-image";
import { useEffect, useMemo, useRef, useState , useLayoutEffect} from "react";
import { usePortalData, mapPost, type ApiPost, type ImportantDate, type Item, type JobPost, type JobDetails, type PostFAQ, type RelatedPortalPost, type WorkflowUpdate, guideSectionTypes, type GuideSection, type GuideText, type GuideSectionItem } from "../data/portal-data";
import { usePortalLanguage } from "../context/PortalLanguageContext";
import { PortalFooter } from "../layout/footer/PortalFooter";
import { BackToTop } from "../layout/BackToTop";
import { isBackToTopPostCategory } from "../layout/back-to-top";
import { PortalContentNotFound } from "./PortalContentNotFound";
import { UtilityWorkspace } from "../../tools/UtilityWorkspace";
import { RelatedTools } from "../../tools/RelatedTools";
import { getInteractiveUtility, localizeToolInstructions, getSidebarToolCountLabel } from "../../tools/utilities";
import "./../../../styles/legacy/components/portal/post/PortalPostDetail.css";
import {
  CategoryGrid,
  CategoryBadge,
  getPortalApiUrl,
  getCategoryTitle,
  STATIC_PORTAL_CATEGORIES,
  type Language as CategoryLanguage,
} from "../category/CategoryGrid";
import { useImportantLinks } from "../utils/useImportantLinks";
import { getBaseText } from "../../../i18n/dictionaries/base";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  Button,
  CheckCircleIcon,
  ClockIcon,
  ImageIcon,
  ListIcon,
  ChevronRightIcon,
  CalendarIcon,
  ClipboardIcon,
  ExaminationIcon,
  AdmitCardIcon,
  ResultIcon,
  FileTextIcon,
  GuideIcon,
  InfoCircleIcon,
  LinkIcon,
  MapPinIcon,
  MonitorIcon,
  NotesIcon,
  TableIcon,
  ToolsIcon,
  UserIcon,
  UsersIcon,
  VideoIcon,
  WalletIcon,
} from "shivanya-ui";
import { getVideoLanguageLabels, getVideoProvider } from "../../videos/VideoCard";
import { GuideCompletion } from "../../analytics/GuideCompletion";
import { AdSenseArticle } from "../../advertising/AdSenseArticle";
import { MeasuredYouTube } from "../../analytics/MeasuredYouTube";
import { VideosSection } from "../../videos/VideosSection";
import { buildVideoStructuredData, getVideoPublicationDate, getYouTubeThumbnail, isPublicVideoAvailable, validVideoUrl } from "../../../lib/video-availability";
import { POST_PAGE_USEFUL_LINKS_DISPLAY_LIMIT } from "../utils/important-links-config";
import {
  NOT_FOUND_RECOMMENDATIONS_LIMIT,
  getNotFoundRecommendationText,
} from "./not-found-recommendations-config";
import "./../../../styles/legacy/components/portal/home/UpdatesSection.css";
import { authenticatedFetch, recordPostView, subscribePortalDataChanges } from "../../../lib/authenticated-fetch";
import { slugify } from "../../../lib/slugify";
import { getLocalizedText } from "../utils/post-display";
import { PostCommentsSection } from "./PostCommentsSection";
import { PostFAQSection } from "./PostFAQSection";
import { PostEngagementActions } from "./PostEngagementActions";
import { PortalSidebarSkeleton } from "./PortalSidebarSkeleton";
import { NewsletterSubscribeButton } from "./NewsletterSubscribeButton";
import { POST_DETAIL_SIDEBAR_CATEGORY_ORDER } from "./post-sidebar-config";
import { isPortalCategoryEnabled } from "../../../features/category-access";
import { SidebarListingBadge } from "../utils/SidebarListingBadge";
import { selectSmartSidebarPosts } from "../utils/sidebar-smart-sort";
import { getJobApplicationDeadline, getJobDeadlineStatus, hasActiveExtendedDeadline } from "../utils/job-deadline";

export type CategorySlug =
  | "jobs"
  | "schemes"
  | "exams"
  | "results"
  | "admit-cards"
  | "guides"
  | "videos"
  | "tools";

const categoryTypes: Record<Exclude<CategorySlug, "videos">, string> = {
  jobs: "job",
  schemes: "scheme",
  exams: "examination",
  results: "result",
  "admit-cards": "admit",
  guides: "guide",
  tools: "tool",
};

const categoryItemTypes: Record<CategorySlug, Item["type"]> = {
  jobs: "job",
  schemes: "scheme",
  exams: "examination",
  results: "result",
  "admit-cards": "admit",
  guides: "guide",
  videos: "video",
  tools: "tool",
};

function getYouTubeEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    let id: string | null = null;
    if (host === "youtu.be") id = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
    else if (["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)) {
      if (parsed.pathname === "/watch") id = parsed.searchParams.get("v");
      else {
        const parts = parsed.pathname.split("/").filter(Boolean);
        if (["embed", "shorts", "live"].includes(parts[0]) && parts[1]) id = parts[1];
      }
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id)
      ? `https://www.youtube-nocookie.com/embed/${id}?rel=0`
      : null;
  } catch {
    return null;
  }
}

function getYouTubeThumbnailUrl(url?: string | null): string | null {
  const embedUrl = getYouTubeEmbedUrl(url);
  const videoId = embedUrl?.match(/\/embed\/([A-Za-z0-9_-]{11})/)?.[1];
  return videoId ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` : null;
}

function isDirectVideoUrl(url?: string | null): boolean {
  return Boolean(url && /\.(mp4|webm|ogg)(?:$|[?#])/i.test(url));
}

export const createPostSlug = slugify;

function formatDetailDate(value: string, language: string) {
  return formatPublicPostDate(value, language, "long");
}

function formatEditorialDate(value: string, language: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
  }).format(date);
}


function formatTime(value: string | null | undefined, language: string) {
  if (!value) return "";
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  const locale =
    language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN";
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(locale, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatMonthYear(
  month?: number | null,
  year?: number | null,
  language = "en",
) {
  if (!month || !year || month < 1 || month > 12) return "";
  const locale =
    language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN";
  return new Date(year, month - 1, 1).toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });
}

function renderImportantDateValue(entry: ImportantDate, language: string) {
  if (entry.date_format === "announced_later") return language === "mr" ? "नंतर जाहीर केले जाईल" : language === "hi" ? "घोषित किया जाएगा" : "To be announced";
  if (entry.date_format === "tentative") return `${formatDetailDate(entry.date || "", language)} (${language === "mr" ? "संभाव्य" : language === "hi" ? "संभावित" : "Tentative"})${entry.time ? ` (${formatTime(entry.time, language)})` : ""}`;
  const withTime = entry.date_format === "revised_with_time";
  if (entry.date_format === "range") {
    const start = formatDetailDate(entry.start_date || "", language);
    const end = formatDetailDate(entry.end_date || "", language);
    return start && end ? (
      <>
        {start} – {end}
      </>
    ) : (
      start || end
    );
  }

  if (entry.date_format === "month_year") {
    const monthYears = entry.month_years?.length
      ? entry.month_years
      : entry.month && entry.year
        ? [{ month: entry.month, year: entry.year }]
        : [];

    const validEntries = monthYears.filter(
      (item) => item.month >= 1 && item.month <= 12 && item.year,
    );

    if (!validEntries.length) return "";

    const years = [...new Set(validEntries.map((item) => item.year))];

    if (years.length === 1) {
      const months = validEntries.map((item) =>
        new Date(item.year, item.month - 1, 1).toLocaleDateString(
          language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN",
          { month: "long" },
        ),
      );

      return `${months.join(" / ")} ${years[0]}`;
    }

    return validEntries
      .map((item) => formatMonthYear(item.month, item.year, language))
      .join(" / ");
  }

  if (entry.date_format === "revised" || withTime) {
    const oldDate = formatDetailDate(entry.old_date || "", language);
    const newDate = formatDetailDate(entry.new_date || "", language);
    const oldTime = withTime ? formatTime(entry.old_time, language) : "";
    const newTime = withTime ? formatTime(entry.new_time, language) : "";
    return (
      <>
        <s>
          {oldDate}
          {oldTime ? ` (${oldTime})` : ""}
        </s>
        {" → "}
        <strong>
          {newDate}
          {newTime ? ` (${newTime})` : ""}
        </strong>
      </>
    );
  }

  const date = formatDetailDate(entry.date || "", language);
  const time = formatTime(entry.time, language);
  return (
    <>
      {date}
      {time ? ` (${time})` : ""}
    </>
  );
}

const jobExamDateTypes = new Set(["preliminary_exam", "main_exam", "other_exam", "exam_date",
  "admit_card", "answer_key", "objection_window", "result", "interview", "physical_test",
  "document_verification", "exam_city", "skill_test", "counselling"]);

function getLinkedExamDates(exam: RelatedPortalPost): ImportantDate[] {
  const summary = exam.examination_summary;
  // The linked examination owns these dates. Keep its complete published
  // schedule; the job-only filter below is solely for the parent job's dates.
  const dates = removeSupersededExpectedDates(summary?.important_dates || [], (summary?.updates || []).filter(update => isPortalCategoryEnabled(update.category_slug)));
  if (summary?.event_date && !dates.some(entry => ["preliminary_exam", "main_exam", "other_exam", "exam_date"].includes(entry.date_type))) {
    return [...dates, {date_type: "exam_date", date_format: "single", label_en: "Examination Date", label_mr: "परीक्षेची तारीख", label_hi: "परीक्षा की तिथि", date: summary.event_date}];
  }
  return dates;
}

function removeSupersededExpectedDates(dates: ImportantDate[], updates: WorkflowUpdate[]) {
  const expected = new Set(["announced_later", "tentative", "month_year"]);
  return dates.filter(entry => {
    if (!["admit_card", "result", "answer_key"].includes(entry.date_type) || !expected.has(entry.date_format)) return true;
    const matching = dates.filter(row => row.date_type === entry.date_type);
    const actual = updates.flatMap(update => update.important_dates || []).filter(row => row.date_type === entry.date_type && !expected.has(row.date_format));
    // Multiple sessions are ambiguous: keep the original schedule rather than
    // deleting an expected date for a different session.
    return matching.length !== 1 || actual.length !== 1;
  });
}

function renderLinkedWorkflowTable(title: string, dates: ImportantDate[], links: WorkflowUpdate["important_links"], language: string) {
  const groups = new Map<string, { label: string; actions: WorkflowUpdate["important_links"] }>();
  links.forEach(link => {
    if (link.is_active === false || !/^https?:\/\//i.test(link.url)) return;
    const label = getLocalizedText(language, link.name_en, link.name_mr, link.name_hi);
    const key = link.group_key ? `group-${link.group_key}` : `legacy-${JSON.stringify([link.name_en, link.name_mr, link.name_hi, link.url])}`;
    let group = groups.get(key);
    if (!group) {
      group = { label, actions: [] };
      groups.set(key, group);
    }
    if (!group.actions.some(action => action.url === link.url)) group.actions.push(link);
  });
  if (!dates.length && !groups.size) return null;
  const fallback = { en: "Click Here", mr: "येथे क्लिक करा", hi: "यहाँ क्लिक करें" }[language as "en" | "mr" | "hi"] || "Click Here";
  return (
    <table className="portal-post-wise-table" aria-label={title}>
      <tbody>
        {dates.map((entry, index) => renderJobExamDateRow(entry, language, index))}
        {Array.from(groups, ([key, group]) => (
          <tr key={`link-${key}`}>
            <th scope="row">{group.label}</th>
            <td>
              <div className="portal-important-link-actions">
                {group.actions.map(action => (
                  <a className="portal-important-link-action" href={withOutboundUtm(action.url, "post_important_links")} key={action.url} target="_blank" rel="noopener noreferrer">
                    {getLocalizedText(language, action.action_text_en, action.action_text_mr, action.action_text_hi) || fallback}
                    <span className="portal-important-link-arrow" aria-hidden="true"><ArrowRightIcon size={14} /></span>
                  </a>
                ))}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function renderWorkflowUpdateRows(update: WorkflowUpdate, language: string) {
  return renderLinkedWorkflowTable(getLocalizedText(language, update.title_en, update.title_mr, update.title_hi) || update.slug, update.important_dates || [], update.important_links || [], language);
}

function renderExamSyllabusText(value: string) {
  return value.split(/\r?\n/).map((line, index) => {
    const heading = line.match(/^([^:\n]{1,80})(:)(?!\/\/)(.*)$/);
    return (
      <span key={index}>
        {index > 0 ? "\n" : null}
        {heading && heading[1].trim() ? <><strong>{heading[1]}{heading[2]}</strong>{heading[3]}</> : line}
      </span>
    );
  });
}

function getExamApplicationSteps(value: string) {
  const steps: { number: string; text: string }[] = [];
  for (const line of value.trim().split(/\r?\n/)) {
    const match = line.match(/^\s*([0-9०-९]+)[.)]\s+(.+)$/);
    if (match) steps.push({ number: match[1], text: match[2] });
    else if (steps.length) steps[steps.length - 1].text += "\n" + line;
    else return [];
  }
  return steps;
}

function renderNumberedExamInstructions(value: string, inferSteps = false) {
  const explicitSteps = getExamApplicationSteps(value);
  const steps = explicitSteps.length || !inferSteps ? explicitSteps : value.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map((line, index) => ({
    number: String(index + 1),
    text: line.replace(/^(?:[•●▪-]\s+|[0-9०-९]+[.)]\s+)/, ""),
  }));
  return steps.length ? (
    <ol className="portal-exam-application-steps" role="list">
      {steps.map((step, index) => (
        <li key={index}>
          <span className="portal-exam-step-number">{step.number}</span>
          <span className="portal-exam-step-text">{step.text}</span>
        </li>
      ))}
    </ol>
  ) : <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: 0 }}>{value}</p>;
}

function guideText(row: GuideText, field: "title" | "body", language: string) {
  return getLocalizedText(language, row[`${field}_en`], row[`${field}_mr`], row[`${field}_hi`]);
}

function guideLinkParts(value: string): { text: string; href?: string }[] {
  const parts: { text: string; href?: string }[] = [];
  const pattern = /\[([^\]\r\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"'\[\]]+)/gi;
  let offset = 0;
  for (const match of value.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > offset) parts.push({ text: value.slice(offset, start) });
    const rawUrl = match[2] || match[3];
    let href = rawUrl;
    if (!match[2]) {
      href = href.replace(/[.,!?;:।]+$/, "");
      while (href.endsWith(")") && (href.match(/\)/g)?.length || 0) > (href.match(/\(/g)?.length || 0)) href = href.slice(0, -1);
      href = href.replace(/[.,!?;:।]+$/, "");
    }
    try {
      const parsed = new URL(href);
      if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname || parsed.username || parsed.password) throw new Error("Invalid link");
      parts.push({ text: match[1] || href, href });
      if (!match[2] && href.length < rawUrl.length) parts.push({ text: rawUrl.slice(href.length) });
    } catch {
      parts.push({ text: match[0] });
    }
    offset = start + match[0].length;
  }
  if (offset < value.length) parts.push({ text: value.slice(offset) });
  return parts;
}

function renderGuideText(value: string) {
  return guideLinkParts(value).map((part, index) => part.href
    ? <a key={index} className="portal-guide-inline-link" href={withOutboundUtm(part.href, "guide_inline")} target="_blank" rel="noopener noreferrer">{part.text}</a>
    : part.text);
}

function WorkflowGuidePoints({ value, numbered = false }: { value: string; numbered?: boolean }) {
  const lines = value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const explicitSteps = numbered ? getExamApplicationSteps(value) : [];
  const items = explicitSteps.length ? explicitSteps.map(step => step.text) : lines.map(line => line.replace(/^(?:[•●▪-]\s+|[0-9०-९]+[.)]\s+)/, ""));
  return <div className="portal-education-post-card portal-guide-list">
    {numbered ? <ol className="portal-exam-application-steps" role="list">{items.map((item, index) => <li key={index}><span className="portal-exam-step-number" aria-hidden="true">{index + 1}</span><div className="portal-exam-step-text"><p className="portal-guide-text">{renderGuideText(item)}</p></div></li>)}</ol>
      : <ul className="portal-guide-point-list" role="list">{items.map((item, index) => <li key={index}><span className="portal-guide-point-marker" aria-hidden="true">•</span><div><p className="portal-guide-text">{renderGuideText(item)}</p></div></li>)}</ul>}
  </div>;
}

function guideHeading(section: GuideSection, language: CategoryLanguage) {
  return guideText(section, "title", language) || guideSectionTypes[section.type]?.[language] || "";
}

function FeaturedArticleImage({ source, title }: { source?: string; title: string }) {
  const [failed, setFailed] = useState("");
  const url = getArticleImageUrl(source);
  if (!url || failed === url) return null;
  return <Image src={url} alt={title} className="portal-post-image" width={1200} height={675}
    style={{ width: "100%", height: "auto", maxHeight: 480, aspectRatio: "16 / 9", objectFit: "contain" }}
    unoptimized loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(url)} />;
}

function GuideSectionImage({ item, language, inline = false }: {item: GuideSectionItem; language: string; inline?: boolean}) {
  const [failedUrl, setFailedUrl] = useState("");
  const url = item.image_url?.trim() || "";
  const title = guideText(item, "title", language);
  const failed = !getArticleImageUrl(url) || failedUrl === url;
  if (failed && inline) return null;
  if (failed) return <div className="portal-guide-image-unavailable">
    <ImageIcon size={24} color="current" decorative />
    <span>{{en: "Image unavailable", mr: "चित्र उपलब्ध नाही", hi: "चित्र उपलब्ध नहीं है"}[language as CategoryLanguage]}</span>
    {title && <small>{title}</small>}
  </div>;
  return <figure className="portal-guide-image">
    {/* eslint-disable-next-line @next/next/no-img-element -- Admin-entered HTTPS screenshots can use arbitrary external hosts. */}
    <img src={url} alt={title || ""} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailedUrl(url)} />
    {!inline && title && <figcaption>{title}</figcaption>}
  </figure>;
}

function GuideSectionIcon({ type }: { type: GuideSection["type"] }) {
  const props = { size: 18, color: "current", decorative: true } as const;
  if (type === "table" || type === "comparison") return <TableIcon {...props} />;
  if (type === "steps") return <GuideIcon {...props} />;
  if (type === "checklist" || type === "tips") return <CheckCircleIcon {...props} />;
  if (type === "warning" || type === "troubleshooting") return <AlertCircleIcon {...props} />;
  if (type === "image" || type === "gallery") return <ImageIcon {...props} />;
  if (type === "bullets") return <ListIcon {...props} />;
  return type === "info" ? <InfoCircleIcon {...props} /> : <FileTextIcon {...props} />;
}

function GuideContentSection({ section, language }: {section: GuideSection; language: CategoryLanguage}) {
  const title = guideHeading(section, language);
  const body = guideText(section, "body", language);
  const items = section.items || [];
  const columns = section.columns || [];
  const rows = section.rows || [];
  const visibleColumns = columns.map((column, index) => ({column, index})).filter(({column, index}) => guideText(column, "title", language) || rows.some(row => guideText(row.cells[index] || {}, "body", language)));
  const table = section.type === "table" || section.type === "comparison";
  const images = section.type === "image" || section.type === "gallery";
  const list = ["steps", "bullets", "checklist", "troubleshooting"].includes(section.type);
  const notice = ["info", "tips", "warning"].includes(section.type);
  const noticeLines = section.type === "tips" || section.type === "warning" ? body.split(/\r?\n/).map(line => line.trim()).filter(Boolean) : [];
  return <section id={`guide-section-${section.id}`} className={`portal-post-wise-details portal-guide-content-section portal-guide-${section.type}${notice ? " portal-guide-notice" : ""}`}>
    <h2><GuideSectionIcon type={section.type} /> {title}</h2>
    {noticeLines.length > 0 ? <ul className="portal-guide-notice-list" role="list">{noticeLines.map((line,index) => <li key={index}><span className="portal-guide-notice-marker" aria-hidden="true">•</span><span>{renderGuideText(line.replace(/^(?:[•●▪-]\s+|[0-9०-९]+[.)]\s+)/, ""))}</span></li>)}</ul> : body && <p className="portal-guide-text">{renderGuideText(body)}</p>}
    {table && visibleColumns.length > 0 && rows.length > 0 && <div className="portal-post-wise-table-wrap"><table className="portal-post-wise-table">
      {visibleColumns.some(({column}) => guideText(column, "title", language)) && <thead><tr>{visibleColumns.map(({column,index}) => <th scope="col" key={index}>{guideText(column, "title", language)}</th>)}</tr></thead>}
      <tbody>{rows.map((row, index) => <tr key={index}>{visibleColumns.map(({index: columnIndex}) => <td className="portal-guide-text" key={columnIndex}>{renderGuideText(guideText(row.cells[columnIndex] || {}, "body", language) || "—")}</td>)}</tr>)}</tbody>
    </table></div>}
    {list && items.length > 0 && <div className="portal-education-post-card portal-guide-list">
      {section.type === "steps" ? <ol className="portal-exam-application-steps" role="list">{items.map((item, index) => <li key={index}>
        <span className="portal-exam-step-number" aria-hidden="true">{index + 1}</span>
        <div className="portal-exam-step-text">{guideText(item, "title", language) && <strong>{guideText(item, "title", language)}</strong>}{guideText(item, "body", language) && <p className="portal-guide-text">{renderGuideText(guideText(item, "body", language))}</p>}<GuideSectionImage item={item} language={language} inline /></div>
      </li>)}</ol> : <ul className="portal-guide-point-list" role="list">{items.map((item,index) => <li key={index}>
        <span className="portal-guide-point-marker" aria-hidden="true">{section.type === "checklist" ? <CheckCircleIcon size={17} color="current" decorative /> : section.type === "troubleshooting" ? <AlertCircleIcon size={17} color="current" decorative /> : "•"}</span>
        <div>{guideText(item,"title",language) && <strong>{guideText(item,"title",language)}</strong>}{guideText(item,"body",language) && <p className="portal-guide-text">{renderGuideText(guideText(item,"body",language))}</p>}</div>
      </li>)}</ul>}
    </div>}
    {images && <div className={`portal-guide-images${section.type === "gallery" ? " is-gallery" : ""}`}>{items.map((item,index) => <div key={index}><GuideSectionImage item={item} language={language}/>{guideText(item,"body",language) && <p className="portal-guide-text">{renderGuideText(guideText(item,"body",language))}</p>}</div>)}</div>}
  </section>;
}

function renderSchemeConditions(value: string, excluded = false, bullets = false) {
  const lines = value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (lines.length < 2) return <p className="portal-exam-syllabus-text">{value}</p>;
  return <ul className={`portal-scheme-condition-list${excluded ? " is-excluded" : ""}`}>{lines.map((line, index) => (
    <li key={index}><span aria-hidden="true" className="portal-scheme-condition-marker">{bullets ? "•" : excluded ? "×" : "✓"}</span><span>{line.replace(/^(?:[•●▪-]\s+|[0-9०-९]+[.)]\s+)/, "")}</span></li>
  ))}</ul>;
}

function getVisibleJobDates(jobDates: ImportantDate[], hasLinkedExams: boolean): ImportantDate[] {
  return hasLinkedExams ? jobDates.filter(entry => !jobExamDateTypes.has(entry.date_type)) : jobDates;
}

function renderJobExamDateRow(entry: ImportantDate, language: string, index: number) {
  const revised = entry.date_format === "revised" || entry.date_format === "revised_with_time";
  return (
    <tr key={entry.id ?? `${entry.date_type}-${index}`} className={revised ? "is-revised" : undefined}>
      <th scope="row">{getLocalizedText(language, entry.label_en, entry.label_mr, entry.label_hi) || detailLabelFallback(entry.date_type)}
        {getLocalizedText(language, entry.description_en, entry.description_mr, entry.description_hi) && <p className="portal-important-date-description">{getLocalizedText(language, entry.description_en, entry.description_mr, entry.description_hi)}</p>}
      </th>
      <td><div className="portal-important-date-value">{revised ? <>
        <s>{formatDetailDate(entry.old_date || "", language)}{entry.date_format === "revised_with_time" && entry.old_time ? ` (${formatTime(entry.old_time, language)})` : ""}</s>
        <strong>{formatDetailDate(entry.new_date || "", language)}{entry.date_format === "revised_with_time" && entry.new_time ? ` (${formatTime(entry.new_time, language)})` : ""}</strong>
      </> : renderImportantDateValue(entry, language)}</div></td>
    </tr>
  );
}

const detailLabels = {
  videoPublished: { en: "Video Published", mr: "व्हिडिओ प्रकाशित", hi: "वीडियो प्रकाशित" },
  schemeDetails: { en: "Scheme Details", mr: "योजनेचा तपशील", hi: "योजना विवरण" },
  schemeBenefits: { en: "Scheme Benefits", mr: "योजनेचे लाभ", hi: "योजना के लाभ" },
  schemeEligibility: { en: "Eligibility Criteria", mr: "पात्रता निकष", hi: "पात्रता मानदंड" },
  schemeApply: { en: "How to Apply", mr: "अर्ज कसा करावा", hi: "आवेदन कैसे करें" },
  examPattern: { en: "Examination Pattern", mr: "परीक्षेचे स्वरूप", hi: "परीक्षा प्रारूप" },
  examSyllabus: { en: "Syllabus", mr: "अभ्यासक्रम", hi: "पाठ्यक्रम" },
  examInstructions: { en: "Important Instructions", mr: "महत्त्वाच्या सूचना", hi: "महत्वपूर्ण निर्देश" },
  workflowDownload: { en: "How to Download", mr: "डाउनलोड कसे करावे", hi: "डाउनलोड कैसे करें" },
  workflowCredentials: { en: "Required Credentials", mr: "आवश्यक माहिती", hi: "आवश्यक जानकारी" },
  content: { en: "Content", mr: "माहिती", hi: "जानकारी" },
  toolWorkspace: { en: "Tool", mr: "साधन", hi: "टूल" },
  totalPostsUnit: {
    en: "Posts",
    mr: "जागा",
    hi: "पद",
  },
  postNumber: {
    en: "Post No.",
    mr: "पद क्र.",
    hi: "पद क्र.",
  },
  post: {
    en: "Post",
    mr: "पद",
    hi: "पद",
  },
  postName: {
    en: "Name of the Post",
    mr: "पदाचे नाव",
    hi: "पद का नाम",
  },
  feeNote: {
    en: "Application Fee Note",
    mr: "अर्ज शुल्क सूचना",
    hi: "आवेदन शुल्क संबंधी सूचना",
  },
  upTo: {
    en: "Up to",
    mr: "पर्यंत",
    hi: "अधिकतम",
  },
  posted: {
    en: "Posted",
    mr: "प्रकाशित दिनांक",
    hi: "प्रकाशित तिथि",
  },
  lastUpdated: {
    en: "Updated",
    mr: "अपडेट",
    hi: "अपडेट",
  },
  views: { en: "views", mr: "दृश्ये", hi: "व्यू" },
  eventDate: {
    en: "Event date",
    mr: "कार्यक्रमाची तारीख",
    hi: "कार्यक्रम की तारीख",
  },
  start: { en: "Start", mr: "सुरुवात", hi: "शुरुआत" },
  end: { en: "End", mr: "समाप्ती", hi: "समाप्ति" },
  advertisementNo: {
    en: "Advertisement No.",
    mr: "जाहिरात क्रमांक",
    hi: "विज्ञापन संख्या",
  },
  subtotal: { en: "Subtotal", mr: "उपएकूण", hi: "उप-योग" },
  total: { en: "Total Posts", mr: "एकूण पदे", hi: "कुल पद" },
  vacancy: { en: "Vacancy", mr: "रिक्त पद", hi: "रिक्ति" },
  vacancies: { en: "Vacancies", mr: "रिक्त पदे", hi: "रिक्तियां" },
  vacanciesShort: { en: "Vac.", mr: "रिक्त", hi: "रिक्त" },
  department: { en: "Department", mr: "विभाग", hi: "विभाग" },
  examinationName: {
    en: "Name of the Examination",
    mr: "परीक्षेचे नाव",
    hi: "परीक्षा का नाम",
  },
  postDetails: {
    en: "Name of the Post & Details",
    mr: "पदाचे नाव आणि तपशील",
    hi: "पद का नाम और विवरण",
  },
  qualification: {
    en: "Educational Qualification",
    mr: "शैक्षणिक पात्रता",
    hi: "शैक्षणिक योग्यता",
  },
  postDetailsSuffix: { en: " & Post Details", mr: " आणि पदाचा तपशील", hi: " और पद का विवरण" },
  jobLocation: {
    en: "Job location",
    mr: "नोकरीचे ठिकाण",
    hi: "नौकरी का स्थान",
  },
  ageLimit: { en: "Age Limit", mr: "वयोमर्यादा", hi: "आयु सीमा" },
  ageAsOn: {
    en: "Age Calculated As On",
    mr: "या तारखेनुसार वय",
    hi: "इस तारीख के अनुसार आयु",
  },
  ageNote: {
    en: "Age Criteria Note",
    mr: "वयोमर्यादेबाबत टीप",
    hi: "आयु संबंधी टिप्पणी",
  },
  years: { en: "years", mr: "वर्षे", hi: "वर्ष" },
  fee: { en: "Application Fee", mr: "अर्ज शुल्क", hi: "आवेदन शुल्क" },
  applicationMode: {
    en: "Application Mode",
    mr: "अर्ज करण्याची पद्धत",
    hi: "आवेदन का माध्यम",
  },
  interviewVenue: {
    en: "Venue of Interview",
    mr: "मुलाखतीचे ठिकाण",
    hi: "साक्षात्कार का स्थान",
  },
  examinationDetails: { en: "Examination Details", mr: "परीक्षेचा तपशील", hi: "परीक्षा विवरण" },
  importantDates: {
    en: "Important Dates",
    mr: "महत्त्वाच्या तारखा",
    hi: "महत्वपूर्ण तिथियां",
  },
  importantLinks: {
    en: "Important Links", mr: "महत्त्वाच्या लिंक्स", hi: "महत्वपूर्ण लिंक",
  },
  requirements: { en: "Documents & Upload Requirements", mr: "कागदपत्रे आणि अपलोड आवश्यकता", hi: "दस्तावेज़ और अपलोड आवश्यकताएँ" },
  requirement: { en: "Requirement", mr: "आवश्यकता", hi: "आवश्यकता" },
  photograph: { en: "Photograph", mr: "फोटो", hi: "फोटोग्राफ" },
  signature: { en: "Signature", mr: "स्वाक्षरी", hi: "हस्ताक्षर" },
  document: { en: "Document", mr: "कागदपत्र", hi: "दस्तावेज़" },
  details: { en: "Details", mr: "तपशील", hi: "विवरण" },
  fullDetails: { en: "Full Details", mr: "संपूर्ण माहिती", hi: "पूरी जानकारी" },
  admitCardDetails: { en: "Admit Card Details", mr: "प्रवेशपत्र तपशील", hi: "प्रवेश पत्र विवरण" },
  resultDetails: { en: "Result Details", mr: "निकालाचा तपशील", hi: "परिणाम विवरण" },
  instructions: { en: "Instructions", mr: "सूचना", hi: "निर्देश" },
  toolHowToUse: { en: "How to Use", mr: "वापरण्याची पद्धत", hi: "उपयोग करने की विधि" },
  toolGuidelines: { en: "Important Guidelines", mr: "महत्त्वाच्या सूचना", hi: "महत्वपूर्ण दिशानिर्देश" },
  toolPleaseNote: { en: "Please Note", mr: "कृपया लक्षात घ्या", hi: "कृपया ध्यान दें" },
  compulsory: { en: "Compulsory", mr: "आवश्यक", hi: "अनिवार्य" },
  optional: { en: "Optional", mr: "असल्यास", hi: "यदि हो तो" },
  original: { en: "Original", mr: "मूळ प्रत", hi: "मूल प्रति" },
  originalAndPhotocopyRequired: { en: "Original and photocopy required", mr: "मूळ व छायांकित प्रत आवश्यक", hi: "मूल एवं छायाप्रति आवश्यक" },
  photocopy: { en: "Photocopy", mr: "छायांकित प्रत", hi: "फोटोकॉपी" },
  copies: { en: "Copies", mr: "प्रती", hi: "प्रतियां" },
  quantity: { en: "Quantity", mr: "संख्या", hi: "मात्रा" },
  size: { en: "Size", mr: "आकार", hi: "आकार" },
  type: { en: "Type", mr: "प्रकार", hi: "प्रकार" },
  format: { en: "Format", mr: "स्वरूप", hi: "प्रारूप" },
  background: { en: "Background", mr: "पार्श्वभूमी", hi: "पृष्ठभूमि" },
  otherSpecifications: { en: "Other specifications", mr: "इतर तपशील", hi: "अन्य विवरण" },
  faqs: { en: "Frequently Asked Questions (FAQ)", mr: "वारंवार विचारले जाणारे प्रश्न (FAQ)", hi: "अक्सर पूछे जाने वाले प्रश्न (FAQ)" },
  watchVideo: { en: "Watch video", mr: "व्हिडिओ पाहा", hi: "वीडियो देखें" },
  relatedVideo: { en: "Related Video", mr: "संबंधित व्हिडिओ", hi: "संबंधित वीडियो" },
  relatedVideos: { en: "Related Videos", mr: "संबंधित व्हिडिओ", hi: "संबंधित वीडियो" },
  relatedTool: { en: "Suggested Tool", mr: "सुचवलेले टूल", hi: "सुझाया गया टूल" },
  relatedTools: { en: "Suggested Tools", mr: "सुचवलेले टूल्स", hi: "सुझाए गए टूल्स" },
  visitWebsite: {
    en: "Visit official website",
    mr: "अधिकृत वेबसाइटला भेट द्या",
    hi: "आधिकारिक वेबसाइट देखें",
  },
} as const;

function getDetailLabel(key: keyof typeof detailLabels, language: string) {
  const labels = detailLabels[key];
  return labels[language as keyof typeof labels] || labels.en;
}

const jobInfoLabelIcons = [
  ["advertisementNo", FileTextIcon],
  ["total", UsersIcon],
  ["applicationMode", MonitorIcon],
  ["jobLocation", MapPinIcon],
  ["ageLimit", UserIcon],
  ["ageAsOn", CalendarIcon],
  ["ageNote", InfoCircleIcon],
  ["fee", WalletIcon],
  ["feeNote", NotesIcon],
] as const;

function renderJobInfoLabel(name: string, language: string) {
  const Icon = jobInfoLabelIcons.find(([key]) => getDetailLabel(key, language) === name)?.[1];
  return (
    <>
      {Icon ? (
        <Icon
          size={12}
          color="current"
          decorative
          style={{ marginInlineEnd: 5, verticalAlign: "-2px" }}
        />
      ) : null}
      {name}
    </>
  );
}

const postSectionHeadingIcons = {
  schemeDetails: TableIcon,
  schemeBenefits: WalletIcon,
  schemeEligibility: UsersIcon,
  schemeApply: GuideIcon,
  postDetails: TableIcon,
  qualification: GuideIcon,
  examinationDetails: ExaminationIcon,
  admitCardDetails: AdmitCardIcon,
  resultDetails: ResultIcon,
  importantDates: CalendarIcon,
  importantLinks: LinkIcon,
  requirements: ClipboardIcon,
  relatedVideos: VideoIcon,
  instructions: NotesIcon,
  relatedTools: ToolsIcon,
  examPattern: TableIcon,
  examSyllabus: GuideIcon,
  examInstructions: NotesIcon,
  workflowDownload: GuideIcon,
  workflowCredentials: ClipboardIcon,
  content: FileTextIcon,
  toolWorkspace: ToolsIcon,
  watchVideo: VideoIcon,
  faqs: InfoCircleIcon,
} as const;

const jobShortcutTargets = {
  schemeDetails: "scheme-details",
  schemeBenefits: "benefits",
  schemeEligibility: "eligibility",
  schemeApply: "how-to-apply",
  postDetails: "post-details",
  qualification: "qualification",
  examinationDetails: "examination-details",
  admitCardDetails: "admit-card-details",
  resultDetails: "result-details",
  importantDates: "important-dates",
  importantLinks: "important-links",
  requirements: "documents",
  relatedVideos: "related-videos",
  examPattern: "examination-pattern",
  examSyllabus: "syllabus",
  examInstructions: "important-instructions",
  workflowDownload: "how-to-download",
  workflowCredentials: "required-credentials",
  instructions: "instructions",
  relatedTools: "related-tools",
  content: "content",
  toolWorkspace: "tool",
  watchVideo: "watch-video",
  faqs: "faqs",
} as const;

type JobShortcutKey = keyof typeof jobShortcutTargets;

// Keep public fragments stable but prevent native anchor jumps before hydration.
function getShortcutTargetId(key: JobShortcutKey) {
  return `portal-section-${jobShortcutTargets[key]}`;
}

const legacyShortcutTargets: Partial<Record<JobShortcutKey, string>> = {
  postDetails: "portal-job-post-details",
  qualification: "portal-education-details",
  examinationDetails: "portal-job-examination-details",
  importantDates: "portal-job-important-dates",
  importantLinks: "portal-job-important-links",
  requirements: "portal-job-documents",
  relatedVideos: "portal-job-related-videos",
  examPattern: "portal-exam-pattern",
  examSyllabus: "portal-exam-syllabus",
  examInstructions: "portal-exam-instructions",
  workflowDownload: "portal-workflow-download",
  workflowCredentials: "portal-workflow-credentials",
};

function getShortcutKey(hash: string): JobShortcutKey | undefined {
  let fragment: string;
  try { fragment = decodeURIComponent(hash.replace(/^#/, "")); }
  catch { return undefined; }
  return (Object.keys(jobShortcutTargets) as JobShortcutKey[]).find(key =>
    jobShortcutTargets[key] === fragment || legacyShortcutTargets[key] === fragment
  );
}

function getJobPostEducationItems(entry: JobPost, language: string) {
  const educations = Array.isArray(entry.educations)
    ? entry.educations.map((education) => getLocalizedText(
        language, education.qualification_en, education.qualification_mr, education.qualification_hi,
      )).filter(Boolean)
    : [];
  const legacy = getLocalizedText(language, entry.educational_qualification_en, entry.educational_qualification_mr, entry.educational_qualification_hi);
  return educations.length ? educations : legacy ? [legacy] : [];
}

function getCommonJobEducationItems(details: JobDetails, firstPostItems: string[]) {
  return details.education_is_common_field && details.educational_qualification
    ? [details.educational_qualification]
    : firstPostItems.length
      ? firstPostItems
      : [details.educational_qualification].filter(Boolean);
}

function renderRelatedPostTitle(category: string, title: string, language: string) {
  const definition = STATIC_PORTAL_CATEGORIES.find(item => item.slug === category);
  return (
    <h3>
      <CategoryBadge category={category} label={definition ? getCategoryTitle(definition, language as CategoryLanguage) : category} />
      <span className="portal-job-exam-title-text">{title}</span>
    </h3>
  );
}

function renderRelatedPostAction(language: string) {
  return (
    <span className="portal-related-post-view-action">
      <span>{getDetailLabel("fullDetails", language)}</span>
      <span className="portal-related-post-view-chevron" aria-hidden="true"><ChevronRightIcon size={18} color="current" decorative /></span>
    </span>
  );
}

function renderPostSectionHeading(key: keyof typeof postSectionHeadingIcons, language: string, count?: number) {
  const Icon = postSectionHeadingIcons[key];
  return (
    <>
      <Icon
        color="current"
        decorative
        style={{ width: "1em", height: "1em", marginInlineEnd: 6, verticalAlign: "-0.125em", ...(key === "relatedVideos" ? { color: "#df3d4d" } : key === "relatedTools" ? { color: "#4b5563" } : {}) }}
      />
      {getDetailLabel(count === 1 && key === "relatedVideos" ? "relatedVideo" : count === 1 && key === "relatedTools" ? "relatedTool" : key, language)}
    </>
  );
}

function detailLabelFallback(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatApplicationFee(value: string | number | null | undefined) {
  const fee = String(value ?? "").trim();
  if (!fee) return "";
  if (/^\d+(?:\.\d+)?$/.test(fee)) return `₹${fee}/-`;
  return fee;
}

function formatEditorialName(value?: string | null): string {
  return (value || "").replace(/(^|\s)(\p{L})/gu, (_, prefix: string, initial: string) => `${prefix}${initial.toUpperCase()}`);
}

function capitalizeFirst(value: string) {
  return String(value || "")
    .replaceAll("_", " ")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/(^|\s)(\p{L})/gu, (_match, space, letter) => space + letter.toLocaleUpperCase());
}

const organizationTypeLabels: Record<string, Record<string, string>> = {
  central: { en: "Central Government", mr: "केंद्र सरकार", hi: "केंद्र सरकार" },
  state: { en: "State Government", mr: "राज्य सरकार", hi: "राज्य सरकार" },
  district: {
    en: "District Administration",
    mr: "जिल्हा प्रशासन",
    hi: "जिला प्रशासन",
  },
  local: {
    en: "Local Government",
    mr: "स्थानिक स्वराज्य संस्था",
    hi: "स्थानीय शासन",
  },
  psu: {
    en: "Public Sector Undertaking",
    mr: "सार्वजनिक क्षेत्रातील उपक्रम",
    hi: "सार्वजनिक क्षेत्र का उपक्रम",
  },
  university: {
    en: "Government University",
    mr: "शासकीय विद्यापीठ",
    hi: "सरकारी विश्वविद्यालय",
  },
  bank: { en: "Government Bank", mr: "शासकीय बँक", hi: "सरकारी बैंक" },
  court: { en: "Court", mr: "न्यायालय", hi: "न्यायालय" },
  other: {
    en: "Other Government Organization",
    mr: "इतर शासकीय संस्था",
    hi: "अन्य सरकारी संगठन",
  },
};

function getOrganizationTypeLabel(value: string | undefined, language: string) {
  if (!value) return "";
  const labels = organizationTypeLabels[value];
  return labels?.[language] || labels?.en || "";
}

const REQUIRED_DOCUMENT_CATEGORY_LABELS: Record<string, { en: string; mr: string; hi: string }> = {
  "identity_proof": {
    "en": "Identity Proof",
    "mr": "ओळखपत्र",
    "hi": "पहचान प्रमाण"
  },
  "address_proof": {
    "en": "Address Proof",
    "mr": "पत्त्याचा पुरावा",
    "hi": "पते का प्रमाण"
  },
  "dob_proof": {
    "en": "Date of Birth Proof",
    "mr": "जन्मतारखेचा पुरावा",
    "hi": "जन्मतिथि का प्रमाण"
  },
  "educational_certificate": {
    "en": "Educational Certificate",
    "mr": "शैक्षणिक प्रमाणपत्र",
    "hi": "शैक्षणिक प्रमाणपत्र"
  },
  "school_leaving": {
    "en": "School Leaving Certificate",
    "mr": "शाळा सोडल्याचा दाखला",
    "hi": "स्कूल छोड़ने का प्रमाणपत्र"
  },
  "marksheet": {
    "en": "Marksheet",
    "mr": "गुणपत्रिका",
    "hi": "अंकसूची"
  },
  "degree_certificate": {
    "en": "Degree Certificate",
    "mr": "पदवी प्रमाणपत्र",
    "hi": "डिग्री प्रमाणपत्र"
  },
  "caste_certificate": {
    "en": "Caste Certificate",
    "mr": "जात प्रमाणपत्र",
    "hi": "जाति प्रमाणपत्र"
  },
  "caste_validity": {
    "en": "Caste Validity Certificate",
    "mr": "जात वैधता प्रमाणपत्र",
    "hi": "जाति वैधता प्रमाणपत्र"
  },
  "non_creamy_layer": {
    "en": "Non-Creamy Layer Certificate",
    "mr": "नॉन-क्रीमी लेयर प्रमाणपत्र",
    "hi": "नॉन-क्रीमी लेयर प्रमाणपत्र"
  },
  "ews_certificate": {
    "en": "EWS Certificate",
    "mr": "ईडब्ल्यूएस प्रमाणपत्र",
    "hi": "ईडब्ल्यूएस प्रमाणपत्र"
  },
  "income_certificate": {
    "en": "Income Certificate",
    "mr": "उत्पन्न प्रमाणपत्र",
    "hi": "आय प्रमाणपत्र"
  },
  "domicile_certificate": {
    "en": "Domicile Certificate",
    "mr": "अधिवास प्रमाणपत्र",
    "hi": "अधिवास प्रमाणपत्र"
  },
  "nationality_certificate": {
    "en": "Nationality Certificate",
    "mr": "राष्ट्रीयत्व प्रमाणपत्र",
    "hi": "राष्ट्रीयता प्रमाणपत्र"
  },
  "residence_certificate": {
    "en": "Residence Certificate",
    "mr": "रहिवासी प्रमाणपत्र",
    "hi": "निवास प्रमाणपत्र"
  },
  "experience_certificate": {
    "en": "Experience Certificate",
    "mr": "अनुभव प्रमाणपत्र",
    "hi": "अनुभव प्रमाणपत्र"
  },
  "employment_registration": {
    "en": "Employment Registration",
    "mr": "रोजगार नोंदणी",
    "hi": "रोजगार पंजीकरण"
  },
  "disability_certificate": {
    "en": "Disability Certificate",
    "mr": "दिव्यांगत्व प्रमाणपत्र",
    "hi": "दिव्यांगता प्रमाणपत्र"
  },
  "medical_fitness": {
    "en": "Medical Fitness Certificate",
    "mr": "वैद्यकीय तंदुरुस्ती प्रमाणपत्र",
    "hi": "चिकित्सा फिटनेस प्रमाणपत्र"
  },
  "ex_serviceman": {
    "en": "Ex-Serviceman Certificate",
    "mr": "माजी सैनिक प्रमाणपत्र",
    "hi": "भूतपूर्व सैनिक प्रमाणपत्र"
  },
  "sports_certificate": {
    "en": "Sports Certificate",
    "mr": "क्रीडा प्रमाणपत्र",
    "hi": "खेल प्रमाणपत्र"
  },
  "orphan_certificate": {
    "en": "Orphan Certificate",
    "mr": "अनाथ प्रमाणपत्र",
    "hi": "अनाथ प्रमाणपत्र"
  },
  "aadhaar_document": {
    "en": "Aadhaar Related Document",
    "mr": "आधार संबंधित कागदपत्र",
    "hi": "आधार संबंधित दस्तावेज"
  },
  "bank_proof": {
    "en": "Bank Account Proof",
    "mr": "बँक खाते पुरावा",
    "hi": "बैंक खाते का प्रमाण"
  },
  "passport": {
    "en": "Passport",
    "mr": "पासपोर्ट",
    "hi": "पासपोर्ट"
  },
  "photograph": {
    "en": "Photograph",
    "mr": "छायाचित्र",
    "hi": "फोटो"
  },
  "signature": {
    "en": "Signature",
    "mr": "स्वाक्षरी",
    "hi": "हस्ताक्षर"
  },
  "affidavit": {
    "en": "Affidavit / Declaration",
    "mr": "प्रतिज्ञापत्र / घोषणापत्र",
    "hi": "शपथपत्र / घोषणा-पत्र"
  },
  "noc": {
    "en": "NOC (No Objection Certificate)",
    "mr": "ना हरकत प्रमाणपत्र",
    "hi": "अनापत्ति प्रमाणपत्र"
  },
  "other": {
    "en": "Other Supporting Document",
    "mr": "इतर सहाय्यक कागदपत्र",
    "hi": "अन्य सहायक दस्तावेज"
  }
};

export function PortalPostDetail({ category, previewItem, initialItem, previewToolbar, previewStatus, previewSidebar, previewNotice }: { category: CategorySlug; previewItem?: Item | null; initialItem?: Item | null; previewToolbar?: ReactNode; previewStatus?: ReactNode; previewSidebar?: ReactNode; previewNotice?: ReactNode }) {
  const params = useParams<{ slug: string }>();
  const slug = previewItem?.slug || decodeURIComponent(params.slug ?? "");
  const { data, revision } = usePortalData();
  const { user, loading: authLoading } = useAuth();
  const viewerKey = String(user?.id ?? "");
  const detailKey = `${category}/${slug}:${viewerKey}`;
  const [detailState, setDetailState] = useState<{ key: string; item: Item | null } | null>(null);
  const verifiedDetail = detailState?.key === detailKey ? detailState : null;
  // The route may hydrate before the public catalogue finishes loading.
  const detailPending = !previewItem && !initialItem && !verifiedDetail && !data.loading;
  const currentItem = verifiedDetail ? verifiedDetail.item : initialItem;
  const postRevisionRef = useRef<{ key: string; value: string } | null>(null);
  const readyDetailRef = useRef<string | null>(null);
  const progressRef = useRef<(() => void) | undefined>(undefined);

  // End tracked work after React commits the verified detail (including 404).
  useLayoutEffect(() => {
    if (verifiedDetail) {
      readyDetailRef.current = detailKey;
      progressRef.current?.();
      progressRef.current = undefined;
    }
  }, [verifiedDetail, detailKey]);

  // Check the current post independently of catalogue changes. Only a confirmed
  // change or a missing essential detail starts visible progress.
  useEffect(() => {
    if (previewItem || authLoading || !slug || !isPortalCategoryEnabled(category)) return;
    const controller = new AbortController();
    let inFlight = false;
    let queued = false;
    const stop = () => {
      progressRef.current?.();
      progressRef.current = undefined;
    };
    async function updateDetail(force = false) {
      if (controller.signal.aborted || navigator.onLine === false) return;
      if (inFlight) { queued = true; return; }
      inFlight = true;
      let awaitingCommit = false;
      try {
        const prior = postRevisionRef.current?.key === detailKey ? postRevisionRef.current.value : null;
        const missing = !initialItem && readyDetailRef.current !== detailKey;
        if (missing && !progressRef.current) progressRef.current = beginPortalProgress();
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]);
        const revisionUrl = new URL(getPortalApiUrl("content-revision/"));
        revisionUrl.searchParams.set("kind", category);
        revisionUrl.searchParams.set("slug", slug);
        let nextRevision: string | null = null;
        try {
          const response = await fetch(revisionUrl, { cache: "no-store", credentials: "omit", signal });
          if (response.ok) {
            const payload = await response.json() as { post_revision?: string };
            if (typeof payload.post_revision === "string") nextRevision = payload.post_revision;
          }
        } catch {
          // Older deployments or failed revision checks fall back to a silent detail read.
        }
        if (controller.signal.aborted) return;
        if (!force && !missing && prior && nextRevision === prior) return;
        if (prior && nextRevision && prior !== nextRevision && !progressRef.current) {
          progressRef.current = beginPortalProgress();
        }
        const url = getPortalApiUrl(`content/${category}/${encodeURIComponent(slug)}/`);
        const options = { cache: "no-store" as const, signal };
        const response = viewerKey
          ? await authenticatedFetch(url, options)
          : await fetch(url, { ...options, credentials: "omit" });
        let item: Item | null = null;
        if (response.status !== 404) {
          if (!response.ok) throw new Error(`Post request failed (${response.status}).`);
          const payload = await response.json() as ApiPost;
          if (!payload?.slug || payload.slug !== slug) throw new Error("Invalid post response.");
          item = category === "videos" && !isPublicVideoAvailable(payload) ? null : mapPost(payload, categoryItemTypes[category]);
        }
        if (controller.signal.aborted) return;
        if (nextRevision) postRevisionRef.current = { key: detailKey, value: nextRevision };
        awaitingCommit = true;
        setDetailState({ key: detailKey, item });
      } catch (error) {
        if (!controller.signal.aborted) {
          console.warn("Post data refresh failed:", error);
          // Retain an existing post on transient failure, but settle an empty initial load.
          if (!initialItem && readyDetailRef.current !== detailKey) setDetailState({ key: detailKey, item: null });
        }
      } finally {
        inFlight = false;
        if (!awaitingCommit) stop();
        if (queued && !controller.signal.aborted) {
          queued = false;
          void updateDetail();
        }
      }
    }
    const onVisible = () => { if (document.visibilityState === "visible") void updateDetail(); };
    const onMutation = () => { if (document.visibilityState === "visible") void updateDetail(true); };
    void updateDetail(true);
    const unsubscribe = subscribePortalDataChanges(onMutation);
    window.addEventListener("focus", onVisible);
    window.addEventListener("online", onVisible);
    window.addEventListener("shivanya-post-revision", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      controller.abort();
      stop();
      unsubscribe();
      window.removeEventListener("focus", onVisible);
      window.removeEventListener("online", onVisible);
      window.removeEventListener("shivanya-post-revision", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [category, slug, detailKey, previewItem, viewerKey, authLoading, initialItem]);
  useEffect(() => {
    // A catalogue revision triggers the same lightweight scoped check through
    // the event below, without forcing a full detail read for unrelated posts.
    if (revision && !previewItem) window.dispatchEvent(new Event("shivanya-post-revision"));
  }, [revision, previewItem]);
  const { language } = usePortalLanguage();
  const { links, getLinkTitle } = useImportantLinks(true, !previewItem);
  const postLayoutRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const layout = postLayoutRef.current;
    if (!layout) return;
    const media = window.matchMedia("(min-width: 761px)");
    let root = layout.parentElement;
    while (root && root !== document.body && !/(auto|scroll|hidden|overlay)/.test(getComputedStyle(root).overflowY)) root = root.parentElement;
    const scrollRoot = root && root !== document.body && root !== document.documentElement ? root : null;
    const scrollTarget = scrollRoot ?? window;
    const readY = () => scrollRoot ? scrollRoot.scrollTop : window.scrollY;
    const columns = new Map<HTMLElement, { inset: number; height: number }>();
    let lastY = readY();
    let dirty = true;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = readY();
      const delta = y - lastY;
      lastY = y;
      if (dirty) {
        const current = new Set(layout.querySelectorAll<HTMLElement>(":scope > .post-detail-main, :scope > .right-column"));
        for (const column of columns.keys()) {
          if (!current.has(column)) {
            observer.unobserve(column);
            column.style.removeProperty("--post-sticky-top");
            columns.delete(column);
          }
        }
        for (const column of current) {
          const state = columns.get(column);
          if (state) state.height = column.offsetHeight;
          else {
            columns.set(column, { inset: 16, height: column.offsetHeight });
            observer.observe(column);
          }
        }
        dirty = false;
      }
      const enabled = media.matches && layout.classList.contains("has-sidebar") && !layout.classList.contains("post-sidebar-pending");
      const viewport = scrollRoot ? scrollRoot.clientHeight : document.documentElement.clientHeight;
      for (const [column, state] of columns) {
        if (!enabled) {
          state.inset = 16;
          column.style.removeProperty("--post-sticky-top");
          continue;
        }
        const lower = Math.min(16, viewport - state.height - 16);
        state.inset = Math.max(lower, Math.min(16, state.inset - delta));
        const value = `${Math.round(state.inset * 10) / 10}px`;
        if (column.style.getPropertyValue("--post-sticky-top") !== value) column.style.setProperty("--post-sticky-top", value);
      }
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    const invalidate = () => { dirty = true; schedule(); };
    const observer = new ResizeObserver(invalidate);
    const mutation = new MutationObserver(invalidate);
    mutation.observe(layout, { childList: true, attributes: true, attributeFilter: ["class"] });
    observer.observe(layout);
    if (scrollRoot) observer.observe(scrollRoot);
    scrollTarget.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", invalidate);
    media.addEventListener("change", invalidate);
    update();
    return () => {
      observer.disconnect();
      mutation.disconnect();
      scrollTarget.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", invalidate);
      media.removeEventListener("change", invalidate);
      if (frame) window.cancelAnimationFrame(frame);
      for (const column of columns.keys()) column.style.removeProperty("--post-sticky-top");
    };
  }, [category, slug, previewItem]);
  const jobInfoGridRef = useRef<HTMLDivElement | null>(null);
  const jobAgeFeeGridRef = useRef<HTMLDivElement | null>(null);
  const [videoStarted, setVideoStarted] = useState(false);
  const [educationHighlight, setEducationHighlight] = useState<{ category: CategorySlug; slug: string; targetId: string } | null>(null);
  const [jobShortcutSelection, setJobShortcutSelection] = useState<{ slug: string; key: JobShortcutKey } | null>(null);

  // Measure populated fields and both logical groups, then pack every field
  // inside the information table's existing available width.
  useEffect(() => {
    const grids = [jobInfoGridRef.current, jobAgeFeeGridRef.current].filter((grid): grid is HTMLDivElement => grid !== null);
    if (!grids.length) return;

    const measureGrid = (grid: HTMLDivElement) => {
      const groups = Array.from(grid.querySelectorAll<HTMLElement>(".portal-job-info-group"));
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      const gridWidth = grid.clientWidth;
      let totalFields = 0;
      let totalLabelCharacters = 0;
      let totalValueCharacters = 0;

      groups.forEach((group) => {
        const items = Array.from(group.querySelectorAll<HTMLElement>(".portal-job-info-item"));
        const populatedItems = items.filter((item) => {
          const label = item.querySelector<HTMLElement>(".portal-job-info-label")?.textContent?.trim() ?? "";
          const value = item.querySelector<HTMLElement>(".portal-job-info-value")?.textContent?.trim() ?? "";
          return Boolean(label || value);
        });
        let groupLabelCharacters = 0;
        let groupValueCharacters = 0;

        populatedItems.forEach((item) => {
          const label = item.querySelector<HTMLElement>(".portal-job-info-label");
          const value = item.querySelector<HTMLElement>(".portal-job-info-value");
          const labelText = label?.textContent?.trim() ?? "";
          const valueText = value?.textContent?.trim() ?? "";
          const itemStyle = window.getComputedStyle(item);
          const horizontalPadding =
            (Number.parseFloat(itemStyle.paddingLeft) || 0) +
            (Number.parseFloat(itemStyle.paddingRight) || 0);
          const borderWidth =
            (Number.parseFloat(itemStyle.borderLeftWidth) || 0) +
            (Number.parseFloat(itemStyle.borderRightWidth) || 0);
          let labelWidth = 0;
          let valueWidth = 0;

          if (context && label) {
            context.font = window.getComputedStyle(label).font;
            labelWidth = context.measureText(labelText).width;
            const icon = label.querySelector("svg");
            if (icon) {
              labelWidth += icon.getBoundingClientRect().width +
                (Number.parseFloat(window.getComputedStyle(icon).marginInlineEnd) || 0);
            }
          }
          if (context && value) {
            context.font = window.getComputedStyle(value).font;
            valueWidth = context.measureText(valueText).width;
          }

          const preferredWidth = Math.ceil(
            Math.max(labelWidth, valueWidth) + horizontalPadding + borderWidth + 4,
          );
          item.style.setProperty(
            "--job-info-item-width",
            `${Math.max(1, Math.min(preferredWidth, gridWidth || preferredWidth))}px`,
          );
          item.dataset.labelCharacters = String(labelText.length);
          item.dataset.valueCharacters = String(valueText.length);
          item.dataset.preferredWidth = String(preferredWidth);
          groupLabelCharacters += labelText.length;
          groupValueCharacters += valueText.length;
        });

        group.dataset.fieldCount = String(populatedItems.length);
        group.dataset.labelCharacters = String(groupLabelCharacters);
        group.dataset.valueCharacters = String(groupValueCharacters);
        group.dataset.totalCharacters = String(groupLabelCharacters + groupValueCharacters);
        totalFields += populatedItems.length;
        totalLabelCharacters += groupLabelCharacters;
        totalValueCharacters += groupValueCharacters;
      });

      grid.dataset.groupCount = String(groups.filter((group) => Number(group.dataset.fieldCount) > 0).length);
      grid.dataset.fieldCount = String(totalFields);
      grid.dataset.labelCharacters = String(totalLabelCharacters);
      grid.dataset.valueCharacters = String(totalValueCharacters);
      grid.dataset.totalCharacters = String(totalLabelCharacters + totalValueCharacters);
    };

    const updateLayout = () => grids.forEach(measureGrid);
    updateLayout();
    const observer = new ResizeObserver(updateLayout);
    grids.forEach(grid => observer.observe(grid));
    document.fonts?.ready.then(updateLayout);
    return () => observer.disconnect();
  }, [category, slug, data.items, language, previewItem, currentItem]);

  const t = (key: Parameters<typeof getBaseText>[0]) =>
    getBaseText(key, language);
  // Navigation categories are stable app configuration; avoid a redundant API request.
  const categories = STATIC_PORTAL_CATEGORIES;
  const enabledCategoryCount = categories.filter((entry) => isPortalCategoryEnabled(entry.slug)).length;

  const rowsByType = useMemo(() => groupPostRows(data.items), [data.items]);
  const isVerified = Boolean(verifiedDetail);
  const useVideoFallback = category === "videos" && !previewItem && !currentItem && !isVerified;
  const selectedVideo = useMemo(() => useVideoFallback ? data.videos.find(
    (entry) => (entry.slug || createPostSlug(entry.title)) === slug || entry.id === slug,
  ) : undefined, [useVideoFallback, data.videos, slug]);
  const selectedItem = useMemo(() => {
    if (previewItem || isVerified || useVideoFallback) return previewItem || currentItem;
    const type = category === "videos" ? "video" : categoryTypes[category];
    const listedItem = rowsByType.get(type)?.find(
      (entry) => (entry.slug || createPostSlug(entry.title)) === slug || entry.id === slug,
    );
    return selectPostDetailItem(previewItem, isVerified, currentItem, listedItem);
  }, [category, rowsByType, slug, previewItem, currentItem, isVerified, useVideoFallback]);

  const post = useMemo(() => {
    if (useVideoFallback) {
      const video = selectedVideo;
      return video
        ? {
            postId: Number(video.id),
            viewsCount: Number(video.views_count) || 0,
            title:
              getLocalizedText(
                language,
                video.title_en,
                video.title_mr,
                video.title_hi,
              ) || video.title,
            description: "",
            category: video.language,
            date: "",
            updatedDate: "",
            createdAt: "",
            updatedAt: "",
            link: video.url,
            embedUrl: video.embed_url,
            image: validVideoUrl(video.thumbnail) || getYouTubeThumbnail(video.url) || getYouTubeThumbnail(video.embed_url) || "",
            body: "",
            organization: "",
            organizationType: "",
            tags: [] as string[],
            location: "",
            state: "",
            country: "India",
            startDate: "",
            endDate: "",
            eventDate: "",
            importantDates: [] as ImportantDate[],
            faqs: [] as PostFAQ[],
            requiredDocuments: [],
            photoRequirements: [],
            signatureRequirements: [],
            importantLinks: [] as {
              group_key: string;
              label_en: string;
              label_mr: string;
              label_hi: string;
              actions: { action_text_en: string; action_text_mr: string; action_text_hi: string; url: string }[];
            }[],
            jobDetails: undefined,
            relatedExams: [] as RelatedPortalPost[],
            relatedVideos: [],
            relatedTools: [],
          }
        : null;
    }

    const item = selectedItem;

    return item
      ? {
          scheme: item.scheme_details,
          examination: item.examination_details,
          admitCard: item.admit_card_details,
          result: item.result_details,
          guide: item.article_guide_details,
          tool: category === "tools" ? getInteractiveUtility(item.tool_details) : null,
          toolInstructionSections: category === "tools" ? localizeToolInstructions(item.tool_details?.configuration, language) : null,
          toolInstructions: category === "tools" ? getLocalizedText(
            language,
            item.tool_details?.instructions_en,
            item.tool_details?.instructions_mr,
            item.tool_details?.instructions_hi,
          ).trim() : "",
          guideRelations: ["schemes", "guides", "exams", "admit-cards", "results"].includes(category) ? (item.related_posts || []).flatMap(({post: target, relation_type}) => {
            const path = target?.category?.slug;
            if (relation_type === "suggested" || relation_type === "video" || relation_type === "tool" || !path || !target.slug || !(path in categoryTypes)) return [];
            if (category === "schemes" && (!["schemes", "guides"].includes(path) || String(target.id) === String(item.id) || !isPortalCategoryEnabled(path as CategorySlug))) return [];
            if (category !== "guides" && category !== "schemes" && (!["jobs", "admit-cards", "results", "exams", "guides"].includes(path) || path === category || !isPortalCategoryEnabled(path as CategorySlug))) return [];
            return [{ href: `/${path}/${encodeURIComponent(target.slug)}`, title: getLocalizedText(language, target.title_en, target.title_mr, target.title_hi) || target.slug, update: target.workflow_update, examination: path === "exams" && target.examination_summary ? { dates: getLinkedExamDates(target), links: target.examination_summary.important_links || [] } : null }];
          }) : [],
          postId: Number(item.id),
          viewsCount: Number(item.views_count) || 0,
          comments_enabled: item.comments_enabled !== false,
          title:
            getLocalizedText(
              language,
              item.title_en,
              item.title_mr,
              item.title_hi,
            ) || item.title,
          description:
            getLocalizedText(
              language,
              item.summary_en,
              item.summary_mr,
              item.summary_hi,
            ) || item.description,
          category:
            getLocalizedText(
              language,
              item.category_en,
              item.category_mr,
              item.category_hi,
            ) || item.category,
          updatedDate: item.updated_date || "",
          date: item.date,
          createdAt: item.created_at || "",
          updatedAt: item.updated_at || "",
          link: item.link,
          embedUrl: category === "videos" ? item.embedUrl : undefined,
          image: category === "videos" ? validVideoUrl(item.image) || getYouTubeThumbnail(item.link) || getYouTubeThumbnail(item.embedUrl) || "" : item.image || "",
          body:
            getLocalizedText(
              language,
              item.body_en,
              item.body_mr,
              item.body_hi,
            ) ||
            item.body ||
            "",
          organization: getOrganizationTypeLabel(
            item.organization_type,
            language,
          ),
          organizationType: item.organization_type || "",
          tags: item.tags || [],
          location: item.location || "",
          state: item.state || "",
          country: item.country || "",
          startDate: item.start_date || "",
          endDate: item.end_date || "",
          eventDate: item.event_date || "",
          importantDates: item.important_dates || [],
          relatedExams: category === "jobs" && isPortalCategoryEnabled("exams")
            ? [...new Map((item.related_posts || []).filter(({post: target, relation_type}) =>
                relation_type !== "suggested" && target?.category?.slug === "exams" && target.slug && target.examination_summary && String(target.id) !== String(item.id)
              ).map(({post: target}) => [target.id, target] as const)).values()]
            : [],
          relatedTools: (item.related_posts || [])
            .filter(relation => relation.relation_type === "tool" && relation.post?.category?.slug === "tools" && relation.post.slug && String(relation.post.id) !== String(item.id))
            .map(relation => relation.post),
          relatedVideos: (item.related_posts || [])
            .filter((relation) => relation.relation_type === "video" && relation.post?.slug && isPublicVideoAvailable(relation.post))
            .map((relation) => relation.post),
          faqs: item.faqs || [],
          requiredDocuments: item.required_documents || [],
          photoRequirements: item.photo_requirements || [],
          signatureRequirements: item.signature_requirements || [],
          importantLinks: (() => {
            const groups = new Map<string, { group_key: string; label_en: string; label_mr: string; label_hi: string; actions: { action_text_en: string; action_text_mr: string; action_text_hi: string; url: string }[] }>();
            (item.important_links || []).filter((entry) => entry.is_active !== false && Boolean(entry.url)).forEach((entry, index) => {
              const key = entry.group_key || `legacy-${index}`;
              let group = groups.get(key);
              if (!group) {
                group = { group_key: key, label_en: entry.name_en || "", label_mr: entry.name_mr || "", label_hi: entry.name_hi || "", actions: [] };
                groups.set(key, group);
              }
              group.actions.push({ action_text_en: entry.action_text_en || "Click Here", action_text_mr: entry.action_text_mr || "", action_text_hi: entry.action_text_hi || "", url: entry.url });
            });
            const admit = category === "admit-cards" ? item.admit_card_details : null;
            const result = category === "results" ? item.result_details : null;
            const official = category === "exams" ? item.examination_details?.official_website : admit?.official_website || result?.official_website;
            const scheme = category === "schemes" ? item.scheme_details : null;
            const detailLinks = [
              ["scheme-apply", scheme?.application_url, "Apply Online", "ऑनलाइन अर्ज", "ऑनलाइन आवेदन"],
              ["scheme-website", scheme?.official_website, "Official Website", "अधिकृत संकेतस्थळ", "आधिकारिक वेबसाइट"],
              ["scheme-guidelines", scheme?.guidelines_url, "Official Guidelines / GR", "अधिकृत मार्गदर्शक सूचना / शासन निर्णय", "आधिकारिक दिशानिर्देश"],
              ["admit-download", admit?.download_url, "Download Admit Card", "प्रवेशपत्र डाउनलोड करा", "प्रवेश पत्र डाउनलोड करें"],
              ["admit-login", admit?.login_url, "Candidate Login", "उमेदवार लॉगिन", "उम्मीदवार लॉगिन"],
              ["result-check", result?.result_url, "Check Result", "निकाल पहा", "परिणाम देखें"],
              ["result-scorecard", result?.scorecard_url, "Scorecard", "गुणपत्रक", "स्कोरकार्ड"],
              ["result-merit", result?.merit_list_url, "Merit List", "गुणवत्ता यादी", "मेरिट सूची"],
              ["result-cutoff", result?.cut_off_url, "Cut-off", "कट ऑफ", "कट ऑफ"],
              ["exam-official-website", official, "Official Website", "अधिकृत संकेतस्थळ", "आधिकारिक वेबसाइट"],
            ] as const;
            for (const [key, url, en, mr, hi] of detailLinks) {
              if (!url || !/^https?:\/\//i.test(url) || Array.from(groups.values()).some(group => group.actions.some(action => action.url === url))) continue;
              groups.set(key, { group_key: key, label_en: en, label_mr: mr, label_hi: hi, actions: [{ action_text_en: "Click Here", action_text_mr: "येथे क्लिक करा", action_text_hi: "यहाँ क्लिक करें", url }] });
            }
            return Array.from(groups.values());
          })(),
          jobDetails: item.job_details
            ? { ...item.job_details, location: item.job_details.location || "" }
            : undefined,
        }
      : null;
  }, [category, language, selectedItem, selectedVideo, useVideoFallback]);

  const postTaxonomyRef = useRef<HTMLDivElement>(null);

  // Keep complete taxonomy chips within the responsive row budget.
  useLayoutEffect(() => {
    const taxonomy = postTaxonomyRef.current;
    if (!taxonomy || previewItem) return;
    const media = window.matchMedia("(max-width: 760px)");
    const chips = Array.from(taxonomy.querySelectorAll<HTMLAnchorElement>(":scope > a"));
    let active = true;
    let lastWidth = -1;

    const fitTags = () => {
      if (!active || taxonomy.clientWidth === 0) return;
      lastWidth = taxonomy.clientWidth;
      const maxRows = media.matches ? 3 : 2;
      chips.forEach(chip => { chip.style.removeProperty("display"); });
      let rowCount = 0;
      let rowBottom = -Infinity;
      let firstHidden = chips.length;

      for (let index = 0; index < chips.length; index++) {
        const chip = chips[index];
        const top = chip.offsetTop;
        const bottom = top + chip.offsetHeight;
        if (top >= rowBottom) rowCount++;
        if (rowCount > maxRows) {
          firstHidden = index;
          break;
        }
        rowBottom = Math.max(rowBottom, bottom);
      }

      chips.slice(firstHidden).forEach(chip => { chip.style.display = "none"; });
    };

    fitTags();
    const observer = new ResizeObserver(() => {
      if (taxonomy.clientWidth !== lastWidth) fitTags();
    });
    observer.observe(taxonomy);
    media.addEventListener("change", fitTags);
    void document.fonts?.ready.then(fitTags);

    return () => {
      active = false;
      observer.disconnect();
      media.removeEventListener("change", fitTags);
      chips.forEach(chip => { chip.style.removeProperty("display"); });
    };
  }, [post, language, previewItem]);

  const attribution = currentItem?.editorial_attribution;
  const creatorName = formatEditorialName(attribution?.created_by);
  const creatorDate = attribution?.created_at || post?.createdAt || "";
  const editorName = formatEditorialName(attribution?.updated_by);
  const editorDate = attribution?.updated_at || "";
  const sameAuthor = Boolean(attribution?.same_author && creatorName && editorName);
  const editorialRows = [
    ...(!sameAuthor && creatorDate ? [{
      label: creatorName ? (language==="mr"?"निर्मिती":language==="hi"?"निर्माता":"Created by") : (language==="mr"?"निर्मिती दिनांक":language==="hi"?"निर्माण दिनांक":"Created"),
      name: creatorName, date: creatorDate,
    }] : []),
    ...(editorDate ? [{
      label: editorName ? (language==="mr"?"अद्ययावत केले":language==="hi"?"अपडेटकर्ता":"Updated by") : (language==="mr"?"अद्ययावत":language==="hi"?"अपडेट":"Updated"),
      name: editorName, date: editorDate,
    }] : []),
  ];

  const trackedPostIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (previewItem || authLoading) return;
    const postId = post?.postId;
    if (!postId || !Number.isSafeInteger(postId) || postId <= 0) return;
    if (trackedPostIdRef.current === postId) return;

    trackedPostIdRef.current = postId;

    void recordPostView(getPortalApiUrl(`content/${postId}/views/`), language, "page").catch((error) => {
      console.warn("Post view tracking failed:", error);
    });
  }, [post?.postId, language, previewItem, authLoading]);

  const categoryApiSlug = category;
  const categoryRecord = categories.find(
    (entry) => entry.slug === categoryApiSlug,
  );
  const label = categoryRecord
    ? getCategoryTitle(categoryRecord, language as CategoryLanguage)
    : "";

  const suggestedPosts = useMemo(() => {
    if (!selectedItem) return [];
    const source = selectedItem;
    const normalize = (value: string) => value.normalize("NFKC").trim().toLowerCase();
    const generic = /^(?:\\d{4}|government|jobs?|latest jobs?|recruitment|india|सरकारी|नोकरी|नौकरी)$/i;
    const tags = new Set(source.tags.map(normalize).filter(tag => tag && !generic.test(tag)));
    const words = (value: string) => new Set(normalize(value).split(/[^\\p{L}\\p{M}\\p{N}]+/u).filter(word => word.length > 2 && !generic.test(word)));
    const sourceWords = words([source.title_en, source.title_mr, source.title_hi].filter(Boolean).join(" "));
    const related = source.related_posts || [];
    const excluded = new Set([String(source.id), ...related.filter(row => row.relation_type === "video").map(row => String(row.post.id))]);
    const manual = new Map(related.filter(row => row.relation_type === "suggested").map((row, index) => [String(row.post.id), row.sort_order ?? index]));
    const connected = new Set(related.filter(row => ["job", "examination", "admit_card", "result", "related", "guide", "scheme", "tool"].includes(row.relation_type)).map(row => String(row.post.id)));
    const candidates = new Map<string, { item: Item; path: CategorySlug }>();
    for (const [path, type] of Object.entries(categoryItemTypes) as [CategorySlug, Item["type"]][]) {
      if (!isPortalCategoryEnabled(path)) continue;
      for (const item of rowsByType.get(type) || []) {
        if (!excluded.has(String(item.id))) candidates.set(String(item.id), { item, path });
      }
    }
    // Explicit choices may be outside the current paginated public listing.
    for (const relation of related) {
      if (relation.relation_type !== "suggested" || excluded.has(String(relation.post.id))) continue;
      const target = relation.post;
      const path = target.category?.slug as CategorySlug;
      if (!path || !(path in categoryItemTypes) || !isPortalCategoryEnabled(path) || candidates.has(String(target.id))) continue;
      candidates.set(String(target.id), { item: mapPost({ ...target, meta_keywords: target.meta_keywords || [] }, categoryItemTypes[path]), path });
    }
    return [...candidates.values()].map(row => {
      const { item } = row;
      const id = String(item.id);
      const overlap = item.tags.map(normalize).filter(tag => tags.has(tag)).length;
      const titleOverlap = [...words([item.title_en, item.title_mr, item.title_hi].filter(Boolean).join(" "))].filter(word => sourceWords.has(word)).length;
      const toolKey = (item.tool_details?.tool_key || "").replace(/_/g, "-");
      const job = source.job_details;
      const usefulTool = (toolKey === "passport-photo-maker" && Boolean(source.photo_requirements?.length))
        || (toolKey === "signature-resizer" && Boolean(source.signature_requirements?.length))
        || (toolKey === "age-calculator" && Boolean(job?.age_min != null || job?.age_max != null || job?.age_limit));
      const relevance = (connected.has(id) ? 100 : 0) + overlap * 35 + Math.min(titleOverlap, 5) * 5 + (usefulTool ? 35 : 0);
      let score = relevance;
      if (relevance >= 15 && source.organization_type && source.organization_type === item.organization_type && source.organization_type !== "other") score += 5;
      if (relevance >= 15 && source.state && source.state === item.state) score += 5;
      if (item.type === "job" && getJobApplicationDeadline(item) && getJobDeadlineStatus(getJobApplicationDeadline(item)) === "expired" && !connected.has(id)) score -= 25;
      return { ...row, score, priority: manual.get(id) };
    }).filter(row => row.priority !== undefined || row.score >= 20)
      .sort((a, b) => (a.priority !== undefined ? 0 : 1) - (b.priority !== undefined ? 0 : 1)
        || (a.priority !== undefined && b.priority !== undefined ? a.priority - b.priority : b.score - a.score)
        || (Date.parse(b.item.updated_at || b.item.date) || 0) - (Date.parse(a.item.updated_at || a.item.date) || 0)
        || String(a.item.id).localeCompare(String(b.item.id)))
      .slice(0, 8);
  }, [selectedItem, rowsByType]);

  const sidebarCategorySections = useMemo(() => {
    const orderKey = category;
    const categoryOrder = POST_DETAIL_SIDEBAR_CATEGORY_ORDER[orderKey];
    return categoryOrder.filter((entry) => isPortalCategoryEnabled(entry)).map((entry) => {
      const type = categoryItemTypes[entry];
      const matchingPosts = rowsByType.get(type) || [];
      const eligiblePosts = matchingPosts.filter((item) => String(item.id) !== String(post?.postId));
      const posts = selectSmartSidebarPosts(eligiblePosts, entry);
      const categorySlug = entry;
      const categoryDefinition = STATIC_PORTAL_CATEGORIES.find(
        (item) => item.slug === categorySlug,
      );

      return {
        slug: entry,
        title: categoryDefinition
          ? getCategoryTitle(categoryDefinition, language as CategoryLanguage)
          : entry,
        posts,
        totalPosts: matchingPosts.length,
      };
    }).filter((section) => section.posts.length > 0);
  }, [category, rowsByType, language, post?.postId]);

  const categoryPosts = useMemo(() => {
    if (category === "videos") {
      return data.videos.map((video) => ({
        id: video.id,
        slug: video.slug,
        title: video.title,
        title_en: video.title_en,
        title_mr: video.title_mr,
        title_hi: video.title_hi,
        views_count: video.views_count,
        date: video.date || video.published_at || "",
      }));
    }

    return rowsByType.get(categoryItemTypes[category]) || [];
  }, [category, rowsByType, data.videos]);
  const hasViewedCategoryPosts = categoryPosts.some(
    (item) => Number(item.views_count) > 0,
  );
  const recommendedPosts = useMemo(() => {
    const sorted = [...categoryPosts].sort((a, b) => {
      if (hasViewedCategoryPosts) {
        return (Number(b.views_count) || 0) - (Number(a.views_count) || 0)
          || b.date.localeCompare(a.date);
      }
      return b.date.localeCompare(a.date);
    });
    return sorted.slice(0, NOT_FOUND_RECOMMENDATIONS_LIMIT);
  }, [categoryPosts, hasViewedCategoryPosts]);

  useLayoutEffect(() => {
    if (post || data.loading || !recommendedPosts.length) return;
    const layout = postLayoutRef.current;
    const hero = layout?.querySelector<HTMLElement>(".portal-not-found");
    const panel = layout?.querySelector<HTMLElement>(".not-found-recommendations");
    const list = panel?.querySelector<HTMLElement>(".not-found-post-list");
    if (!hero || !panel || !list) return;
    const media = window.matchMedia("(min-width: 761px)");
    const sidebar = panel.parentElement;
    const page = layout?.closest<HTMLElement>(".portal-post-detail");
    const shell = page?.closest<HTMLElement>(".shivanya-shell-main");
    const footer = page?.nextElementSibling;
    const categories = page?.querySelector<HTMLElement>(".portal-post-category-grid");
    let subscribe: HTMLElement | null = null;
    const rows = Array.from(list.querySelectorAll<HTMLElement>(".not-found-post-link"));
    let active = true;
    const fit = () => {
      if (!active) return;
      list.style.visibility = "hidden";
      list.style.removeProperty("align-content");
      if (!media.matches) {
        panel.style.removeProperty("height");
        rows.forEach((row, index) => { row.hidden = index >= NOT_FOUND_RECOMMENDATIONS_LIMIT; });
        list.style.visibility = "visible";
        return;
      }
      const currentSubscribe = sidebar?.querySelector<HTMLElement>(".not-found-subscribe-panel") ?? null;
      if (currentSubscribe !== subscribe) {
        if (subscribe) observer.unobserve(subscribe);
        subscribe = currentSubscribe;
        if (subscribe) observer.observe(subscribe);
      }
      const gap = sidebar && subscribe ? (parseFloat(getComputedStyle(sidebar).rowGap) || 0) : 0;
      // Measure the viewport budget independently of the recommendation rows.
      const pageStyle = page ? getComputedStyle(page) : null;
      const categoryStyle = categories ? getComputedStyle(categories) : null;
      const categoryHeight = categories && categoryStyle?.display !== "none"
        ? categories.getBoundingClientRect().height + (parseFloat(categoryStyle?.marginTop || "0") || 0) + (parseFloat(categoryStyle?.marginBottom || "0") || 0)
        : 0;
      const padding = (parseFloat(pageStyle?.paddingTop || "0") || 0) + (parseFloat(pageStyle?.paddingBottom || "0") || 0);
      const available = shell ? shell.clientHeight - (footer?.getBoundingClientRect().height || 0) - categoryHeight - padding : hero.getBoundingClientRect().height;
      panel.style.height = `${Math.max(0, available - (subscribe?.getBoundingClientRect().height || 0) - gap)}px`;
      rows.forEach(row => { row.hidden = false; });
      list.style.alignContent = "start";
      const panelStyle = getComputedStyle(panel);
      const chrome = (parseFloat(panelStyle.paddingTop) || 0) + (parseFloat(panelStyle.paddingBottom) || 0) + (parseFloat(panelStyle.borderTopWidth) || 0) + (parseFloat(panelStyle.borderBottomWidth) || 0);
      const heading = panel.querySelector<HTMLElement>(".section-heading");
      const minimum = chrome + (heading?.getBoundingClientRect().height || 0) + (rows[0]?.getBoundingClientRect().height || 0) + 8;
      const height = Math.max(minimum, available - (subscribe?.getBoundingClientRect().height || 0) - gap);
      panel.style.height = `${Math.max(0, height)}px`;
      list.style.alignContent = "start";
      const bottom = panel.getBoundingClientRect().bottom - (parseFloat(getComputedStyle(panel).paddingBottom) || 0) - (parseFloat(getComputedStyle(panel).borderBottomWidth) || 0);
      let full = false;
      for (const row of rows) {
        if (full || row.getBoundingClientRect().bottom > bottom - 1) {
          row.hidden = true;
          full = true;
        }
      }
      list.style.alignContent = rows.filter(row => !row.hidden).length >= 3 ? "stretch" : "start";
      list.style.visibility = "visible";
    };
    const observer = new ResizeObserver(fit);
    if (shell) observer.observe(shell);
    if (footer) observer.observe(footer);
    if (categories) observer.observe(categories);
    observer.observe(hero);
    const mutationObserver = new MutationObserver(fit);
    if (sidebar) mutationObserver.observe(sidebar, { childList: true });
    media.addEventListener("change", fit);
    fit();
    void document.fonts.ready.then(fit);
    return () => {
      active = false;
      observer.disconnect();
      list.style.visibility = "hidden";
      mutationObserver.disconnect();
      media.removeEventListener("change", fit);
      rows.forEach(row => { row.hidden = true; });
      list.style.removeProperty("align-content");
    };
  }, [post, data.loading, recommendedPosts, language]);


  const jobDetails = post?.jobDetails;
  const jobPosts = jobDetails?.posts || [];
  const linkedExams = category === "jobs" ? post?.relatedExams || [] : [];
  const isExamWorkflow = ["exams", "admit-cards", "results"].includes(category);
  const admitCard = category === "admit-cards" && post && "admitCard" in post ? post.admitCard : null;
  const result = category === "results" && post && "result" in post ? post.result : null;
  const directWorkflowUpdates = category === "exams" && post && "guideRelations" in post
    ? (post.guideRelations || []).flatMap(item => item.update ? [item.update] : [])
    : [];
  const visibleImportantDates = [...removeSupersededExpectedDates(getVisibleJobDates(post?.importantDates || [], linkedExams.length > 0), directWorkflowUpdates)];
  const addDetailDate = (dateType: string, value: string | null | undefined, en: string, mr: string, hi: string, equivalentTypes = [dateType]) => {
    if (!value) return;
    const matching = visibleImportantDates.flatMap((entry, index) => equivalentTypes.includes(entry.date_type) ? [index] : []);
    if (matching.length) {
      if (matching.length === 1 && ["announced_later", "tentative", "month_year"].includes(visibleImportantDates[matching[0]].date_format)) {
        const index = matching[0];
        visibleImportantDates[index] = { ...visibleImportantDates[index], date_type: dateType, date_format: "single", date: value, time: null };
      }
      return;
    }
    visibleImportantDates.push({ date_type: dateType, date_format: "single", label_en: en, label_mr: mr, label_hi: hi, date: value });
  };
  addDetailDate("admit_card", admitCard?.release_date, "Admit Card Release", "प्रवेशपत्र प्रसिद्ध", "प्रवेश पत्र जारी");
  addDetailDate("exam_date", admitCard?.examination_date || result?.examination_date, "Examination Date", "परीक्षेची तारीख", "परीक्षा की तिथि", ["exam_date", "preliminary_exam", "main_exam", "other_exam"]);
  addDetailDate(result?.result_type === "answer_key" ? "answer_key" : "result", result?.result_date, result?.result_type === "answer_key" ? "Answer Key Release" : "Result Date", result?.result_type === "answer_key" ? "उत्तरतालिका प्रसिद्ध" : "निकालाची तारीख", result?.result_type === "answer_key" ? "उत्तर कुंजी जारी" : "परिणाम की तिथि");
  const examination = category === "exams" && post && "examination" in post ? post.examination : null;
  const examGroups = examination?.groups || [];
  const examFees = examination?.fees || [];
  const examEligibility = getLocalizedText(language, examination?.eligibility, examination?.eligibility_mr, examination?.eligibility_hi);
  const examFeeNote = getLocalizedText(language, examination?.application_fees, examination?.application_fees_mr, examination?.application_fees_hi);
  const examPattern = getLocalizedText(language, examination?.exam_pattern, examination?.exam_pattern_mr, examination?.exam_pattern_hi);
  const examSyllabus = getLocalizedText(language, examination?.syllabus, examination?.syllabus_mr, examination?.syllabus_hi);
  const examInstructions = getLocalizedText(language, examination?.instructions, examination?.instructions_mr, examination?.instructions_hi)
    || getLocalizedText(language, admitCard?.important_instructions, admitCard?.important_instructions_mr, admitCard?.important_instructions_hi)
    || getLocalizedText(language, result?.instructions, result?.instructions_mr, result?.instructions_hi);
  const workflowCredentials = getLocalizedText(language, admitCard?.required_credentials, admitCard?.required_credentials_mr, admitCard?.required_credentials_hi)
    || getLocalizedText(language, result?.required_credentials, result?.required_credentials_mr, result?.required_credentials_hi);
  const workflowDownload = getLocalizedText(language, admitCard?.download_instructions, admitCard?.download_instructions_mr, admitCard?.download_instructions_hi)
    || getLocalizedText(language, result?.download_instructions, result?.download_instructions_mr, result?.download_instructions_hi);
  const examCentres = getLocalizedText(language, examination?.examination_centres, examination?.examination_centres_mr, examination?.examination_centres_hi);
  const examHowToApply = getLocalizedText(language, examination?.application_process, examination?.application_process_mr, examination?.application_process_hi);
  const examRelations = isExamWorkflow && post && "guideRelations" in post
    ? (post.guideRelations || []).filter(item => category !== "admit-cards" || !item.href.startsWith("/results/") || Boolean(item.update))
    : [];
  const examLabel = (en: string, mr: string, hi: string) => ({ en, mr, hi })[language];
  const examHasPattern = Boolean(examPattern || examGroups.some(group => group.subjects?.length || group.duration_minutes != null) || examination?.total_marks != null || examination?.exam_duration_minutes != null || examination?.passing_marks || examination?.passing_marks_mr || examination?.passing_marks_hi || examination?.negative_marking || examination?.negative_marking_mr || examination?.negative_marking_hi || examination?.question_type);
  const guideSections = category === "guides" && post && "guide" in post && Array.isArray(post.guide?.sections) ? post.guide.sections.filter(section => section && section.type in guideSectionTypes && section.id) : [];
  const scheme = category === "schemes" && post && "scheme" in post ? post.scheme : null;
  const schemeText = (key: string) => {
    const values = scheme as Record<string, unknown> | null | undefined;
    const read = (name: string) => { const value = values?.[name]; return typeof value === "string" ? value : ""; };
    return getLocalizedText(language, read(key), read(key + "_mr"), read(key + "_hi"));
  };
  const schemeOption = (options: Record<string, Record<string, string>>, key: string) => options[key]?.[language] || "";
  const schemeRows = scheme ? ([
    [examLabel("Scheme Name", "योजनेचे नाव", "योजना का नाम"), schemeText("scheme_name"), FileTextIcon],
    [examLabel("Government", "सरकार", "सरकार"), schemeOption(schemeGovernmentLabels, schemeGovernment(scheme)), UsersIcon],
    [examLabel("Department", "विभाग", "विभाग"), schemeText("department"), UsersIcon],
    [examLabel("Scheme Category", "योजनेचा प्रकार", "योजना श्रेणी"), schemeOption(schemeCategoryLabels, schemeCategory(scheme)), TableIcon],
    [examLabel("Beneficiaries", "लाभार्थी", "लाभार्थी"), schemeText("beneficiaries"), UserIcon],
    [examLabel("Benefit Type", "लाभाचा प्रकार", "लाभ का प्रकार"), schemeText("benefit_type"), WalletIcon],
    [examLabel("Application Mode", "अर्ज पद्धत", "आवेदन का माध्यम"), schemeOption(schemeModeLabels, scheme.application_mode || ""), MonitorIcon],
    [examLabel("Status", "स्थिती", "स्थिति"), schemeOption(schemeStatusLabels, scheme.scheme_status || ""), InfoCircleIcon],
    [examLabel("Applicable Area", "लागू क्षेत्र", "लागू क्षेत्र"), schemeText("applicable_area"), MapPinIcon],
    [examLabel("State", "राज्य", "राज्य"), post?.state, MapPinIcon],
    [examLabel("District / Location", "जिल्हा / ठिकाण", "जिला / स्थान"), post?.location, MapPinIcon],
  ] as const).filter(row => Boolean(row[1])) : [];
  const schemeEligibilityRows = [
    [examLabel("Age Limit", "वयोमर्यादा", "आयु सीमा"), schemeText("age_limit")],
    [examLabel("Gender", "लिंग", "लिंग"), schemeText("gender")],
    [examLabel("Income Limit", "उत्पन्न मर्यादा", "आय सीमा"), schemeText("income_limit")],
    [examLabel("Residence Requirements", "रहिवास अटी", "निवास आवश्यकताएँ"), schemeText("residence_requirements")],
  ].filter(row => row[1]);
  const schemeBenefitRows = (scheme?.benefit_rows || []).map(row => ({
    label: getLocalizedText(language, row.name_en, row.name_mr, row.name_hi),
    value: getLocalizedText(language, row.value_en, row.value_mr, row.value_hi),
    // Monetary emphasis belongs to the benefit regardless of translation or word order.
    monetary: [row.value_en, row.value_mr, row.value_hi].some(text =>
      /[₹$€£]|(?:\bINR|\bRs\.?|रु\.?)\s*[0-9०-९]|[0-9०-९]\s*(?:रुपये|रुपए|रु\.)/i.test(text || "")
    ),
  })).filter(row => row.label && row.value);
  const schemeDocumentText = schemeText("required_documents");
  const schemeDocumentRows = schemeDocumentText.split(/\r?\n/).map(line => line.trim().replace(/^(?:[•●▪-]\s+|[0-9०-९]+[.)]\s+)/, "")).filter(Boolean);
  const jobShortcutKeys: JobShortcutKey[] = [];
  if (category === "jobs" && post) {
    const hasEducation = Boolean(jobDetails && (
      jobPosts.length
        ? jobDetails.education_mode === "common"
          ? getCommonJobEducationItems(jobDetails, getJobPostEducationItems(jobPosts[0], language)).length
          : jobDetails.education_mode === "per_post" && jobPosts.some((entry) => getJobPostEducationItems(entry, language).length)
        : jobDetails.education_mode === "common" && jobDetails.educational_qualification
    ));
    if (jobPosts.length) jobShortcutKeys.push("postDetails");
    if (hasEducation) jobShortcutKeys.push("qualification");
    if (visibleImportantDates.length) jobShortcutKeys.push("importantDates");
    if (post.importantLinks.length) jobShortcutKeys.push("importantLinks");
    if (linkedExams.length) jobShortcutKeys.push("examinationDetails");
    if (post.requiredDocuments?.length || post.photoRequirements?.length || post.signatureRequirements?.length) jobShortcutKeys.push("requirements");
    if (post.relatedVideos?.length) jobShortcutKeys.push("relatedVideos");
  }
  if ((category === "admit-cards" || category === "results") && post) {
    if (admitCard || result) jobShortcutKeys.push("examinationDetails");
    if (visibleImportantDates.length) jobShortcutKeys.push("importantDates");
    if (post.importantLinks.length) jobShortcutKeys.push("importantLinks");
    if (category === "admit-cards" && examRelations.some(item => item.href.startsWith("/results/"))) jobShortcutKeys.push("resultDetails");
    if (workflowCredentials) jobShortcutKeys.push("workflowCredentials");
    if (workflowDownload) jobShortcutKeys.push("workflowDownload");
    if (post.requiredDocuments?.length || post.photoRequirements?.length || post.signatureRequirements?.length) jobShortcutKeys.push("requirements");
  }
  if (category === "exams" && post) {
    if (examination) jobShortcutKeys.push("examinationDetails");
    if (examEligibility || examGroups.some(group => getLocalizedText(language, group.qualification_en, group.qualification_mr, group.qualification_hi))) jobShortcutKeys.push("qualification");
    if (visibleImportantDates.length) jobShortcutKeys.push("importantDates");
    if (post.importantLinks.length) jobShortcutKeys.push("importantLinks");
    if (examRelations.some(item => item.href.startsWith("/admit-cards/"))) jobShortcutKeys.push("admitCardDetails");
    if (examRelations.some(item => item.href.startsWith("/results/"))) jobShortcutKeys.push("resultDetails");
    if (post.requiredDocuments?.length || post.photoRequirements?.length || post.signatureRequirements?.length) jobShortcutKeys.push("requirements");
  }
  if (category === "schemes" && post) {
    if (schemeRows.length) jobShortcutKeys.push("schemeDetails");
    if (schemeBenefitRows.length || schemeText("benefits")) jobShortcutKeys.push("schemeBenefits");
    if (schemeEligibilityRows.length || schemeText("eligibility")) jobShortcutKeys.push("schemeEligibility");
    if (schemeDocumentText || post.requiredDocuments?.length || post.photoRequirements?.length || post.signatureRequirements?.length) jobShortcutKeys.push("requirements");
    if (visibleImportantDates.length) jobShortcutKeys.push("importantDates");
    if (post.importantLinks.length) jobShortcutKeys.push("importantLinks");
    if (schemeText("application_process")) jobShortcutKeys.push("schemeApply");
  }
  if (post && category !== "jobs" && category !== "schemes" && !isExamWorkflow) {
    if (category === "videos" && (post.embedUrl || post.link)) jobShortcutKeys.push("watchVideo");
    if (category === "tools" && "tool" in post && post.tool) jobShortcutKeys.push("toolWorkspace");
    if (category === "tools" && "toolInstructionSections" in post && post.toolInstructionSections &&
        (post.toolInstructionSections.steps.length || post.toolInstructionSections.guidelines.length || post.toolInstructions)) jobShortcutKeys.push("instructions");
    if (post.body) jobShortcutKeys.push("content");
    if (visibleImportantDates.length) jobShortcutKeys.push("importantDates");
    if (post.importantLinks.length) jobShortcutKeys.push("importantLinks");
    if (post.requiredDocuments?.length || post.photoRequirements?.length || post.signatureRequirements?.length) jobShortcutKeys.push("requirements");
    if (post.relatedTools.length && isPortalCategoryEnabled("tools")) jobShortcutKeys.push("relatedTools");
    if (post.relatedVideos?.length) jobShortcutKeys.push("relatedVideos");
    if (!previewItem || post.faqs.some(faq=>faq.is_active !== false)) jobShortcutKeys.push("faqs");
  }
  const shortcutLabels = {
    en: { schemeDetails: "Details", schemeBenefits: "Benefits", schemeEligibility: "Eligibility", schemeApply: "Apply", admitCardDetails: "Admit Cards", resultDetails: "Results", content: "Content", toolWorkspace: "Tool", watchVideo: "Watch", faqs: "FAQs", instructions: "Instructions", relatedTools: "Tools", nav: category !== "jobs" ? "Post section shortcuts" : "Job section shortcuts", workflowCredentials: "Credentials", workflowDownload: category === "results" ? "Check Result" : "Download", examPattern: "Pattern", examSyllabus: "Syllabus", examInstructions: "Instructions", postDetails: "Post Details", qualification: "Qualification", examinationDetails: "Exams", importantDates: "Dates", importantLinks: "Links", requirements: "Documents", relatedVideo: "Video", relatedVideos: "Videos" },
    mr: { schemeDetails: "तपशील", schemeBenefits: "लाभ", schemeEligibility: "पात्रता", schemeApply: "अर्ज", admitCardDetails: "प्रवेशपत्र", resultDetails: "निकाल", content: "माहिती", toolWorkspace: "साधन", watchVideo: "व्हिडिओ पहा", faqs: "प्रश्नोत्तरे", instructions: "सूचना", relatedTools: "साधने", nav: category !== "jobs" ? "पोस्ट विभागांच्या शॉर्टकट लिंक्स" : "नोकरीच्या विभागांच्या शॉर्टकट लिंक्स", workflowCredentials: "आवश्यक माहिती", workflowDownload: category === "results" ? "निकाल पहा" : "डाउनलोड", examPattern: "स्वरूप", examSyllabus: "अभ्यासक्रम", examInstructions: "सूचना", postDetails: "पदांचा तपशील", qualification: "पात्रता", examinationDetails: "परीक्षा", importantDates: "तारखा", importantLinks: "लिंक्स", requirements: "कागदपत्रे", relatedVideo: "व्हिडिओ", relatedVideos: "व्हिडिओ" },
    hi: { schemeDetails: "विवरण", schemeBenefits: "लाभ", schemeEligibility: "पात्रता", schemeApply: "आवेदन", admitCardDetails: "प्रवेश पत्र", resultDetails: "परिणाम", content: "जानकारी", toolWorkspace: "टूल", watchVideo: "वीडियो देखें", faqs: "सामान्य प्रश्न", instructions: "निर्देश", relatedTools: "टूल्स", nav: category !== "jobs" ? "पोस्ट अनुभागों के शॉर्टकट लिंक" : "नौकरी के अनुभागों के शॉर्टकट लिंक", workflowCredentials: "आवश्यक जानकारी", workflowDownload: category === "results" ? "परिणाम देखें" : "डाउनलोड", examPattern: "प्रारूप", examSyllabus: "पाठ्यक्रम", examInstructions: "निर्देश", postDetails: "पदों का विवरण", qualification: "योग्यता", examinationDetails: "परीक्षाएँ", importantDates: "तिथियाँ", importantLinks: "लिंक", requirements: "दस्तावेज़", relatedVideo: "वीडियो", relatedVideos: "वीडियो" },
  }[language];

  // URL fragments stay shareable; internal IDs intentionally differ so the
  // browser cannot jump ahead of the animated, hydration-aware navigation.
  const shortcutSignature = jobShortcutKeys.join(",");
  const lastShortcutLocation = useRef("");
  const initialShortcutLocation = useRef("");
  const shortcutRoute = useRef("");
  const getShortcutLocation = () => window.location.pathname + window.location.search + window.location.hash;
  const resetShortcutScroll = () => {
    const root = postLayoutRef.current?.closest<HTMLElement>(".shivanya-shell-main");
    if (root) root.scrollTo({ top: 0, behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  };
  const scrollToShortcutTarget = (target: HTMLElement) => {
    target.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start",
      inline: "nearest",
    });
  };

  useLayoutEffect(() => {
    const route = window.location.pathname + window.location.search;
    if (shortcutRoute.current === route) return;
    shortcutRoute.current = route;
    lastShortcutLocation.current = "";
    initialShortcutLocation.current = getShortcutKey(window.location.hash) ? getShortcutLocation() : "";
    // Reset a restored shell scroll position before the first hydrated paint.
    if (initialShortcutLocation.current) resetShortcutScroll();
  }, [category, slug]);

  useEffect(() => {
    let frame = 0;
    let observer: MutationObserver | undefined;
    let loadHandler: (() => void) | undefined;
    let active = true;
    const cancelPending = () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      observer = undefined;
      if (loadHandler) window.removeEventListener("load", loadHandler);
      loadHandler = undefined;
    };
    const sync = () => {
      cancelPending();
      const key = getShortcutKey(window.location.hash);
      const location = getShortcutLocation();
      if (!key) {
        lastShortcutLocation.current = "";
        initialShortcutLocation.current = "";
        setJobShortcutSelection(null);
        return;
      }
      if (lastShortcutLocation.current === location) return;
      const findTarget = () => {
        const target = document.getElementById(getShortcutTargetId(key));
        return target && postLayoutRef.current?.contains(target) ? target : null;
      };
      const scroll = () => {
        if (!active || getShortcutLocation() !== location || lastShortcutLocation.current === location) return;
        const target = findTarget();
        if (!target) {
          if (postLayoutRef.current) {
            observer = new MutationObserver(() => {
              if (!findTarget()) return;
              observer?.disconnect();
              observer = undefined;
              schedule();
            });
            observer.observe(postLayoutRef.current, { childList: true, subtree: true });
          }
          return;
        }
        const initial = initialShortcutLocation.current === location;
        if (initial) resetShortcutScroll();
        // Give the top position a rendered frame before starting the animation.
        frame = window.requestAnimationFrame(() => {
          frame = window.requestAnimationFrame(() => {
            if (!active || getShortcutLocation() !== location || lastShortcutLocation.current === location) return;
            const current = findTarget();
            if (!current) { scroll(); return; }
            initialShortcutLocation.current = "";
            lastShortcutLocation.current = location;
            setJobShortcutSelection({ slug, key });
            scrollToShortcutTarget(current);
          });
        });
      };
      const schedule = () => {
        // On a hard reload, wait for native scroll restoration to finish.
        if (initialShortcutLocation.current === location && document.readyState !== "complete") {
          loadHandler = () => { loadHandler = undefined; frame = window.requestAnimationFrame(scroll); };
          window.addEventListener("load", loadHandler, { once: true });
        } else {
          frame = window.requestAnimationFrame(scroll);
        }
      };
      schedule();
    };
    // popstate and hashchange can both fire for one history entry; the pending
    // frame is replaced, and a completed location is never animated twice.
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      active = false;
      cancelPending();
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, [category, slug, shortcutSignature]);

  function scrollToJobSection(key: JobShortcutKey) {
    const target = document.getElementById(getShortcutTargetId(key));
    if (!target) return;
    const hash = `#${jobShortcutTargets[key]}`;
    if (window.location.hash !== hash) {
      window.history.pushState(null, "", window.location.pathname + window.location.search + hash);
    }
    initialShortcutLocation.current = "";
    lastShortcutLocation.current = getShortcutLocation();
    setJobShortcutSelection({ slug, key });
    scrollToShortcutTarget(target);
  }

  const shortcutNavigation = post && (jobShortcutKeys.length > 0 ? (
                    <nav className="portal-job-shortcuts" aria-label={shortcutLabels.nav}>
                      <div className={`portal-job-shortcut-grid${category !== "jobs" ? " portal-exam-shortcut-grid" : ""}`} data-count={jobShortcutKeys.length}>
                        {jobShortcutKeys.map((key) => {
                          const Icon = key === "examinationDetails" && category === "admit-cards" ? AdmitCardIcon : key === "examinationDetails" && category === "results" ? ResultIcon : postSectionHeadingIcons[key];
                          const selected = jobShortcutSelection?.slug === slug && jobShortcutSelection.key === key;
                          return (
                            <Button
                              key={key}
                              type="button"
                              variant="outline"
                              size="sm"
                              className="portal-job-shortcut-button"
                              aria-controls={getShortcutTargetId(key)}
                              aria-pressed={selected}
                              startIcon={<Icon size={16} color="current" decorative />}
                              onClick={() => scrollToJobSection(key)}
                            >
                              {isExamWorkflow && key === "examinationDetails" ? examLabel("Details", "तपशील", "विवरण") : shortcutLabels[key === "relatedVideos" && post.relatedVideos.length === 1 ? "relatedVideo" : key]}
                            </Button>
                          );
                        })}
                      </div>
                    </nav>
                  ) : null);

  const importantDatesSection = visibleImportantDates.length ? (
                    <section className="portal-job-details portal-important-dates" id={getShortcutTargetId("importantDates")} data-job-shortcut-target>
                      <div className="portal-important-dates-heading">
                        <h2>{renderPostSectionHeading("importantDates", language)}</h2>
                      </div>

                      <div className="portal-important-dates-list">
                        {visibleImportantDates.map((entry, index) => {
                          const label = getLocalizedText(
                            language,
                            entry.label_en,
                            entry.label_mr,
                            entry.label_hi,
                          );

                          const isDeadline =
                            entry.date_type === "application_end" ||
                            entry.date_type === "fee_last_date" ||
                            entry.date_type === "correction_window";

                          const description = getLocalizedText(
                            language,
                            entry.description_en,
                            entry.description_mr,
                            entry.description_hi,
                          );

                          const isRevised =
                            entry.date_format === "revised" ||
                            entry.date_format === "revised_with_time";

                          return (
                            <div
                              className={`portal-important-date-item ${
                                isRevised ? "is-revised" : ""
                              }`}
                              key={entry.id ?? `${entry.date_type}-${index}`}
                            >
                              <div className="portal-important-date-info">
                                <div className="portal-important-date-title">
                                  <span className="portal-important-date-dot" />
                                  <strong>
                                    {label ||
                                      detailLabelFallback(entry.date_type)}
                                  </strong>
                                </div>

                                {description ? (
                                  <p className="portal-important-date-description">
                                    {description}
                                  </p>
                                ) : null}
                              </div>

                              <div
                                className={`portal-important-date-value ${
                                  isDeadline ? "is-deadline" : ""
                                }`}
                              >
                                {isRevised ? (
                                  <>
                                    <s>
                                      {formatDetailDate(
                                        entry.old_date || "",
                                        language,
                                      )}
                                      {entry.date_format ===
                                        "revised_with_time" && entry.old_time
                                        ? ` (${formatTime(entry.old_time, language)})`
                                        : ""}
                                    </s>

                                    <strong>
                                      {formatDetailDate(
                                        entry.new_date || "",
                                        language,
                                      )}
                                      {entry.date_format ===
                                        "revised_with_time" && entry.new_time
                                        ? ` (${formatTime(entry.new_time, language)})`
                                        : ""}
                                    </strong>
                                  </>
                                ) : (
                                  renderImportantDateValue(entry, language)
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ) : null;

  const relatedAdmitCardsSection = examRelations.some(item => item.href.startsWith("/admit-cards/")) && (
                    <section className="portal-post-wise-details portal-job-examinations" id={getShortcutTargetId("admitCardDetails")} data-job-shortcut-target>
                      <h2>{renderPostSectionHeading("admitCardDetails", language)}</h2>
                      {examRelations.filter(item => item.href.startsWith("/admit-cards/")).map(item => <div className="portal-post-wise-table-wrap" key={item.href}><Link className="portal-job-exam-header" href={item.href}>{renderRelatedPostTitle("admit-cards", item.title, language)}{renderRelatedPostAction(language)}</Link>{item.update && renderWorkflowUpdateRows(item.update, language)}</div>)}
                    </section>
                  );
  const relatedResultsSection = examRelations.some(item => item.href.startsWith("/results/")) && (
                    <section className="portal-post-wise-details portal-job-examinations" id={getShortcutTargetId("resultDetails")} data-job-shortcut-target>
                      <h2>{renderPostSectionHeading("resultDetails", language)}</h2>
                      {examRelations.filter(item => item.href.startsWith("/results/")).map(item => <div className="portal-post-wise-table-wrap" key={item.href}><Link className="portal-job-exam-header" href={item.href}>{renderRelatedPostTitle("results", item.title, language)}{renderRelatedPostAction(language)}</Link>{item.update && renderWorkflowUpdateRows(item.update, language)}</div>)}
                    </section>
                  );
  const relatedExaminationsSection = examRelations.some(item => item.href.startsWith("/exams/")) && (
                    <section className="portal-post-wise-details portal-job-examinations">
                      <h2><LinkIcon size={16} color="current" decorative /> {examLabel("Related Examinations", "संबंधित परीक्षा", "संबंधित परीक्षाएँ")}</h2>
                      {examRelations.filter(item => item.href.startsWith("/exams/")).map(item => <div className="portal-post-wise-table-wrap" key={item.href}><Link className="portal-job-exam-header" href={item.href}>{renderRelatedPostTitle("exams", item.title, language)}{renderRelatedPostAction(language)}</Link>{category !== "admit-cards" && category !== "results" && item.examination && renderLinkedWorkflowTable(item.title, item.examination.dates, item.examination.links, language)}</div>)}
                    </section>
                  );
  const relatedGuidesSection = examRelations.some(item => item.href.startsWith("/guides/")) && (
                    <section className="portal-post-wise-details portal-job-examinations">
                      <h2><LinkIcon size={16} color="current" decorative /> {examLabel("Related Guides", "संबंधित मार्गदर्शिका", "संबंधित मार्गदर्शिका")}</h2>
                      {examRelations.filter(item => item.href.startsWith("/guides/")).map(item => <div className="portal-post-wise-table-wrap" key={item.href}><Link className="portal-job-exam-header" href={item.href}>{renderRelatedPostTitle("guides", item.title, language)}{renderRelatedPostAction(language)}</Link></div>)}
                    </section>
                  );

  const examInstructionsSection = examInstructions && <section className="portal-post-wise-details portal-guide-content-section portal-guide-notice portal-guide-tips" id={getShortcutTargetId("examInstructions")} data-job-shortcut-target><h2>{renderPostSectionHeading("examInstructions", language)}</h2><ul className="portal-guide-notice-list" role="list">{examInstructions.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map((line, index) => <li key={index}><span className="portal-guide-notice-marker" aria-hidden="true">•</span><span>{renderGuideText(line.replace(/^(?:[•●▪-]\s+|[0-9०-९]+[.)]\s+)/, ""))}</span></li>)}</ul></section>;

  const hasRequirementType = Boolean(
    post?.photoRequirements?.some(row => row.photo_type?.trim()) ||
    post?.signatureRequirements?.some(row => row.signature_type?.trim()) ||
    post?.requiredDocuments?.some(row => row.category?.trim())
  );
  const hasRequirementDetails = Boolean(
    post?.photoRequirements?.some(row => row.photo_size || row.photo_quantity || row.photo_background || row.other_specifications || getLocalizedText(language, row.instructions_en, row.instructions_mr, row.instructions_hi)) ||
    post?.signatureRequirements?.some(row => row.signature_format || row.signature_size || row.other_specifications || getLocalizedText(language, row.instructions_en, row.instructions_mr, row.instructions_hi)) ||
    post?.requiredDocuments?.some(row => row.requirement || row.original_required != null || row.photocopy_required != null || row.number_of_copies || getLocalizedText(language, row.instructions_en, row.instructions_mr, row.instructions_hi))
  );
  const requirementsSection = post && ((schemeDocumentText || post.requiredDocuments?.length || post.photoRequirements?.length || post.signatureRequirements?.length) ? (
                    <section className="portal-post-wise-details portal-requirements-section" id={getShortcutTargetId("requirements")} data-job-shortcut-target>
                      <h2>{renderPostSectionHeading("requirements", language)}</h2>
                      {(schemeDocumentRows.length || post.requiredDocuments?.length || post.photoRequirements?.length || post.signatureRequirements?.length) ? <div className="portal-post-wise-table-wrap">
                        <table className={`portal-post-wise-table${!hasRequirementType || !hasRequirementDetails ? " portal-requirements-compact" : ""}${hasRequirementType ? " portal-requirements-has-type" : ""}${hasRequirementDetails ? " portal-requirements-has-details" : ""}`}>
                          <thead>
                          <tr>
                            <th>{getDetailLabel("requirement", language)}</th>
                            {hasRequirementType && <th>{getDetailLabel("type", language)}</th>}
                            {hasRequirementDetails && <th>{getDetailLabel("details", language)}</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {schemeDocumentRows.map((name, index) => (
                            <tr key={`legacy-document-${index}`}>
                              <td><strong>{name}</strong></td>
                              {hasRequirementType && <td>—</td>}
                              {hasRequirementDetails && <td>—</td>}
                            </tr>
                          ))}
                          {post.photoRequirements?.map((row, index) => {
                            const instructions = getLocalizedText(language, row.instructions_en, row.instructions_mr, row.instructions_hi);
                            const details = [
                              row.photo_size ? `${getDetailLabel("size", language)}: ${row.photo_size}` : "",
                              row.photo_quantity ? `${getDetailLabel("quantity", language)}: ${row.photo_quantity}` : "",
                              row.photo_background ? `${getDetailLabel("background", language)}: ${row.photo_background}` : "",
                            ].filter(Boolean);
                            const otherSpecifications = row.other_specifications
                              ? `${getDetailLabel("otherSpecifications", language)}: ${row.other_specifications}`
                              : "";
                            return (
                              <tr key={row.id || `photo-${index}`}>
                                <td><strong>{getDetailLabel("photograph", language)}</strong></td>
                                {hasRequirementType && <td>{capitalizeFirst(row.photo_type || "") || "—"}</td>}
                                {hasRequirementDetails && <td className="portal-requirement-detail-cell">
                                  {details.length ? (
                                    <div className="portal-requirement-details-list">
                                      {details.map((value) => capitalizeFirst(value)).join(" · ")}
                                    </div>
                                  ) : null}
                                  {otherSpecifications ? (
                                    <div className="portal-requirement-details-list">
                                      {capitalizeFirst(otherSpecifications)}
                                    </div>
                                  ) : null}
                                  {!details.length && !otherSpecifications ? "—" : null}
                                  {instructions ? (
                                    <small className="portal-requirement-note">
                                      <strong>{getDetailLabel("instructions", language)}:</strong> {capitalizeFirst(instructions)}
                                    </small>
                                  ) : null}
                                </td>}
                              </tr>
                            );
                          })}
                          {post.signatureRequirements?.map((row, index) => {
                            const instructions = getLocalizedText(language, row.instructions_en, row.instructions_mr, row.instructions_hi);
                            const details = [
                              row.signature_format ? `${getDetailLabel("format", language)}: ${row.signature_format}` : "",
                              row.signature_size ? `${getDetailLabel("size", language)}: ${row.signature_size}` : "",
                            ].filter(Boolean);
                            const otherSpecifications = row.other_specifications
                              ? `${getDetailLabel("otherSpecifications", language)}: ${row.other_specifications}`
                              : "";
                            return (
                              <tr key={row.id || `signature-${index}`}>
                                <td><strong>{getDetailLabel("signature", language)}</strong></td>
                                {hasRequirementType && <td>{capitalizeFirst(row.signature_type || "") || "—"}</td>}
                                {hasRequirementDetails && <td className="portal-requirement-detail-cell">
                                  {details.length ? (
                                    <div className="portal-requirement-details-list">
                                      {details.map((value) => capitalizeFirst(value)).join(" · ")}
                                    </div>
                                  ) : null}
                                  {otherSpecifications ? (
                                    <div className="portal-requirement-details-list">
                                      {capitalizeFirst(otherSpecifications)}
                                    </div>
                                  ) : null}
                                  {!details.length && !otherSpecifications ? "—" : null}
                                  {instructions ? (
                                    <small className="portal-requirement-note">
                                      <strong>{getDetailLabel("instructions", language)}:</strong> {capitalizeFirst(instructions)}
                                    </small>
                                  ) : null}
                                </td>}
                              </tr>
                            );
                          })}
                          {post.requiredDocuments?.map((row, index) => {
                            const name = getLocalizedText(language, row.name_en, row.name_mr, row.name_hi);
                            const description = getLocalizedText(language, row.description_en, row.description_mr, row.description_hi);
                            const instructions = getLocalizedText(language, row.instructions_en, row.instructions_mr, row.instructions_hi);
                            const details = [
                              row.requirement ? (row.requirement === "compulsory" ? getDetailLabel("compulsory", language) : getDetailLabel("optional", language)) : "",
                              row.original_required === true && row.photocopy_required === true
                                ? getDetailLabel("originalAndPhotocopyRequired", language)
                                : row.original_required != null
                                  ? `${getDetailLabel("original", language)}: ${row.original_required ? "Yes" : "No"}`
                                  : "",
                              row.original_required === true && row.photocopy_required === true
                                ? ""
                                : row.photocopy_required != null
                                  ? `${getDetailLabel("photocopy", language)}: ${row.photocopy_required ? "Yes" : "No"}`
                                  : "",
                              row.number_of_copies ? `${getDetailLabel("copies", language)}: ${row.number_of_copies}` : "",
                            ].filter(Boolean);
                            return (
                              <tr key={row.id || `document-${index}`}>
                                <td>
                                  <strong>{capitalizeFirst(name) || "—"}</strong>
                                  {description ? (
                                    <small className="portal-requirement-description">{capitalizeFirst(description)}</small>
                                  ) : null}
                                </td>
                                {hasRequirementType && <td>{row.category ? (REQUIRED_DOCUMENT_CATEGORY_LABELS[row.category]?.[language] || capitalizeFirst(row.category)) : "—"}</td>}
                                {hasRequirementDetails && <td className="portal-requirement-detail-cell">
                                  {details.length ? (
                                    <div className="portal-requirement-details-list">
                                      {details.map((value) => capitalizeFirst(value)).join(" · ")}
                                    </div>
                                  ) : "—"}
                                  {instructions ? (
                                    <small className="portal-requirement-note">
                                      <strong>{getDetailLabel("instructions", language)}:</strong> {capitalizeFirst(instructions)}
                                    </small>
                                  ) : null}
                                </td>}
                              </tr>
                            );
                          })}
                        </tbody>
                        </table>
                      </div> : null}
                    </section>
                  ) : null);

  const suggestedToolsSection = post && (post.relatedTools.length > 0 && isPortalCategoryEnabled("tools") ? (
                    <section className="portal-post-wise-details portal-related-tools" id={getShortcutTargetId("relatedTools")} data-job-shortcut-target>
                      <h2>{renderPostSectionHeading("relatedTools", language, post.relatedTools.length)}</h2>
                      <RelatedTools key={slug} tools={post.relatedTools} />
                    </section>
                  ) : null);

  const perPostAge = jobDetails?.age_mode === "per_post" && jobPosts.length > 0;
  const perPostFee = jobDetails?.fee_mode === "per_post" && jobPosts.length > 0;
  const isTextOnlyAgeCriteria = perPostAge
    ? jobPosts.every(entry => entry.age_criteria_type === "text_only")
    : jobDetails?.age_criteria_type === "text_only";

  const ageText = (entry: JobDetails | JobPost) => {
    if (entry.age_criteria_type === "text_only") return "";
    const { age_min: min, age_max: max } = entry;
    const years = getDetailLabel("years", language);
    if (min != null && max != null) return `${min} – ${max} ${years}`;
    if (min != null) return `${min}+ ${years}`;
    if (max != null) return `${getDetailLabel("upTo", language)} ${max} ${years}`;
    return [entry.eligible_dob_from, entry.eligible_dob_to]
      .map(date => date ? formatDetailDate(date, language) : "").filter(Boolean).join(" – ");
  };
  const ageSources = perPostAge ? jobPosts : jobDetails ? [jobDetails] : [];
  const age = splitRequirement(ageSources.map(ageText));
  const ageDate = splitRequirement(ageSources.map(entry =>
    entry.age_as_on_date ? formatDetailDate(entry.age_as_on_date, language) : ""
  ));
  const ageNote = splitRequirement(ageSources.map(entry => getLocalizedText(
    language, entry.age_limit_note_en, entry.age_limit_note_mr, entry.age_limit_note_hi,
  )));
  const feeRows = perPostFee ? jobPosts.map(entry => (entry.fees || []).map(fee => ({
    category: getLocalizedText(language, fee.category_name_en, fee.category_name_mr, fee.category_name_hi),
    amount: String(fee.fee_amount ?? "").trim() && Number.isFinite(Number(fee.fee_amount))
      ? `₹${Number(fee.fee_amount).toLocaleString("en-IN")}` : "",
    note: getLocalizedText(language, fee.fee_note_en, fee.fee_note_mr, fee.fee_note_hi),
  }))) : [];
  const fee = splitRequirement(feeRows.map(items => items.map(item =>
    [item.category, item.amount].filter(Boolean).join(": ")
  ).filter(Boolean).join("; ")), formatApplicationFee(jobDetails?.application_fee));
  const feeNote = splitRequirement(feeRows.map(items => items.filter(item => item.note).map(item =>
    [item.category, item.note].filter(Boolean).join(": ")
  ).join("; ")));
  const applicationFeeNote = Array.from(new Set([
    getLocalizedText(language, jobDetails?.application_fee_note_en, jobDetails?.application_fee_note_mr, jobDetails?.application_fee_note_hi),
    feeNote.common,
  ].filter(Boolean))).join(" · ");
  const ageFields = [
    { key: "ageLimit", field: age },
    { key: "ageAsOn", field: ageDate },
    { key: isTextOnlyAgeCriteria ? "ageLimit" : "ageNote", field: ageNote },
  ] as const;
  const requirementFields = [...ageFields, { key: "fee", field: fee }, { key: "feeNote", field: feeNote }] as const;
  const ageInfoRows: [string, string][] = ageFields.filter(({ field }) => field.common)
    .map(({ key, field }) => [getDetailLabel(key, language), field.common]);

  const primarySummaryRows: [string, string | number | null | undefined][] = [
    [getDetailLabel("advertisementNo", language) ?? "", post?.jobDetails?.advertisement_no] as [string, string | number | null | undefined],
    [
      getDetailLabel("total", language) ?? "",
      post?.jobDetails?.total_posts != null && String(post.jobDetails.total_posts).trim() !== "" && Number.isFinite(Number(post.jobDetails.total_posts))
        ? `${post.jobDetails.total_posts} ${getDetailLabel("totalPostsUnit", language)}`
        : "",
    ] as [string, string | number | null | undefined],
    [getDetailLabel("applicationMode", language) ?? "", post?.jobDetails?.application_mode] as [string, string | number | null | undefined],
    [getDetailLabel("jobLocation", language) ?? "", post?.jobDetails?.location] as [string, string | number | null | undefined],
  ].filter(([, value]) =>
    value !== null &&
    value !== undefined &&
    String(value).trim() !== "" &&
    String(value).trim() !== "0"
  );

  const jobAgeFeeGroups = (
    <>
      {ageInfoRows.length ? (
  <div className="portal-job-info-group portal-job-info-age-grid">
    {ageInfoRows.map(([name, value]) => {
      const isAgeNote = name === getDetailLabel("ageNote", language) || (isTextOnlyAgeCriteria && name === getDetailLabel("ageLimit", language));
      const rowSpan = ageInfoRows.length === 1 ? "portal-job-info-item-age-full" : ageInfoRows.length === 2 ? "portal-job-info-item-age-half" : isAgeNote ? "portal-job-info-item-age-note" : "portal-job-info-item-age-quarter";
      return (
        <div className={`portal-job-info-item ${rowSpan}`} key={name}>
          <span className="portal-job-info-label">{renderJobInfoLabel(name, language)}</span>
          <strong className="portal-job-info-value">{value}</strong>
        </div>
      );
    })}
  </div>
) : null}
{fee.common || applicationFeeNote ? (
  <div className="portal-job-info-group portal-job-info-fee-grid">
    {fee.common ? (
      <div className={`portal-job-info-item ${applicationFeeNote ? "portal-job-info-item-fee" : "portal-job-info-item-fee-full"}`}>
        <span className="portal-job-info-label">{renderJobInfoLabel(getDetailLabel("fee", language), language)}</span>
        <strong className="portal-job-info-value">{fee.common}</strong>
      </div>
    ) : null}
    {applicationFeeNote ? (
      <div className={`portal-job-info-item ${fee.common ? "portal-job-info-item-fee-note" : "portal-job-info-item-fee-full"}`}>
        <span className="portal-job-info-label">{renderJobInfoLabel(getDetailLabel("feeNote", language), language)}</span>
        <strong className="portal-job-info-value">{applicationFeeNote}</strong>
      </div>
    ) : null}
  </div>
) : null}
    </>
  );

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.shivanyams.com"
  ).replace(/\/+$/, "");
  let structuredImage: string | undefined;
  if (post?.image) {
    try {
      structuredImage = new URL(post.image, siteUrl).toString();
    } catch {
      structuredImage = undefined;
    }
  }
  const jobPosition =
    category === "jobs" && post?.jobDetails?.posts?.length === 1
      ? post.jobDetails.posts[0]
      : null;
  const jobTitle = (
    jobPosition?.post_name_en ||
    post?.jobDetails?.designation ||
    ""
  ).trim();
  const hiringOrganization = (
    jobPosition?.department_en ||
    post?.jobDetails?.department ||
    ""
  ).trim();
  const hasSpecificJobLocation = Boolean(
    post?.state?.trim() ||
      (post?.location?.trim() &&
        !["india", "all india", "pan india", "anywhere"].includes(
          post.location.trim().toLowerCase(),
        )),
  );

  const schemaDeadline = category === "jobs" && currentItem ? getJobApplicationDeadline(currentItem) : "";
  const schemaDeadlineEntry = currentItem?.important_dates?.find(entry => entry.date_type === "application_end");
  const schemaDateConfirmed = !schemaDeadlineEntry || ["single", "range", "revised", "revised_with_time"].includes(schemaDeadlineEntry.date_format);
  const schemaDeadlineTime = schemaDeadlineEntry?.date_format === "revised_with_time" ? schemaDeadlineEntry.new_time : null;
  const schemaCutoff = schemaDeadline ? schemaDeadline.slice(0, 10) + "T" + (schemaDeadlineTime ? schemaDeadlineTime.length === 5 ? schemaDeadlineTime + ":00" : schemaDeadlineTime : "23:59:59") + "+05:30" : "";
  const jobPostingData =
    post &&
    schemaDeadline &&
    schemaDateConfirmed &&
    getJobDeadlineStatus(schemaDeadline) !== "expired" &&
    (schemaDeadlineEntry?.date_format !== "revised_with_time" || Boolean(currentItem && schemaDeadlineTime && hasActiveExtendedDeadline(currentItem))) &&
    jobPosition &&
    jobTitle &&
    hiringOrganization &&
    hasSpecificJobLocation &&
    post.date &&
    post.body
      ? {
          "@context": "https://schema.org",
          "@type": "JobPosting",
          title: jobTitle,
          description: post.body,
          datePosted: post.date,
          validThrough: schemaCutoff,
          hiringOrganization: {
            "@type": "Organization",
            name: hiringOrganization,
          },
          jobLocation: {
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              ...(post.location ? { addressLocality: post.location } : {}),
              ...(post.state ? { addressRegion: post.state } : {}),
              addressCountry: post.country || "India",
            },
          },
          ...(post.jobDetails?.advertisement_no
            ? {
                identifier: {
                  "@type": "PropertyValue",
                  name: "SHIVANYAMS",
                  value: post.jobDetails.advertisement_no,
                },
              }
            : {}),
          mainEntityOfPage: {
            "@type": "WebPage",
            "@id": `${siteUrl}/jobs/${encodeURIComponent(slug)}`,
          },
        }
      : null;

  const structuredData =
    post && currentItem && !previewItem && category !== "videos"
      ? jobPostingData || {
          "@context": "https://schema.org",
          "@type": category === "tools" ? "WebPage" : "Article",
          headline: post.title,
          ...(post.description ? { description: post.description } : {}),
          ...(post.date || post.createdAt
            ? { datePublished: post.date || post.createdAt }
            : {}),
          ...(post.updatedAt || post.date || post.createdAt
            ? { dateModified: post.updatedAt || post.date || post.createdAt }
            : {}),
          ...(structuredImage ? { image: [structuredImage] } : {}),
          ...(post.tags.length ? { keywords: post.tags } : {}),
          articleSection: category,
          inLanguage: language,
          publisher: {
            "@type": "Organization",
            name: "SHIVANYAMS",
          },
          mainEntityOfPage: {
            "@type": "WebPage",
            "@id": `${siteUrl}/${category}/${encodeURIComponent(slug)}`,
          },
        }
      : null;

  const canonicalPostUrl = `${siteUrl}/${category}/${encodeURIComponent(slug)}`;
  const breadcrumbLabels: Record<string, string> = { jobs: "Jobs", schemes: "Schemes", exams: "Exams", "admit-cards": "Admit Cards", results: "Results", guides: "Guides", videos: "Videos", tools: "Tools" };
  const breadcrumbData = post && currentItem && !previewItem ? {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl + "/" },
      { "@type": "ListItem", position: 2, name: label || breadcrumbLabels[category], item: siteUrl + "/" + category },
      { "@type": "ListItem", position: 3, name: post.title, item: canonicalPostUrl },
    ],
  } : null;
  // Emit VideoObject only for a public, playable video with a verified original date.
  const youtubeEmbed = category === "videos" && post ? getYouTubeEmbedUrl(post.embedUrl) || getYouTubeEmbedUrl(post.link) : null;
  const directVideo = !youtubeEmbed && post && isDirectVideoUrl(post.link) ? validVideoUrl(post.link) : "";
  const videoPublicationDate = post && (post.embedUrl || post.link)
    ? getVideoPublicationDate(category, selectedItem?.videoUploadDate)
    : null;
  const videoData = category === "videos" && post && currentItem && selectedItem && !previewItem
    ? buildVideoStructuredData({
        name: post.title,
        description: post.description,
        thumbnailUrl: structuredImage,
        uploadDate: videoPublicationDate,
        embedUrl: youtubeEmbed || (!directVideo ? validVideoUrl(post.embedUrl) : ""),
        contentUrl: directVideo,
        pageUrl: canonicalPostUrl,
      })
    : null;
  const publicSchemas = [structuredData, breadcrumbData, videoData].filter(Boolean);

  return (
    <>
      {publicSchemas.length ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(publicSchemas).replace(/</g, "\\u003c"),
          }}
        />
      ) : null}
      <main className="portal-post-detail">
        {previewItem ? (
          <div className="portal-preview-banner">
            <div className="portal-preview-heading"><strong>Preview mode</strong>{previewStatus}</div>
            {previewToolbar}
            {previewNotice && <div className="portal-preview-notice">{previewNotice}</div>}
          </div>
        ) : null}
        <div className="portal-post-detail-inner">
          <div
            ref={postLayoutRef}
            className={`content-layout ${(previewItem ? Boolean(post) : data.loading || detailPending || post || recommendedPosts.length > 0) ? "has-sidebar" : "no-sidebar"}${(data.loading || detailPending) && !post ? " post-sidebar-pending" : ""}${!post && !data.loading && !detailPending && recommendedPosts.length > 0 ? " not-found-fit-layout" : ""}`}
          >
            <div className="post-detail-main">
              {(data.loading || detailPending) && !post ? (
                <div className="portal-post-skeleton" role="status" aria-label="Loading post">
                  <span className="portal-post-skeleton-line portal-post-skeleton-meta" />
                  <span className="portal-post-skeleton-line portal-post-skeleton-title" />
                  <span className="portal-post-skeleton-line portal-post-skeleton-title-short" />
                  <span className="portal-post-skeleton-line portal-post-skeleton-summary" />
                  <span className="portal-post-skeleton-line portal-post-skeleton-summary-short" />
                  <div className="portal-post-skeleton-block">
                    <span className="portal-post-skeleton-line" />
                    <span className="portal-post-skeleton-line" />
                    <span className="portal-post-skeleton-line" />
                    <span className="portal-post-skeleton-line portal-post-skeleton-line-short" />
                  </div>
                  <div className="portal-post-skeleton-block">
                    <span className="portal-post-skeleton-line" />
                    <span className="portal-post-skeleton-line" />
                    <span className="portal-post-skeleton-line portal-post-skeleton-line-short" />
                  </div>
                </div>
              ) : post ? (
                <>
                <article className={`portal-post-card${isExamWorkflow || category === "schemes" ? " portal-exam-post-card" : ""}${category === "schemes" ? " portal-scheme-post-card" : ""}`}>
                  <div className="portal-post-compact-header">
                    <div className="portal-post-meta portal-post-meta-compact">
                      <CategoryBadge
                        category={category}
                        label={
                          category === "videos"
                            ? label || (language === "mr" ? "व्हिडिओ" : language === "hi" ? "वीडियो" : "Videos")
                            : post.category || label
                        }
                      />
                    </div>
                    <div className="portal-post-header-meta-right">
                      {!previewItem && <PostEngagementActions key={post.postId} postId={post.postId} title={post.title} placement="header" />}
                    </div>
                  </div>

                  <h1>{post.title}</h1>

                  {category === "videos" && (post.embedUrl || post.link) ? (
                    <section className={`portal-post-detail-video${videoPublicationDate ? " portal-post-detail-video-with-date" : ""}`} id={getShortcutTargetId("watchVideo")} data-job-shortcut-target aria-label={post.title}>
                      {(getYouTubeEmbedUrl(post.embedUrl) || getYouTubeEmbedUrl(post.link)) ? (
                        videoStarted ? (
                          <MeasuredYouTube src={`${(getYouTubeEmbedUrl(post.embedUrl) || getYouTubeEmbedUrl(post.link))}&autoplay=1&mute=1`} title={post.title} path={`/videos/${slug}`} />
                        ) : (
                          <button
                            type="button"
                            className="portal-post-detail-video-poster"
                            onClick={() => setVideoStarted(true)}
                            aria-label={getDetailLabel("watchVideo", language)}
                          >
                            {post.image ? (
                              <Image
                                src={post.image}
                                width={1280}
                                height={720}
                                unoptimized
                                loading="eager"
                                alt=""
                                onError={(event) => {
                                  const image = event.currentTarget;
                                  if (image.src.includes("maxresdefault.jpg")) {
                                    image.src = image.src.replace("maxresdefault.jpg", "hqdefault.jpg");
                                  }
                                }}
                              />
                            ) : (
                              <span className="portal-post-detail-video-fallback" aria-hidden="true">Video</span>
                            )}
                            <span className="portal-post-detail-video-play" aria-hidden="true">▶</span>
                          </button>
                        )
                      ) : isDirectVideoUrl(post.link) ? (
                        <video controls playsInline preload="metadata" poster={post.image || undefined}>
                          <source src={post.link} />
                        </video>
                      ) : post.embedUrl ? (
                        <iframe
                          src={post.embedUrl}
                          title={post.title}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          referrerPolicy="strict-origin-when-cross-origin"
                          allowFullScreen
                        />
                      ) : (
                        <a className="portal-post-action" href={post.link} target="_blank" rel="noreferrer">
                          {getDetailLabel("watchVideo", language)}
                          <span aria-hidden="true">↗</span>
                        </a>
                      )}
                    </section>
                  ) : null}


                  {videoPublicationDate ? (
                    <div className="portal-post-video-published">
                      <CalendarIcon size={16} color="current" decorative />
                      <span>{getDetailLabel("videoPublished", language)}:</span>
                      <time dateTime={videoPublicationDate}>{formatPublicPostDate(videoPublicationDate, language, language === "en" ? "short" : "long")}</time>
                    </div>
                  ) : null}

                  {post.description ? (
                    <p className="portal-post-summary">{post.description}</p>
                  ) : null}

                  {post.organization || post.tags.length > 0 ? (
                    <div ref={postTaxonomyRef} className={`portal-post-context portal-post-taxonomy${previewItem ? "" : " portal-post-taxonomy-limited"}`}>
                      {post.organization ? (
                        <Link
                          className="portal-organization-tag"
                          href={`/jobs/related/organization/${createPostSlug(post.organizationType)}`}
                          aria-label={`View jobs from ${post.organization}`}
                        >
                          {post.organization}
                        </Link>
                      ) : null}
                      {post.tags.map((tag) => (
                        <Link
                          className="portal-custom-tag"
                          href={`/tags/${createPostSlug(tag)}`}
                          key={tag}
                        >
                          {`#${tag.trim().replace(/^#+\s*/, "")}`}
                        </Link>
                      ))}
                    </div>
                  ) : null}

                  {category === "tools" && "tool" in post && post.tool ? (
                    <div className="portal-tool-section" id={getShortcutTargetId("toolWorkspace")} data-job-shortcut-target>
                      <UtilityWorkspace key={slug} tool={post.tool} />
                    </div>
                  ) : null}

                  {category === "tools" && "toolInstructionSections" in post && post.toolInstructionSections ? (() => {
                    const { steps, guidelines, note } = post.toolInstructionSections;
                    return (
                      <>
                        {steps.length || guidelines.length || post.toolInstructions ? (
                          <section className="portal-post-wise-details portal-tool-instructions" id={getShortcutTargetId("instructions")} data-job-shortcut-target aria-labelledby="portal-tool-instructions-title">
                            <h2 id="portal-tool-instructions-title">{renderPostSectionHeading("instructions", language)}</h2>
                            <div className="portal-tool-instructions-content">
                              {steps.length > 0 && (
                                <div className="portal-tool-instruction-group">
                                  <h3>{getDetailLabel("toolHowToUse", language)}</h3>
                                  <ol className="portal-tool-instruction-steps" role="list">
                                    {steps.map((step, index) => (
                                      <li key={index}>
                                        <span className="portal-tool-instruction-number" aria-hidden="true">{index + 1}</span>
                                        <div>
                                          {step.title && <strong>{step.title}</strong>}
                                          {step.description && <p>{step.description}</p>}
                                        </div>
                                      </li>
                                    ))}
                                  </ol>
                                </div>
                              )}
                              {guidelines.length > 0 && (
                                <div className="portal-tool-instruction-group">
                                  <h3>{getDetailLabel("toolGuidelines", language)}</h3>
                                  <ul className="portal-tool-instruction-guidelines">
                                    {guidelines.map((guideline, index) => <li key={index}>{guideline}</li>)}
                                  </ul>
                                </div>
                              )}
                              {post.toolInstructions && <p className="portal-tool-instruction-legacy">{post.toolInstructions}</p>}
                            </div>
                          </section>
                        ) : null}
                        {note && (
                          <aside className="portal-tool-note" aria-labelledby="portal-tool-note-title">
                            <h3 id="portal-tool-note-title">
                              <InfoCircleIcon size={32} color="current" decorative />
                              {getDetailLabel("toolPleaseNote", language)}
                            </h3>
                            <p>{note}</p>
                          </aside>
                        )}
                      </>
                    );
                  })() : null}

                  {!["tools", "videos"].includes(category) ? shortcutNavigation : null}

                  {category === "guides" && "guide" in post && post.guide && Boolean(post.guide.reading_time_minutes || post.guide.source_name || post.guide.source_url) && (
                    <div className="portal-guide-meta">
                      {Boolean(post.guide.reading_time_minutes) && <span><ClockIcon size={16} color="current" decorative /> {post.guide.reading_time_minutes} {examLabel("min read", "मिनिटे वाचन", "मिनट पढ़ने का समय")}</span>}
                      {(post.guide.source_name || (post.guide.source_url && /^https?:\/\//i.test(post.guide.source_url))) && <span><LinkIcon size={16} color="current" decorative /> <span>{examLabel("Source", "स्रोत", "स्रोत")}:</span> {post.guide.source_url && /^https?:\/\//i.test(post.guide.source_url)
                        ? <a href={withOutboundUtm(post.guide.source_url, "guide_source")} target="_blank" rel="noopener noreferrer">{post.guide.source_name || examLabel("Visit website", "वेबसाइट पहा", "वेबसाइट देखें")}</a>
                        : post.guide.source_name}</span>}
                    </div>
                  )}
                  {category !== "videos" && <FeaturedArticleImage source={post.image} title={post.title} />}
                  {post.body?.trim() ? (
                    <div className={`portal-post-summary${category === "guides" ? " portal-guide-intro" : ""}`} id={getShortcutTargetId("content")} data-job-shortcut-target>{category === "guides" ? renderGuideText(post.body) : post.body}</div>
                  ) : null}
                  {guideSections.length > 0 && <details className="portal-guide-section-nav" open>
                    <summary><GuideIcon size={18} color="current" decorative /><strong>{examLabel("Table of Contents", "अनुक्रमणिका", "विषय सूची")}</strong><small>{guideSections.length} {examLabel("sections", "विभाग", "अनुभाग")}</small><ChevronRightIcon size={16} color="current" decorative /></summary>
                    <nav aria-label={examLabel("Guide sections", "मार्गदर्शिका विभाग", "गाइड अनुभाग")}>
                      <ol>{guideSections.map((section,index) => <li key={section.id}><a href={`#guide-section-${section.id}`} onClick={event => {
                        const target = document.getElementById(`guide-section-${section.id}`);
                        if (!target) return;
                        event.preventDefault();
                        window.history.replaceState(window.history.state, "", `#guide-section-${section.id}`);
                        target.scrollIntoView({behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start"});
                      }}><span>{index + 1}.</span>{guideHeading(section, language)}<ChevronRightIcon size={14} color="current" decorative /></a></li>)}</ol>
                    </nav>
                  </details>}

                  {guideSections.map(section => <GuideContentSection key={section.id} section={section} language={language} />)}
                  {examRelations.some(item => item.href.startsWith("/jobs/")) && (
                    <section className="portal-post-wise-details portal-job-examinations">
                      <h2><LinkIcon size={16} color="current" decorative /> {examLabel("Related Recruitment", "संबंधित भरती", "संबंधित भर्ती")}</h2>
                      {examRelations.filter(item => item.href.startsWith("/jobs/")).map(item => <div className="portal-post-wise-table-wrap" key={item.href}><Link className="portal-job-exam-header" href={item.href}>{renderRelatedPostTitle("jobs", item.title, language)}{renderRelatedPostAction(language)}</Link></div>)}
                    </section>
                  )}
                  {category === "admit-cards" || category === "results" ? relatedExaminationsSection : null}
                  {(admitCard || result) && (() => {
                    const resultTypeLabels: Record<string, [string, string, string]> = {
                      written: ["Written Examination", "लेखी परीक्षा", "लिखित परीक्षा"],
                      final: ["Final Result", "अंतिम निकाल", "अंतिम परिणाम"],
                      merit_list: ["Merit List", "गुणवत्ता यादी", "मेरिट सूची"],
                      cut_off: ["Cut-off", "कट ऑफ", "कट ऑफ"],
                      answer_key: ["Answer Key", "उत्तरतालिका", "उत्तर कुंजी"],
                      scorecard: ["Scorecard", "गुणपत्रक", "स्कोरकार्ड"],
                      other: ["Other", "इतर", "अन्य"],
                    };
                    const resultType = result?.result_type ? resultTypeLabels[result.result_type] : undefined;
                    const rows = [
                      [examLabel("Examination Name", "परीक्षेचे नाव", "परीक्षा का नाम"), getLocalizedText(language, admitCard?.exam_name, admitCard?.exam_name_mr, admitCard?.exam_name_hi) || getLocalizedText(language, result?.examination_name, result?.examination_name_mr, result?.examination_name_hi), FileTextIcon],
                      [examLabel("Issuing Authority", "जारी करणारी संस्था", "जारीकर्ता संस्था"), getLocalizedText(language, admitCard?.issuing_authority, admitCard?.issuing_authority_mr, admitCard?.issuing_authority_hi) || getLocalizedText(language, result?.issuing_authority, result?.issuing_authority_mr, result?.issuing_authority_hi), UsersIcon],
                      [examLabel("Academic Year / Session", "शैक्षणिक वर्ष / सत्र", "शैक्षणिक वर्ष / सत्र"), admitCard?.academic_year || result?.academic_year, CalendarIcon],
                      [examLabel("Examination Stage", "परीक्षेचा टप्पा", "परीक्षा का चरण"), examStageLabels[admitCard?.exam_stage || result?.exam_stage || ""]?.[language], TableIcon],
                      [examLabel("Result Type", "निकालाचा प्रकार", "परिणाम का प्रकार"), resultType ? examLabel(...resultType) : "", ClipboardIcon],
                      [examLabel("Location", "ठिकाण", "स्थान"), post.location, MapPinIcon],
                    ] as const;
                    const populated = rows.filter(([, value]) => Boolean(value?.trim()));
                    return <section className="portal-post-wise-details" id={getShortcutTargetId("examinationDetails")} data-job-shortcut-target>
                      <h2>{renderPostSectionHeading(category === "admit-cards" ? "admitCardDetails" : "resultDetails", language)}</h2>
                      {populated.length > 0 && <div className="portal-job-info-grid" ref={jobInfoGridRef}><div className="portal-job-info-group portal-job-info-primary-grid">
                        {populated.map(([label, value, Icon]) => <div className="portal-job-info-item" key={label}><span className="portal-job-info-label"><Icon size={12} color="current" decorative /> {label}</span><strong className="portal-job-info-value">{value}</strong></div>)}
                      </div></div>}
                    </section>;
                  })()}
                  {examination && (() => {
                    const rows = [
                      [examLabel("Examination Name", "परीक्षेचे नाव", "परीक्षा का नाम"), getLocalizedText(language, examination.exam_name, examination.exam_name_mr, examination.exam_name_hi), FileTextIcon],
                      [examLabel("Conducting Authority", "आयोजक संस्था", "आयोजक संस्था"), getLocalizedText(language, examination.conducting_authority, examination.conducting_authority_mr, examination.conducting_authority_hi), UsersIcon],
                      [examLabel("Academic Year / Session", "शैक्षणिक वर्ष / सत्र", "शैक्षणिक वर्ष / सत्र"), examination.academic_year, CalendarIcon],
                      [examLabel("Examination Type", "परीक्षेचा प्रकार", "परीक्षा का प्रकार"), examTypeLabels[examination.exam_type || ""]?.[language], ClipboardIcon],
                      [examLabel("Examination Stage", "परीक्षेचा टप्पा", "परीक्षा का चरण"), examStageLabels[examination.exam_stage || ""]?.[language], TableIcon],
                      [examLabel("Examination Mode", "परीक्षेची पद्धत", "परीक्षा का माध्यम"), examModeLabels[examination.exam_mode || ""]?.[language], MonitorIcon],
                      [examLabel("Application Mode", "अर्ज पद्धत", "आवेदन का माध्यम"), examApplicationModeLabels[examination.application_mode || ""]?.[language], MonitorIcon],
                      [examLabel("Status", "स्थिती", "स्थिति"), examStatusLabels[examination.exam_status || ""]?.[language], InfoCircleIcon],
                      [examLabel("Examination Languages", "परीक्षेच्या भाषा", "परीक्षा की भाषाएँ"), getLocalizedText(language, examination.exam_languages, examination.exam_languages_mr, examination.exam_languages_hi), GuideIcon],
                      [examLabel("Location", "ठिकाण", "स्थान"), post.location, MapPinIcon],
                    ] as const;
                    const populated = rows.filter(([, value]) => Boolean(value?.trim()));
                    return <section className="portal-post-wise-details" id={getShortcutTargetId("examinationDetails")} data-job-shortcut-target>
                      <h2>{renderPostSectionHeading("examinationDetails", language)}</h2>
                      {populated.length > 0 && <div className="portal-job-info-grid" ref={jobInfoGridRef}><div className="portal-job-info-group portal-job-info-primary-grid">
                        {populated.map(([label, value, Icon]) => <div className="portal-job-info-item" key={label}><span className="portal-job-info-label"><Icon size={12} color="current" decorative /> {label}</span><strong className="portal-job-info-value">{value}</strong></div>)}
                      </div></div>}
                    </section>;
                  })()}
                  {(examEligibility || examGroups.some(group => getLocalizedText(language, group.qualification_en, group.qualification_mr, group.qualification_hi))) && (
                    <section className="portal-post-wise-details" id={getShortcutTargetId("qualification")} data-job-shortcut-target>
                      <h2>{renderPostSectionHeading("qualification", language)}</h2>
                      {examEligibility && <div className="portal-education-post-card"><p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: 0 }}>{examEligibility}</p></div>}
                      {examGroups.map((group, index) => {
                        const qualification = getLocalizedText(language, group.qualification_en, group.qualification_mr, group.qualification_hi);
                        return qualification && <div className="portal-education-post-card" key={index}><h3>{getLocalizedText(language, group.name_en, group.name_mr, group.name_hi)}</h3><p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: 0 }}>{qualification}</p></div>;
                      })}
                    </section>
                  )}
                  {(examFees.length > 0 || examFeeNote) && <section className="portal-post-wise-details">
                    <h2><WalletIcon size={16} color="current" decorative /> {examLabel("Application Fees", "अर्ज शुल्क", "आवेदन शुल्क")}</h2>
                    {examFees.length > 0 && <div className="portal-post-wise-table-wrap"><table className="portal-post-wise-table">
                      <thead><tr><th>{examLabel("Category", "प्रवर्ग", "श्रेणी")}</th><th>{examLabel("Application Fee", "अर्ज शुल्क", "आवेदन शुल्क")}</th></tr></thead>
                      <tbody>{examFees.map((fee, index) => <tr key={index}><th scope="row">{getLocalizedText(language, fee.name_en, fee.name_mr, fee.name_hi)}{getLocalizedText(language, fee.description_en, fee.description_mr, fee.description_hi) && <p className="portal-important-date-description">{getLocalizedText(language, fee.description_en, fee.description_mr, fee.description_hi)}</p>}</th><td>{fee.amount == null ? examLabel("To Be Announced", "नंतर जाहीर होईल", "बाद में घोषित होगा") : formatApplicationFee(Number(fee.amount))}</td></tr>)}</tbody>
                    </table></div>}
                    {examFeeNote && <div className="portal-education-post-card"><p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: 0 }}>{examFeeNote}</p></div>}
                  </section>}
                  {!isExamWorkflow && "guideRelations" in post && post.guideRelations?.length ? (
                    <section className="portal-post-summary">
                      <h2>{{en: "Related content", mr: "संबंधित माहिती", hi: "संबंधित जानकारी"}[language]}</h2>
                      <ul>{post.guideRelations.map(({href,title}, index) => <li key={href + index}><Link className="portal-related-post-title" href={href}>{title}</Link></li>)}</ul>
                    </section>
                  ) : null}
                  {post.jobDetails ? (
                    <section className="portal-job-details">
                      {(category !== "jobs" || primarySummaryRows.length > 0) && (
                      <div className="portal-job-info-grid" ref={jobInfoGridRef}>
                        {primarySummaryRows.length > 0 ? (
                          <div
                            className="portal-job-info-group portal-job-info-primary-grid"
                          >
                            {primarySummaryRows.map(([name, value]) => {
                              const shouldCapitalize =
                                name === getDetailLabel("applicationMode", language) ||
                                name === getDetailLabel("jobLocation", language);
                              const formattedValue = shouldCapitalize
                                ? String(value).charAt(0).toUpperCase() +
                                  String(value).slice(1)
                                : value;

                              return (
                                <div className="portal-job-info-item" key={name}>
                                  <span className="portal-job-info-label">{renderJobInfoLabel(name, language)}</span>
                                  <strong className="portal-job-info-value">
                                    {formattedValue}
                                  </strong>
                                </div>
                              );
                            })}
                          </div>
                        ) : null}
                        {category !== "jobs" ? jobAgeFeeGroups : null}
                      </div>
                      )}

                      {/* {[
                        [
                          getDetailLabel("examinationName", language),
                          post.jobDetails.examination_name,
                        ],
                        [
                          getDetailLabel("postDetails", language),
                          post.jobDetails.post_details,
                        ],
                        [
                          getDetailLabel("qualification", language),
                          post.jobDetails.educational_qualification,
                        ],
                        [
                          getDetailLabel("interviewVenue", language),
                          post.jobDetails.interview_venue,
                        ],
                      ]
                        .filter(([, value]) => Boolean(value))
                        .map(([name, value]) => (
                          <div
                            className="portal-job-detail-row"
                            key={name as string}
                          >
                            <strong>{name}</strong>
                            <span>{value}</span>
                          </div>
                        ))} */}

                      {category === "jobs" && (ageInfoRows.length > 0 || fee.common || applicationFeeNote) ? (
                        <div className="portal-job-info-grid" ref={jobAgeFeeGridRef}>{jobAgeFeeGroups}</div>
                      ) : null}

                      {jobDetails?.posts?.length ? (
                        <div className="portal-post-wise-details" id={category === "jobs" ? getShortcutTargetId("postDetails") : undefined} data-job-shortcut-target={category === "jobs" || undefined}>
                          <h2>{renderPostSectionHeading("postDetails", language)}</h2>
                          {(() => {
                            const hasValue = (value: unknown) => value != null && String(value).trim() !== "" && !["—", "-"].includes(String(value).trim());
                            const details = requirementsByPost(jobPosts.length, requirementFields);
                            const rows = jobPosts.map((entry, index) => {
                              const postName = getLocalizedText(language, entry.post_name_en, entry.post_name_mr, entry.post_name_hi);
                              const department = getLocalizedText(language, entry.department_en, entry.department_mr, entry.department_hi);
                              return {
                                entry,
                                identity: hasValue(postName) ? JSON.stringify([entry.post_name_en, entry.post_name_mr, entry.post_name_hi]) : "",
                                sourceNumber: entry.post_number?.trim() || String(index + 1),
                                vacancies: hasValue(entry.vacancies) ? entry.vacancies : null,
                                postName: postName || "—",
                                department: hasValue(department) ? department : "",
                                educationItems: jobDetails.education_mode === "per_post" ? getJobPostEducationItems(entry, language) : [],
                                details: details[index],
                              };
                            });
                            const groups = vacancyGroups(rows);
                            const groupNumbers = groups.flatMap(group => Array<string>(group.size).fill(group.number));
                            const showDepartment = rows.some(row => row.department);
                            const showVacancies = rows.some(row => row.vacancies != null);
                            const totalVacancies = rows.every(row => hasValue(row.entry.vacancies))
                              ? rows.reduce((total, row) => total + Number(row.entry.vacancies), 0)
                              : hasValue(jobDetails.total_posts) ? Number(jobDetails.total_posts) : null;
                            const commonEducationItems = getCommonJobEducationItems(jobDetails, getJobPostEducationItems(jobPosts[0], language));

                            const hasCommonEducation = jobDetails.education_mode === "common" && commonEducationItems.length > 0;
                            const hasEducationContent = hasCommonEducation ||
                              (jobDetails.education_mode === "per_post" && rows.some(row => row.educationItems.length > 0));
                            const hasDetails = details.some(items => items.length > 0);
                            const layout = qualificationLayout(rows, groups);
                            const activeEducation = educationHighlight?.category === category && educationHighlight.slug === slug
                              ? educationHighlight.targetId : null;
                            const commonTarget = getShortcutTargetId("qualification");
                            const jump = (start: number, text: string, size = 1) => {
                              const targetId = (size > 1 ? layout.groupTargets.get(start) : layout.targets.get(start))
                                ?? (hasCommonEducation ? commonTarget : undefined);
                              if (!targetId) return text;
                              const scrollToEducation = () => {
                                const target = document.getElementById(targetId);
                                if (!target) return;
                                scrollToShortcutTarget(target);
                                setEducationHighlight({ category, slug, targetId });
                              };
                              return <button type="button" className="portal-post-wise-education-jump" onClick={scrollToEducation}>{text}</button>;
                            };
                            const vacancyBadge = (count: number | null) => count != null && (
                              <span className="portal-education-post-vacancies">
                                {Number(count).toLocaleString(language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN")} {getDetailLabel(Number(count) === 1 ? "vacancy" : "vacancies", language)}
                              </span>
                            );
                            const renderDetails = (items: typeof details[number], entry: JobPost) => items.length > 0 && (
                              <dl className="job-card-requirements">
                                {items.map(({ key, value }) => (
                                  <div key={key}>
                                    <dt>{getDetailLabel(key === "ageNote" && entry.age_criteria_type === "text_only" ? "ageLimit" : key, language)}</dt>
                                    <dd>{value}</dd>
                                  </div>
                                ))}
                              </dl>
                            );
                            const postLabel = (index: number) =>
                               `${getDetailLabel("postNumber", language)} ${groupNumbers[index]}`;

                            return (
                              <>
                                <div className="portal-post-wise-table-wrap">
                                  <table className={`portal-post-wise-table portal-job-vacancy-table ${showDepartment ? "has-department" : "without-department"}`}>
                                    <thead>
                                      <tr>
                                        <th className="portal-post-wise-number">{getDetailLabel("postNumber", language)}</th>
                                        <th className="portal-post-wise-name">{getDetailLabel("postName", language)}</th>
                                        {showDepartment && <th className="portal-post-wise-department">{getDetailLabel("department", language)}</th>}
                                        {showVacancies && (
                                          <th className="portal-post-wise-vacancies">
                                            <span className="portal-post-wise-vacancies-full">{getDetailLabel("vacancies", language)}</span>
                                            <span className="portal-post-wise-vacancies-short">{getDetailLabel("vacanciesShort", language)}</span>
                                          </th>
                                        )}
                                      </tr>
                                    </thead>
                                    {groups.map(({ start, size, number, subtotal }) => (
                                      <tbody key={start}>
                                        {rows.slice(start, start + size).map((row, offset) => (
                                          <tr key={start + offset}>
                                            {offset === 0 && (
                                              <>
                                                <td rowSpan={size} className="portal-post-wise-number">{jump(start, number, size)}</td>
                                                <th rowSpan={size} scope={size > 1 ? "rowgroup" : "row"} className="portal-post-wise-name">
                                                  {jump(start, row.postName, size)}
                                                </th>
                                              </>
                                            )}
                                            {showDepartment && <td className="portal-post-wise-department">{row.department ? jump(start + offset, row.department) : "—"}</td>}
                                            {showVacancies && <td className="portal-post-wise-vacancies">{row.vacancies == null ? "—" : Number(row.vacancies).toLocaleString("en-IN")}</td>}
                                          </tr>
                                        ))}
                                        {subtotal != null && groups.length > 1 && (
                                          <tr className="job-group-subtotal">
                                            <th colSpan={3} scope="row">{getDetailLabel("subtotal", language)}</th>
                                            <td>{subtotal.toLocaleString("en-IN")}</td>
                                          </tr>
                                        )}
                                      </tbody>
                                    ))}
                                    {totalVacancies !== null && showVacancies && (
                                      <tfoot>
                                        <tr>
                                          <th scope="row" colSpan={showDepartment ? 3 : 2}>{getDetailLabel("total", language)}</th>
                                          <th className="portal-post-wise-vacancies">{totalVacancies.toLocaleString("en-IN")}</th>
                                        </tr>
                                      </tfoot>
                                    )}
                                  </table>
                                </div>
                              {hasEducationContent || hasDetails ? (
                                <div id={getShortcutTargetId("qualification")} className="portal-job-detail-group portal-education-details" data-job-shortcut-target={category === "jobs" || undefined}>
                                  <h3>
                                    {renderPostSectionHeading(hasEducationContent ? "qualification" : "postDetails", language)}
                                    {hasEducationContent && hasDetails && getDetailLabel("postDetailsSuffix", language)}
                                  </h3>
                                  {hasCommonEducation && (
                                    <div className="portal-job-detail-row" data-education-active={activeEducation === commonTarget || undefined}>
                                      <ul>
                                        {commonEducationItems.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}
                                      </ul>
                                    </div>
                                  )}
                                  {layout.cards.map(card => {
                                    const row = rows[card.index];
                                    return (
                                      <div id={card.id} className="portal-education-post-card" key={card.id}
                                        data-education-active={activeEducation === card.id || undefined}>
                                        <div className="portal-education-post-heading">
                                          <strong className={activeEducation === card.id ? "portal-education-post-highlight" : undefined}>
                                            {`${postLabel(card.index)}. `}
                                            <span className="portal-education-post-name">{row.postName}</span>
                                          </strong>{" "}
                                          {vacancyBadge(row.vacancies)}
                                          {row.department && (
                                            <div className="portal-education-post-department">{row.department}</div>
                                          )}
                                        </div>
                                        {card.items.length > 0 && (
                                          <div className={card.details.length ? "job-card-qualification" : undefined}>
                                            {card.details.length > 0 && <strong>{getDetailLabel("qualification", language)}</strong>}
                                            <ul>
                                              {card.items.map((item, index) => <li key={index}>{item}</li>)}
                                            </ul>
                                          </div>
                                        )}
                                        {renderDetails(card.details, row.entry)}
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : null}
                              </>
                            );
                          })()}
                        </div>
                      ) : jobDetails?.education_mode === "common" && jobDetails?.educational_qualification ? (
                        <div className="portal-job-detail-group portal-education-details" id={category === "jobs" ? getShortcutTargetId("qualification") : undefined} data-job-shortcut-target={category === "jobs" || undefined}>
                          <h2>{renderPostSectionHeading("qualification", language)}</h2>
                          <div className="portal-job-detail-row">
                            <span>{jobDetails.educational_qualification}</span>
                          </div>
                        </div>
                      ) : null}

                    </section>
                  ) : null}

                  {category === "schemes" && <>
                    {schemeRows.length > 0 && <section className="portal-post-wise-details" id={getShortcutTargetId("schemeDetails")} data-job-shortcut-target>
                      <h2>{renderPostSectionHeading("schemeDetails", language)}</h2>
                      <div className="portal-job-info-grid" ref={jobInfoGridRef}><div className="portal-job-info-group portal-job-info-primary-grid">
                        {schemeRows.map(([label, value, Icon]) => <div className="portal-job-info-item" key={label}><span className="portal-job-info-label"><Icon size={12} color="current" decorative /> {label}</span><strong className="portal-job-info-value">{value}</strong></div>)}
                      </div></div>
                    </section>}
                    {(schemeBenefitRows.length > 0 || schemeText("benefits")) && <section className="portal-post-wise-details" id={getShortcutTargetId("schemeBenefits")} data-job-shortcut-target>
                      <h2>{renderPostSectionHeading("schemeBenefits", language)}</h2>
                      {schemeBenefitRows.length > 0 && (
                        <div className="portal-scheme-benefits-grid">
                          {schemeBenefitRows.map(({ label, value, monetary }, index) => (
                            <div className={`portal-job-info-item${monetary ? " is-monetary" : ""}`} key={index}>
                              <span className="portal-job-info-label">{label}</span>
                              <strong className="portal-job-info-value">{value}</strong>
                            </div>
                          ))}
                        </div>
                      )}
                      {schemeText("benefits") && <p className="portal-exam-syllabus-text portal-scheme-paragraph">{schemeText("benefits")}</p>}
                    </section>}
                    {(schemeEligibilityRows.length > 0 || schemeText("eligibility")) && <section className="portal-post-wise-details" id={getShortcutTargetId("schemeEligibility")} data-job-shortcut-target>
                      <h2>{renderPostSectionHeading("schemeEligibility", language)}</h2>
                      {schemeEligibilityRows.length > 0 && <div className="portal-post-wise-table-wrap"><table className="portal-post-wise-table portal-exam-pattern-summary"><tbody>{schemeEligibilityRows.map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td>{value}</td></tr>)}</tbody></table></div>}
                      {schemeText("eligibility") && <div className="portal-education-post-card">{renderSchemeConditions(schemeText("eligibility"))}</div>}
                    </section>}
                    {schemeText("exclusions") && <section className="portal-post-wise-details"><h2><InfoCircleIcon size={16} color="current" decorative /> {examLabel("Who Is Not Eligible?", "कोण पात्र नाही?", "कौन पात्र नहीं है?")}</h2><div className="portal-education-post-card">{renderSchemeConditions(schemeText("exclusions"), true)}</div></section>}
                    {schemeText("application_fees") && <section className="portal-post-wise-details"><h2><WalletIcon size={16} color="current" decorative /> {examLabel("Application Fees", "अर्ज शुल्क", "आवेदन शुल्क")}</h2><div className="portal-education-post-card"><p className="portal-exam-syllabus-text">{schemeText("application_fees")}</p></div></section>}
                    {requirementsSection}
                  </>}
                  {!isExamWorkflow ? importantDatesSection : null}

                  {category !== "exams" && category !== "results" ? relatedAdmitCardsSection : null}

                  {examination && examHasPattern && <section className="portal-post-wise-details" id={getShortcutTargetId("examPattern")} data-job-shortcut-target>
                    <h2>{renderPostSectionHeading("examPattern", language)}</h2>
                    {examGroups.filter(group => group.subjects?.length || group.duration_minutes != null).map((group, index) => {
                      const subjects = group.subjects || [];
                      const name = getLocalizedText(language, group.name_en, group.name_mr, group.name_hi);
                      const sum = (key: "questions" | "marks") => subjects.every(subject => subject[key] != null) ? subjects.reduce((total, subject) => total + Number(subject[key]), 0) : "—";
                      return <div className="portal-post-wise-table-wrap" key={index}><table className="portal-post-wise-table" aria-label={name}>
                        <thead><tr><th colSpan={3}>{name}{group.duration_minutes != null ? `${name ? " — " : ""}${group.duration_minutes} ${examLabel("Minutes", "मिनिटे", "मिनट")}` : ""}</th></tr>
                        {subjects.length > 0 && <tr><th>{examLabel("Subject", "विषय", "विषय")}</th><th>{examLabel("Questions", "प्रश्न", "प्रश्न")}</th><th>{examLabel("Marks", "गुण", "अंक")}</th></tr>}</thead>
                        {subjects.length > 0 && <><tbody>{subjects.map((subject, i) => <tr key={i}><th scope="row">{getLocalizedText(language, subject.name_en, subject.name_mr, subject.name_hi)}</th><td>{subject.questions ?? "—"}</td><td>{subject.marks == null ? "—" : Number(subject.marks)}</td></tr>)}</tbody><tfoot><tr><th scope="row">{examLabel("Total", "एकूण", "कुल")}</th><td>{sum("questions")}</td><td>{sum("marks")}</td></tr></tfoot></>}
                      </table></div>;
                    })}
                    {(() => {
                      const rows = [
                        [examLabel("Duration (Minutes)", "कालावधी (मिनिटे)", "अवधि (मिनट)"), examination.exam_duration_minutes],
                        [examLabel("Total Marks", "एकूण गुण", "कुल अंक"), examination.total_marks],
                        [examLabel("Passing Marks", "उत्तीर्ण गुण", "उत्तीर्ण अंक"), getLocalizedText(language, examination.passing_marks, examination.passing_marks_mr, examination.passing_marks_hi)],
                        [examLabel("Negative Marking", "नकारात्मक गुणांकन", "नकारात्मक अंकन"), getLocalizedText(language, examination.negative_marking, examination.negative_marking_mr, examination.negative_marking_hi)],
                        [examLabel("Question Type", "प्रश्न प्रकार", "प्रश्न का प्रकार"), examQuestionTypeLabels[examination.question_type || ""]?.[language]],
                      ].filter(([, value]) => value != null && String(value).trim());
                      return rows.length > 0 && <div className="portal-post-wise-table-wrap"><table className="portal-post-wise-table portal-exam-pattern-summary"><tbody>{rows.map(([label, value]) => <tr key={String(label)}><th scope="row">{label}</th><td>{value}</td></tr>)}</tbody></table></div>;
                    })()}
                    {examPattern && <div className="portal-education-post-card"><p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: 0 }}>{examPattern}</p></div>}
                  </section>}
                  {examSyllabus && <section className="portal-post-wise-details" id={getShortcutTargetId("examSyllabus")} data-job-shortcut-target><h2>{renderPostSectionHeading("examSyllabus", language)}</h2><div className="portal-education-post-card"><p className="portal-exam-syllabus-text">{renderExamSyllabusText(examSyllabus)}</p></div></section>}
                  {examCentres && <section className="portal-post-wise-details"><h2><MapPinIcon size={16} color="current" decorative /> {examLabel("Examination Centres", "परीक्षा केंद्रे", "परीक्षा केंद्र")}</h2><div className="portal-education-post-card"><p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: 0 }}>{examCentres}</p></div></section>}
                  {category !== "exams" && category !== "admit-cards" ? relatedResultsSection : null}
                  {category !== "admit-cards" && category !== "results" ? relatedExaminationsSection : null}
                  {!isExamWorkflow ? relatedGuidesSection : null}
                  {isExamWorkflow ? importantDatesSection : null}
                  {post.importantLinks.length ? (
                    <section className="portal-important-links" id={getShortcutTargetId("importantLinks")} data-job-shortcut-target>
                      <div className="portal-important-dates-heading">
                        <h2>{renderPostSectionHeading("importantLinks", language)}</h2>
                      </div>
                      <div className="portal-important-links-list">
                        {post.importantLinks.map((group) => {
                          const label = getLocalizedText(language, group.label_en, group.label_mr, group.label_hi);
                          const hasSingleAction = group.actions.length === 1;
                          const singleAction = hasSingleAction ? group.actions[0] : null;

                          return (
                            <div className="portal-important-link-item" key={group.group_key}>
                              {singleAction ? (
                                <a
                                  className="portal-important-link-label"
                                  href={withOutboundUtm(singleAction.url, "post_important_links")}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  {label}
                                </a>
                              ) : (
                                <strong>
                                  {label}
                                  <span className="portal-important-link-label-arrow" aria-hidden="true">
                                    <ArrowRightIcon size={14} />
                                  </span>
                                </strong>
                              )}
                              <div className="portal-important-link-actions">
                                {group.actions.map((action, actionIndex) => (
                                  <a className="portal-important-link-action" href={withOutboundUtm(action.url, "post_important_links")} key={actionIndex} target="_blank" rel="noopener noreferrer">
                                    {getLocalizedText(language, action.action_text_en || "Click Here", action.action_text_mr, action.action_text_hi) || "Click Here"}
                                    <span className="portal-important-link-arrow" aria-hidden="true">
                                      <ArrowRightIcon size={14} />
                                    </span>
                                  </a>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ) : null}


                  {category === "exams" ? relatedAdmitCardsSection : null}
                  {category === "exams" || category === "admit-cards" ? relatedResultsSection : null}

                  {linkedExams.length > 0 ? (
                    <section className="portal-post-wise-details portal-job-examinations" id={getShortcutTargetId("examinationDetails")} data-job-shortcut-target>
                      <h2>{renderPostSectionHeading("examinationDetails", language)}</h2>
                      {linkedExams.map(exam => {
                        const title = getLocalizedText(language, exam.title_en, exam.title_mr, exam.title_hi) || exam.slug;
                        const examHref = `/exams/${encodeURIComponent(exam.slug)}`;
                        const dates = getLinkedExamDates(exam);
                        return (
                          <div className="portal-job-exam-group" key={exam.id}>
                            <div className="portal-post-wise-table-wrap">
                              <Link className="portal-job-exam-header" href={examHref}>
                                {renderRelatedPostTitle("exams", title, language)}
                                {renderRelatedPostAction(language)}
                              </Link>
                              {renderLinkedWorkflowTable(title, dates, exam.examination_summary?.important_links || [], language)}
                            </div>
                            {(exam.examination_summary?.updates || []).filter(update => isPortalCategoryEnabled(update.category_slug)).map(update => {
                              const href = `/${update.category_slug}/${encodeURIComponent(update.slug)}`;
                              return <div className="portal-post-wise-table-wrap" key={update.id}>
                                <Link className="portal-job-exam-header" href={href}>{renderRelatedPostTitle(update.category_slug, getLocalizedText(language, update.title_en, update.title_mr, update.title_hi) || update.slug, language)}{renderRelatedPostAction(language)}</Link>
                                {renderWorkflowUpdateRows(update, language)}
                              </div>;
                            })}
                          </div>
                        );
                      })}
                    </section>
                  ) : null}

                  {examHowToApply && <section className="portal-post-wise-details"><h2><GuideIcon size={16} color="current" decorative /> {examLabel("How to Apply", "अर्ज कसा करावा", "आवेदन कैसे करें")}</h2><div className="portal-education-post-card">{renderNumberedExamInstructions(examHowToApply)}</div></section>}
                  {workflowCredentials && <section className="portal-post-wise-details portal-guide-content-section portal-guide-bullets" id={getShortcutTargetId("workflowCredentials")} data-job-shortcut-target><h2>{renderPostSectionHeading("workflowCredentials", language)}</h2><WorkflowGuidePoints value={workflowCredentials} /></section>}
                  {workflowDownload && <section className="portal-post-wise-details portal-guide-content-section portal-guide-steps" id={getShortcutTargetId("workflowDownload")} data-job-shortcut-target><h2>{category === "results" ? <><GuideIcon size={16} color="current" decorative /> {examLabel("How to Check Result", "निकाल कसा पहावा", "परिणाम कैसे देखें")}</> : renderPostSectionHeading("workflowDownload", language)}</h2><WorkflowGuidePoints value={workflowDownload} numbered /></section>}
                  {category === "schemes" && <>
                    {schemeText("application_process") && <section className="portal-post-wise-details" id={getShortcutTargetId("schemeApply")} data-job-shortcut-target><h2>{renderPostSectionHeading("schemeApply", language)}</h2><div className="portal-education-post-card portal-scheme-apply-steps">{renderNumberedExamInstructions(schemeText("application_process"), true)}</div></section>}
                    {([
                      ["selection_process", examLabel("Selection & Approval Process", "निवड व मंजुरी प्रक्रिया", "चयन व अनुमोदन प्रक्रिया"), ClipboardIcon],
                      ["disbursement", examLabel("Benefit Disbursement", "लाभ वितरण", "लाभ वितरण"), WalletIcon],
                      ["renewal_process", examLabel("Renewal Process", "नूतनीकरण प्रक्रिया", "नवीनीकरण प्रक्रिया"), GuideIcon],
                    ] as const).map(([key, label, Icon]) => schemeText(key) && <section key={key} className="portal-post-wise-details portal-scheme-process"><h2><Icon size={16} color="current" decorative /> {label}</h2><p className="portal-exam-syllabus-text portal-scheme-paragraph">{schemeText(key)}</p></section>)}
                    {schemeText("instructions") && <section className="portal-post-wise-details portal-scheme-notice"><h2><NotesIcon size={16} color="current" decorative /> {getDetailLabel("examInstructions", language)}</h2><div className="portal-education-post-card">{renderSchemeConditions(schemeText("instructions"), false, true)}</div></section>}
                    {(scheme?.helpline_number || scheme?.support_email || schemeText("office_details") || (scheme?.official_website && /^https?:\/\//i.test(scheme.official_website))) && <section className="portal-post-wise-details portal-scheme-support"><h2><InfoCircleIcon size={16} color="current" decorative /> {examLabel("Help & Support", "मदत व सहाय्य", "सहायता")}</h2><div className="portal-education-post-card">
                      {scheme?.helpline_number && <p className="portal-exam-syllabus-text"><strong>{examLabel("Helpline", "हेल्पलाइन", "हेल्पलाइन")}:</strong> {scheme.helpline_number}</p>}
                      {scheme?.support_email && <p className="portal-exam-syllabus-text"><strong>{examLabel("Email", "ईमेल", "ईमेल")}:</strong> <a href={`mailto:${scheme.support_email}`}>{scheme.support_email}</a></p>}
                      {schemeText("office_details") && <p className="portal-exam-syllabus-text">{schemeText("office_details")}</p>}
                      {scheme?.official_website && /^https?:\/\//i.test(scheme.official_website) && <p className="portal-exam-syllabus-text"><strong>{examLabel("Official Website", "अधिकृत संकेतस्थळ", "आधिकारिक वेबसाइट")}:</strong> <a href={withOutboundUtm(scheme.official_website, "scheme_website")} target="_blank" rel="noopener noreferrer">{scheme.official_website}</a></p>}
                    </div></section>}
                    {(["schemes", "guides"] as const).map(kind => {
                      const related = ("guideRelations" in post ? post.guideRelations || [] : []).filter(item => item.href.startsWith("/" + kind + "/"));
                      return related.length > 0 && <section key={kind} className="portal-post-wise-details portal-job-examinations"><h2><LinkIcon size={16} color="current" decorative /> {kind === "schemes" ? examLabel("Related Schemes", "संबंधित योजना", "संबंधित योजनाएँ") : examLabel("Related Guides", "संबंधित मार्गदर्शिका", "संबंधित मार्गदर्शिका")}</h2>{related.map(item => <div key={item.href} className="portal-post-wise-table-wrap"><Link className="portal-job-exam-header" href={item.href}>{renderRelatedPostTitle(kind, item.title, language)}{renderRelatedPostAction(language)}</Link></div>)}</section>;
                    })}
                  </>}
                  {!isExamWorkflow ? examInstructionsSection : null}
                  {category !== "jobs" && category !== "schemes" && !isExamWorkflow ? suggestedToolsSection : null}

                  {category !== "schemes" ? requirementsSection : null}

                  {isExamWorkflow ? examInstructionsSection : null}
                  {isExamWorkflow ? relatedGuidesSection : null}
                  {category === "jobs" || category === "schemes" || isExamWorkflow ? suggestedToolsSection : null}

                {!previewItem && category === "guides" && <GuideCompletion key={slug} path={`/guides/${slug}`}
                  label={examLabel("Mark guide as read","मार्गदर्शिका वाचली असे नोंदवा","मार्गदर्शिका पढ़ी हुई चिह्नित करें")}
                  completedLabel={examLabel("Marked as read","वाचली असे नोंदवले","पढ़ी हुई चिह्नित")} />}
                <div className="portal-post-card-footer">
                  <div className="portal-post-editorial-byline">
                    {editorialRows.map((row, index) => <div key={index} className="portal-post-editorial-line">
                      <span>{row.label}{row.name && <> <strong>{row.name}</strong></>}</span>
                      <span className="portal-post-editorial-date"><span aria-hidden="true">·</span> <time dateTime={row.date}>{formatEditorialDate(row.date, language)}</time></span>
                    </div>)}
                  </div>
                  {!previewItem && <PostEngagementActions key={post.postId} postId={post.postId} title={post.title} placement="report" />}
                </div>
                </article>
                {!previewItem && <AdSenseArticle key={`${category}/${slug}`} language={language} />}
                <>
                    {post.relatedVideos?.length ? (
                      <section className="portal-post-related-videos" id={getShortcutTargetId("relatedVideos")} data-job-shortcut-target>
                        <h2>{renderPostSectionHeading("relatedVideos", language, post.relatedVideos.length)}</h2>
                        <div className="portal-post-related-videos-list">
                          {post.relatedVideos.map((video) => {
                            const videoTitle = getLocalizedText(language, video.title_en, video.title_mr, video.title_hi) || video.title_en || "Watch video";
                            const videoSummary = getLocalizedText(language, video.summary_en, video.summary_mr, video.summary_hi);
                            const videoTags = Array.isArray(video.meta_keywords) ? video.meta_keywords.filter(Boolean) : [];
                            const videoLanguages = getVideoLanguageLabels(
                              Array.isArray(video.video_details?.available_languages)
                                ? video.video_details.available_languages.filter(Boolean)
                                : [],
                            );
                            const provider = getVideoProvider(video.video_details?.video_url, video.video_details?.embed_url);
                            const providerIcon = provider === "youtube" ? (
                              <svg viewBox="0 0 30 22" width="30" height="22" aria-hidden="true">
                                <rect x="1" y="2" width="28" height="18" rx="5" fill="#FF0033" />
                                <path d="M13 7.25 20 11l-7 3.75z" fill="#fff" />
                              </svg>
                            ) : <VideoIcon size={25} />;
                            const videoThumbnail = video.featured_image_url || video.video_details?.thumbnail_url || getYouTubeThumbnailUrl(video.video_details?.embed_url || video.video_details?.video_url);
                            return (
                              <Link className="portal-post-related-video" href={`/videos/${video.slug}`} key={video.id}>
                                <span className="portal-post-related-video-media">
                                  {videoThumbnail ? (
                                    <Image
                                      src={videoThumbnail}
                                      width={480}
                                      height={270}
                                      unoptimized
                                      alt=""
                                      loading="lazy"
                                      onError={(event) => {
                                        const image = event.currentTarget;
                                        if (image.src.includes("maxresdefault.jpg")) {
                                          image.src = image.src.replace("maxresdefault.jpg", "hqdefault.jpg");
                                        } else {
                                          image.style.display = "none";
                                        }
                                      }}
                                    />
                                  ) : (
                                    <span className="portal-post-related-video-placeholder" aria-hidden="true">{providerIcon}</span>
                                  )}
                                  <span className="portal-post-related-video-play" aria-hidden="true">{providerIcon}</span>
                                </span>
                                <span className="portal-post-related-video-content">
                                  <strong>{videoTitle}</strong>
                                  {videoSummary ? <span className="portal-post-related-video-description">{videoSummary}</span> : null}
                                  {videoTags.length ? (
                                    <span className="portal-post-related-video-tags">
                                      {videoTags.map((tag, index) => <span key={`${video.id}-${index}`}>{tag.startsWith("#") ? tag : `#${tag}`}</span>)}
                                    </span>
                                  ) : null}
                                  {videoLanguages.length ? (
                                    <span className="portal-post-related-video-languages" aria-label="Available languages">
                                      {videoLanguages.map((name) => (
                                        <span className="video-library-card-language" key={name}>{name}</span>
                                      ))}
                                    </span>
                                  ) : null}
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      </section>
                    ) : null}
                </>
                {!previewItem && post.comments_enabled !== false ? <PostCommentsSection postId={post.postId} language={language} /> : null}
                {(!previewItem || post.faqs.some(faq=>faq.is_active !== false)) && <div id={getShortcutTargetId("faqs")} data-job-shortcut-target><PostFAQSection key={String(post.postId)+String(!!previewItem)} postId={post.postId} faqs={previewItem?post.faqs.filter(faq=>faq.is_active !== false):post.faqs} language={language} readOnly={!!previewItem}/></div>}
                </>
              ) : (
                <>
                  <PortalContentNotFound
                    categoryLabel={label || category}
                    categoryHref={`/${category}`}
                  />
                  {!data.loading && !detailPending && recommendedPosts.length === 0 ? (
                    <NewsletterSubscribeButton className="not-found-subscribe-panel" language={language as "en" | "mr" | "hi"} />
                  ) : null}
                </>
              )}
            </div>

            {/* Right sidebar: useful links for a post, or category recommendations for a 404. */}
            {(previewItem ? Boolean(post) : data.loading || detailPending || post || recommendedPosts.length > 0) && (
              <aside className="right-column">
                {previewItem ? previewSidebar : (data.loading || detailPending) && !post ? <PortalSidebarSkeleton /> : post ? (
                <>
                <NewsletterSubscribeButton language={language as "en" | "mr" | "hi"} />
                {!previewItem && data.loading && sidebarCategorySections.length === 0 ? <PortalSidebarSkeleton /> : null}
                {post?.relatedVideos?.length ? (
                      <section className="portal-post-related-videos">
                        <h2>{previewItem && !suggestedPosts.some(row => row.path === "videos") ? (language === "mr" ? "सुचवलेले व्हिडिओ" : language === "hi" ? "सुझाए गए वीडियो" : "Suggested Videos") : renderPostSectionHeading("relatedVideos", language, post.relatedVideos.length)}</h2>
                        <div className="portal-post-related-videos-list">
                          {post.relatedVideos.map((video, videoIndex) => {
                            const videoTitle = getLocalizedText(language, video.title_en, video.title_mr, video.title_hi) || video.title_en || "Watch video";
                            const videoSummary = getLocalizedText(language, video.summary_en, video.summary_mr, video.summary_hi);
                            const videoTags = Array.isArray(video.meta_keywords) ? video.meta_keywords.filter(Boolean) : [];
                            const videoLanguages = getVideoLanguageLabels(
                              Array.isArray(video.video_details?.available_languages)
                                ? video.video_details.available_languages.filter(Boolean)
                                : [],
                            );
                            const provider = getVideoProvider(video.video_details?.video_url, video.video_details?.embed_url);
                            const providerIcon = provider === "youtube" ? (
                              <svg viewBox="0 0 30 22" width="30" height="22" aria-hidden="true">
                                <rect x="1" y="2" width="28" height="18" rx="5" fill="#FF0033" />
                                <path d="M13 7.25 20 11l-7 3.75z" fill="#fff" />
                              </svg>
                            ) : <VideoIcon size={25} />;
                            const videoThumbnail = video.featured_image_url || video.video_details?.thumbnail_url || getYouTubeThumbnailUrl(video.video_details?.embed_url || video.video_details?.video_url);
                            return (
                              <Link className="portal-post-related-video" href={`/videos/${video.slug}`} key={video.id}>
                                <span className="portal-post-related-video-media">
                                  {videoThumbnail ? (
                                    <Image
                                      src={videoThumbnail}
                                      width={480}
                                      height={270}
                                      unoptimized
                                      alt=""
                                      loading={videoIndex === 0 ? "eager" : "lazy"}
                                      onError={(event) => {
                                        const image = event.currentTarget;
                                        if (image.src.includes("maxresdefault.jpg")) {
                                          image.src = image.src.replace("maxresdefault.jpg", "hqdefault.jpg");
                                        } else {
                                          image.style.display = "none";
                                        }
                                      }}
                                    />
                                  ) : (
                                    <span className="portal-post-related-video-placeholder" aria-hidden="true">{providerIcon}</span>
                                  )}
                                  <span className="portal-post-related-video-play" aria-hidden="true">{providerIcon}</span>
                                </span>
                                <span className="portal-post-related-video-content">
                                  <strong>{videoTitle}</strong>
                                  {videoSummary ? <span className="portal-post-related-video-description">{videoSummary}</span> : null}
                                  {videoTags.length ? (
                                    <span className="portal-post-related-video-tags">
                                      {videoTags.map((tag, index) => <span key={`${video.id}-${index}`}>{tag.startsWith("#") ? tag : `#${tag}`}</span>)}
                                    </span>
                                  ) : null}
                                  {videoLanguages.length ? (
                                    <span className="portal-post-related-video-languages" aria-label="Available languages">
                                      {videoLanguages.map((name) => (
                                        <span className="video-library-card-language" key={name}>{name}</span>
                                      ))}
                                    </span>
                                  ) : null}
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      </section>
                    ) : null}
                {previewItem && suggestedPosts.some(row => row.path === "videos") && <section className="panelin post-sidebar-category post-sidebar-suggested">
                  <div className="post-sidebar-category-heading"><strong>{language === "mr" ? "सुचवलेले व्हिडिओ" : language === "hi" ? "सुझाए गए वीडियो" : "Suggested Videos"}</strong></div>
                  <div className="post-sidebar-category-list">{suggestedPosts.filter(row => row.path === "videos").map(({item}) => <Link className="post-sidebar-category-link" key={item.id} href={`/videos/${item.slug || createPostSlug(item.title)}`}><CategoryBadge category="videos" label=""/><span>{getLocalizedText(language, item.title_en, item.title_mr, item.title_hi) || item.title}</span></Link>)}</div>
                </section>}
                {suggestedPosts.some(row => !previewItem || row.path !== "videos") && <section className="panelin post-sidebar-category post-sidebar-suggested">
                  <div className="post-sidebar-category-heading">
                    <strong>{language === "mr" ? "सुचवलेल्या पोस्ट" : language === "hi" ? "सुझाई गई पोस्ट" : "Suggested Posts"}</strong>
                    <span className="post-sidebar-category-count">{suggestedPosts.filter(row => !previewItem || row.path !== "videos").length}</span>
                  </div>
                  <div className="post-sidebar-category-list">
                    {suggestedPosts.filter(row => !previewItem || row.path !== "videos").map(({item, path}) => <Link className="post-sidebar-category-link" key={item.id} href={`/${path}/${item.slug || createPostSlug(item.title)}`}>
                      <CategoryBadge category={path} label="" toolKey={item.tool_details?.tool_key ?? null} />
                      <span>{getLocalizedText(language, item.title_en, item.title_mr, item.title_hi) || item.title}</span>
                      <SidebarListingBadge item={item} language={language} />
                    </Link>)}
                  </div>
                </section>}
                {!previewItem && enabledCategoryCount > 0 && enabledCategoryCount <= 2 && (
                  <div className={`portal post-detail-category-sidebar post-detail-category-count-${enabledCategoryCount}`}>
                    <CategoryGrid language={language as CategoryLanguage} />
                  </div>
                )}
                {!previewItem && sidebarCategorySections.map((section) => (
                  <section className={`panelin post-sidebar-category post-sidebar-category-${section.slug}`} key={section.slug}>
                    <div className="post-sidebar-category-heading">
                      <CategoryBadge category={section.slug} label={section.title} />
                      <Link className="post-sidebar-category-count" href={`/${section.slug}`}>
                        {section.slug === "tools" ? getSidebarToolCountLabel(section.totalPosts, language) : `${section.totalPosts} ${language === "mr" ? "जागा" : language === "hi" ? "पोस्ट" : "Posts"}`}
                      </Link>
                    </div>
                    <div className="post-sidebar-category-list">
                      {section.posts.map((item) => (
                        <Link
                          className="post-sidebar-category-link"
                          href={`/${section.slug}/${item.slug || createPostSlug(item.title)}`}
                          key={item.id}
                        >
                          <CategoryBadge category={section.slug} label="" toolKey={item.tool_details?.tool_key ?? null} />
                          <span>{getLocalizedText(language, item.title_en, item.title_mr, item.title_hi) || item.title}</span>
                          <SidebarListingBadge item={item} language={language} />
                        </Link>
                      ))}
                    </div>
                  </section>
                ))}
                {links.slice(0, POST_PAGE_USEFUL_LINKS_DISPLAY_LIMIT).length > 0 ? (
                  <section className="panelin important-panel">
                    <div className="section-heading">
                      <h2>{t("usefulLinks")}</h2>
                      <Link className="updates-view-all" href="/useful-links">{getPortalText("viewAll", language)}<ArrowRightIcon size={15} /></Link>
                    </div>

                    {links.slice(0, POST_PAGE_USEFUL_LINKS_DISPLAY_LIMIT).map((link) => (
                      <a
                        className="important-link"
                        href={withOutboundUtm(link.url, "post_sidebar")}
                         data-useful-link-id={link.id}
                        key={link.id}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <LinkIcon size={16} />
                        {getLinkTitle(link, language)}
                        <b>›</b>
                      </a>
                    ))}
                  </section>
                ) : null}

                </>
                ) : (
                  <>
                  <NewsletterSubscribeButton className="not-found-subscribe-panel" language={language as "en" | "mr" | "hi"} />
                  <section className="panelin not-found-recommendations">
                    <div className="section-heading">
                      <h2>{getNotFoundRecommendationText(hasViewedCategoryPosts ? "mostViewed" : "latest", language)} {label || category}</h2>
                      <span>{getNotFoundRecommendationText(hasViewedCategoryPosts ? "popularPosts" : "recentPosts", language)}</span>
                    </div>
                    <div className="not-found-post-list">
                      {recommendedPosts.map((item, index) => (
                        <Link
                          className="not-found-post-link"
                          href={`/${category}/${item.slug || createPostSlug(item.title)}`}
                          key={item.id}
                        >
                          <span className="not-found-post-rank">{index + 1}</span>
                          <span className="not-found-post-copy">
                            <strong>{getLocalizedText(language, item.title_en, item.title_mr, item.title_hi) || item.title}</strong>
                          </span>
                          <b aria-hidden="true">›</b>
                        </Link>
                      ))}
                    </div>
                  </section>
                  </>
                )}

              </aside>
            )}
          </div>

        </div>
        {<div className={`portal portal-post-category-grid${!previewItem && (data.loading || post) && enabledCategoryCount > 0 && enabledCategoryCount <= 2 ? " post-detail-category-bottom" : ""}`}>
          <CategoryGrid language={language as CategoryLanguage} />
        </div>}
        {post && !previewItem && isPortalCategoryEnabled("videos") ? <VideosSection mostViewed /> : null}
      </main>

      <PortalFooter />
      {post && !previewItem && isBackToTopPostCategory(category) && <BackToTop key={`${category}/${slug}`} language={language} />}
    </>
  );
}
