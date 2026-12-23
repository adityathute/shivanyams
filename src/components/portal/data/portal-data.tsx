/*
 * File Location: shivanyams/src/components/portal/data/portal-data.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 6ecd7790fa13c6ad3f30ca343c999c25cc443240
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Step 1: seed only verified complete public snapshots, suspend catalogue polling in admin except previews, and coalesce focus events. UI/SDK/custom/CSS: 0; React context provider retained.
 * Cleanup Info: Public video data retains API update timestamps for homepage recency sorting; category items retain publication timestamps and structured admit-card dates/links for listing filters. Tool items retain typed tool_key, is_interactive, configuration and all three instruction translations for published tool display; shared RelatedPortalPost carries linked tool metadata. Rejects malformed paginated list responses and identifies enabled categories after an overall load failure. UI/CSS: 0; context provider only. Runtime regression checks pending. Preserve typed examination detail data for listing and public details. Job linked exam summary and date separation; runtime verification pending. Examination API types include translated metadata, groups/subjects and category fees; no UI or CSS changes. Linked exam type available for the compact parent card; UI/CSS: 0. Typed Admit Card and Result fields and both public Item mappings. UI/CSS: 0. Typed public child-update summary for linked admit-card and result dates and links. UI/CSS: 0. Related examination and workflow child summaries share existing ApiLink fields including group_key and active flag. UI/CSS: 0. Typed all structured scheme fields and benefit rows on API and public Item. UI/CSS: 0. Shared typed ordered guide sections and section labels; existing Item/API mapping retained. UI/CSS: 0. Anonymous TTL snapshot; database revision polling, separate view-count patches, stable unchanged rows, route/focus/write revalidation and partial-failure preservation. UI/CSS: 0. Runtime pending. Shared refresh coordinator coalesces mutation bursts without dropping trailing invalidation; row identity fast path avoids redundant serialization. Initial full pagination retained. Local verification pending. Module encapsulation: STORAGE_KEY are now private; implementation and internal references unchanged. No UI/CSS changes; local verification pending.
 */
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { publicDataPath } from "../../../lib/public-locale";
import { getPortalApiUrl } from "../category/CategoryGrid";
import {
  isPublicVideoAvailable,
  getVideoThumbnail,
  validVideoUrl,
} from "../../../lib/video-availability";
import { subscribePortalDataChanges } from "../../../lib/authenticated-fetch";
import { mapPost } from "../../../lib/portal-content";
import {
  applyViewCounts,
  createPortalRefreshCoordinator,
  reuseUnchangedRows,
  shouldLoadPublicPortalData,
  isPortalPreviewRoute,
  getPortalRefreshScope,
  shouldDeferInitialPortalRefresh,
  mergeScopedPortalData,
  type PortalRefreshScope,
} from "../../../lib/portal-refresh";
export { mapPost };
import {
  getPortalCategoryForType,
  isPortalCategoryEnabled,
} from "../../../features/category-access";

export const guideSectionTypes = {
  text: { en: "Text Section", mr: "माहिती", hi: "जानकारी" },
  steps: {
    en: "Step-by-Step",
    mr: "टप्प्याटप्प्याने प्रक्रिया",
    hi: "चरणबद्ध प्रक्रिया",
  },
  bullets: { en: "Bullet Points", mr: "मुद्दे", hi: "मुख्य बिंदु" },
  table: { en: "Custom Table", mr: "तक्ता", hi: "तालिका" },
  image: { en: "Image", mr: "चित्र", hi: "चित्र" },
  gallery: { en: "Image Gallery", mr: "चित्रसंग्रह", hi: "चित्र संग्रह" },
  info: { en: "Information", mr: "माहिती", hi: "जानकारी" },
  tips: { en: "Tips", mr: "उपयुक्त सूचना", hi: "उपयोगी सुझाव" },
  warning: { en: "Warning", mr: "महत्त्वाची सूचना", hi: "महत्वपूर्ण सूचना" },
  checklist: { en: "Checklist", mr: "तपासणी सूची", hi: "जाँच सूची" },
  comparison: { en: "Comparison", mr: "तुलना", hi: "तुलना" },
  troubleshooting: {
    en: "Troubleshooting",
    mr: "समस्या व उपाय",
    hi: "समस्या और समाधान",
  },
} as const;
export type GuideSectionType = keyof typeof guideSectionTypes;
export type GuideText = Partial<
  Record<`title_${"en" | "mr" | "hi"}` | `body_${"en" | "mr" | "hi"}`, string>
>;
export type GuideSectionItem = GuideText & { image_url?: string };
export type GuideSection = GuideText & {
  id: string;
  type: GuideSectionType;
  items?: GuideSectionItem[];
  columns?: GuideText[];
  rows?: { cells: GuideText[] }[];
};

export type ItemType =
  | "job"
  | "scheme"
  | "examination"
  | "result"
  | "admit"
  | "exam"
  | "guide"
  | "video"
  | "tool";

export type JobPostEducation = {
  id?: number;
  qualification_en: string;
  qualification_mr: string;
  qualification_hi: string;
  sort_order?: number;
};

