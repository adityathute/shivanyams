/* File Location: shivanyams/src/components/portal/category/CategoryGrid.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 0cc22f0da8bc564fcbd3406eb191843ea945b387
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Existing category navigation and badges retained. Shared CategoryListingHeader uses SDK Select and category-specific localized filter options; shared filter helpers use public timestamps, actual view counts and structured dates. UI audit: SDK (9): Select and 8 existing category icons; app-local CategoryGrid, CategoryBadge, CategoryListingHeader. SDK Select inspected at 2328d98f78c231958c06d45f5c19b747d467ef8d (shivanya-ui 1.1.1). Mixed legacy module and runtime verification remain pending. Post-level CategoryBadge accepts toolKey and returns the shared individual tool icon for tool posts; category navigation/heading badges unchanged. App-local ToolIcon reused; utilities.css supplies responsive sizing. Exam application and confirmed-status filters; tentative and unknown dates excluded from definitive calculations. Optional additionalFilter ReactNode slot groups existing SDK Select controls only when supplied. Single-filter callers retain original markup and layout. Existing UI types unchanged; SDK Select inspected at 2328d98f78c231958c06d45f5c19b747d467ef8d. Runtime pending. Module encapsulation: getCategorySubtitle, filterCategoryPosts are now private; implementation and internal references unchanged. No UI/CSS changes; local verification pending.
 */
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Language } from "../../../i18n/types";

import {
  Select,
  GovernmentJobIcon,
  GovernmentSchemeIcon,
  ResultIcon,
  AdmitCardIcon,
  GuideIcon,
  VideoIcon,
  ExaminationIcon,
  ToolsIcon,
} from "shivanya-ui";

import type { ImportantDate, Item, ItemType } from "../data/portal-data";
import { sortAdmitCards, getJobApplicationDeadline, getCurrentRecruitmentDeadline } from "../utils/job-deadline";
import { priorityPosts } from "../utils/priority-listing";
import { isPortalCategoryEnabled } from "../../../features/category-access";
import { ToolIcon } from "../../tools/icons";
import "../../tools/utilities.css";

import {
  getPortalCategoryDefinition,
  normalizePortalCategorySlug,
  PORTAL_CATEGORIES,
} from "../../../data/portal/categories";

export type { Language } from "../../../i18n/types";

export interface Category {
  id: number;
  name_en: string;
  name_mr: string;
  name_hi: string;
  slug: string;
  description_en: string;
  description_mr: string;
  description_hi: string;
  is_active?: boolean;
  active?: boolean;
}

function getCategorySubtitle(category: Category, language: Language) {
  return language === "en" ? category.name_mr : category.name_en;
}

interface CategoryConfig {
  type: ItemType;
  color: string;
  icon: ReactNode;
  href: string;
}

export const categoryConfig: Record<string, CategoryConfig> = {
  jobs: { type: "job", color: "blue", icon: <GovernmentJobIcon />, href: "/jobs" },
  schemes: { type: "scheme", color: "green", icon: <GovernmentSchemeIcon />, href: "/schemes" },
  exams: { type: "examination", color: "indigo", icon: <ExaminationIcon />, href: "/exams" },
  results: { type: "result", color: "purple", icon: <ResultIcon />, href: "/results" },
  "admit-cards": { type: "admit", color: "cyan", icon: <AdmitCardIcon />, href: "/admit-cards" },
  guides: { type: "guide", color: "orange", icon: <GuideIcon />, href: "/guides" },
  videos: { type: "video", color: "red", icon: <VideoIcon />, href: "/videos" },
  tools: { type: "tool", color: "gray", icon: <ToolsIcon />, href: "/tools" },
};

export function getCategoryTitle(category: Category, language: Language = "mr") {
  const definition = getPortalCategoryDefinition(category.slug);
  const fallback = definition?.translations[language].name || category.name_en;
  return ({ en: category.name_en, mr: category.name_mr, hi: category.name_hi }[language] || fallback);
}