export type JobPostFee = {
  id?: number;
  category_name_en: string;
  category_name_mr: string;
  category_name_hi: string;
  fee_amount: string;
  fee_note_en: string;
  fee_note_mr: string;
  fee_note_hi: string;
  sort_order?: number;
};

export type JobPost = {
  id: number;
  post_number: string;
  post_name_en: string;
  post_name_mr: string;
  post_name_hi: string;
  department_en: string;
  department_mr: string;
  department_hi: string;
  vacancies: number | null;
  educational_qualification_en: string;
  educational_qualification_mr: string;
  educational_qualification_hi: string;
  age_criteria_type: string;
  age_min: number | null;
  age_max: number | null;
  age_as_on_date: string | null;
  eligible_dob_from: string | null;
  eligible_dob_to: string | null;
  age_limit_note_en: string;
  age_limit_note_mr: string;
  age_limit_note_hi: string;
  sort_order?: number;
  fees: JobPostFee[];
  educations: JobPostEducation[];
};

export type JobDetails = {
  posts?: JobPost[];
  department?: string;
  designation?: string;
  education_mode?: "common" | "per_post";
  education_is_common_field?: boolean;
  age_mode?: "common" | "per_post";
  fee_mode?: "common" | "per_post";
  advertisement_no: string;
  total_posts: string;
  examination_name: string;
  post_details: string;
  educational_qualification: string;
  location: string;
  age_limit: string;
  age_criteria_type?: string;
  age_min?: number | null;
  age_max?: number | null;
  age_as_on_date?: string | null;
  eligible_dob_from?: string | null;
  eligible_dob_to?: string | null;
  age_limit_note_en: string;
  age_limit_note_mr: string;
  age_limit_note_hi: string;
  application_fee: string;
  application_fee_note_en: string;
  application_fee_note_mr: string;
  application_fee_note_hi: string;
  application_mode: string;
  interview_venue: string;
  important_dates: { label: string; date: string }[];
  important_links: {
    label_en: string;
    label_mr: string;
    label_hi: string;
    action_text_en: string;
    action_text_mr: string;
    action_text_hi: string;
    url: string;
  }[];
};

export type RequiredDocument = {
  id?: number;
  name_en?: string;
  name_mr?: string;
  name_hi?: string;
  description_en?: string;
  description_mr?: string;
  description_hi?: string;
  category?: string;
  requirement?: string;
  original_required?: boolean | null;
  photocopy_required?: boolean | null;
  number_of_copies?: number | null;
  quantity?: number | null;
  instructions_en?: string;
  instructions_mr?: string;
  instructions_hi?: string;
};
export type PhotoRequirement = {
  id?: number;
  photo_type?: string;
  photo_size?: string;
  photo_quantity?: number | null;
  photo_background?: string;
  other_specifications?: string;
  instructions_en?: string;
  instructions_mr?: string;
  instructions_hi?: string;
};
export type SignatureRequirement = {
  id?: number;
  signature_type?: string;
  signature_format?: string;
  signature_size?: string;
  other_specifications?: string;
  instructions_en?: string;
  instructions_mr?: string;
  instructions_hi?: string;
};

export type WorkflowUpdate = {
  id: number;
  slug: string;
  category_slug: "admit-cards" | "results";
  title_en?: string;
  title_mr?: string;
  title_hi?: string;
  important_dates: ImportantDate[];
  important_links: ApiLink[];
};

export type RelatedPortalPost = {
  category?: { slug?: string };
  id: number;
  title_en?: string;
  title_mr?: string;
  title_hi?: string;
  summary_en?: string;
  summary_mr?: string;
  summary_hi?: string;
  meta_keywords?: string[];
  slug: string;
  featured_image_url?: string;
  video_thumbnail_url?: string;
  examination_summary?: {
    exam_type?: string;
    exam_mode?: string;
    event_date?: string | null;
    important_dates: ImportantDate[];
    important_links?: ApiLink[];
    updates?: WorkflowUpdate[];
  } | null;
  workflow_update?: WorkflowUpdate | null;
  video_details?: {
    video_url?: string;
    embed_url?: string;
    thumbnail_url?: string;
    upload_date?: string | null;
    upload_datetime?: string | null;
    available_languages?: string[];
  } | null;
  tool_details?: ApiPost["tool_details"];
};

export type SchemeBenefitRow = Partial<
  Record<
    "name_en" | "name_mr" | "name_hi" | "value_en" | "value_mr" | "value_hi",
    string
  >