export function getCategorySlugForType(type: string) {
  const slugs: Record<string, string> = {
    job: "jobs", scheme: "schemes", examination: "exams", exam: "exams",
    result: "results", admit: "admit-cards", guide: "guides",
    video: "videos", tool: "tools",
  };
  return slugs[type] || normalizeCategorySlug(type);
}

export function getLocalizedCategoryLabel(
  item: { category?: string; category_en?: string; category_mr?: string; category_hi?: string },
  language: Language,
) {
  const labels: Record<Language, string> = {
    en: item.category_en?.trim() || "",
    mr: item.category_mr?.trim() || "",
    hi: item.category_hi?.trim() || "",
  };
  return labels[language] || labels.en || labels.mr || labels.hi || item.category || "";
}

export function CategoryBadge({ category, label, icon, toolKey }: { category: string; label: string; icon?: ReactNode; toolKey?: string | null }) {
  const slug = normalizeCategorySlug(category);
  // Post rows pass null when no tool is registered; category headings keep their badge.
  if (slug === "tools" && toolKey !== undefined) return <ToolIcon toolKey={toolKey} />;
  const badgeSlug =
    slug === "exams" ? "examination" :
    slug === "articles-guides" ? "guides" :
    slug;
  const configSlug = badgeSlug === "examination" ? "exams" : badgeSlug;
  const config = categoryConfig[configSlug];

  return (
    <span className={`portal-post-category-badge portal-post-category-badge-${badgeSlug}`}>
      {(icon ?? config?.icon) ? (
        <span className="portal-post-category-icon" aria-hidden="true">{icon ?? config?.icon}</span>
      ) : null}
      <span>{label}</span>
    </span>
  );
}

export function getCategoryDescription(category: Category, language: Language = "mr") {
  const definition = getPortalCategoryDefinition(category.slug);
  const fallback = definition?.translations[language].description || "";
  return ({ en: category.description_en, mr: category.description_mr, hi: category.description_hi }[language] || fallback);
}

export function normalizeCategorySlug(slug: string) {
  return normalizePortalCategorySlug(slug.trim().toLowerCase().replace(/[_\s]+/g, "-"));
}

const configuredPortalApiUrl = process.env.NEXT_PUBLIC_PORTAL_API_URL?.trim();

export const API_URL = (
  configuredPortalApiUrl ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:8001/api/v1/portal"
    : "")
).replace(/\/+$/, "");

export function getPortalApiUrl(path: string) {
  if (!API_URL) {
    throw new Error(
      "Portal API is not configured. Set NEXT_PUBLIC_PORTAL_API_URL to the deployed Portal API base URL.",
    );
  }

  return `${API_URL}/${path.replace(/^\/+/, "")}`;
}

// Stable navigation categories are sourced locally; no category API request is needed.
export const STATIC_PORTAL_CATEGORIES: Category[] = PORTAL_CATEGORIES.map((category) => ({
  id: category.sortOrder,
  name_en: category.translations.en.name,
  name_mr: category.translations.mr.name,
  name_hi: category.translations.hi.name,
  slug: category.slug,
  description_en: category.translations.en.description,
  description_mr: category.translations.mr.description,
  description_hi: category.translations.hi.description,
  is_active: true,
  active: true,
}));

export function CategoryGrid({ language = "mr" }: { language?: Language }) {
  const router = useRouter();

  const enabledCategories = STATIC_PORTAL_CATEGORIES.filter((category) =>
    isPortalCategoryEnabled(category.slug),
  );

  if (enabledCategories.length === 0) {
    return <section className="category-grid category-grid-empty" aria-hidden="true" />;
  }

  return (
    <section
      className={`category-grid${enabledCategories.length === 1 ? " category-grid-single" : ""}`}
    >
      {enabledCategories.map((category) => {
        const config = categoryConfig[category.slug];
        return (
          <button
            key={category.slug}
            className={`category-card ${config.color}`}
            onClick={() => router.push(config.href)}
          >
            <span className="category-icon">{config.icon}</span>
            <span className="category-content">
              <strong>{getCategoryTitle(category, language)}</strong>
              <small>{getCategorySubtitle(category, language)}</small>
            </span>
          </button>
        );
      })}
    </section>
  );
}