>;
export type SchemeDetails = {
  scheme_name?: string;
  scheme_name_mr?: string;
  scheme_name_hi?: string;
  department?: string;
  department_mr?: string;
  department_hi?: string;
  applicable_area?: string;
  applicable_area_mr?: string;
  applicable_area_hi?: string;
  beneficiaries?: string;
  beneficiaries_mr?: string;
  beneficiaries_hi?: string;
  benefit_type?: string;
  benefit_type_mr?: string;
  benefit_type_hi?: string;
  benefits?: string;
  benefits_mr?: string;
  benefits_hi?: string;
  eligibility?: string;
  eligibility_mr?: string;
  eligibility_hi?: string;
  age_limit?: string;
  age_limit_mr?: string;
  age_limit_hi?: string;
  gender?: string;
  gender_mr?: string;
  gender_hi?: string;
  income_limit?: string;
  income_limit_mr?: string;
  income_limit_hi?: string;
  residence_requirements?: string;
  residence_requirements_mr?: string;
  residence_requirements_hi?: string;
  exclusions?: string;
  exclusions_mr?: string;
  exclusions_hi?: string;
  application_fees?: string;
  application_fees_mr?: string;
  application_fees_hi?: string;
  required_documents?: string;
  required_documents_mr?: string;
  required_documents_hi?: string;
  application_process?: string;
  application_process_mr?: string;
  application_process_hi?: string;
  selection_process?: string;
  selection_process_mr?: string;
  selection_process_hi?: string;
  disbursement?: string;
  disbursement_mr?: string;
  disbursement_hi?: string;
  renewal_process?: string;
  renewal_process_mr?: string;
  renewal_process_hi?: string;
  instructions?: string;
  instructions_mr?: string;
  instructions_hi?: string;
  office_details?: string;
  office_details_mr?: string;
  office_details_hi?: string;
  government_level?: string;
  scheme_category?: string;
  scheme_status?: string;
  scheme_type?: string;
  application_mode?: string;
  application_url?: string;
  official_website?: string;
  helpline_number?: string;
  support_email?: string;
  guidelines_url?: string;
  benefit_rows?: SchemeBenefitRow[];
};

export type Item = {
  editorial_attribution?: ApiPost["editorial_attribution"];
  id: string;
  title: string;
  title_en?: string;
  title_mr?: string;
  title_hi?: string;
  category: string;
  updated_date?: string;
  created_at?: string;
  published_at?: string;
  updated_at?: string;
  category_en?: string;
  category_mr?: string;
  category_hi?: string;

  summary_en?: string;
  summary_mr?: string;
  summary_hi?: string;
  date: string;
  views_count?: number;
  comments_enabled?: boolean;
  description: string;
  link: string;
  embedUrl?: string;
  videoUploadDate?: string | null;
  videoUploadTimestamp?: string | null;
  type: ItemType;
  slug?: string;
  article_guide_details?: {
    article_type?: string;
    source_url?: string;
    source_name?: string;
    reading_time_minutes?: number | null;
    sections?: GuideSection[];
  } | null;
  scheme_details?: ApiPost["scheme_details"];
  examination_details?: ApiPost["examination_details"];
  admit_card_details?: ApiPost["admit_card_details"];
  result_details?: ApiPost["result_details"];
  tool_details?: ApiPost["tool_details"];
  body?: string;
  body_en?: string;
  body_mr?: string;
  body_hi?: string;
  image?: string;
  organization?: string;
  organization_type?: string;
  tags: string[];
  location?: string;
  state?: string;
  country?: string;
  start_date?: string;
  end_date?: string;
  event_date?: string;
  important_dates?: ImportantDate[];
  important_links?: ApiLink[];
  faqs?: PostFAQ[];
  required_documents?: RequiredDocument[];
  photo_requirements?: PhotoRequirement[];
  signature_requirements?: SignatureRequirement[];
  extra?: Record<string, unknown>;
  /** Compact SSR row, not a full article fallback. */
  listingOnly?: true;
  /** Complete public API payload retained for exhaustive client-side search. */
  search_index?: string;
  job_details?: JobDetails;
  related_posts?: {
    relation_type: string;
    sort_order?: number;
    post: RelatedPortalPost;
  }[];
};

export type Video = {
  id: string;
  title: string;
  title_en?: string;
  title_mr?: string;
  title_hi?: string;
  url: string;
  embed_url?: string;
  thumbnail: string;
  language: string;
  slug?: string;
  views_count?: number;
  date?: string;
  published_at?: string;
  updated_at?: string;
};

export type PortalData = {
  items: Item[];
  videos: Video[];
  loading: boolean;
  error: string;
  failedTypes?: ItemType[];
  /** A usable jobs listing, even if the SSR snapshot is capped. */
  jobsReady?: boolean;
  /** True only when all jobs in the requested catalogue were loaded. */
  jobsComplete?: boolean;
  /** True only after a complete searchable browser catalogue is available. */
  searchReady?: boolean;
  /** Present only when all enabled public lists fit in the server snapshot. */
  snapshotRevision?: string;
};

export function getLocalizedPostTitle(
  item: Pick<Item, "title" | "title_en" | "title_mr" | "title_hi">,
  language: "en" | "mr" | "hi",
) {
  const titles = {
    en: item.title_en,
    mr: item.title_mr,
    hi: item.title_hi,
  };
  return (
    titles[language]?.trim() ||
    item.title_en?.trim() ||
    item.title_mr?.trim() ||
    item.title_hi?.trim() ||
    item.title
  );
}

export function getLocalizedPostSummary(
  item: Pick<Item, "description" | "summary_en" | "summary_mr" | "summary_hi">,
  language: "en" | "mr" | "hi",
) {
  const summaries = {
    en: item.summary_en,
    mr: item.summary_mr,
    hi: item.summary_hi,
  };
  return (
    summaries[language]?.trim() ||
    item.summary_en?.trim() ||
    item.summary_mr?.trim() ||
    item.summary_hi?.trim() ||
    item.description
  );
}