type CategoryFilterType = "job" | "scheme" | "examination" | "admit" | "result" | "guide" | "tool";
type CategoryFilter = "application-priority" | "scheme-priority" | "result-priority" | "last-day" | "extended" | "suspended" | "declared-today" | "recent" | "declared" | "awaited" | "answer_key" | "merit_list" | "scorecard" | "exam-priority" | "today" | "current-recruitment" | "latest" | "popular" | "oldest" | "active" | "closing" | "closed" | "upcoming" | "completed" | "available" | "ongoing" | "postponed" | "cancelled" | "admit_card_released" | "result_declared";
type FilterLabels = Record<Language, string>;

const latestFilterLabels: Record<CategoryFilterType, FilterLabels> = {
  job: { en: "Latest Jobs", mr: "नवीन नोकऱ्या", hi: "नई नौकरियां" },
  scheme: { en: "Latest Schemes", mr: "नवीन योजना", hi: "नई योजनाएं" },
  examination: { en: "Latest Exams", mr: "नवीन परीक्षा", hi: "नई परीक्षाएं" },
  admit: { en: "Latest Admit Cards", mr: "नवीन प्रवेशपत्रे", hi: "नए प्रवेश पत्र" },
  result: { en: "Latest Results", mr: "नवीन निकाल", hi: "नए परिणाम" },
  guide: { en: "Latest Guides", mr: "नवीन मार्गदर्शिका", hi: "नई मार्गदर्शिकाएं" },
  tool: { en: "Latest Tools", mr: "नवीन टूल्स", hi: "नए टूल्स" },
};

const oldestFilterLabels: Partial<Record<CategoryFilterType, FilterLabels>> = {
  result: { en: "Oldest Results", mr: "सर्वात जुने निकाल", hi: "सबसे पुराने परिणाम" },
  guide: { en: "Oldest Guides", mr: "सर्वात जुन्या मार्गदर्शिका", hi: "सबसे पुरानी मार्गदर्शिकाएं" },
  tool: { en: "Oldest Tools", mr: "सर्वात जुने टूल्स", hi: "सबसे पुराने टूल्स" },
};