type ApiLink = {
  group_key?: string;
  name_en?: string;
  name_mr?: string;
  name_hi?: string;
  action_text_en?: string;
  action_text_mr?: string;
  action_text_hi?: string;
  url: string;
  is_active?: boolean;
};

export type PostFAQ = {
  id?: number;
  question_en: string;
  question_mr?: string;
  question_hi?: string;
  answer_en: string;
  answer_mr?: string;
  answer_hi?: string;
  sort_order?: number;
  is_active?: boolean;
  status?: "under_review";
  visibility?: "public" | "private" | "hidden";
  author_name?: string;
  is_mine?: boolean;
  helpful_count?: number;
};

export type ImportantDate = {
  id?: number;
  date_type: string;
  date_format:
    | "single"
    | "range"
    | "month_year"
    | "revised"
    | "revised_with_time"
    | string;
  label_en: string;
  label_mr?: string;
  label_hi?: string;
  date?: string | null;
  time?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  month?: number | null;
  year?: number | null;
  month_years?: {
    month: number;
    year: number;
  }[];
  old_date?: string | null;
  new_date?: string | null;
  old_time?: string | null;
  new_time?: string | null;
  description_en?: string;
  description_mr?: string;
  description_hi?: string;
  sort_order?: number;
};

type ApiJobPostFee = {
  id?: number;
  category_name_en?: string;
  category_name_mr?: string;
  category_name_hi?: string;
  fee_amount?: string | number;
  fee_note_en?: string;
  fee_note_mr?: string;
  fee_note_hi?: string;
  sort_order?: number;
};

type ApiJobPost = {
  id: number;
  post_number?: string;
  post_name_en?: string;
  post_name_mr?: string;
  post_name_hi?: string;
  department_en?: string;
  department_mr?: string;
  department_hi?: string;
  vacancies?: number | null;
  educational_qualification_en?: string;
  educational_qualification_mr?: string;
  educational_qualification_hi?: string;
  educations?: {
    id?: number;
    qualification_en?: string;
    qualification_mr?: string;
    qualification_hi?: string;
    sort_order?: number;
  }[];
  age_criteria_type?: string;
  age_min?: number | null;
  age_max?: number | null;
  age_as_on_date?: string | null;
  eligible_dob_from?: string | null;
  eligible_dob_to?: string | null;
  age_limit_note_en?: string;
  age_limit_note_mr?: string;
  age_limit_note_hi?: string;
  sort_order?: number;
  fees?: ApiJobPostFee[];
};

export type ApiPost = {
  editorial_attribution?: {
    created_by: string;
    created_at: string;
    updated_by: string;
    updated_at: string | null;
    same_author: boolean;
  };
  id: number | string;
  title_en?: string;
  title_mr?: string;
  title_hi?: string;
  slug: string;
  summary_en?: string;
  summary_mr?: string;
  summary_hi?: string;
  body_en?: string;
  body_mr?: string;
  body_hi?: string;
  category?: {
    name_en?: string;
    name_mr?: string;
    name_hi?: string;
    slug?: string;
  } | null;
  organization_type?: string;
  meta_title_en?: string;
  meta_title_mr?: string;
  meta_title_hi?: string;
  meta_description_en?: string;
  meta_description_mr?: string;
  meta_description_hi?: string;
  meta_keywords?: string[];
  location?: string;
  state?: string;
  country?: string;
  start_date?: string | null;
  end_date?: string | null;
  event_date?: string | null;
  featured_image_url?: string;
  published_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  views_count?: number;
  comments_enabled?: boolean;
  related_posts?: Item["related_posts"];
  important_links?: ApiLink[];
  important_dates?: ImportantDate[];
  faqs?: PostFAQ[];
  required_documents?: (RequiredDocument & { is_active?: boolean })[];
  photo_requirements?: (PhotoRequirement & { is_active?: boolean })[];
  signature_requirements?: (SignatureRequirement & { is_active?: boolean })[];
  job_details?: {
    advertisement_no?: string;
    department?: string;
    education_mode?: "common" | "per_post";
    total_vacancies?: number | null;
    designation?: string;
    post_details?: string;
    educational_qualification?: string;
    age_criteria_type?: string;
    age_min?: number | null;
    age_max?: number | null;
    age_as_on_date?: string | null;
    eligible_dob_from?: string | null;
    eligible_dob_to?: string | null;
    age_limit_note_en?: string;
    age_limit_note_mr?: string;
    age_limit_note_hi?: string;
    application_fee?: string;
    application_fee_note_en?: string;
    application_fee_note_mr?: string;
    application_fee_note_hi?: string;
    application_mode?: string;
    apply_url?: string;
    official_notification_url?: string;
    official_website?: string;
    interview_details?: string;
    posts?: ApiJobPost[];
  } | null;
  scheme_details?: SchemeDetails | null;
  examination_details?: {
    exam_type?: string;
    exam_mode?: string;
    exam_status?: string;
    exam_stage?: string;
    application_mode?: string;
    question_type?: string;
    exam_name_mr?: string;
    exam_name_hi?: string;
    conducting_authority_mr?: string;
    conducting_authority_hi?: string;
    exam_languages_mr?: string;
    exam_languages_hi?: string;
    passing_marks_mr?: string;
    passing_marks_hi?: string;
    negative_marking_mr?: string;
    negative_marking_hi?: string;
    groups?: {
      name_en?: string;
      name_mr?: string;
      name_hi?: string;
      qualification_en?: string;
      qualification_mr?: string;
      qualification_hi?: string;
      duration_minutes?: number | null;
      subjects?: {
        name_en?: string;
        name_mr?: string;
        name_hi?: string;
        questions?: number | null;
        marks?: string | number | null;
      }[];
    }[];
    fees?: {
      name_en?: string;
      name_mr?: string;
      name_hi?: string;
      amount?: string | number | null;
      description_en?: string;
      description_mr?: string;
      description_hi?: string;
    }[];
    exam_name?: string;
    conducting_authority?: string;
    academic_year?: string;
    exam_languages?: string;
    exam_duration_minutes?: number | null;
    total_marks?: number | null;
    passing_marks?: string;
    negative_marking?: string;
    official_website?: string;
    exam_pattern?: string;
    syllabus?: string;
    instructions?: string;
    eligibility?: string;
    application_fees?: string;
    application_process?: string;
    examination_centres?: string;
    eligibility_mr?: string;
    eligibility_hi?: string;
    application_fees_mr?: string;
    application_fees_hi?: string;
    application_process_mr?: string;
    application_process_hi?: string;
    examination_centres_mr?: string;
    examination_centres_hi?: string;
    exam_pattern_mr?: string;
    exam_pattern_hi?: string;
    syllabus_mr?: string;
    syllabus_hi?: string;
    instructions_mr?: string;
    instructions_hi?: string;
  } | null;
  admit_card_details?: {
    issuing_authority?: string;
    issuing_authority_mr?: string;
    issuing_authority_hi?: string;
    exam_name?: string;
    exam_name_mr?: string;
    exam_name_hi?: string;
    required_credentials?: string;
    required_credentials_mr?: string;
    required_credentials_hi?: string;
    download_instructions?: string;
    download_instructions_mr?: string;
    download_instructions_hi?: string;
    important_instructions?: string;
    important_instructions_mr?: string;
    important_instructions_hi?: string;
    academic_year?: string;
    exam_stage?: string;
    download_url?: string;
    login_url?: string;
    official_website?: string;
    examination_date?: string | null;
    release_date?: string | null;
  } | null;
  result_details?: {
    examination_name?: string;
    examination_name_mr?: string;
    examination_name_hi?: string;
    issuing_authority?: string;
    issuing_authority_mr?: string;
    issuing_authority_hi?: string;
    required_credentials?: string;
    required_credentials_mr?: string;
    required_credentials_hi?: string;
    download_instructions?: string;
    download_instructions_mr?: string;
    download_instructions_hi?: string;
    instructions?: string;
    instructions_mr?: string;
    instructions_hi?: string;
    academic_year?: string;
    exam_stage?: string;
    result_type?: string;
    result_url?: string;
    merit_list_url?: string;
    cut_off_url?: string;
    scorecard_url?: string;
    official_website?: string;
    examination_date?: string | null;
    result_date?: string | null;
  } | null;
  article_guide_details?: Item["article_guide_details"];
  video_details?: {
    video_url?: string;
    embed_url?: string;
    thumbnail_url?: string;
    upload_date?: string | null;
    upload_datetime?: string | null;
    available_languages?: string[];
  } | null;
  tool_details?: {
    tool_key?: string | null;
    is_interactive?: boolean;
    instructions_en?: string;
    instructions_mr?: string;
    instructions_hi?: string;
    configuration?: Record<string, unknown> | null;
  } | null;
};

const STORAGE_KEY = "shivanyams-portal-data";

const emptyData: PortalData = {
  items: [],
  videos: [],
  loading: true,
  error: "",
  searchReady: false,
  failedTypes: [],
};

type PaginatedResponse<T> = {
  results?: T[];
  next?: string | null;
};

async function fetchList<T>(url: string, signal: AbortSignal): Promise<T[]> {
  const results: T[] = [];
  const visited = new Set<string>();
  const apiOrigin = new URL(url).origin;
  let nextUrl: string | null = url;

  while (nextUrl) {
    if (visited.has(nextUrl)) {
      throw new Error("Pagination returned a repeated URL.");
    }
    visited.add(nextUrl);

    // The shared list is public, never an authenticated viewer's private FAQ data.
    const response: Response = await fetch(nextUrl, {
      signal,
      cache: "no-store",
      credentials: "omit",
    });
    if (response.status === 404 && visited.size === 1) return [];
    if (!response.ok) {
      throw new Error(`Request failed (${response.status}): ${nextUrl}`);
    }

    const payload: T[] | PaginatedResponse<T> = (await response.json()) as
      | T[]
      | PaginatedResponse<T>;

    if (Array.isArray(payload)) {
      results.push(...payload);
      break;
    }

    if (!payload || !Array.isArray(payload.results)) {
      throw new Error("Invalid portal list response.");
    }
    results.push(...payload.results);
    if (!payload.next) {
      nextUrl = null;
      continue;
    }

    const resolvedNext: URL = new URL(payload.next, url);
    if (resolvedNext.origin !== apiOrigin) {
      throw new Error("Pagination returned a URL outside the portal API.");
    }
    nextUrl = resolvedNext.toString();
  }

  return results;
}