const popularFilterLabel: FilterLabels = { en: "Most Viewed", mr: "सर्वाधिक पाहिलेले", hi: "सबसे ज़्यादा देखे गए" };
const categoryStatusOptions: Partial<Record<CategoryFilterType, { value: CategoryFilter; label: FilterLabels }[]>> = {
  job: [
    { value: "active", label: { en: "Active Jobs", mr: "सक्रिय भरती", hi: "सक्रिय भर्तियां" } },
    { value: "closing", label: { en: "Closing Soon", mr: "मुदत लवकर संपणारी", hi: "जल्द समाप्त होने वाली" } },
    { value: "closed", label: { en: "Closed Jobs", mr: "मुदत संपलेली भरती", hi: "बंद भर्तियां" } },
  ],
  scheme: [
    { value: "active", label: { en: "Active Schemes", mr: "सक्रिय योजना", hi: "सक्रिय योजनाएं" } },
    { value: "last-day", label: { en: "Last Day Today", mr: "आज शेवटचा दिवस", hi: "आज अंतिम दिन" } },
    { value: "closing", label: { en: "Closing Soon", mr: "मुदत लवकर संपणाऱ्या योजना", hi: "जल्द समाप्त होने वाली योजनाएं" } },
    { value: "ongoing", label: { en: "Ongoing Schemes", mr: "सुरू असलेल्या योजना", hi: "जारी योजनाएं" } },
    { value: "upcoming", label: { en: "Upcoming Schemes", mr: "आगामी योजना", hi: "आगामी योजनाएं" } },
    { value: "closed", label: { en: "Closed Schemes", mr: "बंद योजना", hi: "बंद योजनाएं" } },
    { value: "suspended", label: { en: "Suspended Schemes", mr: "स्थगित योजना", hi: "निलंबित योजनाएं" } },
  ],
  result: [
    { value: "declared-today", label: { en: "Declared Today", mr: "आज जाहीर", hi: "आज घोषित" } },
    { value: "recent", label: { en: "Recently Declared", mr: "नुकतेच जाहीर", hi: "हाल ही में घोषित" } },
    { value: "declared", label: { en: "All Declared Results", mr: "सर्व जाहीर निकाल", hi: "सभी घोषित परिणाम" } },
    { value: "upcoming", label: { en: "Upcoming Results", mr: "आगामी निकाल", hi: "आगामी परिणाम" } },
    { value: "awaited", label: { en: "Result Awaited", mr: "प्रतीक्षेतील निकाल", hi: "प्रतीक्षित परिणाम" } },
    { value: "answer_key", label: { en: "Answer Keys", mr: "उत्तरतालिका", hi: "उत्तर कुंजी" } },
    { value: "merit_list", label: { en: "Merit Lists", mr: "गुणवत्ता याद्या", hi: "मेधा सूचियां" } },
    { value: "scorecard", label: { en: "Scorecards", mr: "गुणपत्रिका", hi: "अंकपत्र" } },
  ],
  examination: [
    { value: "last-day", label: { en: "Last Day Today", mr: "आज शेवटचा दिवस", hi: "आज अंतिम दिन" } },
    { value: "extended", label: { en: "Extended Deadline", mr: "मुदतवाढ", hi: "बढ़ी हुई अंतिम तिथि" } },
    { value: "active", label: { en: "Applications Open", mr: "अर्ज सुरू", hi: "आवेदन खुले हैं" } },
    { value: "closing", label: { en: "Closing Soon", mr: "अंतिम मुदत जवळ", hi: "जल्द अंतिम तिथि" } },
    { value: "closed", label: { en: "Applications Closed", mr: "अर्ज बंद", hi: "आवेदन बंद" } },
    { value: "upcoming", label: { en: "Upcoming Exams", mr: "आगामी परीक्षा", hi: "आगामी परीक्षाएं" } },
    { value: "completed", label: { en: "Completed Exams", mr: "झालेल्या परीक्षा", hi: "समाप्त परीक्षाएं" } },
    { value: "ongoing", label: { en: "Ongoing Exams", mr: "सुरू असलेल्या परीक्षा", hi: "चल रही परीक्षाएँ" } },
    { value: "admit_card_released", label: { en: "Admit Card Released", mr: "प्रवेशपत्र उपलब्ध", hi: "प्रवेश पत्र जारी" } },
    { value: "result_declared", label: { en: "Result Declared", mr: "निकाल जाहीर", hi: "परिणाम घोषित" } },
    { value: "postponed", label: { en: "Postponed", mr: "पुढे ढकललेल्या परीक्षा", hi: "स्थगित" } },
    { value: "cancelled", label: { en: "Cancelled", mr: "रद्द झालेल्या परीक्षा", hi: "रद्द" } },
  ],
  admit: [
    { value: "available", label: { en: "Available Now", mr: "सध्या उपलब्ध", hi: "अभी उपलब्ध" } },
    { value: "today", label: { en: "Exam Today", mr: "आज परीक्षा", hi: "आज परीक्षा" } },
    { value: "ongoing", label: { en: "Ongoing Exams", mr: "सुरू असलेल्या परीक्षा", hi: "चल रही परीक्षाएँ" } },
    { value: "upcoming", label: { en: "Upcoming Exams", mr: "आगामी परीक्षा", hi: "आगामी परीक्षाएँ" } },
    { value: "completed", label: { en: "Completed Exams", mr: "पूर्ण झालेल्या परीक्षा", hi: "समाप्त परीक्षाएँ" } },
  ],
};

function calendarDay(value?: string | null): number | null {
  const day = value?.slice(0, 10);
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const timestamp = Date.parse(day + "T00:00:00Z");
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === day
    ? timestamp / 86400000
    : null;
}

function dateBounds(entry: ImportantDate): { start: number; end: number } | null {
  if (["month_year", "tentative", "announced_later"].includes(entry.date_format)) return null;
  const revised = entry.date_format === "revised" || entry.date_format === "revised_with_time";
  const first = calendarDay(revised ? entry.new_date : entry.date_format === "range" ? entry.start_date : entry.date);
  const last = calendarDay(revised ? entry.new_date : entry.date_format === "range" ? entry.end_date : entry.date);
  return first !== null && last !== null && first <= last ? { start: first, end: last } : null;
}

function getApplicationWindow(item: Item) {
  const startEntry = item.important_dates?.find((entry) => entry.date_type === "application_start");
  const endEntry = item.important_dates?.find((entry) => entry.date_type === "application_end");
  const start = startEntry ? dateBounds(startEntry)?.start ?? null : calendarDay(item.start_date);
  const end = item.type === "job"
    ? (endEntry?.date_format === "month_year" ? null : calendarDay(getJobApplicationDeadline(item)))
    : (endEntry ? dateBounds(endEntry)?.end ?? null : calendarDay(item.end_date));
  return { start, end, unknownStart: Boolean(startEntry && start === null) };
}

function getCategoryRecency(item: Item): number {
  return Math.max(Date.parse(item.published_at || "") || 0, Date.parse(item.updated_at || "") || 0)
    || Date.parse(item.date || "") || 0;
}

function matchesCategoryStatus(item: Item, filter: CategoryFilter, today: number): boolean {
  if (filter === "active" || filter === "closing" || filter === "closed") {
    const { start, end, unknownStart } = getApplicationWindow(item);
    if (end === null || (start !== null && start > end)) return false;
    if (filter === "closed") return end < today;
    const active = !unknownStart && (item.type === "examination" ? start !== null && start <= today : start === null || start <= today) && end >= today;
    return active && (filter !== "closing" || end - today <= 7);
  }
  return true;
}

function filterCategoryPosts(items: Item[], filter: CategoryFilter, now: number): Item[] {
  if (["examination", "scheme", "result"].includes(items[0]?.type || "")) {
    return priorityPosts(items, filter, now);
  }
  if (filter === "exam-priority" || filter === "today" || filter === "available"
    || (items[0]?.type === "admit" && (filter === "ongoing" || filter === "upcoming" || filter === "completed"))) {
    return sortAdmitCards(items, filter, now);
  }
  if (filter === "current-recruitment") {
    return items.map(item => ({ item, deadline: getCurrentRecruitmentDeadline(item, now) }))
      .filter(entry => entry.deadline)
      .sort((a, b) => a.deadline.localeCompare(b.deadline) || getCategoryRecency(b.item) - getCategoryRecency(a.item))
      .map(entry => entry.item);
  }
  const today = Math.floor((now + 19800000) / 86400000);
  return items.filter((item) => matchesCategoryStatus(item, filter, today)).sort((a, b) => {
    if (filter === "popular") {
      return (Number(b.views_count) || 0) - (Number(a.views_count) || 0)
        || getCategoryRecency(b) - getCategoryRecency(a);
    }
    if (filter === "oldest") return getCategoryRecency(a) - getCategoryRecency(b);
    if (filter === "closing") {
      const deadlineOrder = (getApplicationWindow(a).end ?? Infinity) - (getApplicationWindow(b).end ?? Infinity);
      if (deadlineOrder) return deadlineOrder;
    }
    return getCategoryRecency(b) - getCategoryRecency(a);
  });
}

export function useCategoryListingFilter(items: Item[], defaultFilter: CategoryFilter = "latest") {
  const [filter, setFilter] = useState<CategoryFilter>(defaultFilter);
  // Refresh timed deadlines as well as India calendar dates.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const visiblePosts = useMemo(() => filterCategoryPosts(items, filter, now), [items, filter, now]);
  return { filter, setFilter, visiblePosts, now };
}