const contentKinds: { endpoint: string; type: ItemType }[] = [
  { endpoint: "jobs", type: "job" },
  { endpoint: "schemes", type: "scheme" },
  { endpoint: "exams", type: "examination" },
  { endpoint: "admit-cards", type: "admit" },
  { endpoint: "results", type: "result" },
  { endpoint: "guides", type: "guide" },
  { endpoint: "videos", type: "video" },
  { endpoint: "tools", type: "tool" },
];

function getEnabledContentKinds() {
  return contentKinds.filter(({ type }) =>
    isPortalCategoryEnabled(getPortalCategoryForType(type)),
  );
}

async function loadPortalData(signal: AbortSignal, fullSearch: boolean, endpoint?: string): Promise<PortalData> {
  const enabledContentKinds = getEnabledContentKinds().filter(kind => !endpoint || kind.endpoint === endpoint);

  const responses = await Promise.allSettled(
    enabledContentKinds.map(({ endpoint }) =>
      fetchList<ApiPost>(getPortalApiUrl(`content/${endpoint}/${fullSearch ? "" : "?compact=1&page_size=50&wire=gzip"}`), signal),
    ),
  );

  const items: Item[] = [];
  const videos: Video[] = [];
  const errors: string[] = [];
  const failedTypes: ItemType[] = [];

  responses.forEach((response, index) => {
    const { type } = enabledContentKinds[index];

    if (response.status === "rejected") {
      failedTypes.push(type);
      errors.push(
        `${enabledContentKinds[index].endpoint}: ${String(response.reason)}`,
      );
      return;
    }

    response.value.forEach((post) => {
      if (type === "video" && !isPublicVideoAvailable(post)) return;
      const item = mapPost(post, type, fullSearch);
      if (!fullSearch) item.listingOnly = true;

      if (type === "video") {
        videos.push({
          id: item.id,
          slug: item.slug,
          title: item.title,
          title_en: item.title_en || "",
          title_mr: item.title_mr || "",
          title_hi: item.title_hi || "",
          url:
            validVideoUrl(post.video_details?.video_url) ||
            validVideoUrl(post.video_details?.embed_url),
          embed_url: validVideoUrl(post.video_details?.embed_url),
          thumbnail: getVideoThumbnail(post),
          language: post.video_details?.available_languages?.join(", ") || "",
          views_count: item.views_count,
          date: item.date,
          published_at: post.published_at || "",
          updated_at: post.updated_at || "",
        });
      }

      items.push(item);
    });
  });

  return {
    items: items.sort((a, b) => b.date.localeCompare(a.date)),
    videos,
    loading: false,
    error: errors.join("\n"),
    failedTypes,
    jobsReady: !failedTypes.includes("job"),
    jobsComplete: !failedTypes.includes("job"),
    searchReady: fullSearch && failedTypes.length === 0,
  };
}

type PortalDataContextValue = {
  data: PortalData;
  refresh: () => Promise<void>;
  revision: string | null;
};

const PortalDataContext = createContext<PortalDataContextValue | null>(null);

const PORTAL_DATA_CACHE_VERSION = 6;
const PORTAL_DATA_CACHE_MAX_AGE = 120000;

type CachedPortalData = {
  version: number;
  savedAt: number;
  items: Item[];
  videos: Video[];
};

/**
 * Keep only an anonymous, short-lived fallback snapshot for the current tab.
 * On a reload, render this snapshot immediately and revalidate it from Django.
 */
function readPortalDataCache(): CachedPortalData | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const cached = JSON.parse(raw) as Partial<CachedPortalData>;
    if (
      cached.version !== PORTAL_DATA_CACHE_VERSION ||
      !Array.isArray(cached.items) ||
      !Array.isArray(cached.videos) ||
      typeof cached.savedAt !== "number" ||
      !Number.isFinite(cached.savedAt) ||
      cached.savedAt > Date.now() ||
      Date.now() - cached.savedAt > PORTAL_DATA_CACHE_MAX_AGE
    ) {
      return null;
    }

    return {
      version: PORTAL_DATA_CACHE_VERSION,
      savedAt: cached.savedAt,
      items: cached.items as Item[],
      videos: cached.videos as Video[],
    };
  } catch {
    // Storage may be unavailable, full, or contain invalid JSON. Network
    // loading remains the source of truth and must continue normally.
    return null;
  }
}

function writePortalDataCache(data: PortalData) {
  if (typeof window === "undefined") return;

  try {
    const cached: CachedPortalData = {
      version: PORTAL_DATA_CACHE_VERSION,
      savedAt: Date.now(),
      items: data.items,
      videos: data.videos,
    };
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(cached));
  } catch {
    // A storage quota/private-mode failure must never break portal rendering.
  }
}

type PortalRevision = {
  revision: string;
  views_revision: string;
  view_counts?: Record<string, number>;
};

/**
 * One failed endpoint must not block fresh content from the other categories.
 * Keep the previous snapshot only for the category whose request failed.
 */
function mergePartialPortalData(
  current: PortalData,
  next: PortalData,
): PortalData {
  const failedTypes = new Set(next.failedTypes || []);
  const items = [
    ...current.items.filter((item) => failedTypes.has(item.type)),
    ...next.items.filter((item) => !failedTypes.has(item.type)),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return {
    ...next,
    items,
    videos: failedTypes.has("video") ? current.videos : next.videos,
    jobsReady: failedTypes.has("job") ? current.jobsReady : next.jobsReady,
    jobsComplete: failedTypes.has("job") ? false : next.jobsComplete,
  };
}

export function PortalDataProvider({
  children,
  initialData,
}: {
  children: ReactNode;
  initialData?: PortalData | null;
}) {
  const rawPathname = usePathname();
  const pathname = publicDataPath(rawPathname, process.env.NEXT_PUBLIC_PORTAL_LOCALIZED_ROUTES === "1");
  const loadPublicData = shouldLoadPublicPortalData(pathname);
  const previewRoute = isPortalPreviewRoute(pathname);
  const [data, setData] = useState<PortalData>(() => initialData ?? emptyData);
  const [revision, setRevision] = useState<string | null>(
    () => initialData?.snapshotRevision ?? null,
  );
  const loadedRevisionRef = useRef<string | null>(
    initialData?.snapshotRevision ?? null,
  );
  const viewsRevisionRef = useRef<string | null>(null);
  const hydratedRef = useRef(false);
  const initialRefreshScheduled = useRef(false);
  const initialPathname = useRef(pathname);
  const scopeRef = useRef<PortalRefreshScope | null>(getPortalRefreshScope(pathname));
  const loadedScopeRef = useRef<PortalRefreshScope | null>(initialData?.snapshotRevision ? "all" : null);

  const checkAndApply = useCallback(async (allowFallback: boolean) => {
    const scope = scopeRef.current;
    if (!scope) return;
    const fullSearch = scope === "search";
    const scopedKind = contentKinds.find(kind => kind.endpoint === scope);
    let version: PortalRevision | null = null;
    try {
      const url = new URL(getPortalApiUrl("content-revision/"));
      if (viewsRevisionRef.current)
        url.searchParams.set("views_revision", viewsRevisionRef.current);
      const response = await fetch(url, {
        cache: "no-store",
        credentials: "omit",
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok)
        throw new Error(`Revision request failed (${response.status}).`);
      const payload = (await response.json()) as PortalRevision;
      if (
        typeof payload.revision !== "string" ||
        typeof payload.views_revision !== "string" ||
        (payload.views_revision !== viewsRevisionRef.current &&
          (!payload.view_counts || typeof payload.view_counts !== "object"))
      ) {
        throw new Error("Invalid portal revision response.");
      }
      version = payload;
    } catch {
      // An older API or a transient outage must not erase the existing UI.
    }

    if (scopeRef.current !== scope) return;
    if (version) {
      setRevision(version.revision);
      if (loadedRevisionRef.current === version.revision && loadedScopeRef.current === scope) {
        if (
          version.view_counts &&
          viewsRevisionRef.current !== version.views_revision
        ) {
          const counts = version.view_counts;
          setData((current) => {
            const items = applyViewCounts(current.items, counts);
            const videos = applyViewCounts(current.videos, counts);
            return items === current.items && videos === current.videos
              ? current
              : { ...current, items, videos };
          });
        }
        viewsRevisionRef.current = version.views_revision;
        return;
      }
    } else if (!allowFallback && loadedRevisionRef.current !== null && loadedScopeRef.current === scope) {
      // Avoid repeatedly fetching every list when a background revision check fails.
      return;
    }

    // Global revision changes alone cannot prove the visible page is stale.
    // Keep existing usable content visible during catalogue revalidation.
    try {
      const nextData = await loadPortalData(AbortSignal.timeout(30000), fullSearch, scopedKind?.endpoint);
      if (scopeRef.current !== scope) return;
      if (!nextData.error && !nextData.failedTypes?.length) {
        loadedRevisionRef.current = version?.revision ?? null;
        loadedScopeRef.current = scope;
        viewsRevisionRef.current = version?.views_revision ?? null;
        // A category-only response is not a complete session fallback.
        if (!scopedKind) writePortalDataCache(nextData);
      } else {
        // A partial catalogue must not satisfy a later revision check.
        loadedRevisionRef.current = null;
        viewsRevisionRef.current = null;
      }
      setData((current) => {
        let resolved = scopedKind
          ? mergeScopedPortalData(current, nextData, scopedKind.type)
          : nextData.failedTypes?.length ? mergePartialPortalData(current, nextData) : nextData;
        if (version?.view_counts) {
          resolved = { ...resolved, items: applyViewCounts(resolved.items, version.view_counts),
            videos: applyViewCounts(resolved.videos, version.view_counts) };
        }
        const items = reuseUnchangedRows(
          current.items,
          resolved.items,
          (item) => `${item.type}:${item.id}`,
        );
        const videos = reuseUnchangedRows(
          current.videos,
          resolved.videos,
          (video) => video.id,
        );
        const failedTypes = resolved.failedTypes || [];
        if (
          items === current.items &&
          videos === current.videos &&
          !current.loading &&
          current.jobsReady === resolved.jobsReady &&
          current.jobsComplete === resolved.jobsComplete &&
          current.searchReady === resolved.searchReady &&
          current.error === nextData.error &&
          JSON.stringify(current.failedTypes || []) ===
            JSON.stringify(failedTypes)
        )
          return current;
        return {
          ...resolved,
          items,
          videos,
          loading: false,
          error: nextData.error,
          failedTypes,
        };
      });
    } catch (error) {
      if (scopeRef.current !== scope) return;
      loadedRevisionRef.current = null;
      viewsRevisionRef.current = null;
      setData((current) => ({
        ...current,
        loading: false,
        searchReady: false,
        error:
          error instanceof Error
            ? error.message
            : "Unable to load portal content.",
        failedTypes: scopedKind ? [...new Set([...(current.failedTypes || []), scopedKind.type])] : getEnabledContentKinds().map(({ type }) => type),
      }));
    }
  }, []);
  const coordinator = useMemo(
    () => createPortalRefreshCoordinator(checkAndApply),
    [checkAndApply],
  );
  const { refresh, invalidate } = coordinator;

  useLayoutEffect(() => {
    if (!loadPublicData || hydratedRef.current) return;
    hydratedRef.current = true;
    if (!initialData) {
      const cachedData = readPortalDataCache();
      if (cachedData) {
        setData({
          items: cachedData.items,
          videos: cachedData.videos,
          loading: false,
          searchReady: false,
          error: "",
        });
      }
    }
  }, [initialData, loadPublicData]);

  // A route change during an active request must queue the new scope, even
  // when the global revision is unchanged. Never apply a stale route response.
  useLayoutEffect(() => {
    const scope = getPortalRefreshScope(pathname);
    if (scopeRef.current === scope) return;
    scopeRef.current = scope;
    initialRefreshScheduled.current = true;
    if (scope) void invalidate();
  }, [pathname, invalidate]);

  // Keep the provider mounted across navigation, but ordinary admin routes do
  // not consume the public catalogue. Returning to public routes revalidates it.
  useEffect(() => {
    if (!loadPublicData) return;
    // SSR already provides visible home/video content. Let the first paint
    // settle before reconciling the background catalogue. Navigation and
    // mutation invalidation still run immediately, and a slow asset cannot
    // postpone the initial refresh indefinitely.
    if (initialRefreshScheduled.current || !shouldDeferInitialPortalRefresh(pathname, initialPathname.current, initialData)) {
      initialRefreshScheduled.current = true;
      void refresh();
      return;
    }
    let timer: number | undefined;
    const start = () => {
      if (initialRefreshScheduled.current) return;
      initialRefreshScheduled.current = true;
      window.removeEventListener("load", afterLoad);
      if (timer !== undefined) window.clearTimeout(timer);
      window.clearTimeout(deadline);
      void refresh();
    };
    const afterLoad = () => { timer = window.setTimeout(start, 1500); };
    const deadline = window.setTimeout(start, 2500);
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });
    return () => {
      window.removeEventListener("load", afterLoad);
      window.clearTimeout(deadline);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [pathname, loadPublicData, refresh, initialData]);
  useEffect(() => {
    if (!loadPublicData || previewRoute) return;
    // Focus and visibilitychange frequently fire together, and tab switching
    // can emit several resume events in quick succession. Keep mutation
    // invalidation independent so published changes are never suppressed.
    let lastResume = 0;
    const onVisible = () => {
      const now = Date.now();
      if (document.visibilityState !== "visible" || now - lastResume < 5000)
        return;
      lastResume = now;
      void refresh();
    };
    const onMutation = () => {
      if (document.visibilityState !== "visible") return;
      void invalidate();
    };
    const unsubscribe = subscribePortalDataChanges(onMutation);
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh(false);
    }, 30000);
    return () => {
      unsubscribe();
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, [loadPublicData, previewRoute, refresh, invalidate]);

  const value = useMemo(
    () => ({ data, refresh, revision }),
    [data, refresh, revision],
  );
  return (
    <PortalDataContext.Provider value={value}>
      {children}
    </PortalDataContext.Provider>
  );
}

export function usePortalData() {
  const context = useContext(PortalDataContext);
  if (!context) {
    throw new Error("usePortalData must be used inside PortalDataProvider");
  }
  return context;
}

/**
 * Category pages revalidate when entered, even when the shared provider stays
 * mounted during client-side navigation. The initial request is de-duplicated.
 */
export function useRefreshPortalDataOnMount() {
  const { refresh } = usePortalData();
  useEffect(() => {
    void refresh();
  }, [refresh]);
}