const compactCategoryTitles: Record<CategoryFilterType, Record<Language, string>> = {
  job: { en: "Latest Jobs", mr: "नवीन नोकऱ्या", hi: "नई नौकरियां" },
  scheme: { en: "Latest Schemes", mr: "नवीन योजना", hi: "नई योजनाएं" },
  examination: { en: "Latest Exams", mr: "नवीन परीक्षा", hi: "नई परीक्षाएं" },
  admit: { en: "Latest Admit Cards", mr: "नवीन हॉल तिकीट", hi: "नए एडमिट कार्ड" },
  result: { en: "Latest Results", mr: "नवीन निकाल", hi: "नए रिजल्ट" },
  guide: { en: "Useful Guides", mr: "उपयुक्त मार्गदर्शक", hi: "उपयोगी मार्गदर्शिकाएं" },
  tool: { en: "Useful Tools", mr: "उपयुक्त टूल्स", hi: "उपयोगी टूल्स" },
};

export function CategoryListingHeader({ count, countLabel, type, language, filter, onChange, additionalFilter }: {
  title: string;
  count: number;
  countLabel: string;
  type: CategoryFilterType;
  language: Language;
  filter: CategoryFilter;
  onChange: (filter: CategoryFilter) => void;
  additionalFilter?: ReactNode;
}) {
  const oldest = oldestFilterLabels[type];
  const options: { value: CategoryFilter; label: FilterLabels }[] = [
    ...(type === "job" ? [{ value: "current-recruitment" as const, label: { en: "Current Recruitment", mr: "वर्तमान भरती", hi: "वर्तमान भर्ती" } }] : []),
    ...(type === "examination" ? [{ value: "application-priority" as const, label: { en: "Application Priority", mr: "अर्जाच्या मुदतीनुसार", hi: "आवेदन की अंतिम तिथि अनुसार" } }] : []),
    ...(type === "scheme" ? [{ value: "scheme-priority" as const, label: { en: "Scheme Priority", mr: "योजना प्राधान्य", hi: "योजना प्राथमिकता" } }] : []),
    ...(type === "result" ? [{ value: "result-priority" as const, label: { en: "Result Priority", mr: "निकाल प्राधान्य", hi: "परिणाम प्राथमिकता" } }] : []),
    ...(type === "admit" ? [{ value: "exam-priority" as const, label: { en: "Exam Priority", mr: "परीक्षेनुसार प्राधान्य", hi: "परीक्षा के अनुसार प्राथमिकता" } }] : []),
    { value: "latest", label: latestFilterLabels[type] },
    ...(categoryStatusOptions[type] || []),
    { value: "popular", label: popularFilterLabel },
    ...(oldest ? [{ value: "oldest" as const, label: oldest }] : []),
  ];
  const label = { en: "Filter posts", mr: "पोस्ट फिल्टर", hi: "पोस्ट फ़िल्टर" }[language];
  const sortSelect = (
      <Select
        className="category-listing-select"
        size="sm"
        aria-label={label}
        value={filter}
        options={options.map((option) => ({ value: option.value, label: option.label[language] }))}
        onChange={(event) => onChange(event.target.value as CategoryFilter)}
      />
  );
  return (
    <div className={`section-heading category-listing-heading${additionalFilter ? " category-listing-heading-multiple" : ""}`}>
      <div className="category-listing-copy">
        <h2>{compactCategoryTitles[type][language]}</h2>
        <span>{count} {countLabel}</span>
      </div>
      {additionalFilter ? (
        <div className="category-listing-controls">
          {additionalFilter}
          {sortSelect}
        </div>
      ) : sortSelect}
    </div>
  );
}

export function getCategoryFilterEmptyText(language: Language): string {
  return { en: "No posts match this filter.", mr: "या फिल्टरशी जुळणाऱ्या पोस्ट उपलब्ध नाहीत.", hi: "इस फ़िल्टर से मेल खाने वाली कोई पोस्ट नहीं है।" }[language];
}
