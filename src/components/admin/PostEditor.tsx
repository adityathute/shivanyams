/* File Location: shivanyams/src/components/admin/PostEditor.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 5f11c9ccaa32f342c2b3b91736f7e003f7d1d4df
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Tools Details uses the same Jobs Details grid and SDK Select/Checkbox/Input/Textarea (4 distinct SDK types); registered calculator filtered by type, display mode stored in existing JSON, tool instructions use existing full-width translation group, independent default-language-aware expand/collapse controls for each step title, step description, guideline and separate optional translated note; row removal remaps expanded indices. Existing text retained for manual conversion; structured content stored in configuration.instructions. No admin CSS changes. Title/slug unchanged. All editor textareas reuse SDKTextarea via one local auto-sizing wrapper with existing row minima and 500px maximum; content, resize and translation reveal supported. Shared LinkedPostPicker reuses video selection design for multiple reusable tools; ToolIcon preview automatically follows registered tool. New app-local types: LinkedPostPicker, ToolIcon; existing SDK controls unchanged. Metadata grid updated in PostEditor.css; utility styles in utilities.css; Editor loading now uses the SDK Skeleton (5 distinct SDK types total) with existing responsive layout; compact version requests retain preview history. Publish is disabled for unchanged published posts and remains available for drafts or active unpublished revisions; Tools-only editor hides Full Content, Important Dates, Linked Tools, Important Links, Photo Requirements, Signature Requirements and Required Documents without changing saved data or other categories; skeleton omits the Full Content placeholder. Tools also hide Government Organization Type and Location; existing metadata grid and skeleton adapt to visible fields using PostEditor.css. Wider legacy audit/runtime checks pending. Exams: dedicated translated field and structured group/subject/fee editors reuse SDK Input/Textarea/Select and existing admin cards, grid, add/remove and language-toggle classes. Default language shown first; translations remain saved when collapsed. Two local components added; no new SDK types or CSS selectors. Existing optional dates and workflow pickers retained. Browser verification pending. Admit Card and Result editors reuse existing SDK Input/Select/Textarea and ExamTranslatedField, including default-language-first expandable translations; optional dates clear to null. No new UI types or CSS. Runtime pending. Scheme form uses existing SDK Select/Input/Textarea, translated fields and related picker. Flexible benefit rows normalized before save; existing shared post fields retained. No new UI types or CSS selectors. Runtime pending. Scheme metadata includes editable state and district/location; uses existing Post geography fields. Scheme benefit rows now sit beside the benefit description, show a count and clearer add action; only fully empty rows are omitted, so incomplete rows reach existing serializer validation. Reused SDK Input/Textarea and existing admin classes; no new UI types or CSS selectors. Runtime pending. GuideSectionEditor: 12 section types, 5 starter templates, stable IDs, section reorder, localized text/items/table cells, HTTPS image URLs; shared SDK Input/Select/Textarea and existing repeat-card/buttons/translation classes. Related picker extended to guide targets. One new app-local editor; no new admin CSS or SDK types. Runtime pending. Guide builder standalone card, compact bottom-aligned controls, template labels, empty state, controlled collapsible sections with auto-open additions and sibling reorder/remove controls, typed item labels. Existing SDK Select/Input/Textarea and native details/buttons reused; no new UI component types. Runtime pending. Lint fixes: initialize and reset linked-library loading in state initialization/category event; fetch updates remain abort-aware. Render uses state for self-link exclusion, while the existing ref remains available for immediate save/autosave identity. No UI/CSS changes. Runtime pending. SEO: upgraded existing Search Engine Information to live ten-check advisory analysis, score, effective search preview, length counters, focus as first saved related tag and Guide language-specific editable SEO metadata and preview using existing API fields. SDK Input, Textarea, Select and Search/CheckCircle/AlertCircle icons reused. Scoped PostEditor.css only; no new dependencies or data fields. Runtime pending. React G: memoized payload snapshot, exact captured serialization reused by autosave/version persistence; linked-picker lookup/search and common-mode comparison improvements. Local verification pending.
 */
"use client";

import { EMPTY, analyzePostSeo, seoTags, seoSiteUrl, type FormState, type ContentLanguage } from "./post-editor-seo";
import { ContentAuditEditorPanel } from "./ContentQualityAuditButton";
import { ArticleImageUpload } from "./ArticleImageUpload";
import { postExportFilename } from "../../lib/post-export-filename";
import { missingRelationIds } from "../../lib/missing-post-relations";
import { auditAnchor, type AuditTarget } from "./content-audit-actions";
import { PostEditorSeoAnalysis } from "./PostEditorSeoAnalysis";
import { ImportPostButton, ExportPostButton } from "./PostTransfer";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentPropsWithoutRef, type Dispatch, type SetStateAction, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { previewHref, safeDashboardReturn } from "../../lib/preview-navigation";
import { schemeGovernmentLabels, schemeCategoryLabels, schemeStatusLabels, schemeModeLabels, schemeTextFields } from "../scheme/scheme-copy";
import { Checkbox, EyeIcon, HistoryIcon, Input, ChevronDownIcon, ChevronUpIcon, SearchIcon, Select, Skeleton, DownloadIcon, Textarea as SDKTextarea } from "shivanya-ui";
import { guideSectionTypes, type GuideSection, type GuideSectionType, type GuideText, type GuideSectionItem } from "../portal/data/portal-data";
import { emptyInstructionText, isUtility, readToolInstructions, titles, toolTypes, type ToolInstructions } from "../tools/utilities";
import { ToolIcon } from "../tools/icons";
import "../tools/utilities.css";
import { API_URL, type Category } from "../portal/category/CategoryGrid";
import { adminFetch, formatCompactNumber, slugify } from "../../app/admin/admin-utils";
import "./../../styles/legacy/components/admin/PostEditor.css";

type OrganizationType = {
  value: string;
  label: string;
};
type ContentKind = {
  slug: string;
  label: string;
  api: string;
  detailKey: string;
};
type LinkInput = {
  name_en: string;
  name_mr: string;
  name_hi: string;
  group_key: string;
  action_text_en: string;
  action_text_mr: string;
  action_text_hi: string;
  url: string;
  sort_order: number;
  is_active: boolean;
};

type FAQInput = { question_en: string; question_mr: string; question_hi: string; answer_en: string; answer_mr: string; answer_hi: string; sort_order: number; is_active: boolean; };

type RequiredDocumentInput = {
  name_en: string; name_mr: string; name_hi: string;
  description_en: string; description_mr: string; description_hi: string;
  category: string; requirement: string;
  original_required: string; photocopy_required: string;
  number_of_copies: string; quantity: string;
  instructions_en: string; instructions_mr: string; instructions_hi: string;
  sort_order: number; is_active: boolean;
};
const createEmptyRequiredDocument = (sort_order: number): RequiredDocumentInput => ({
  name_en: "", name_mr: "", name_hi: "",
  description_en: "", description_mr: "", description_hi: "",
  category: "", requirement: "",
  original_required: "", photocopy_required: "",
  number_of_copies: "", quantity: "",
  instructions_en: "", instructions_mr: "", instructions_hi: "",
  sort_order, is_active: true,
});

type PhotoRequirementInput = {
  photo_type: string; photo_size: string; photo_quantity: string; photo_background: string;
  other_specifications: string; instructions_en: string; instructions_mr: string; instructions_hi: string;
  sort_order: number; is_active: boolean;
};
const createEmptyPhotoRequirement = (sort_order: number): PhotoRequirementInput => ({
  photo_type: "", photo_size: "", photo_quantity: "", photo_background: "", other_specifications: "",
  instructions_en: "", instructions_mr: "", instructions_hi: "", sort_order, is_active: true,
});

type SignatureRequirementInput = {
  signature_type: string; signature_format: string; signature_size: string; other_specifications: string;
  instructions_en: string; instructions_mr: string; instructions_hi: string;
  sort_order: number; is_active: boolean;
};
const createEmptySignatureRequirement = (sort_order: number): SignatureRequirementInput => ({
  signature_type: "", signature_format: "", signature_size: "", other_specifications: "",
  instructions_en: "", instructions_mr: "", instructions_hi: "", sort_order, is_active: true,
});


type DateInput = {
  date_type: string;
  date_format: string;
  label_en: string;
  label_mr: string;
  label_hi: string;
  date: string;
  time: string;
  start_date: string;
  end_date: string;
  month: string;
  year: string;
  month_years: { month: string; year: string }[];
  old_date: string;
  new_date: string;
  old_time: string;
  new_time: string;
  description_en: string;
  description_mr: string;
  description_hi: string;
  sort_order: number;
};

type JobPostFeeInput = {
  category_name_en: string;
  category_name_mr: string;
  category_name_hi: string;
  fee_amount: string;
  fee_note_en: string;
  fee_note_mr: string;
  fee_note_hi: string;
  sort_order: number;
};

type JobPostEducationInput = {
  qualification_en: string;
  qualification_mr: string;
  qualification_hi: string;
  sort_order: number;
};

function resolveJobVacancyTotal(posts: JobPostInput[], declared: unknown): number | null {
  const complete = posts.length > 0 && posts.every(post => post.vacancies != null);
  if (complete) return posts.reduce((total, post) => total + Number(post.vacancies), 0);
  return declared == null || declared === "" ? null : Number(declared);
}

type JobPostInput = {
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
  age_as_on_date: string;
  eligible_dob_from: string;
  eligible_dob_to: string;
  age_limit_note_en: string;
  age_limit_note_mr: string;
  age_limit_note_hi: string;
  sort_order: number;
  fees: JobPostFeeInput[];
  educations: JobPostEducationInput[];
};

const createEmptyJobPostEducation = (sort_order: number): JobPostEducationInput => ({
  qualification_en: "",
  qualification_mr: "",
  qualification_hi: "",
  sort_order,
});

const createEmptyJobPostFee = (): JobPostFeeInput => ({
  category_name_en: "",
  category_name_mr: "",
  category_name_hi: "",
  fee_amount: "",
  fee_note_en: "",
  fee_note_mr: "",
  fee_note_hi: "",
  sort_order: 0,
});

const createEmptyJobPost = (sort_order: number): JobPostInput => ({
  post_number: "",
  post_name_en: "",
  post_name_mr: "",
  post_name_hi: "",
  department_en: "",
  department_mr: "",
  department_hi: "",
  vacancies: null,
  educational_qualification_en: "",
  educational_qualification_mr: "",
  educational_qualification_hi: "",
  age_criteria_type: "",
  age_min: null,
  age_max: null,
  age_as_on_date: "",
  eligible_dob_from: "",
  eligible_dob_to: "",
  age_limit_note_en: "",
  age_limit_note_mr: "",
  age_limit_note_hi: "",
  sort_order,
  fees: [],
  educations: [],
});

const DATE_TYPE_OPTIONS = [
  "application_start",
  "application_end",
  "fee_last_date",
  "correction_window",
  "application_reopening",
  "preliminary_exam",
  "main_exam",
  "other_exam",
  "exam_date",
  "admit_card",
  "answer_key",
  "objection_window",
  "result",
  "interview",
  "physical_test",
  "document_verification",
  "notification",
  "exam_city",
  "skill_test",
  "counselling",
  "other",
] as const;

// Category-specific suggested dates; the full list remains available for legacy/rare cases.
const DATE_TYPES_BY_CATEGORY: Record<string, readonly string[]> = {
  jobs: ["notification", "application_start", "application_end", "fee_last_date", "correction_window", "application_reopening", "exam_date", "admit_card", "result", "interview", "document_verification", "other"],
  exams: ["notification", "application_start", "application_end", "fee_last_date", "correction_window", "exam_city", "preliminary_exam", "main_exam", "exam_date", "admit_card", "answer_key", "objection_window", "result", "other"],
  "admit-cards": ["admit_card", "exam_date", "exam_city", "other"],
  results: ["result", "answer_key", "objection_window", "document_verification", "interview", "counselling", "other"],
  schemes: ["notification", "application_start", "application_end", "other"],
  guides: ["other"],
};

const DATE_FORMAT_OPTIONS = [
  { value: "single", label: "Single date" },
  { value: "range", label: "Date range" },
  { value: "month_year", label: "Month and year" },
  { value: "revised", label: "Revised date" },
  { value: "revised_with_time", label: "Revised date with time" },
  { value: "tentative", label: "Tentative date" },
  { value: "announced_later", label: "To be announced" },
] as const;

const MONTH_OPTIONS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function normalizeApiDate(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string") return String(value);

  const date = value.trim();
  if (!date) return null;

  // HTML date inputs and Django DateField use YYYY-MM-DD.
  const isoDate = date.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoDate) return isoDate[1];

  // Also handle older values stored/displayed as DD/MM/YYYY or DD-MM-YYYY.
  const localDate = date.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (localDate) {
    const [, day, month, year] = localDate;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  return date;
}

function createEmptyDate(sortOrder: number): DateInput {
  return {
    date_type: "other",
    date_format: "single",
    label_en: "",
    label_mr: "",
    label_hi: "",
    date: "",
    time: "",
    start_date: "",
    end_date: "",
    month: "",
    year: "",
    month_years: [],
    old_date: "",
    new_date: "",
    old_time: "",
    new_time: "",
    description_en: "",
    description_mr: "",
    description_hi: "",
    sort_order: sortOrder,
  };
}

function normalizeDateInput(item: Partial<DateInput>): DateInput {
  return {
    ...createEmptyDate(item.sort_order ?? 0),
    ...item,
    date_format: item.date_format || "single",
    date: item.date || "",
    time: item.time ? item.time.slice(0, 5) : "",
    start_date: item.start_date || "",
    end_date: item.end_date || "",
    month: item.month == null ? "" : String(item.month),
    year: item.year == null ? "" : String(item.year),
    month_years: (item.month_years || []).map((entry) => ({
      month: String(entry.month),
      year: String(entry.year),
    })),
    old_date: item.old_date || "",
    new_date: item.new_date || "",
    old_time: item.old_time ? item.old_time.slice(0, 5) : "",
    new_time: item.new_time ? item.new_time.slice(0, 5) : "",
  };
}
type PostVersionInfo = { id: number; version_number: number; content_version?: string; is_published: boolean; created_at: string; published_at?: string | null; payload?: PostRecord; };

type PostRecord = {
  id: number;
  status?: string;
  content_version?: string;
  slug: string;
  organization_type?: string;
  title_en: string;
  title_mr?: string;
  title_hi?: string;
  summary_en?: string;
  summary_mr?: string;
  summary_hi?: string;
  body_en?: string;
  body_mr?: string;
  body_hi?: string;
  location?: string;
  state?: string;
  country?: string;
  featured_image_url?: string;
  default_language?: string;
  meta_title_en?: string;
  meta_title_mr?: string;
  meta_title_hi?: string;
  meta_description_en?: string;
  meta_description_mr?: string;
  meta_description_hi?: string;
  meta_keywords?: string[];
  comments_enabled?: boolean;
  reactions_enabled?: boolean;
  is_featured?: boolean;
  is_active?: boolean;
  category?: Category;
  important_links?: LinkInput[];
  related_posts?: { relation_type: string; sort_order?: number; target_post_id?: number; target_missing?: boolean; post?: { id: number; title_en?: string; slug?: string } | null; target_post?: { id: number } }[];
  workflow_connections?: { direction: "parent" | "child"; post: { id: number; title_en: string; slug: string; category: { slug: string }; status: string } }[];
  faqs?: FAQInput[];
  required_documents?: RequiredDocumentInput[];
  photo_requirements?: PhotoRequirementInput[];
  signature_requirements?: SignatureRequirementInput[];
  important_dates?: DateInput[];
  job_details?: Record<string, unknown> | null;
  scheme_details?: Record<string, unknown> | null;
  examination_details?: Record<string, unknown> | null;
  admit_card_details?: Record<string, unknown> | null;
  result_details?: Record<string, unknown> | null;
  article_guide_details?: Record<string, unknown> | null;
  video_details?: Record<string, unknown> | null;
  tool_details?: Record<string, unknown> | null;
};

const KINDS: ContentKind[] = [
  { slug: "jobs", label: "Jobs", api: "jobs", detailKey: "job_details" },
  {
    slug: "schemes",
    label: "Schemes",
    api: "schemes",
    detailKey: "scheme_details",
  },
  {
    slug: "exams",
    label: "Exams",
    api: "exams",
    detailKey: "examination_details",
  },
  {
    slug: "admit-cards",
    label: "Admit Cards",
    api: "admit-cards",
    detailKey: "admit_card_details",
  },
  {
    slug: "results",
    label: "Results",
    api: "results",
    detailKey: "result_details",
  },
  {
    slug: "guides",
    label: "Guides",
    api: "guides",
    detailKey: "article_guide_details",
  },
  {
    slug: "videos",
    label: "Videos",
    api: "videos",
    detailKey: "video_details",
  },
  { slug: "tools", label: "Tools", api: "tools", detailKey: "tool_details" },
];

const DETAIL_OPTIONS: Record<string, string[]> = {
  age_criteria_type: [
    "age_range",
    "minimum_only",
    "maximum_only",
    "dob_range",
    "text_only",
  ],
  recruitment_type: [
    "regular",
    "contract",
    "apprenticeship",
    "temporary",
    "deputation",
    "other",
  ],
  application_mode: [
    "online",
    "offline",
    "both",
    "not_applicable",
    "not_required",
  ],
  government_level: ["", ...Object.keys(schemeGovernmentLabels)],
  scheme_category: ["", ...Object.keys(schemeCategoryLabels)],
  scheme_status: ["", ...Object.keys(schemeStatusLabels)],
  scheme_type: [
    "central",
    "state",
    "district",
    "education",
    "farmer",
    "employment",
    "health",
    "financial",
    "other",
  ],
  exam_type: [
    "recruitment",
    "entrance",
    "departmental",
    "competitive",
    "board",
    "university",
    "eligibility",
    "scholarship",
    "professional",
    "other",
  ],
  exam_status: ["normal", "scheduled", "postponed", "rescheduled", "cancelled", "admit_card_released", "completed", "result_declared"],
  exam_stage: ["", "single", "preliminary", "main", "practical", "other"],
  question_type: ["", "mcq", "descriptive", "mixed", "practical", "other"],
  exam_mode: ["online", "offline", "both", "other"],
  result_type: [
    "written",
    "final",
    "merit_list",
    "cut_off",
    "answer_key",
    "scorecard",
    "other",
  ],
  article_type: [
    "article",
    "how_to",
    "career",
    "preparation",
    "information",
    "document",
    "application",
    "problem_solution",
    "comparison",
    "other",
  ],
  provider: ["youtube", "vimeo", "self_hosted", "other"],
  tool_type: ["calculator", "checker", "converter", "generator", "other"],
};



type ExamRow = Record<string, unknown>;
const examLanguages: ContentLanguage[] = ["en", "mr", "hi"];
const examTextFields = [
  ["exam_name", "Examination Name", false],
  ["conducting_authority", "Conducting Authority", false],
  ["exam_languages", "Examination Languages", false],
  ["passing_marks", "Passing Marks", false],
  ["negative_marking", "Negative Marking", false],
  ["eligibility", "Eligibility", true],
  ["application_fees", "Application Fee Notes", true],
  ["exam_pattern", "Examination Pattern Notes", true],
  ["syllabus", "Syllabus", true],
  ["examination_centres", "Examination Centres", true],
  ["application_process", "How to Apply", true],
  ["instructions", "Important Instructions", true],
] as const;

const admitTextFields = [
  ["issuing_authority", "Issuing Authority", false],
  ["exam_name", "Examination Name", false],
  ["required_credentials", "Required Credentials", true],
  ["download_instructions", "How to Download Admit Card", true],
  ["important_instructions", "Important Instructions", true],
] as const;

const resultTextFields = [
  ["issuing_authority", "Issuing Authority", false],
  ["examination_name", "Examination Name", false],
  ["required_credentials", "Required Credentials", true],
  ["download_instructions", "How to Check Result", true],
  ["instructions", "Important Instructions", true],
] as const;

function workflowTextFields(api: string) {
  return api === "admit-cards" ? admitTextFields : api === "results" ? resultTextFields : [];
}

function workflowTranslations(api: string) {
  return Object.fromEntries(workflowTextFields(api).flatMap(([field]) => [field, `${field}_mr`, `${field}_hi`].map(key => [key, ""])));
}

function examRows(value: unknown): ExamRow[] {
  return Array.isArray(value) ? value as ExamRow[] : [];
}

function examNamed(row: ExamRow) {
  return examLanguages.some(language => String(row[`name_${language}`] ?? "").trim());
}

function normalizeExamDetails(details: ExamRow) {
  return {
    ...details,
    groups: examRows(details.groups).filter(examNamed).map((row, sort_order) => ({
      ...row, sort_order,
      subjects: examRows(row.subjects).filter(examNamed).map((subject, index) => ({ ...subject, sort_order: index })),
    })),
    fees: examRows(details.fees).filter(examNamed).map((row, sort_order) => ({ ...row, sort_order })),
  };
}

const guideTableTypes = new Set<GuideSectionType>(["table", "comparison"]);
const guideItemTypes = new Set<GuideSectionType>(["steps", "bullets", "checklist", "image", "gallery", "troubleshooting"]);
const guideTypeLabels: Record<string, string> = {
  article: "Article", how_to: "How-to Guide", career: "Career Guidance",
  preparation: "Exam Preparation", information: "Informational Guide",
  document: "Document Guide", application: "Application Guide",
  problem_solution: "Problem & Solution", comparison: "Comparison Guide", other: "Other",
};
const guideItemLabels: Partial<Record<GuideSectionType, string>> = {
  steps: "Step", bullets: "Point", checklist: "Checklist Item", image: "Image", gallery: "Image", troubleshooting: "Problem",
};
const guideTemplates: Record<string, [GuideSectionType, string][]> = {
  how_to: [["text", "Overview"], ["checklist", "Before You Start"], ["steps", "How to Apply"], ["warning", "Important Guidelines"]],
  document: [["text", "Overview"], ["checklist", "Required Documents"], ["table", "Document Details"], ["tips", "Useful Tips"]],
  career: [["text", "Introduction"], ["bullets", "Required Skills"], ["steps", "Learning Roadmap"], ["tips", "Career Tips"]],
  comparison: [["text", "Overview"], ["comparison", "Comparison"], ["tips", "Which One to Choose?"]],
  preparation: [["text", "Exam Overview"], ["table", "Study Plan"], ["steps", "Preparation Strategy"], ["tips", "Exam Tips"]],
};

function newGuideSection(type: GuideSectionType, title = "", language: ContentLanguage = "en"): GuideSection {
  return {
    id: crypto.randomUUID(),
    type,
    [`title_${language}`]: title,
    items: guideItemTypes.has(type) ? [{}] : [],
    columns: guideTableTypes.has(type) ? [{}, {}] : [],
    rows: guideTableTypes.has(type) ? [{ cells: [{}, {}] }] : [],
  };
}

function GuideSectionEditor({ sections, language, onChange, onImageBusy }: {
  sections: GuideSection[]; language: ContentLanguage; onChange: (sections: GuideSection[]) => void; onImageBusy: (busy: boolean) => void;
}) {
  const [sectionType, setSectionType] = useState<GuideSectionType>("text");
  const [template, setTemplate] = useState("how_to");
  const [expandedSections, setExpandedSections] = useState<string[]>([]);
  const addSections = (added: GuideSection[]) => {
    if (sections.length + added.length > 40) return;
    setExpandedSections(current => [...current, ...added.map(section => section.id)]);
    onChange([...sections, ...added]);
  };
  const addSection = () => addSections([newGuideSection(sectionType)]);
  const removeSection = (id: string) => {
    setExpandedSections(current => current.filter(value => value !== id));
    onChange(sections.filter(section => section.id !== id));
  };
  const update = (index: number, patch: Partial<GuideSection>) => onChange(sections.map((section, i) => i === index ? {...section, ...patch} : section));
  const move = (index: number, direction: number) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  const textField = (row: GuideText, field: "title" | "body", label: string, change: (value: GuideText) => void, long = false) => (
    <ExamTranslatedField field={field} label={label} row={row} language={language} long={long} onChange={(key, value) => change({...row, [key]: value})} />
  );
  return (
    <section className="post-editor-guide-builder">
      <div className="post-editor-section-heading post-editor-guide-heading">
        <div><h2>Guide Content Sections</h2><p className="post-editor-section-description">Create and organize sections according to your guide.</p></div>
        <small>{sections.length} / 40 sections</small>
      </div>
      <div className="post-editor-guide-controls">
        <Select label="Section Type" value={sectionType} size="sm" fullWidth options={Object.entries(guideSectionTypes).map(([value, label]) => ({value, label: label.en}))} onChange={event => setSectionType(event.target.value as GuideSectionType)} />
        <button type="button" className="post-editor-add-button post-editor-guide-primary" disabled={sections.length >= 40} onClick={addSection}>＋ Add Section</button>
        <Select label="Guide Template (Optional)" value={template} size="sm" fullWidth options={Object.keys(guideTemplates).map(value => ({value, label: guideTypeLabels[value]}))} onChange={event => setTemplate(event.target.value)} />
        <button type="button" className="post-editor-add-button" disabled={sections.length + guideTemplates[template].length > 40} onClick={() => addSections(guideTemplates[template].map(([type, title]) => newGuideSection(type, language === "en" ? title : "", language)))}>Apply Template</button>
      </div>
      {sections.length === 0 && <div className="post-editor-guide-empty"><strong>No sections added yet</strong><small>Add your first section or choose a guide template.</small></div>}
      {sections.map((section, index) => {
        const items = section.items || [];
        const columns = section.columns || [];
        const rows = section.rows || [];
        const changeItems = (next: GuideSectionItem[]) => update(index, {items: next});
        const changeItem = (itemIndex: number, patch: Partial<GuideSectionItem>) => changeItems(items.map((item, i) => i === itemIndex ? {...item, ...patch} : item));
        const changeCell = (rowIndex: number, columnIndex: number, value: GuideText) => update(index, {rows: rows.map((row, i) => i === rowIndex ? {cells: row.cells.map((cell, j) => j === columnIndex ? value : cell)} : row)});
        const itemLabel = guideItemLabels[section.type] || "Item";
        return (
          <div key={section.id} className="post-editor-guide-card">
            <details className="post-editor-repeat-card post-editor-collapsible" open={expandedSections.includes(section.id)} onToggle={event => {
              const open = event.currentTarget.open;
              setExpandedSections(current => open === current.includes(section.id) ? current : open ? [...current, section.id] : current.filter(id => id !== section.id));
            }}>
              <summary className="post-editor-card-summary">
                <span><strong>{index + 1}. {section[`title_${language}`] || section.title_en || section.title_mr || section.title_hi || guideSectionTypes[section.type]?.en || section.type}</strong><small>{guideSectionTypes[section.type]?.en || section.type}</small></span>
              </summary>
              <div className="post-editor-guide-fields">
              {textField(section, "title", "Section Heading (optional)", value => update(index, value))}
              {textField(section, "body", guideTableTypes.has(section.type) || guideItemTypes.has(section.type) ? "Introduction / Description (optional)" : "Section Content", value => update(index, value), true)}
              {guideItemTypes.has(section.type) && <>
                <div className="post-editor-subsection-heading">
                  <h4>{section.type === "checklist" ? "Checklist Items" : itemLabel + "s"} ({items.length})</h4>
                  <button type="button" className="post-editor-add-button" disabled={items.length >= (section.type === "image" ? 1 : 50)} onClick={() => changeItems([...items, {}])}>＋ Add {itemLabel}</button>
                </div>
                {items.map((item, itemIndex) => <div className="post-editor-repeat-card post-editor-nested-card" key={itemIndex}>
                  <div className="post-editor-subsection-heading">
                    <h4>{itemLabel} {itemIndex + 1}</h4>
                    <button type="button" className="post-editor-remove" onClick={() => changeItems(items.filter((_, i) => i !== itemIndex))}>Remove {itemLabel}</button>
                  </div>
                  {textField(item, "title", section.type === "troubleshooting" ? "Problem" : section.type === "image" || section.type === "gallery" ? "Image Alt Text / Title" : itemLabel + " Title", value => changeItem(itemIndex, value))}
                  {textField(item, "body", section.type === "troubleshooting" ? "Solution" : itemLabel + " Description", value => changeItem(itemIndex, value), true)}
                  {["steps", "image", "gallery"].includes(section.type) && <ArticleImageUpload category="guides" label="Section Image (Optional)" value={item.image_url} onChange={image_url => changeItem(itemIndex, {image_url})} onBusy={onImageBusy} />}
                </div>)}
              </>}
              {guideTableTypes.has(section.type) && <>
                <h4>Table Columns ({columns.length}/8)</h4>
                {columns.map((column, columnIndex) => <div className="post-editor-repeat-card post-editor-nested-card" key={columnIndex}>
                  {textField(column, "title", `Column ${columnIndex + 1} Heading`, value => update(index, {columns: columns.map((entry, i) => i === columnIndex ? value : entry)}))}
                  <button type="button" className="post-editor-remove" disabled={columns.length <= 1} onClick={() => update(index, {columns: columns.filter((_, i) => i !== columnIndex), rows: rows.map(row => ({cells: row.cells.filter((_, i) => i !== columnIndex)}))})}>Remove Column</button>
                </div>)}
                <button type="button" className="post-editor-add-button" disabled={columns.length >= 8} onClick={() => update(index, {columns: [...columns, {}], rows: rows.map(row => ({cells: [...row.cells, {}]}))})}>＋ Add Column</button>
                <h4>Table Rows ({rows.length}/50)</h4>
                {rows.map((row, rowIndex) => <div className="post-editor-repeat-card post-editor-nested-card" key={rowIndex}>
                  <h4>Row {rowIndex + 1}</h4>
                  {columns.map((column, columnIndex) => <div key={columnIndex}>{textField(row.cells[columnIndex] || {}, "body", column[`title_${language}`] || `Column ${columnIndex + 1}`, value => changeCell(rowIndex, columnIndex, value), true)}</div>)}
                  <button type="button" className="post-editor-remove" onClick={() => update(index, {rows: rows.filter((_, i) => i !== rowIndex)})}>Remove Row</button>
                </div>)}
                <button type="button" className="post-editor-add-button" disabled={rows.length >= 50} onClick={() => update(index, {rows: [...rows, {cells: columns.map(() => ({}))}]})}>＋ Add Row</button>
              </>}
              </div>
            </details>
            <div className="post-editor-guide-card-actions">
              <button type="button" className="post-editor-add-button" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move section ${index + 1} up`}>↑</button>
              <button type="button" className="post-editor-add-button" disabled={index === sections.length - 1} onClick={() => move(index, 1)} aria-label={`Move section ${index + 1} down`}>↓</button>
              <button type="button" className="post-editor-remove" onClick={() => removeSection(section.id)} aria-label={`Remove section ${index + 1}`}>Remove</button>
            </div>
          </div>
        );
      })}
      {sections.length > 0 && <button type="button" className="post-editor-add-button post-editor-guide-add-more" disabled={sections.length >= 40} onClick={addSection}>＋ Add Another Section ({guideSectionTypes[sectionType].en})</button>}
    </section>
  );
}

function ExamTranslatedField({ label, field, row, onChange, language, long = false, legacyEnglish = false }: {
  label: string; field: string; row: ExamRow; onChange: (key: string, value: string) => void;
  language: ContentLanguage; long?: boolean; legacyEnglish?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const languages = expanded ? [language, ...examLanguages.filter(item => item !== language)] : [language];
  return (
    <div className="post-editor-translation-group">
      <div className="post-editor-translation-heading">
        <span>{label}</span>
        <button type="button" className="post-editor-show-translations" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
          {expanded ? "− Hide other languages" : "+ Show other languages"}
        </button>
      </div>
      <div className="post-editor-grid post-editor-single-column">
        {languages.map(item => {
          const key = legacyEnglish && item === "en" ? field : `${field}_${item}`;
          const props = { label: `${label} (${item.toUpperCase()})`, value: String(row[key] ?? ""), fullWidth: true, size: "sm" as const,
            onChange: (event: { target: { value: string } }) => onChange(key, event.target.value) };
          return long ? <Textarea key={key} {...props} rows={3} /> : <Input key={key} {...props} />;
        })}
      </div>
    </div>
  );
}

function ExamStructuredFields({ details, language, update }: { details: ExamRow; language: ContentLanguage; update: (key: string, value: unknown) => void }) {
  const groups = examRows(details.groups);
  const fees = examRows(details.fees);
  const updateGroup = (index: number, change: ExamRow) => update("groups", groups.map((row, i) => i === index ? { ...row, ...change } : row));
  const updateFee = (index: number, change: ExamRow) => update("fees", fees.map((row, i) => i === index ? { ...row, ...change } : row));
  const numberValue = (value: string) => value === "" ? null : Number(value);
  const newName = { name_en: "", name_mr: "", name_hi: "" };
  return (
    <>
      {examTextFields.map(([field, label, long]) => <ExamTranslatedField key={field} field={field} label={label} row={details} onChange={update} language={language} long={long} legacyEnglish />)}
      <section className="post-editor-post-detail-section">
        <div className="post-editor-subsection-heading">
          <div><h4>Examination Groups / Papers</h4><small>Optional groups, such as PCM, PCB or Paper 1; add subjects and qualification for each.</small></div>
          <button type="button" className="post-editor-add-button" onClick={() => update("groups", [...groups, { ...newName, duration_minutes: null, subjects: [] }])}>＋ Add group</button>
        </div>
        <div className="post-editor-grid post-editor-single-column">
          {groups.map((group, index) => {
            const subjects = examRows(group.subjects);
            const changeSubjects = (rows: ExamRow[]) => updateGroup(index, { subjects: rows });
            return <div className="post-editor-repeat-card post-editor-nested-card" key={index}>
              <div className="post-editor-translation-heading"><span>Group / Paper {index + 1}</span></div>
              <ExamTranslatedField label="Group Name" field="name" row={group} language={language} onChange={(key, value) => updateGroup(index, { [key]: value })} />
              <ExamTranslatedField label="Educational Qualification" field="qualification" row={group} language={language} long onChange={(key, value) => updateGroup(index, { [key]: value })} />
              <Input label="Duration (minutes)" type="number" min={0} value={String(group.duration_minutes ?? "")} onChange={event => updateGroup(index, { duration_minutes: numberValue(event.target.value) })} fullWidth size="sm" />
              <div className="post-editor-subsection-heading"><h4>Subjects</h4><button type="button" className="post-editor-add-button" onClick={() => changeSubjects([...subjects, { ...newName, questions: null, marks: null }])}>＋ Add subject</button></div>
              {subjects.map((subject, subjectIndex) => {
                const change = (value: ExamRow) => changeSubjects(subjects.map((row, i) => i === subjectIndex ? { ...row, ...value } : row));
                return <div className="post-editor-repeat-card post-editor-nested-card" key={subjectIndex}>
                  <ExamTranslatedField label="Subject Name" field="name" row={subject} language={language} onChange={(key, value) => change({ [key]: value })} />
                  <div className="post-editor-grid post-editor-detail-grid">
                    <Input label="Questions" type="number" min={0} value={String(subject.questions ?? "")} onChange={event => change({ questions: numberValue(event.target.value) })} fullWidth size="sm" />
                    <Input label="Marks" type="number" min={0} step="0.01" value={String(subject.marks ?? "")} onChange={event => change({ marks: event.target.value || null })} fullWidth size="sm" />
                  </div>
                  <div className="post-editor-card-actions"><button type="button" className="post-editor-remove" onClick={() => changeSubjects(subjects.filter((_, i) => i !== subjectIndex))}>Remove subject</button></div>
                </div>;
              })}
              <div className="post-editor-card-actions"><button type="button" className="post-editor-remove" onClick={() => update("groups", groups.filter((_, i) => i !== index))}>Remove group</button></div>
            </div>;
          })}
        </div>
      </section>
      <section className="post-editor-post-detail-section post-editor-fees-section">
        <div className="post-editor-subsection-heading">
          <div><h4>Application Fees</h4><small>Optional category-wise fees. Leave amount blank if not announced; enter 0 for free.</small></div>
          <button type="button" className="post-editor-add-button" onClick={() => update("fees", [...fees, { ...newName, amount: null }])}>＋ Add fee</button>
        </div>
        <div className="post-editor-grid post-editor-single-column">
          {fees.map((fee, index) => <div className="post-editor-repeat-card post-editor-nested-card" key={index}>
            <ExamTranslatedField label="Fee Category" field="name" row={fee} language={language} onChange={(key, value) => updateFee(index, { [key]: value })} />
            <Input label="Amount (₹)" type="number" min={0} step="0.01" value={String(fee.amount ?? "")} onChange={event => updateFee(index, { amount: event.target.value || null })} fullWidth size="sm" />
            <ExamTranslatedField label="Fee Description" field="description" row={fee} language={language} long onChange={(key, value) => updateFee(index, { [key]: value })} />
            <div className="post-editor-card-actions"><button type="button" className="post-editor-remove" onClick={() => update("fees", fees.filter((_, i) => i !== index))}>Remove fee</button></div>
          </div>)}
        </div>
      </section>
    </>
  );
}

type PostInfoFieldGroup = "title" | "summary" | "body";

function normalizeAdminCategorySlug(slug: string) {
  const normalized = slug.trim().toLowerCase().replace(/[_\s]+/g, "-");
  if (normalized === "examination" || normalized === "exam") return "exams";
  if (normalized === "articles-guides" || normalized === "article-guide") return "guides";
  return normalized;
}

function detailKeyFor(api: string) {
  return KINDS.find((item) => item.api === api)?.detailKey ?? "job_details";
}

function detailTemplate(api: string): Record<string, unknown> {
  if (api === "jobs")
    return {
      advertisement_no: "",
      recruitment_type: "regular",
      total_vacancies: null,
      department: "",
      designation: "",
      post_details: "",
      education_mode: "per_post",
      age_mode: "per_post",
      fee_mode: "per_post",
      educational_qualification: "",
      educational_qualification_en: "",
      educational_qualification_mr: "",
      educational_qualification_hi: "",
      age_criteria_type: "age_range",
      age_min: null,
      age_max: null,
      age_as_on_date: "",
      eligible_dob_from: "",
      eligible_dob_to: "",
      age_limit_note_en: "",
      age_limit_note_mr: "",
      age_limit_note_hi: "",
      application_fee: "",
      application_fee_note_en: "",
      application_fee_note_mr: "",
      application_fee_note_hi: "",
      application_mode: "online",
      apply_url: "",
      apply_email: "",
      applications_open: true,
      selection_process: "",
      exam_pattern: "",
      syllabus: "",
      physical_test_details: "",
      interview_details: "",
      official_notification_url: "",
      official_website: "",
      posts: [],
    };
  if (api === "schemes")
    return {
      scheme_type: "other",
      government_level: "",
      scheme_category: "",
      scheme_status: "",
      ...Object.fromEntries(schemeTextFields.flatMap(([field]) => [field, field + "_mr", field + "_hi"].map(key => [key, ""]))),
      benefit_rows: [],
      application_mode: "online",
      application_url: "",
      official_website: "",
      helpline_number: "",
      support_email: "",
      guidelines_url: "",
    };
  if (api === "exams")
    return {
      exam_type: "recruitment",
      exam_stage: "",
      application_mode: "",
      question_type: "",
      exam_status: "normal",
      groups: [],
      fees: [],
      ...Object.fromEntries(["exam_name", "conducting_authority", "exam_languages", "passing_marks", "negative_marking"].flatMap(key => ["mr", "hi"].map(language => [`${key}_${language}`, ""]))),
      academic_year: "",
      exam_languages: "",
      eligibility: "",
      application_fees: "",
      application_process: "",
      examination_centres: "",
      eligibility_mr: "",
      eligibility_hi: "",
      application_fees_mr: "",
      application_fees_hi: "",
      application_process_mr: "",
      application_process_hi: "",
      examination_centres_mr: "",
      examination_centres_hi: "",
      exam_pattern_mr: "",
      exam_pattern_hi: "",
      syllabus_mr: "",
      syllabus_hi: "",
      instructions_mr: "",
      instructions_hi: "",
      exam_mode: "other",
      exam_name: "",
      conducting_authority: "",
      exam_duration_minutes: null,
      total_marks: null,
      passing_marks: "",
      negative_marking: "",
      exam_pattern: "",
      syllabus: "",
      instructions: "",
      official_website: "",
    };
  if (api === "admit-cards")
    return {
      academic_year: "",
      exam_stage: "",
      release_date: null,
      examination_date: null,
      download_url: "",
      login_url: "",
      official_website: "",
      ...workflowTranslations(api),
    };
  if (api === "results")
    return {
      result_type: "other",
      academic_year: "",
      exam_stage: "",
      examination_date: null,
      result_date: null,
      result_url: "",
      merit_list_url: "",
      cut_off_url: "",
      scorecard_url: "",
      official_website: "",
      ...workflowTranslations(api),
    };
  if (api === "guides")
    return {
      article_type: "article",
      reading_time_minutes: null,
      source_name: "",
      source_url: "",
      sections: [],
    };
  if (api === "videos")
    return {
      provider: "youtube",
      video_url: "",
      embed_url: "",
      thumbnail_url: "",
      upload_date: null,
      upload_datetime: "",
      duration_seconds: null,
      available_languages: ["en"],
    };
  return {
    tool_type: "calculator",
    tool_key: "",
    instructions_en: "",
    instructions_mr: "",
    instructions_hi: "",
    configuration: { display_mode: "page" },
    is_interactive: true,
  };
}

const ADMIN_TEXTAREA_MAX_HEIGHT = 500;

// Reuse the SDK control and its existing row-based minimum height.
// Measure on mount, value changes and width changes (including revealed languages).
function Textarea(props: ComponentPropsWithoutRef<typeof SDKTextarea>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const resize = useCallback(() => {
    const field = ref.current;
    if (!field || field.getBoundingClientRect().width === 0) return;
    field.style.height = "auto";
    field.style.overflowY = "hidden";
    const borderHeight = field.offsetHeight - field.clientHeight;
    const height = Math.min(ADMIN_TEXTAREA_MAX_HEIGHT, Math.max(field.offsetHeight, field.scrollHeight + borderHeight));
    field.style.height = `${height}px`;
    field.style.overflowY = field.scrollHeight > field.clientHeight ? "auto" : "hidden";
  }, []);

  useLayoutEffect(() => {
    resize();
  }, [resize, props.value, props.defaultValue, props.rows, props.size]);

  useEffect(() => {
    const field = ref.current;
    if (!field) return;
    let width = field.getBoundingClientRect().width;
    const observer = new ResizeObserver(() => {
      const nextWidth = field.getBoundingClientRect().width;
      if (nextWidth !== width) {
        width = nextWidth;
        resize();
      }
    });
    observer.observe(field);
    let active = true;
    void document.fonts?.ready.then(() => { if (active) resize(); });
    return () => { active = false; observer.disconnect(); };
  }, [resize]);

  return <SDKTextarea {...props} ref={ref} style={{ ...props.style, maxHeight: ADMIN_TEXTAREA_MAX_HEIGHT }} />;
}

type EditorLibraryRow = {
  id: number; slug: string; title_en: string; category__slug: string;
  status: string; is_active: boolean; published_at: string | null;
  featured_image_url: string | null; tool_details__tool_key: string | null;
};

type LinkedPostOption = { id: number; title_en: string; toolKey?: string | null; isActive?: boolean };

function LinkedPostPicker({ kind, options, selectedIds, setSelectedIds, error, loading = false, parent = false }: {
  kind: "video" | "tool" | "job" | "admit_card" | "result" | "examination" | "related" | "suggested";
  options: LinkedPostOption[];
  selectedIds: number[];
  setSelectedIds: Dispatch<SetStateAction<number[]>>;
  error?: string;
  loading?: boolean;
  parent?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const isTool = kind === "tool";
  const names = { video: "Videos", tool: "Tools", job: "Jobs", admit_card: "Admit Cards", result: "Results", examination: "Exams", related: "Related Posts", suggested: "Suggested Posts" };
  const plural = names[kind].toLowerCase();
  const available = useMemo(() => options.filter(item => item.isActive !== false), [options]);
  const matches = useMemo(() => {
    if (!open) return [];
    const query = search.trim().toLowerCase();
    return available.filter(item => item.title_en.toLowerCase().includes(query));
  }, [available, open, search]);
  const optionsById = useMemo(() => {
    const byId = new Map<number, LinkedPostOption>();
    for (const option of options) if (!byId.has(option.id)) byId.set(option.id, option);
    return byId;
  }, [options]);
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  return (
    <section className="post-editor-videos">
      <div className="post-editor-section-heading">
        <div>
          <h2>{parent ? `Parent ${{job:"Job", examination:"Exam", admit_card:"Admit Card", result:"Result", tool:"Tool", video:"Video", related:"Post", suggested:"Post"}[kind]} (Optional)` : kind === "video" ? "Videos" : kind === "suggested" ? "Suggested Posts" : `Linked ${names[kind]}`}</h2>
          <p className="post-editor-section-description">{parent ? "Select an existing published parent. Leave empty for an independent post." : `Link existing ${kind} posts to this post. The same ${kind} can be reused on multiple posts.`}</p>
        </div>
        <span className="post-editor-video-count">{selectedIds.length} selected</span>
      </div>
      <div className="post-editor-video-selected">
        {selectedIds.length ? selectedIds.map(id => {
          const item = optionsById.get(id);
          return (
            <div className="post-editor-video-selected-row" key={id}>
              {isTool && <ToolIcon toolKey={item?.toolKey} />}
              {kind === "suggested" && <button type="button" disabled={selectedIds[0] === id} onClick={() => setSelectedIds(current => { const next = [...current]; const index = next.indexOf(id); if (index > 0) [next[index - 1], next[index]] = [next[index], next[index - 1]]; return next; })}>↑</button>}
              <span className="post-editor-video-selected-title">{item?.title_en || `${names[kind]} #${id}`}</span>
              <button type="button" className="post-editor-video-remove" aria-label={`Remove ${item?.title_en || "selected " + kind}`} onClick={() => setSelectedIds(current => current.filter(value => value !== id))}>Remove</button>
            </div>
          );
        }) : <p className="post-editor-video-empty">No {plural} selected yet.</p>}
      </div>
      <div className="post-editor-video-picker">
        <button type="button" className="post-editor-video-picker-toggle" aria-expanded={open} onClick={() => { setOpen(current => !current); setSearch(""); }}>
          <span>{open ? `Close ${kind} selector` : parent ? `Select parent ${kind === "job" ? "Job" : kind === "admit_card" ? "Admit Card" : "Exam"}` : `＋ Add ${plural}`}</span>{open ? <ChevronUpIcon size={16} decorative/> : <ChevronDownIcon size={16} decorative/>}
        </button>
        {open && (
          <div className="post-editor-video-dropdown">
            {error ? <p role="alert" className="post-editor-video-empty">{error}</p> : loading ? <p className="post-editor-video-empty" role="status">Loading {plural}...</p> : available.length ? (
              <>
                <input type="search" className="post-editor-video-search" value={search} onChange={event => setSearch(event.target.value)} placeholder={`Search ${plural}...`} aria-label={`Search ${plural}`} />
                <div className="post-editor-video-options" role="group" aria-label={`Available ${plural}`}>
                  {matches.map(item => {
                    const selected = selectedIdSet.has(item.id);
                    return (
                      <button type="button" className={`post-editor-video-option${selected ? " is-selected" : ""}`} key={item.id} aria-pressed={selected} onClick={() => { setSelectedIds(current => current.includes(item.id) ? current.filter(id => id !== item.id) : parent ? [item.id] : [...current, item.id]); if (parent) setOpen(false); }}>
                        <span className="post-editor-video-option-check" aria-hidden="true">{selected ? "✓" : ""}</span>
                        {isTool && <ToolIcon toolKey={item.toolKey} />}
                        <span className="post-editor-video-option-title">{item.title_en}</span>
                        <span className="post-editor-video-option-state">{selected ? "Selected" : "Add"}</span>
                      </button>
                    );
                  })}
                  {!matches.length && <p className="post-editor-video-empty">No {plural} match your search.</p>}
                </div>
              </>
            ) : <p className="post-editor-video-empty">No active {kind} posts found. Create a post under {names[kind]} first, then return here to link it.</p>}
          </div>
        )}
      </div>
    </section>
  );
}

export function PostEditorSkeleton({ isTools = false }: { isTools?: boolean } = {}) {
  const field = (height = 32) => (
    <div style={{ display: "grid", gap: 5, minWidth: 0 }}>
      <Skeleton width="42%" height={11} />
      <Skeleton variant="rounded" width="100%" height={height} borderRadius={6} />
    </div>
  );
  return (
    <main className="post-editor-page" role="status" aria-label="Loading post editor" aria-busy="true">
      <div className="post-editor-shell" aria-hidden="true">
        <header className="post-editor-header">
          <div style={{ display: "grid", gap: 8, minWidth: 0, width: "min(100%, 420px)" }}>
            <Skeleton width={140} height={10} />
            <Skeleton width={140} height={30} />
            <Skeleton width="90%" height={13} />
          </div>
          <div className="post-editor-header-actions">
            <div className="post-editor-status-row"><Skeleton width={110} height={12}/><Skeleton width={96} height={24} borderRadius={6}/></div>
            <div className="post-editor-history-controls"><Skeleton width={142} height={34} borderRadius={7}/><Skeleton width={90} height={34} borderRadius={7}/></div>
          </div>
        </header>
        <div className="post-editor-form">
          <section>
            <Skeleton width={132} height={16} />
            <div className="post-editor-grid post-editor-meta-row">
              {Array.from({ length: isTools ? 2 : 4 }, (_, index) => <div key={index}>{field()}</div>)}
            </div>
            {(isTools ? [0, 1] : [0, 1, 2]).map((index) => (
              <div className="post-editor-translation-group" key={index}>
                <div className="post-editor-translation-heading">
                  <Skeleton width={index === 1 ? 115 : 80} height={12} />
                  <Skeleton width={130} height={29} borderRadius={6} />
                </div>
                <div className={`post-editor-grid ${index === 0 ? "post-editor-title-grid" : "post-editor-single-column"}`}>
                  {field(index === 0 ? 32 : index === 1 ? 98 : 188)}
                  {index === 0 && field()}
                </div>
              </div>
            ))}
            <div className="post-editor-grid post-editor-single-column">{field()}</div>
          </section>
        </div>
      </div>
    </main>
  );
}

export type StaffEditorEvent = {id:number; action:string; content_version:string; created_at:string; actor_label?:string; note?:string};

export type StaffEditorConfig = {
  categories: string[];
  initialPost?: Record<string, unknown>;
  submissionId?: number;
  revision?: number;
  targetId?: number;
  baseToken?: string;
  contentVersion?: string;
  status?: string;
  events?: StaffEditorEvent[];
  reviewNote?: string;
  canSubmit: boolean;
  canImport?: boolean;
  canExport?: boolean;
};

export default function PostEditor({
  initialKind = "jobs",
  editSlug,
  staffEditor,
  returnHref,
  sidebarStatus,
  sidebarPage,
}: {
  initialKind?: string;
  editSlug?: string;
  staffEditor?: StaffEditorConfig;
  returnHref?: string | null;
  sidebarStatus?: string;
  sidebarPage?: number;
}) {
  const router = useRouter();
  const editing = Boolean(editSlug || staffEditor?.initialPost);
  const staffMode = Boolean(staffEditor);
  const staffSubmissionRef = useRef(staffEditor?.submissionId);
  const staffRevisionRef = useRef(staffEditor?.revision);
  const [staffRevision, setStaffRevision] = useState(staffEditor?.revision);
  const [staffDraftId,setStaffDraftId] = useState(staffEditor?.submissionId);
  const [staffEvents,setStaffEvents] = useState<StaffEditorEvent[]>(staffEditor?.events ?? []);
  const [staffReviewNote,setStaffReviewNote] = useState(staffEditor?.reviewNote ?? "");
  const [serverContentVersion,setServerContentVersion] = useState<string>();
  const [staffVersion,setStaffVersion] = useState(staffEditor?.contentVersion || "0.01");
  const backHref = safeDashboardReturn(returnHref??null,staffMode,staffMode?"/staff/submissions":"/admin");
  const [categories, setCategories] = useState<Category[]>([]);
  const [kind, setKind] = useState(
    KINDS.find((item) => item.api === initialKind) ?? KINDS[0],
  );
  const isTools = kind.api === "tools";
  const [form, setForm] = useState<FormState>(EMPTY);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [seoPreviewLanguage, setSeoPreviewLanguage] = useState<ContentLanguage>("en");
  const [details, setDetails] = useState<Record<string, unknown>>(
    detailTemplate(initialKind),
  );
  const [importantLinks, setImportantLinks] = useState<LinkInput[]>([]);
  const [availableVideos, setAvailableVideos] = useState<{ id: number; title_en: string; slug: string; featured_image_url?: string }[]>([]);
  const [selectedVideoIds, setSelectedVideoIds] = useState<number[]>([]);
  const [availableTools, setAvailableTools] = useState<LinkedPostOption[]>([]);
  const [selectedToolIds, setSelectedToolIds] = useState<number[]>([]);
  const [toolLibraryError, setToolLibraryError] = useState("");
  const [toolLibraryLoading, setToolLibraryLoading] = useState(true);
  const [otherRelations, setOtherRelations] = useState<{ target_post_id: number; relation_type: string; sort_order: number }[]>([]);
  const [workflowConnections, setWorkflowConnections] = useState<NonNullable<PostRecord["workflow_connections"]>>([]);
  const parentKinds: ("job" | "examination" | "admit_card")[] = kind.api === "exams" ? ["job"] : kind.api === "admit-cards" ? ["examination"] : kind.api === "results" ? ["admit_card", "examination"] : [];
  const [examLibraries, setExamLibraries] = useState<Partial<Record<"job" | "admit_card" | "result" | "examination" | "related", LinkedPostOption[]>>>({});
  const [examLibraryLoading, setExamLibraryLoading] = useState(() => ["exams", "admit-cards", "results", "schemes", "guides"].includes(kind.api));
  const [examLibraryError, setExamLibraryError] = useState("");
  const [postLibrary, setPostLibrary] = useState<EditorLibraryRow[]>([]);
  const [libraryState, setLibraryState] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    const controller = new AbortController();
    void adminFetch(`${API_URL}${staffMode ? "/staff/editor/library/" : "/admin/post-listing/?library=1"}`, { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Unable to load linked posts.");
        const rows: unknown = await response.json();
        if (!Array.isArray(rows)) throw new Error("Invalid post library.");
        if (!controller.signal.aborted) {
          setPostLibrary(rows as EditorLibraryRow[]);
          setLibraryState("ready");
        }
      })
      .catch(() => { if (!controller.signal.aborted) setLibraryState("error"); });
    return () => controller.abort();
  }, [staffMode]);

  useEffect(() => {
    const categories = kind.api === "exams" ? [["job", "jobs"]] as const
      : kind.api === "admit-cards" ? [["examination", "exams"]] as const
      : kind.api === "results" ? [["admit_card", "admit-cards"], ["examination", "exams"]] as const : kind.api === "schemes" ? [["related", "schemes"], ["related", "guides"]] as const : kind.api === "guides" ? [["related", "guides"], ["related", "schemes"], ["related", "jobs"], ["related", "exams"], ["related", "admit-cards"], ["related", "results"]] as const : [];
    if (!categories.length) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      if (libraryState === "loading") return;
      if (libraryState === "error") {
        setExamLibraryError("Unable to load related posts. Refresh to retry.");
        setExamLibraryLoading(false);
        return;
      }
      const result: Partial<Record<"job" | "admit_card" | "result" | "examination" | "related", LinkedPostOption[]>> = {};
      for (const [type, endpoint] of categories) {
        const options = postLibrary.filter(item => item.category__slug === endpoint).map(item => ({
          id: item.id, title_en: item.title_en || item.slug,
          isActive: item.is_active !== false && item.status === "published" && Boolean(item.published_at),
        }));
        result[type] = [...(result[type] || []), ...options];
      }
      setExamLibraries(result);
      setExamLibraryError("");
      setExamLibraryLoading(false);
    });
    return () => { active = false; };
  }, [kind.api, libraryState, postLibrary]);
  function updateExamRelations(type: string, action: SetStateAction<number[]>) {
    setOtherRelations(current => {
      const old = current.filter(row => row.relation_type === type).map(row => row.target_post_id);
      const ids = typeof action === "function" ? action(old) : action;
      // Selecting either result parent clears the other parent type.
      const replacedTypes = ids.length && kind.api === "results" && ["admit_card", "examination"].includes(type) ? ["admit_card", "examination"] : [type];
      return [...current.filter(row => !replacedTypes.includes(row.relation_type)), ...[...new Set(ids)].slice(0, type === "suggested" ? 8 : undefined).map((id, index) => ({target_post_id:id, relation_type:type, sort_order:index}))];
    });
  }
  const [faqs, setFaqs] = useState<FAQInput[]>([]);
  const [requiredDocuments, setRequiredDocuments] = useState<RequiredDocumentInput[]>([]);
  const [photoRequirements, setPhotoRequirements] = useState<PhotoRequirementInput[]>([]);
  const [signatureRequirements, setSignatureRequirements] = useState<SignatureRequirementInput[]>([]);
  const [expandedRequiredDocumentLanguages, setExpandedRequiredDocumentLanguages] = useState<number[]>([]);
  const [expandedFaqQuestionLanguages, setExpandedFaqQuestionLanguages] = useState<number[]>([]);
  const [expandedFaqAnswerLanguages, setExpandedFaqAnswerLanguages] = useState<number[]>([]);
  const [importantDates, setImportantDates] = useState<DateInput[]>([]);
  const [showAllDateTypes, setShowAllDateTypes] = useState(false);

  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [removedRelationIds, setRemovedRelationIds] = useState<number[]>([]);
  const [invalidRelationIds, setInvalidRelationIds] = useState<number[]>([]);
  const [autosaveState, setAutosaveState] = useState<"idle" | "unsaved" | "saving" | "saved" | "error">("idle");
  const [autosaveBusy, setAutosaveBusy] = useState(false);
  const [autosaveRevision, setAutosaveRevision] = useState(0);
  const [postStatus, setPostStatus] = useState("draft");
  const [postCreated, setPostCreated] = useState(false);
  const [postVersions, setPostVersions] = useState<PostVersionInfo[]>([]);
  const adminRevisionRef = useRef<number | null>(null);
  const postIdRef = useRef<number | null>(null);
  const [renderedPostId, setRenderedPostId] = useState<number | null>(null);
  const currentSlugRef = useRef(editSlug || "");
  const versionHistoryRef = useRef<HTMLDetailsElement | null>(null);
  const lastSavedSnapshotRef = useRef("");
  const actionSnapshotRef = useRef<string | null>(null);
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState("");
  const [actionSnapshot, setActionSnapshot] = useState<string | null>(null);
  const [actionBaselineReady, setActionBaselineReady] = useState(false);
  const autosaveInitializedRef = useRef(false);
  const saveInFlightRef = useRef(false);
  const pendingSaveRef = useRef(false);
  const [notice, setNotice] = useState("");
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  useEffect(() => {
    const closeVersionHistoryOnOutsideClick = (event: PointerEvent) => {
      const dropdown = versionHistoryRef.current;
      if (dropdown?.open && event.target instanceof Node && !dropdown.contains(event.target)) {
        dropdown.open = false;
      }
    };

    document.addEventListener("pointerdown", closeVersionHistoryOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeVersionHistoryOnOutsideClick);
  }, []);

  const [organizationType, setOrganizationType] = useState("");
  const [activeLanguage, setActiveLanguage] = useState<ContentLanguage>("en");
  const [postInfoLanguages, setPostInfoLanguages] = useState<Record<PostInfoFieldGroup, ContentLanguage[]>>({ title: ["en"], summary: ["en"], body: ["en"] });
  const [commonEducationLanguages, setCommonEducationLanguages] = useState<ContentLanguage[]>(["en"]);
  const [expandedPostLanguages, setExpandedPostLanguages] = useState<number[]>([]);
  const [expandedDepartmentLanguages, setExpandedDepartmentLanguages] = useState<number[]>([]);
  const [expandedEducationLanguages, setExpandedEducationLanguages] = useState<string[]>([]);
  const [expandedAgeLanguages, setExpandedAgeLanguages] = useState<number[]>([]);
  const [expandedApplicationFeeLanguages, setExpandedApplicationFeeLanguages] = useState(false);
  const [expandedToolStepTitleLanguages, setExpandedToolStepTitleLanguages] = useState<number[]>([]);
  const [expandedToolStepDescriptionLanguages, setExpandedToolStepDescriptionLanguages] = useState<number[]>([]);
  const [expandedToolGuidelineLanguages, setExpandedToolGuidelineLanguages] = useState<number[]>([]);
  const [expandedToolNoteLanguages, setExpandedToolNoteLanguages] = useState(false);
  const [expandedFeeCategoryLanguages, setExpandedFeeCategoryLanguages] = useState<string[]>([]);
  const [expandedFeeNoteLanguages, setExpandedFeeNoteLanguages] = useState<string[]>([]);
  const [expandedImportantDateLanguages, setExpandedImportantDateLanguages] = useState<number[]>([]);
  const [expandedImportantDateDescriptionLanguages, setExpandedImportantDateDescriptionLanguages] = useState<number[]>([]);
  const [expandedImportantLinkTitleLanguages, setExpandedImportantLinkTitleLanguages] = useState<string[]>([]);
  const [expandedImportantLinkActionLanguages, setExpandedImportantLinkActionLanguages] = useState<string[]>([]);

  const activeCategory = useMemo(
    () => categories.find((item) => normalizeAdminCategorySlug(item.slug) === normalizeAdminCategorySlug(kind.slug)),
    [categories, kind],
  );

  const [organizationTypes, setOrganizationTypes] = useState<
    OrganizationType[]
  >([]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active || libraryState === "loading") return;
      if (libraryState === "error") {
        setToolLibraryError("Unable to load tool posts. Refresh the editor to try again.");
        setToolLibraryLoading(false);
        return;
      }
      setAvailableTools(postLibrary.filter(item => item.category__slug === "tools").map(item => ({
        id: item.id, title_en: item.title_en || "Untitled tool",
        toolKey: item.tool_details__tool_key || undefined, isActive: item.is_active !== false,
      })));
      setAvailableVideos(postLibrary.filter(item => item.category__slug === "videos" && item.is_active !== false).map(item => ({
        id: item.id, title_en: item.title_en || "Untitled video",
        slug: item.slug, featured_image_url: item.featured_image_url || "",
      })));
      setToolLibraryLoading(false);
    });
    return () => { active = false; };
  }, [libraryState, postLibrary]);

  useEffect(() => {
    const controller = new AbortController();

    const loadOrganizationTypes = async () => {
      try {
        const response = await adminFetch(`${API_URL}${staffMode ? "/staff/editor/organization-types/" : "/admin/organization-types/"}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to load organization types");
        }

        const data = await response.json();
        setOrganizationTypes(data);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Organization types error:", error);
        }
      }
    };

    loadOrganizationTypes();

    return () => controller.abort();
  }, [staffMode]);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`${API_URL}/categories/`, {
          signal: controller.signal,
        });
        if (!response.ok)
          throw new Error(`Category request failed (${response.status}).`);
        const payload = await response.json();
        const list: Category[] = Array.isArray(payload)
          ? payload
          : (payload.results ?? []);
        setCategories(
          list.filter((item) => (item.is_active ?? item.active ?? false) && (!staffEditor || staffEditor.categories.includes(item.slug))),
        );
      } catch (error) {
        if (!controller.signal.aborted)
          setNotice(
            error instanceof Error
              ? error.message
              : "Unable to load categories.",
          );
      }
    }
    void load();
    return () => controller.abort();
  }, [staffEditor]);

  useEffect(() => {
    if (!editSlug && !staffEditor?.initialPost) {
      const template = detailTemplate(kind.api);
      let active = true;
      queueMicrotask(() => { if (active) setDetails(template); });
      return () => { active = false; };
    }
    const controller = new AbortController();
    async function loadPost() {
      try {
        let record: PostRecord;
        if (staffEditor?.initialPost) {
          record = {...staffEditor.initialPost, status: staffEditor.status || "draft"} as unknown as PostRecord;
          currentSlugRef.current = record.slug;
        } else {
        const response = await adminFetch(
          `${API_URL}/admin/content/${kind.api}/${editSlug}/`,
          { signal: controller.signal },
        );
        const payload = await response.json();
        if (!response.ok)
          throw new Error(
            payload.detail || `Unable to load post (${response.status}).`,
          );
        record = payload as PostRecord;
        setWorkflowConnections(record.workflow_connections || []);
        postIdRef.current = record.id;
        setRenderedPostId(record.id);
        currentSlugRef.current = record.slug;
        const versionsResponse = await adminFetch(`${API_URL}/admin/content/${record.id}/versions/?compact=1`, { signal: controller.signal });
        if (!versionsResponse.ok) throw new Error("Unable to load saved versions. Reload before editing.");
        if (versionsResponse.ok) {
          const versions = await versionsResponse.json() as PostVersionInfo[];
          adminRevisionRef.current = Math.max(0, ...versions.map(version => version.version_number));
          setPostVersions(versions);
          const publishedVersionNumber = Math.max(0, ...versions.filter((version) => version.is_published).map((version) => version.version_number));
          const workingVersion = versions.find((version) => !version.is_published && version.version_number > publishedVersionNumber && version.payload);
          if (workingVersion?.payload) {
            // Open the unpublished working copy in the editor, while the public post remains unchanged.
            record = { ...record, ...workingVersion.payload, id: record.id, status: record.status, slug: record.slug };
          }
        }
        }
        setServerContentVersion(record.content_version);
        setPostStatus(record.status || "draft");
        setOrganizationType(record.organization_type || "");
        setSlugManuallyEdited(staffMode);
        const defaultLanguage = (record.default_language || "en") as ContentLanguage;
        setActiveLanguage(defaultLanguage);
        setPostInfoLanguages({ title: [defaultLanguage], summary: [defaultLanguage], body: [defaultLanguage] });
        setCommonEducationLanguages([defaultLanguage]);
        setExpandedToolStepTitleLanguages([]);
        setExpandedToolStepDescriptionLanguages([]);
        setExpandedToolGuidelineLanguages([]);
        setExpandedToolNoteLanguages(false);
        setForm({
          ...EMPTY,
          title_en: record.title_en || "",
          title_mr: record.title_mr || "",
          title_hi: record.title_hi || "",
          slug: record.slug || "",
          summary_en: record.summary_en || "",
          summary_mr: record.summary_mr || "",
          summary_hi: record.summary_hi || "",
          body_en: record.body_en || "",
          body_mr: record.body_mr || "",
          body_hi: record.body_hi || "",
          location: record.location || "",
          state: record.state || "",
          country: record.country || "India",
          featured_image_url: record.featured_image_url || "",
          default_language: record.default_language || "en",
          meta_title_en: record.meta_title_en || "",
          meta_title_mr: record.meta_title_mr || "",
          meta_title_hi: record.meta_title_hi || "",
          meta_description_en: record.meta_description_en || "",
          meta_description_mr: record.meta_description_mr || "",
          meta_description_hi: record.meta_description_hi || "",
          meta_keywords: "",
          comments_enabled: record.comments_enabled !== false,
          reactions_enabled: record.reactions_enabled !== false,
          is_featured: record.is_featured ?? false,
          is_active: record.is_active ?? true,
        });
        setTags(Array.isArray(record.meta_keywords) ? record.meta_keywords.filter(Boolean) : []);
        setTagInput("");
        const deletedIds = (record.related_posts || []).filter(item => item.target_missing === true).map(item => Number(item.target_post_id ?? item.target_post?.id ?? item.post?.id)).filter(id => Number.isSafeInteger(id) && id > 0);
        setRemovedRelationIds([...new Set(deletedIds)]);
        setInvalidRelationIds([]);
        const linkedRelations = (record.related_posts || []).filter(item => item.target_missing !== true).map(item => ({
          target_post_id: Number(item.post?.id ?? item.target_post?.id ?? item.target_post_id),
          relation_type: item.relation_type,
          sort_order: Number(item.sort_order || 0),
        })).filter(item => Number.isFinite(item.target_post_id) && item.target_post_id > 0)
          .sort((a, b) => a.sort_order - b.sort_order);
        setSelectedVideoIds([...new Set(linkedRelations.filter(item => item.relation_type === "video").map(item => item.target_post_id))]);
        setSelectedToolIds([...new Set(linkedRelations.filter(item => item.relation_type === "tool").map(item => item.target_post_id))]);
        setOtherRelations(linkedRelations.filter(item => item.relation_type !== "video" && item.relation_type !== "tool"));
        setImportantLinks(
          (record.important_links || []).map((item: LinkInput, index) => ({
            ...item,
            name_en: String(item.name_en ?? ""),
            name_mr: String(item.name_mr ?? ""),
            name_hi: String(item.name_hi ?? ""),
            group_key: String(item.group_key || `legacy-${index}`),
            action_text_en: String(item.action_text_en ?? "Click Here"),
            action_text_mr: String(item.action_text_mr ?? ""),
            action_text_hi: String(item.action_text_hi ?? ""),
            url: String(item.url ?? ""),
          })),
        );
        setFaqs((record.faqs || []).map((item: FAQInput) => ({ ...item, question_en: String(item.question_en ?? ""), question_mr: String(item.question_mr ?? ""), question_hi: String(item.question_hi ?? ""), answer_en: String(item.answer_en ?? ""), answer_mr: String(item.answer_mr ?? ""), answer_hi: String(item.answer_hi ?? ""), sort_order: Number(item.sort_order ?? 0), is_active: item.is_active ?? true })));
        setRequiredDocuments((record.required_documents || []).map((item: RequiredDocumentInput) => ({
          ...createEmptyRequiredDocument(Number(item.sort_order ?? 0)),
          ...item,
          name_en: String(item.name_en ?? ""), name_mr: String(item.name_mr ?? ""), name_hi: String(item.name_hi ?? ""),
          description_en: String(item.description_en ?? ""), description_mr: String(item.description_mr ?? ""), description_hi: String(item.description_hi ?? ""),
          category: String(item.category ?? ""), requirement: String(item.requirement ?? ""),
          original_required: item.original_required == null ? "" : String(item.original_required),
          photocopy_required: item.photocopy_required == null ? "" : String(item.photocopy_required),
          number_of_copies: item.number_of_copies == null ? "" : String(item.number_of_copies),
          quantity: item.quantity == null ? "" : String(item.quantity),
          instructions_en: String(item.instructions_en ?? ""), instructions_mr: String(item.instructions_mr ?? ""), instructions_hi: String(item.instructions_hi ?? ""),
          is_active: item.is_active ?? true,
        })));
        setPhotoRequirements((record.photo_requirements || []).map((item) => ({
          ...createEmptyPhotoRequirement(Number(item.sort_order ?? 0)), ...item,
          photo_type: String(item.photo_type ?? ""), photo_size: String(item.photo_size ?? ""),
          photo_quantity: item.photo_quantity == null ? "" : String(item.photo_quantity),
          photo_background: String(item.photo_background ?? ""), other_specifications: String(item.other_specifications ?? ""),
          instructions_en: String(item.instructions_en ?? ""), instructions_mr: String(item.instructions_mr ?? ""), instructions_hi: String(item.instructions_hi ?? ""),
          is_active: item.is_active ?? true,
        })));
        setSignatureRequirements((record.signature_requirements || []).map((item) => ({
          ...createEmptySignatureRequirement(Number(item.sort_order ?? 0)), ...item,
          signature_type: String(item.signature_type ?? ""), signature_format: String(item.signature_format ?? ""),
          signature_size: String(item.signature_size ?? ""), other_specifications: String(item.other_specifications ?? ""),
          instructions_en: String(item.instructions_en ?? ""), instructions_mr: String(item.instructions_mr ?? ""), instructions_hi: String(item.instructions_hi ?? ""),
          is_active: item.is_active ?? true,
        })));
        setImportantDates((record.important_dates || []).map((item) => normalizeDateInput(item)));
        const data = record[
          detailKeyFor(kind.api) as keyof PostRecord
        ] as Record<string, unknown> | null;

        const template: Record<string, unknown> = {
          ...detailTemplate(kind.api),
          ...(data || {}),
        };

        if (kind.api === "jobs") {
          const defaultEducationKey = `educational_qualification_${defaultLanguage}`;
          const legacyEducation = String(data?.educational_qualification || "");
          if (!template[defaultEducationKey] && legacyEducation) {
            template[defaultEducationKey] = legacyEducation;
          }
          const existingPosts = Array.isArray(data?.posts)
            ? (data.posts as Record<string, unknown>[])
            : [];

          template.posts = existingPosts.map((post, index) => ({
            ...createEmptyJobPost(index),
            ...post,
            fees: Array.isArray(post.fees)
              ? (post.fees as Record<string, unknown>[]).map((fee) => ({
                  ...createEmptyJobPostFee(),
                  ...fee,
                  fee_amount:
                    fee.fee_amount === null || fee.fee_amount === undefined
                      ? ""
                      : String(fee.fee_amount),
                }))
              : [],
            educations: Array.isArray(post.educations)
              ? (post.educations as Record<string, unknown>[]).map((education, educationIndex) => ({
                  ...createEmptyJobPostEducation(educationIndex),
                  ...education,
                }))
              : (
                  post.educational_qualification_en ||
                  post.educational_qualification_mr ||
                  post.educational_qualification_hi
                )
                ? [{
                    qualification_en: String(post.educational_qualification_en || ""),
                    qualification_mr: String(post.educational_qualification_mr || ""),
                    qualification_hi: String(post.educational_qualification_hi || ""),
                    sort_order: 0,
                  }]
                : [],
          }));
        }

        // Remove fields from the previous age-relaxation structure.
        if (kind.api === "jobs") {
          delete template.age_relaxation;
          delete template.age_relaxations;
          delete template.age_limit_note;
        }

        setDetails(template);
      } catch (error) {
        if (!controller.signal.aborted)
          setNotice(
            error instanceof Error ? error.message : "Unable to load post.",
          );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadPost();
    return () => controller.abort();
  }, [editSlug, kind.api, staffEditor, staffMode]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateTitle(value: string) {
    const titleKey = `title_${form.default_language as ContentLanguage}` as keyof FormState;
    setForm((current) => ({
      ...current,
      [titleKey]: value,
      ...(!slugManuallyEdited ? { slug: slugify(value) } : {}),
    }));
  }

  useEffect(() => {
    const slug = form.slug.trim();
    if (!slug) {
      let active = true;
      queueMicrotask(() => { if (active) setSlugAvailable(null); });
      return () => { active = false; };
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ slug });
        if (!staffMode && (editSlug || postIdRef.current)) params.set("exclude_slug", currentSlugRef.current || editSlug || "");
        if (staffEditor?.targetId) params.set("target_id", String(staffEditor.targetId));

        const response = await adminFetch(
          `${API_URL}${staffMode ? "/staff/editor/slug-availability/" : "/admin/content/slug-availability/"}?${params.toString()}`,
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error("Unable to check slug availability.");
        const result = await response.json();
        if (!controller.signal.aborted) {
          setSlugAvailable(Boolean(result.available));

          // Automatically use the first available suggested slug when a collision is found.
          if (
            !result.available &&
            typeof result.suggested_slug === "string" &&
            result.suggested_slug &&
            result.suggested_slug !== slug
          ) {
            setForm((current) =>
              current.slug.trim() === slug
                ? { ...current, slug: result.suggested_slug }
                : current,
            );
          }
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Slug availability check failed:", error);
          setSlugAvailable(null);
        }
      }
    }, 350);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [form.slug, editSlug, editing, staffMode, staffEditor]);

  function addTags(value: string) {
    const nextTags = value.split(",").map((tag) => tag.trim()).filter(Boolean);
    if (!nextTags.length) return;
    setTags((current) => {
      const seen = new Set(current.map((tag) => tag.toLocaleLowerCase()));
      return [...current, ...nextTags.filter((tag) => {
        const key = tag.toLocaleLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })];
    });
  }

  function handleTagInputChange(value: string) {
    if (!value.includes(",")) { setTagInput(value); return; }
    const parts = value.split(",");
    addTags(parts.slice(0, -1).join(","));
    setTagInput(parts[parts.length - 1] || "");
  }

  function commitTagInput() { addTags(tagInput); setTagInput(""); }

  function changeKind(api: string) {
    const next = KINDS.find((item) => item.api === api);
    if (!next || editing || (staffMode && (postCreated || saveInFlightRef.current))) return;
    if (next.api !== kind.api) {
      setExamLibraryLoading(["exams", "admit-cards", "results", "schemes", "guides"].includes(next.api));
      setExamLibraryError("");
      setExamLibraries({});
    }
    setKind(next);
    setWorkflowConnections([]);
    setOtherRelations(current => current.filter(row => !["job", "examination", "admit_card", "result"].includes(row.relation_type)));
    const template = detailTemplate(next.api);
    setDetails(template);
    setExpandedToolStepTitleLanguages([]);
    setExpandedToolStepDescriptionLanguages([]);
    setExpandedToolGuidelineLanguages([]);
    setExpandedToolNoteLanguages(false);
  }

  function togglePostInfoLanguages(group: PostInfoFieldGroup) {
    setPostInfoLanguages((current) => {
      const otherLanguages = (["en", "mr", "hi"] as const).filter(
        (language) => language !== form.default_language,
      );
      const showingAll = otherLanguages.every((language) =>
        current[group].includes(language),
      );
      return {
        ...current,
        [group]: showingAll
          ? [form.default_language]
          : [form.default_language, ...otherLanguages],
      };
    });
  }

  function toggleCommonEducationLanguages() {
    setCommonEducationLanguages((current) => {
      const otherLanguages = (["en", "mr", "hi"] as const).filter(
        (language) => language !== form.default_language,
      );
      const showingAll = otherLanguages.every((language) => current.includes(language));
      return showingAll
        ? [form.default_language as ContentLanguage]
        : [form.default_language as ContentLanguage, ...otherLanguages];
    });
  }

  const commonEducationExpanded = (["en", "mr", "hi"] as const)
    .filter((language) => language !== form.default_language)
    .every((language) => commonEducationLanguages.includes(language));

  function updateToolInstructions(change: (current: ToolInstructions) => ToolInstructions) {
    setDetails((current) => {
      const configuration = current.configuration && typeof current.configuration === "object" && !Array.isArray(current.configuration)
        ? current.configuration as Record<string, unknown> : {};
      return { ...current, configuration: { ...configuration, instructions: change(readToolInstructions(configuration)) } };
    });
  }

  function removeToolInstructionRow(kind: "steps" | "guidelines", index: number) {
    const shift = (current: number[]) => current.filter((i) => i !== index).map((i) => i > index ? i - 1 : i);
    if (kind === "steps") {
      setExpandedToolStepTitleLanguages(shift);
      setExpandedToolStepDescriptionLanguages(shift);
      updateToolInstructions((current) => ({ ...current, steps: current.steps.filter((_, i) => i !== index) }));
    } else {
      setExpandedToolGuidelineLanguages(shift);
      updateToolInstructions((current) => ({ ...current, guidelines: current.guidelines.filter((_, i) => i !== index) }));
    }
  }

  function updateDetail(key: string, value: unknown) {
    if (kind.api === "videos" && ["video_url", "embed_url", "provider"].includes(key)) {
      setDetails((current) => ({ ...current, [key]: value, ...(current[key] !== value ? { upload_date: null, upload_datetime: "" } : {}) }));
      return;
    }
    if (kind.api === "videos" && key === "upload_date") {
      setDetails(current => ({ ...current, upload_date: value, ...(current.upload_date !== value ? {upload_datetime: ""} : {}) }));
      return;
    }
    if (kind.api === "videos" && key === "upload_datetime") {
      const stamp = String(value ?? "").trim();
      setDetails(current => ({ ...current, upload_datetime: stamp, ...(/^\d{4}-\d{2}-\d{2}T/.test(stamp) ? {upload_date: stamp.slice(0,10)} : {}) }));
      return;
    }
    if (key === "age_criteria_type") {
      const criteriaType = String(value);
      setDetails((current) => ({
        ...current,
        age_criteria_type: criteriaType,
        ...(criteriaType === "age_range"
          ? {
              eligible_dob_from: "",
              eligible_dob_to: "",
            }
          : criteriaType === "minimum_only"
            ? {
                age_max: null,
                eligible_dob_from: "",
                eligible_dob_to: "",
              }
            : criteriaType === "maximum_only"
              ? {
                  age_min: null,
                  eligible_dob_from: "",
                  eligible_dob_to: "",
                }
              : criteriaType === "dob_range"
                ? {
                    age_min: null,
                    age_max: null,
                    age_as_on_date: "",
                  }
                : {
                    age_min: null,
                    age_max: null,
                    age_as_on_date: "",
                    eligible_dob_from: "",
                    eligible_dob_to: "",
                  }),
      }));
      return;
    }

    setDetails((current) => ({ ...current, [key]: value }));
  }

  function updateJobPost(postIndex: number, key: string, value: unknown) {
    setDetails((current) => {
      const posts = [...((current.posts as JobPostInput[]) || [])];

      const post = { ...posts[postIndex] };

      if (key === "age_criteria_type") {
        const criteriaType = String(value);

        Object.assign(post, {
          age_criteria_type: criteriaType,
          age_min: null,
          age_max: null,
          age_as_on_date: "",
          eligible_dob_from: "",
          eligible_dob_to: "",
          age_limit_note_en: post.age_limit_note_en,
          age_limit_note_mr: post.age_limit_note_mr,
          age_limit_note_hi: post.age_limit_note_hi,
        });
      } else {
        Object.assign(post, { [key]: value });
      }

      posts[postIndex] = post;

      return { ...current, posts };
    });
  }

  function addJobPost() {
    setDetails((current) => {
      const posts = (current.posts as JobPostInput[]) || [];

      return {
        ...current,
        posts: [...posts, createEmptyJobPost(posts.length)],
      };
    });
  }

  function removeJobPost(postIndex: number) {
    setDetails((current) => {
      const posts = (current.posts as JobPostInput[]).filter(
        (_, index) => index !== postIndex,
      );

      return {
        ...current,
        posts: posts.map((post, index) => ({
          ...post,
          sort_order: index,
        })),
      };
    });
  }

  function addJobPostEducation(postIndex: number) {
    setDetails((current) => {
      const posts = [...(current.posts as JobPostInput[])];
      const educations = posts[postIndex].educations || [];
      posts[postIndex] = {
        ...posts[postIndex],
        educations: [
          ...educations,
          createEmptyJobPostEducation(educations.length),
        ],
      };
      return { ...current, posts };
    });
  }

  function updateJobPostEducation(
    postIndex: number,
    educationIndex: number,
    key: string,
    value: string,
  ) {
    setDetails((current) => {
      const posts = [...(current.posts as JobPostInput[])];
      const educations = [...(posts[postIndex].educations || [])];
      educations[educationIndex] = {
        ...educations[educationIndex],
        [key]: value,
      };
      posts[postIndex] = { ...posts[postIndex], educations };
      return { ...current, posts };
    });
  }

  function removeJobPostEducation(postIndex: number, educationIndex: number) {
    setDetails((current) => {
      const posts = [...(current.posts as JobPostInput[])];
      posts[postIndex] = {
        ...posts[postIndex],
        educations: (posts[postIndex].educations || [])
          .filter((_, index) => index !== educationIndex)
          .map((education, index) => ({ ...education, sort_order: index })),
      };
      return { ...current, posts };
    });
  }

  function addJobPostFee(postIndex: number) {
    setDetails((current) => {
      const posts = [...(current.posts as JobPostInput[])];

      posts[postIndex] = {
        ...posts[postIndex],
        fees: [
          ...posts[postIndex].fees,
          {
            ...createEmptyJobPostFee(),
            sort_order: posts[postIndex].fees.length,
          },
        ],
      };

      return { ...current, posts };
    });
  }

  function updateJobPostFee(
    postIndex: number,
    feeIndex: number,
    key: string,
    value: unknown,
  ) {
    setDetails((current) => {
      const posts = [...(current.posts as JobPostInput[])];
      const fees = [...posts[postIndex].fees];

      fees[feeIndex] = {
        ...fees[feeIndex],
        [key]: value,
      };

      posts[postIndex] = {
        ...posts[postIndex],
        fees,
      };

      return { ...current, posts };
    });
  }

  function removeJobPostFee(postIndex: number, feeIndex: number) {
    setDetails((current) => {
      const posts = [...(current.posts as JobPostInput[])];

      posts[postIndex] = {
        ...posts[postIndex],
        fees: posts[postIndex].fees
          .filter((_, index) => index !== feeIndex)
          .map((fee, index) => ({
            ...fee,
            sort_order: index,
          })),
      };

      return { ...current, posts };
    });
  }

  function detailLabel(key: string) {
    const customLabels: Record<string, string> = {
      upload_date: "Original Video Publication Date (optional)",
      upload_datetime: "Verified Original Video Timestamp (optional)",
      age_limit_note_en: "Age Limit Note (English)",
      age_limit_note_mr: "Age Limit Note (Marathi)",
      age_limit_note_hi: "Age Limit Note (Hindi)",

      application_fee_note_en: "Application Fee Note (English)",
      application_fee_note_mr: "Application Fee Note (Marathi)",
      application_fee_note_hi: "Application Fee Note (Hindi)",
    };

    return (
      customLabels[key] ||
      key
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    );
  }

  function normalizeJobPost(post: JobPostInput) {
    return {
      ...post,
      vacancies: post.vacancies === null ? null : Number(post.vacancies),
      age_min: post.age_min === null ? null : Number(post.age_min),
      age_max: post.age_max === null ? null : Number(post.age_max),
      age_as_on_date: normalizeApiDate(post.age_as_on_date),
      eligible_dob_from: normalizeApiDate(post.eligible_dob_from),
      eligible_dob_to: normalizeApiDate(post.eligible_dob_to),
      fees: post.fees.map((fee) => ({
        ...fee,
        fee_amount:
          fee.fee_amount.trim() === "" ? null : Number(fee.fee_amount),
      })),
      educations: (post.educations || [])
        .filter((education) =>
          education.qualification_en.trim() ||
          education.qualification_mr.trim() ||
          education.qualification_hi.trim()
        )
        .map((education, index) => ({ ...education, sort_order: index })),
    };
  }

  function getAutomaticJobModes(posts: JobPostInput[]) {
    const ageValues = posts.map((post) => ({
      age_criteria_type: post.age_criteria_type || "",
      age_min: post.age_min ?? null,
      age_max: post.age_max ?? null,
      age_as_on_date: post.age_as_on_date || "",
      eligible_dob_from: post.eligible_dob_from || "",
      eligible_dob_to: post.eligible_dob_to || "",
      age_limit_note_en: post.age_limit_note_en.trim(),
      age_limit_note_mr: post.age_limit_note_mr.trim(),
      age_limit_note_hi: post.age_limit_note_hi.trim(),
    }));
    const hasAgeData = ageValues.some((item) =>
      item.age_min !== null ||
      item.age_max !== null ||
      item.age_as_on_date ||
      item.eligible_dob_from ||
      item.eligible_dob_to ||
      item.age_limit_note_en ||
      item.age_limit_note_mr ||
      item.age_limit_note_hi
    );
    const firstAge = JSON.stringify(ageValues[0]);
    const sameAge = ageValues.length > 0 &&
      ageValues.every((item, index) => index === 0 || JSON.stringify(item) === firstAge);

    const feeValues = posts.map((post) =>
      (post.fees || [])
        .filter((fee) =>
          fee.category_name_en.trim() ||
          fee.category_name_mr.trim() ||
          fee.category_name_hi.trim() ||
          fee.fee_amount.trim() ||
          fee.fee_note_en.trim() ||
          fee.fee_note_mr.trim() ||
          fee.fee_note_hi.trim()
        )
        .map((fee) => ({
          category_name_en: fee.category_name_en.trim(),
          category_name_mr: fee.category_name_mr.trim(),
          category_name_hi: fee.category_name_hi.trim(),
          fee_amount: fee.fee_amount.trim(),
          fee_note_en: fee.fee_note_en.trim(),
          fee_note_mr: fee.fee_note_mr.trim(),
          fee_note_hi: fee.fee_note_hi.trim(),
        }))
    );
    const hasFeeData = feeValues.some((fees) => fees.length > 0);
    const firstFees = JSON.stringify(feeValues[0]);
    const sameFees = feeValues.length > 0 &&
      feeValues.every((fees, index) => index === 0 || JSON.stringify(fees) === firstFees);

    return {
      age_mode: !hasAgeData || sameAge ? "common" : "per_post",
      fee_mode: hasFeeData && sameFees ? "common" : "per_post",
    };
  }

  const payload = useMemo(() => ({
        ...form,
        organization_type: organizationType,
        slug: form.slug || slugify(form.title_en),
        meta_keywords: seoTags(tags),
        related_posts: [
          ...otherRelations,
          ...selectedVideoIds.map((id, index) => ({
            target_post_id: id,
            relation_type: "video",
            sort_order: index,
          })),
          ...selectedToolIds.map((id, index) => ({
            target_post_id: id,
            relation_type: "tool",
            sort_order: index,
          })),
        ],

        [kind.detailKey]:
          kind.api === "jobs"
            ? {
                ...details,
                ...getAutomaticJobModes((details.posts as JobPostInput[]) || []),
                total_vacancies: resolveJobVacancyTotal(
                  ((details.posts as JobPostInput[]) || []).filter(post => post.post_number.trim() && post.post_name_en.trim()),
                  details.total_vacancies,
                ),
                age_as_on_date: normalizeApiDate(details.age_as_on_date),
                eligible_dob_from: normalizeApiDate(details.eligible_dob_from),
                eligible_dob_to: normalizeApiDate(details.eligible_dob_to),
                // Do not send a newly added but still-empty recruitment row.
                // DRF requires post_number and post_name_en for each nested JobPost;
                // keeping incomplete rows in editor state lets the admin finish
                // typing without causing an invalid autosave request.
                posts: ((details.posts as JobPostInput[]) || [])
                  .filter((post) => post.post_number.trim() && post.post_name_en.trim())
                  .map(normalizeJobPost),
              }
            : kind.api === "tools"
              ? {
                  ...details,
                  tool_key: typeof details.tool_key === "string" && isUtility(details.tool_key) && toolTypes[details.tool_key] === details.tool_type ? details.tool_key : null,
                }
              : kind.api === "exams" ? normalizeExamDetails(details) : kind.api === "schemes" ? {
                ...details,
                benefit_rows: examRows(details.benefit_rows).filter(row => examNamed(row) || examLanguages.some(lang => String(row["value_" + lang] ?? "").trim())),
              } : details,

        important_links: importantLinks
          .filter((item) => item.name_en.trim() && item.url.trim())
          .map((item) => ({
            ...item,
            action_text_en: item.action_text_en.trim() || "Click Here",
          })),
        faqs: faqs.filter((item) => item.question_en.trim() && item.answer_en.trim()).map((item, index) => ({ ...item, sort_order: index })),
        photo_requirements: photoRequirements
          .filter((item) => Object.entries(item).some(([key, value]) => !["sort_order", "is_active"].includes(key) && String(value ?? "").trim() !== ""))
          .map((item, index) => ({
            ...item, sort_order: index, photo_type: item.photo_type || null,
            photo_size: item.photo_size.trim() || null,
            photo_quantity: item.photo_quantity === "" ? null : Number(item.photo_quantity),
            photo_background: item.photo_background.trim() || null,
            other_specifications: item.other_specifications.trim() || null,
            instructions_en: item.instructions_en.trim() || null,
            instructions_mr: item.instructions_mr.trim() || null,
            instructions_hi: item.instructions_hi.trim() || null,
          })),
        signature_requirements: signatureRequirements
          .filter((item) => Object.entries(item).some(([key, value]) => !["sort_order", "is_active"].includes(key) && String(value ?? "").trim() !== ""))
          .map((item, index) => ({
            ...item, sort_order: index, signature_type: item.signature_type || null,
            signature_format: item.signature_format.trim() || null,
            signature_size: item.signature_size.trim() || null,
            other_specifications: item.other_specifications.trim() || null,
            instructions_en: item.instructions_en.trim() || null,
            instructions_mr: item.instructions_mr.trim() || null,
            instructions_hi: item.instructions_hi.trim() || null,
          })),
        required_documents: requiredDocuments
          .filter((item) => Object.entries(item).some(([key, value]) => !["sort_order", "is_active"].includes(key) && String(value ?? "").trim() !== ""))
          .map((item, index) => ({
            ...item, sort_order: index,
            name_en: item.name_en.trim() || null, name_mr: item.name_mr.trim() || null, name_hi: item.name_hi.trim() || null,
            description_en: item.description_en.trim() || null, description_mr: item.description_mr.trim() || null, description_hi: item.description_hi.trim() || null,
            category: item.category || null, requirement: item.requirement || null,
            instructions_en: item.instructions_en.trim() || null,
            instructions_mr: item.instructions_mr.trim() || null,
            instructions_hi: item.instructions_hi.trim() || null,
            original_required: item.original_required === "" ? null : item.original_required === "true",
            photocopy_required: item.photocopy_required === "" ? null : item.photocopy_required === "true",
            number_of_copies: item.number_of_copies === "" ? null : Number(item.number_of_copies),
            quantity: item.quantity === "" ? null : Number(item.quantity),
          })),
        important_dates: importantDates
          .filter((item) => item.label_en.trim())
          .map((item) => ({
            ...item,
            sort_order: item.sort_order,
            date: item.date || null,
            time: item.time || null,
            start_date: item.start_date || null,
            end_date: item.end_date || null,
            month: item.month ? Number(item.month) : null,
            year: item.year ? Number(item.year) : null,
            month_years: item.month_years
              .filter((entry) => entry.month && entry.year)
              .map((entry) => ({
                month: Number(entry.month),
                year: Number(entry.year),
              })),
            old_date: item.old_date || null,
            new_date: item.new_date || null,
            old_time: item.old_time || null,
            new_time: item.new_time || null,
          })),
      }), [form, organizationType, tags, kind.detailKey, kind.api, details, importantLinks, faqs, requiredDocuments, photoRequirements, signatureRequirements, importantDates, selectedVideoIds, selectedToolIds, otherRelations]);

  const currentTitle = String(form.title_en || "").trim();
  const currentSnapshot = useMemo(() => JSON.stringify(payload), [payload]);
  const hasUnsavedChanges = !loading && (editing || Boolean(currentTitle)) && currentSnapshot !== lastSavedSnapshot;
  const hasPendingActionChanges =
    !loading &&
    actionBaselineReady &&
    actionSnapshot !== null &&
    currentSnapshot !== actionSnapshot;

  const publishedVersionNumber = Math.max(0, ...postVersions.filter((version) => version.is_published).map((version) => version.version_number));
  const pendingVersion = postVersions.find((version) => !version.is_published && version.version_number > publishedVersionNumber);
  const currentContentVersion = staffMode ? staffVersion : postStatus === "published" ? postVersions.find(version=>version.is_published)?.content_version ?? serverContentVersion ?? "—" : pendingVersion?.content_version ?? serverContentVersion ?? "—";
  // History shows one entry per content version, not every autosave snapshot.
  // The backend retains the complete audit trail and the latest snapshot wins.
  const displayedPostVersions = postVersions.filter((version, index, versions) =>
    versions.findIndex(item => (item.content_version ?? String(item.version_number)) === (version.content_version ?? String(version.version_number))) === index);
  const displayedStaffEvents = staffEvents.filter((event, index, events) =>
    events.findIndex(item => item.content_version === event.content_version) === index);
  const canPublish = Boolean(activeCategory) && (editing || postCreated) && actionBaselineReady &&
    (postStatus !== "published" || hasUnsavedChanges || Boolean(pendingVersion));

  // New posts use their initial empty form as the action baseline. Autosave
  // must not clear this baseline: the status buttons stay available until the
  // administrator explicitly chooses Draft, Save & Exit, or Publish.
  useEffect(() => {
    if (editing || loading || actionSnapshotRef.current !== null) return;
    actionSnapshotRef.current = currentSnapshot;
    setActionSnapshot(actionSnapshotRef.current);
    setActionBaselineReady(true);
  }, [editing, loading, currentSnapshot]);

  async function leaveEditor() {
    if(saveInFlightRef.current) return;
    saveInFlightRef.current=true;
    setNotice("");
    setSaving(true);
    try {
      if (hasUnsavedChanges) {
        if (!editing && (!currentTitle || !form.slug.trim() || slugAvailable !== true)) {
          if (currentTitle) throw new Error("Wait until the URL slug is confirmed as available before leaving.");
        } else {
          await persistPost();
        }
      }
      router.push(backHref);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to save your changes.");
    } finally {
      saveInFlightRef.current=false;
      setSaving(false);
    }
  }

  useEffect(() => {
    if (!hasUnsavedChanges && !autosaveBusy) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [hasUnsavedChanges, autosaveBusy]);

  const persistPost = useCallback(async () => {
    if (!activeCategory) throw new Error("The selected category is not active in the backend.");
    if (staffEditor) {
      if(!currentTitle || !form.slug.trim() || slugAvailable !== true) throw new Error("Enter an English title and an available URL slug before saving.");
      const id=staffSubmissionRef.current;
      if (id && currentSnapshot===lastSavedSnapshotRef.current) return {};
      const body=id ? {revision:staffRevisionRef.current,action:"save",editor_post:payload} : {category:kind.api,editor_post:payload,...(staffEditor.targetId?{target_post_id:staffEditor.targetId,base_token:staffEditor.baseToken}:{})};
      const response=await adminFetch(`${API_URL}/staff/submissions/${id?`${id}/`:""}`,{method:id?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      const result=await response.json().catch(()=>({}));
      if(!response.ok) throw new Error(typeof result.detail==="string"?result.detail:JSON.stringify(result));
      staffSubmissionRef.current=result.id;
      setStaffDraftId(result.id);
      staffRevisionRef.current=result.revision;
      setStaffRevision(result.revision);
      setStaffVersion(result.content_version);
      if(Array.isArray(result.events)) setStaffEvents(result.events);
      setStaffReviewNote(result.review_note || "");
      setPostCreated(true);
      setPostStatus(result.status);
      currentSlugRef.current=result.slug;
      lastSavedSnapshotRef.current=currentSnapshot;
      setLastSavedSnapshot(currentSnapshot);
      setAutosaveState("saved");
      if (!id) window.history.replaceState(window.history.state, "", previewHref(`/staff/editor?submission=${result.id}`,backHref,sidebarStatus,sidebarPage));
      return result as Record<string,unknown>;
    }
    if (postIdRef.current) {
      if (adminRevisionRef.current === null) throw new Error("Saved revision is unknown. Reload before editing.");
      const response = await adminFetch(`${API_URL}/admin/content/${postIdRef.current}/versions/?compact=1`, {
        method: "POST", headers: { "Content-Type": "application/json", "If-Revision": String(adminRevisionRef.current) }, body: currentSnapshot,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const missing = missingRelationIds(result);
        if (missing.length) {
          setInvalidRelationIds(missing);
          throw new Error("Some linked posts were deleted. Remove the unavailable references below, then save again.");
        }
        throw new Error(typeof result.detail === "string" ? result.detail : Object.keys(result).length ? JSON.stringify(result) : `Unable to save post version (${response.status}).`);
      }
      if (typeof result.version_number === "number") adminRevisionRef.current = result.version_number;
      if (Array.isArray(result.versions)) setPostVersions(result.versions);
      lastSavedSnapshotRef.current = currentSnapshot;
      setLastSavedSnapshot(lastSavedSnapshotRef.current);
      setAutosaveState("saved");
      return result as Record<string, unknown>;
    }
    const creating = !postIdRef.current && !editing;
    const slug = String(payload.slug || form.slug || slugify(form.title_en));
    const url = creating
      ? `${API_URL}/admin/content/${kind.api}/`
      : `${API_URL}/admin/content/${kind.api}/${currentSlugRef.current || editSlug}/`;
    // A comments/reactions setting change should not rewrite nested post data.
    // Use a narrow PATCH so existing comments, replies and other related records
    // remain untouched while the interaction setting is updated.
    let settingsOnly: Record<string, unknown> | null = null;
    if (editing && lastSavedSnapshotRef.current) {
      try {
        const previous = JSON.parse(lastSavedSnapshotRef.current) as Record<string, unknown>;
        const changedKeys = Object.keys(payload).filter(
          (key) => JSON.stringify((payload as Record<string, unknown>)[key]) !== JSON.stringify(previous[key]),
        );
        if (changedKeys.length === 1 && changedKeys[0] === "comments_enabled") {
          settingsOnly = { comments_enabled: payload.comments_enabled };
        } else if (changedKeys.length === 1 && changedKeys[0] === "reactions_enabled") {
          settingsOnly = { reactions_enabled: payload.reactions_enabled };
        }
      } catch {
        settingsOnly = null;
      }
    }
    const response = await adminFetch(url, {
      method: creating ? "POST" : settingsOnly ? "PATCH" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settingsOnly || { ...payload, slug }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const missing = missingRelationIds(result);
      if (missing.length) {
        setInvalidRelationIds(missing);
        throw new Error("Some linked posts were deleted. Remove the unavailable references below, then save again.");
      }
      const formatError = (value: unknown): string => {
        if (typeof value === "string") return value;
        if (Array.isArray(value)) return value.map(formatError).filter(Boolean).join(", ");
        if (value && typeof value === "object") {
          return Object.entries(value as Record<string, unknown>)
            .map(([key, nested]) => {
              const message = formatError(nested);
              return message ? key + ": " + message : "";
            })
            .filter(Boolean)
            .join(" · ");
        }
        return value == null ? "" : String(value);
      };
      const message = formatError(result.detail || result);
      throw new Error(message || "Save failed (" + response.status + ").");
    }
    if (typeof result.id === "number") {
      postIdRef.current = result.id;
      setRenderedPostId(result.id);
      setPostCreated(true);
      if (typeof result.slug === "string") currentSlugRef.current = result.slug;
      if (typeof result.status === "string") setPostStatus(result.status);
      if (typeof result.content_version === "string") setServerContentVersion(result.content_version);
      if (creating) { adminRevisionRef.current = 0; window.history.replaceState(window.history.state, "", previewHref(`/admin/edit-post/${kind.api}/${encodeURIComponent(currentSlugRef.current)}`,backHref,sidebarStatus,sidebarPage)); }
      const versionResponse = await adminFetch(`${API_URL}/admin/content/${result.id}/versions/?compact=1`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "If-Revision": String(adminRevisionRef.current ?? 0) },
        body: currentSnapshot,
      });
      const versionResult = await versionResponse.json().catch(() => ({}));
      if (!versionResponse.ok) throw new Error(versionResult.detail || "Post created, but its initial version could not be saved. Retry saving.");
      if (typeof versionResult.version_number === "number") adminRevisionRef.current = versionResult.version_number;
      if (Array.isArray(versionResult.versions)) setPostVersions(versionResult.versions);
      const savedSnapshot = currentSnapshot;
      lastSavedSnapshotRef.current = savedSnapshot;
      setLastSavedSnapshot(lastSavedSnapshotRef.current);
      actionSnapshotRef.current = savedSnapshot;
      setActionSnapshot(actionSnapshotRef.current);
      setActionBaselineReady(true);
      setAutosaveState("saved");
      return versionResult as Record<string, unknown>;
    }
    if (typeof result.slug === "string") currentSlugRef.current = result.slug;
    if (typeof result.status === "string") setPostStatus(result.status);
    const savedSnapshot = currentSnapshot;
    lastSavedSnapshotRef.current = savedSnapshot;
    setLastSavedSnapshot(lastSavedSnapshotRef.current);
    // For a new post, successful autosave becomes the action baseline too.
    // This keeps Draft / Save & Exit / Publish disabled until the next edit,
    // matching the edit-post workflow.
    if (!editing) {
      actionSnapshotRef.current = savedSnapshot;
      setActionSnapshot(actionSnapshotRef.current);
      setActionBaselineReady(true);
    }
    setAutosaveState("saved");
    return result as Record<string, unknown>;
  }, [activeCategory, payload, currentSnapshot, editing, form.slug, form.title_en, kind.api, editSlug, staffEditor, currentTitle, slugAvailable, backHref, sidebarStatus, sidebarPage]);

  useEffect(() => {
    if (loading || saving || imageUploading || invalidRelationIds.length || !activeCategory) return;
    if (editing && !autosaveInitializedRef.current) {
      autosaveInitializedRef.current = true;
      lastSavedSnapshotRef.current = currentSnapshot;
      setLastSavedSnapshot(lastSavedSnapshotRef.current);
      actionSnapshotRef.current = currentSnapshot;
      setActionSnapshot(actionSnapshotRef.current);
      setActionBaselineReady(true);
      currentSlugRef.current = editSlug || currentSlugRef.current;
      return;
    }
    const title = String(form.title_en || "").trim();
    if (!title || !form.slug.trim() || slugAvailable !== true) return;
    if (currentSnapshot === lastSavedSnapshotRef.current) return;
    if (saveInFlightRef.current) {
      pendingSaveRef.current = true;
      setAutosaveState("unsaved");
      return;
    }
    setAutosaveState("unsaved");
    const timer = window.setTimeout(async () => {
      if (saveInFlightRef.current) {
        pendingSaveRef.current = true;
        return;
      }
      saveInFlightRef.current = true;
      setAutosaveBusy(true);
      setAutosaveState("saving");
      try {
        await persistPost();
      } catch (error) {
        setNotice(error instanceof Error?error.message:"Unable to autosave draft.");
        // Autosave failures are reflected in the editor status; avoid noisy
        // console errors for expected validation responses.
        setAutosaveState("error");
      } finally {
        saveInFlightRef.current = false;
        setAutosaveBusy(false);
        if (pendingSaveRef.current) {
          pendingSaveRef.current = false;
          setAutosaveRevision((value) => value + 1);
        }
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [loading, saving, imageUploading, invalidRelationIds.length, activeCategory, editing, editSlug, form, slugAvailable, autosaveRevision, currentSnapshot, persistPost, staffMode]);

  async function previewSavedPost() {
    if (saveInFlightRef.current || saving) return;
    saveInFlightRef.current = true;
    setSaving(true);
    setNotice("");
    try {
      if (!(staffMode?staffSubmissionRef.current:postIdRef.current) || currentSnapshot !== lastSavedSnapshotRef.current) {
        if (!currentTitle || !form.slug.trim() || slugAvailable !== true) throw new Error("Enter a title and confirm the URL slug before previewing.");
        await persistPost();
      }
      if(staffMode){if(!staffSubmissionRef.current) throw new Error("Save a private draft before previewing.");router.push(previewHref(`/staff/preview/submission/${staffSubmissionRef.current}`,backHref,sidebarStatus,sidebarPage));return;}
      if (!postIdRef.current || !currentSlugRef.current) throw new Error("Save a private draft before previewing.");
      router.push(previewHref(`/admin/preview/${kind.api}/${encodeURIComponent(currentSlugRef.current)}`,backHref,sidebarStatus,sidebarPage));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to save preview.");
    } finally {
      saveInFlightRef.current = false;
      setSaving(false);
    }
  }

  async function changePostStatus(status: "draft" | "published") {
    if (staffMode || saveInFlightRef.current || (status === "published" && !canPublish)) return;
    saveInFlightRef.current = true;
    setSaving(true);
    setNotice("");
    try {
      // Autosave may already have created/saved a new post. Do not issue a
      // second PUT just to run the requested status transition.
      const needsInitialDraftVersion = postStatus !== "published" && postVersions.length === 0;
      const savedResult =
        !postIdRef.current || currentSnapshot !== lastSavedSnapshotRef.current || needsInitialDraftVersion
          ? await persistPost()
          : {};
      const postId = postIdRef.current;
      if (!postId) throw new Error("The post has not been saved yet.");
      if (status === "published") {
        if (savedResult.is_published === true) {
          router.push(backHref);
          return;
        }
        const savedVersionId = typeof savedResult.id === "number" ? savedResult.id : null;
        const pendingVersionId = savedVersionId
          || pendingVersion?.id;
        if (!pendingVersionId) throw new Error("There are no unpublished changes to publish.");
        const publishResponse = await adminFetch(`${API_URL}/admin/content/${postId}/versions/${pendingVersionId}/publish/?compact=1`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}),
        });
        const publishResult = await publishResponse.json().catch(() => ({}));
        if (!publishResponse.ok) throw new Error(publishResult.detail || "Unable to publish this version.");
        router.push(backHref);
        return;
      }
      const response = await adminFetch(`${API_URL}/admin/content/${postId}/review/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.detail || `Unable to change post status (${response.status}).`);
      setPostStatus(result.status || status);
      router.push(backHref);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to update post.");
    } finally {
      saveInFlightRef.current = false;
      setSaving(false);
    }
  }

  async function exportStaffDraft() {
    if(!staffEditor?.canExport || !staffSubmissionRef.current || saveInFlightRef.current) return;
    saveInFlightRef.current=true;setSaving(true);setNotice("");
    try {
      if(currentSnapshot!==lastSavedSnapshotRef.current) await persistPost();
      const response=await adminFetch(`${API_URL}/staff/submissions/${staffSubmissionRef.current}/export/`,{cache:"no-store"});
      const document=await response.json();
      if(!response.ok) throw new Error(JSON.stringify(document));
      const url=URL.createObjectURL(new Blob([JSON.stringify(document,null,2)],{type:"application/json"}));
      const anchor=window.document.createElement("a");anchor.href=url;anchor.download=postExportFilename({categories:[kind.api],count:1,slug:currentSlugRef.current||"draft",scope:"submission",extension:"json"});anchor.click();
      window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch(error){setNotice(error instanceof Error?error.message:"Unable to export draft.");}
    finally{saveInFlightRef.current=false;setSaving(false);}
  }

  async function submitStaffReview() {
    if(!staffEditor?.canSubmit || saveInFlightRef.current) return;
    if(!window.confirm("Save the current private draft and submit it for administrator review? Editing will be locked until it is withdrawn or returned.")) return;
    saveInFlightRef.current=true;setSaving(true);setNotice("");
    try {
      await persistPost();
      const response=await adminFetch(`${API_URL}/staff/submissions/${staffSubmissionRef.current}/`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({revision:staffRevisionRef.current,action:"submit"})});
      const result=await response.json().catch(()=>({}));
      if(!response.ok) throw new Error(JSON.stringify(result));
      router.push(backHref);
    } catch(error){setNotice(error instanceof Error?error.message:"Unable to submit review.");}
    finally {saveInFlightRef.current=false;setSaving(false);}
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saveInFlightRef.current) return;
    saveInFlightRef.current = true;
    setNotice("");
    setSaving(true);
    try {
      await persistPost();
      router.push(backHref);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to save post.");
    } finally {
      saveInFlightRef.current = false;
      setSaving(false);
    }
  }

  const focusAuditSection = useCallback((target: AuditTarget) => {
    if (target === "title" || target === "summary" || target === "body") {
      setPostInfoLanguages(current => ({...current,[target]:["en","mr","hi"]}));
    }
    if(target==="fees")setExpandedApplicationFeeLanguages(true);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const section=document.getElementById(auditAnchor(target))??document.getElementById(target.startsWith("job:")?"audit-field-jobs":"audit-field-details")??document.getElementById("audit-field-details");
      if(!section)return;
      if(section instanceof HTMLDetailsElement)section.open=true;
      for(let parent=section.parentElement;parent;parent=parent.parentElement){
        if(parent instanceof HTMLDetailsElement)parent.open=true;
      }
      section.scrollIntoView({block:"start",behavior:"auto"});
      section.focus({preventScroll:true});
    }));
  },[]);
  useEffect(()=>{
    if(loading)return;
    const hash=window.location.hash;
    let target=hash.replace(/^#audit-field-/,"");
    if(hash.startsWith("#audit-job-")){
      try{target="job:"+decodeURIComponent(hash.slice("#audit-job-".length));}catch{return;}
    }else if(!["title","summary","body","details","jobs","fees","dates","links","documents","seo","tags","faqs","settings","references"].includes(target))return;
    const frame=requestAnimationFrame(()=>focusAuditSection(target as AuditTarget));
    return()=>cancelAnimationFrame(frame);
  },[loading,kind.api,focusAuditSection]);

  if (loading) return <PostEditorSkeleton isTools={isTools} />;

  const seoLanguage = kind.api === "guides" ? seoPreviewLanguage : "en";
  const seoLanguageLabel = { en: "English", mr: "Marathi", hi: "Hindi" }[seoLanguage];
  const seo = analyzePostSeo(form, kind.api, details, tags, importantLinks, otherRelations.length + selectedVideoIds.length + selectedToolIds.length, seoLanguage, slugAvailable);
  const seoLevel = seo.coverage < 100 ? "Provisional" : seo.score >= 90 ? "Excellent" : seo.score >= 70 ? "Good" : seo.score >= 40 ? "Needs improvement" : "Poor";
  const seoTone = seo.score >= 70 ? "good" : seo.score >= 40 ? "warning" : "poor";

  return (
    <main className="post-editor-page">
      <div className="post-editor-shell">
        <header className="post-editor-header">
          <div>
            <span className="post-editor-eyebrow">CONTENT MANAGEMENT</span>
            <h1>{editing || postCreated ? "Edit Post" : "Add New Post"}{(staffMode?staffEditor?.targetId:renderedPostId)!=null&&` (#${staffMode?staffEditor?.targetId:renderedPostId})`}</h1>
            {staffMode&&staffDraftId&&<small>Submission ID #{staffDraftId}</small>}
            <p>
              {staffMode ? (staffDraftId ? `Private draft #${staffDraftId} · reopen from My Submissions after leaving this editor.` : "Your private draft can be reopened from My Submissions after saving.") : "Manage multilingual content and category-specific information."}
            </p>
          </div>
          <div className="post-editor-header-actions">
            <div className="post-editor-status-row">
              <div className="post-editor-save-status" aria-live="polite">
              <span className={`post-editor-save-dot ${autosaveBusy ? "saving" : autosaveState}`} />
              {autosaveBusy || autosaveState === "saving" ? "Saving changes..." : autosaveState === "saved" ? "All changes saved" : autosaveState === "error" ? "Autosave failed — edit to retry" : autosaveState === "unsaved" ? "Unsaved changes" : editing ? "No changes to save" : form.title_en.trim() ? "Draft will be saved automatically" : "Add an English title to start autosaving"}
            </div>
              {!staffMode && postStatus === "published" && pendingVersion && <span className="post-editor-unpublished-version">Unpublished changes · v{pendingVersion.content_version ?? "—"}</span>}
              {(editing || postCreated) && <span className={`post-editor-status-badge post-editor-status-badge--${postStatus.toLowerCase().replaceAll("_", "-")}`}>{postStatus.replaceAll("_", " ")} · v{currentContentVersion}</span>}
            </div>
            <div className="post-editor-history-controls">
              {(editing || postCreated) && postVersions.length > 0 && <details ref={versionHistoryRef} className="post-editor-version-history"><summary><HistoryIcon size={14} decorative/><span>Version history ({displayedPostVersions.length})</span><ChevronDownIcon size={14} className="seo-disclosure-down"/><ChevronUpIcon size={14} className="seo-disclosure-up"/></summary><ol>{displayedPostVersions.map((version) => <li key={version.id}><button type="button" className="post-editor-version-preview" onClick={() => { const previewKind = kind.api; router.push(previewHref(`/admin/preview/${previewKind}/${encodeURIComponent(currentSlugRef.current)}?version=${version.id}`,backHref,sidebarStatus,sidebarPage)); }}><b>v{version.content_version ?? "—"}</b><EyeIcon size={14} decorative/><span>{version.is_published ? "Published" : version.published_at ? "Previously published" : postVersions.some((item) => item.is_published && item.version_number > version.version_number) ? "Superseded" : "Unpublished changes"}</span><time>{new Date(version.created_at).toLocaleString()}</time></button></li>)}</ol></details>}
              {staffMode && staffDraftId && staffEvents.length>0 && <details ref={versionHistoryRef} className="post-editor-version-history"><summary><HistoryIcon size={14} decorative/><span>Version history ({displayedStaffEvents.length})</span><ChevronDownIcon size={14} className="seo-disclosure-down"/><ChevronUpIcon size={14} className="seo-disclosure-up"/></summary><ol>{displayedStaffEvents.map(event=><li key={event.id}><button type="button" className="post-editor-version-preview" disabled={saving||autosaveBusy} onClick={()=>router.push(previewHref(`/staff/preview/submission/${staffDraftId}?event=${event.id}`,backHref,sidebarStatus,sidebarPage))}><b>v{event.content_version}</b><EyeIcon size={14} decorative/><span>{event.action.replaceAll("_"," ")}{event.actor_label ? " · "+event.actor_label : ""}</span><time>{new Date(event.created_at).toLocaleString()}</time></button></li>)}</ol></details>}
              <button type="button" className="post-editor-preview-action" disabled={imageUploading||saving||autosaveBusy||(!(staffMode?staffDraftId:renderedPostId)&&(!currentTitle||slugAvailable!==true))} onClick={()=>void previewSavedPost()}><EyeIcon size={16} decorative/><span>Preview</span></button>
            </div>
          </div>
        </header>
        {notice && <div className="post-editor-notice" role="status">{notice}</div>}
        {removedRelationIds.length > 0 && <div className="post-editor-notice" role="status"><strong>Deleted linked posts</strong><p>Removed unavailable references {removedRelationIds.map(id => "#" + id).join(", ")} from this working copy. Existing version history is unchanged. Review linked posts and save your changes.</p></div>}
        {invalidRelationIds.length > 0 && <div className="post-editor-notice" role="alert"><strong>Unavailable linked posts: {invalidRelationIds.map(id => "#" + id).join(", ")}</strong><p>The image and other editor changes are retained. Remove only these deleted references to continue saving.</p><button type="button" className="post-editor-remove" disabled={saving || autosaveBusy || imageUploading} onClick={() => {
          const ids = new Set(invalidRelationIds);
          setOtherRelations(current => current.filter(row => !ids.has(row.target_post_id)));
          setSelectedVideoIds(current => current.filter(id => !ids.has(id)));
          setSelectedToolIds(current => current.filter(id => !ids.has(id)));
          setRemovedRelationIds(current => [...new Set([...current, ...ids])]);
          setInvalidRelationIds([]);
          setNotice("");
        }}>Remove deleted references</button></div>}
        {staffMode && staffReviewNote && <section className="post-editor-notice"><strong>Administrator feedback</strong><p>{staffReviewNote}</p></section>}
        <form className="post-editor-form" onSubmit={event => { if (imageUploading) event.preventDefault(); else void submit(event); }}>
          <fieldset disabled={imageUploading || (staffMode && (saving || autosaveBusy))} className="post-editor-shared-fields">
          <section>
            <div className="post-editor-section-title-row">
              <h2>Post Information</h2>
            </div>

            <div className="post-editor-grid post-editor-meta-row">
              <Select
                label="Category"
                value={kind.api}
                disabled={editing || (staffMode && postCreated)}
                fullWidth
                size="sm"
                options={KINDS.filter((item) => categories.some((category) => normalizeAdminCategorySlug(category.slug) === normalizeAdminCategorySlug(item.slug))).map((item) => ({
                  value: item.api,
                  label: item.label,
                }))}
                onChange={(event) => changeKind(event.target.value)}
              />
              <Select
                label="Default Language"
                value={form.default_language}
                fullWidth
                size="sm"
                options={[
                  { value: "en", label: "English" },
                  { value: "mr", label: "Marathi" },
                  { value: "hi", label: "Hindi" },
                ]}
                onChange={(event) => {
                  const nextLanguage = event.target.value as ContentLanguage;
                  update("default_language", nextLanguage);
                  setActiveLanguage(nextLanguage);
                  setPostInfoLanguages({ title: [nextLanguage], summary: [nextLanguage], body: [nextLanguage] });
                  setExpandedToolStepTitleLanguages([]);
                  setExpandedToolStepDescriptionLanguages([]);
                  setExpandedToolGuidelineLanguages([]);
                  setExpandedToolNoteLanguages(false);
                }}
              />
              {!isTools && (
                <>
                  <Select
                    label="Government Organization Type"
                    value={organizationType}
                    fullWidth
                    size="sm"
                    options={[
                      { value: "", label: "Select organization type (Optional)" },
                      ...organizationTypes.map((type) => ({ value: type.value, label: type.label })),
                    ]}
                    onChange={(event) => setOrganizationType(event.target.value)}
                  />
                  <Input
                    label={kind.api === "schemes" ? "District / Location" : "Location"}
                    value={form.location}
                    onChange={(event) => update("location", event.target.value)}
                    fullWidth
                    size="sm"
                  />
                  {kind.api === "schemes" && <Input label="State" value={form.state} onChange={(event) => update("state", event.target.value)} fullWidth size="sm" />}
                </>
              )}
            </div>

            <div id="audit-field-title" tabIndex={-1} className="post-editor-translation-group">
              <div className="post-editor-translation-heading">
                <span>Title</span>
                <button
                  type="button"
                  className="post-editor-show-translations"
                  aria-expanded={postInfoLanguages.title.length === 3}
                  onClick={() => togglePostInfoLanguages("title")}
                >
                  {postInfoLanguages.title.length === 3 ? "− Hide other languages" : "+ Show other languages"}
                </button>
              </div>
              <div className="post-editor-grid post-editor-title-grid">
                <Input
                  label={`Title (${form.default_language.toUpperCase()})`}
                  required
                  maxLength={240}
                  value={String(form[`title_${form.default_language as ContentLanguage}`] ?? "")}
                  onChange={(event) => updateTitle(event.target.value)}
                  fullWidth
                  size="sm"
                />
                <Input
                  label="URL Slug"
                  disabled={Boolean(staffEditor?.targetId)}
                  value={form.slug}
                  onChange={(event) => {
                    setSlugManuallyEdited(true);
                    update("slug", event.target.value);
                  }}
                  placeholder="Generated automatically from title"
                  className={slugAvailable === false ? "post-editor-slug-unavailable" : ""}
                  fullWidth
                  size="sm"
                />
              </div>
              {postInfoLanguages.title.length === 3 && (
                <div className="post-editor-grid post-editor-title-translations">
                  {(["en", "mr", "hi"] as const).filter((language) => language !== form.default_language).map((language) => (
                    <Input
                      key={language}
                      label={`Title (${language.toUpperCase()})`}
                      maxLength={240}
                      value={String(form[`title_${language}`] ?? "")}
                      onChange={(event) => update(`title_${language}`, event.target.value)}
                      fullWidth
                      size="sm"
                    />
                  ))}
                </div>
              )}
            </div>

            <div id="audit-field-summary" tabIndex={-1} className="post-editor-translation-group">
              <div className="post-editor-translation-heading">
                <span>Short Description</span>
                <button
                  type="button"
                  className="post-editor-show-translations"
                  aria-expanded={postInfoLanguages.summary.length === 3}
                  onClick={() => togglePostInfoLanguages("summary")}
                >
                  {postInfoLanguages.summary.length === 3 ? "− Hide other languages" : "+ Show other languages"}
                </button>
              </div>
              <div className="post-editor-grid post-editor-single-column">
                <Textarea
                  label={`Short Description (${form.default_language.toUpperCase()})`}
                  rows={3}
                  value={String(form[`summary_${form.default_language as ContentLanguage}`] ?? "")}
                  onChange={(event) => update(`summary_${form.default_language as ContentLanguage}`, event.target.value)}
                  fullWidth
                  size="sm"
                />
                {postInfoLanguages.summary.length === 3 && (["en", "mr", "hi"] as const).filter((language) => language !== form.default_language).map((language) => (
                  <Textarea
                    key={language}
                    label={`Short Description (${language.toUpperCase()})`}
                    rows={3}
                    value={String(form[`summary_${language}`] ?? "")}
                    onChange={(event) => update(`summary_${language}`, event.target.value)}
                    fullWidth
                    size="sm"
                  />
                ))}
              </div>
            </div>

            <div id="audit-field-body" tabIndex={-1} className="post-editor-translation-group">
              <div className="post-editor-translation-heading">
                <span>Full Content</span>
                <button
                  type="button"
                  className="post-editor-show-translations"
                  aria-expanded={postInfoLanguages.body.length === 3}
                  onClick={() => togglePostInfoLanguages("body")}
                >
                  {postInfoLanguages.body.length === 3 ? "− Hide other languages" : "+ Show other languages"}
                </button>
              </div>
              <div className="post-editor-grid post-editor-single-column">
                <Textarea
                  label={`Full Content (${form.default_language.toUpperCase()})`}
                  rows={8}
                  value={String(form[`body_${form.default_language as ContentLanguage}`] ?? "")}
                  onChange={(event) => update(`body_${form.default_language as ContentLanguage}`, event.target.value)}
                  fullWidth
                  size="sm"
                />
                {postInfoLanguages.body.length === 3 && (["en", "mr", "hi"] as const).filter((language) => language !== form.default_language).map((language) => (
                  <Textarea
                    key={language}
                    label={`Full Content (${language.toUpperCase()})`}
                    rows={6}
                    value={String(form[`body_${language}`] ?? "")}
                    onChange={(event) => update(`body_${language}`, event.target.value)}
                    fullWidth
                    size="sm"
                  />
                ))}
              </div>
            </div>

            <div className="post-editor-grid post-editor-single-column">
              <ArticleImageUpload key={kind.api} category={kind.api} label="Featured Image (Optional)"
                value={form.featured_image_url} onChange={value => update("featured_image_url", value)}
                onBusy={setImageUploading} />
            </div>
          </section>
          <section id="audit-field-details" tabIndex={-1}>
            <h2>{kind.api === "guides" ? "Guide Details" : kind.label + " Details"}</h2>
 
            {kind.api === "jobs" && (
              <>
                <div className="post-editor-grid post-editor-job-primary-fields">
                  <Input
                    label="Advertisement No"
                    value={String(details.advertisement_no ?? "")}
                    onChange={(event) => updateDetail("advertisement_no", event.target.value)}
                    fullWidth
                    size="sm"
                  />
                  <Select
                    label="Application Mode"
                    value={String(details.application_mode ?? "online")}
                    options={DETAIL_OPTIONS.application_mode.map((option) => ({ value: option, label: detailLabel(option) }))}
                    onChange={(event) => updateDetail("application_mode", event.target.value)}
                    fullWidth
                    size="sm"
                  />
                </div>
                <details id="audit-field-references" tabIndex={-1} className="post-editor-repeat-card post-editor-collapsible">
                  <summary className="post-editor-card-summary"><span><strong>Recruitment references and selection</strong><small>Optional official fields; use verified values only.</small></span></summary>
                  <div className="post-editor-grid post-editor-single-column">
                    {([["department","Recruiting department"],["designation","Common designation"],["apply_url","Official application URL"],["official_notification_url","Official notification / PDF URL"],["official_website","Official website"],["apply_email","Official application email"]] as const).map(([key,label])=><Input key={key} label={label} type={key.includes("url")||key==="official_website"?"url":key==="apply_email"?"email":"text"} value={String(details[key]??"")} onChange={event=>updateDetail(key,event.target.value)} fullWidth size="sm"/>)}
                    {([["selection_process","Selection process"],["post_details","Recruitment details"],["exam_pattern","Examination pattern"],["syllabus","Syllabus"],["physical_test_details","Physical test details"],["interview_details","Interview details"]] as const).map(([key,label])=><Textarea key={key} label={label} value={String(details[key]??"")} onChange={event=>updateDetail(key,event.target.value)} rows={3} fullWidth size="sm"/>)}
                  </div>
                </details>
                <div id="audit-field-jobs" tabIndex={-1} className="post-editor-job-posts">
                  <div className="post-editor-section-heading post-editor-job-heading">
                    <h3>Individual Recruitment Posts</h3>
                    <div className="post-editor-job-heading-actions">
                      <Checkbox
                        label="Applications Open"
                        checked={Boolean(details.applications_open)}
                        onChange={(event) => updateDetail("applications_open", event.target.checked)}
                        size="sm"
                      />
                      <div className="post-editor-mode-switch" role="group" aria-label="Educational qualification mode">
                        <span>Education</span>
                        <button
                          type="button"
                          className={details.education_mode === "common" ? "active" : ""}
                          aria-pressed={details.education_mode === "common"}
                          onClick={() => updateDetail("education_mode", "common")}
                        >
                          Same for all
                        </button>
                        <button
                          type="button"
                          className={details.education_mode !== "common" ? "active" : ""}
                          aria-pressed={details.education_mode !== "common"}
                          onClick={() => updateDetail("education_mode", "per_post")}
                        >
                          Per post
                        </button>
                      </div>
                      <button type="button" onClick={addJobPost}>+ Add Post</button>
                    </div>
                  </div>
                  <div className="post-editor-job-overview">
                    <div className="post-editor-info-note">
                      <span className="post-editor-info-icon" aria-hidden="true">i</span>
                      <p>
                        Add education, age criteria and application fees for each post.
                        Matching details are grouped on the public page; different details
                        are shown separately.
                      </p>
                    </div>
                    <div className="post-editor-vacancy-total">
                      <span>Total vacancies</span>
                      {((details.posts as JobPostInput[]) || []).length > 0 && ((details.posts as JobPostInput[]) || []).every(post => post.vacancies != null) ? (
                        <><strong>{formatCompactNumber(resolveJobVacancyTotal((details.posts as JobPostInput[]) || [], details.total_vacancies) ?? 0)}</strong><small>Calculated from individual posts</small></>
                      ) : (
                        <><Input type="number" label="Total vacancies as per notification" min={0} step={1}
                          value={details.total_vacancies == null ? "" : String(details.total_vacancies)}
                          onChange={event => updateDetail("total_vacancies", event.target.value === "" ? null : Number(event.target.value))}
                          fullWidth size="sm" /><small>Leave individual vacancies blank when not announced. Leave total blank if unknown.</small></>
                      )}
                    </div>
                  </div>

                {details.education_mode === "common" ? (
                  <div className="post-editor-common-education">
                    <div className="post-editor-translation-heading">
                      <div>
                        <h4>Educational Qualification</h4>
                        <small>One qualification shared by all recruitment posts</small>
                      </div>
                      <button
                        type="button"
                        className="post-editor-show-translations"
                        aria-expanded={commonEducationExpanded}
                        onClick={toggleCommonEducationLanguages}
                      >
                        {commonEducationExpanded ? "− Hide other languages" : "+ Show other languages"}
                      </button>
                    </div>
                    <div className="post-editor-grid post-editor-common-education-fields">
                      <Textarea
                        label={`Qualification (${form.default_language.toUpperCase()})`}
                        rows={3}
                        value={String(details[`educational_qualification_${form.default_language}`] || "")}
                        onChange={(event) => {
                          updateDetail(`educational_qualification_${form.default_language}`, event.target.value);
                          updateDetail("educational_qualification", event.target.value);
                        }}
                        fullWidth
                        size="sm"
                      />
                      {commonEducationExpanded && (
                        <div className="post-editor-common-education-translations">
                          {(["en", "mr", "hi"] as const)
                            .filter((language) => language !== form.default_language)
                            .map((language) => (
                              <Textarea
                                key={language}
                                label={`Qualification (${language.toUpperCase()})`}
                                rows={3}
                                value={String(details[`educational_qualification_${language}`] || "")}
                                onChange={(event) => updateDetail(`educational_qualification_${language}`, event.target.value)}
                                fullWidth
                                size="sm"
                              />
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}

                {(details.posts as JobPostInput[]).map((post, postIndex) => (
                  <details id={auditAnchor(`job:${post.post_number.trim()||String(postIndex+1)}`)} tabIndex={-1} className="post-editor-repeat-card post-editor-job-post-card post-editor-collapsible" key={postIndex}>
                    <summary className="post-editor-card-summary">
                      <span><strong>{post.post_number ? `Post ${post.post_number}` : `Post ${postIndex + 1}`} · {post.post_name_en || "Untitled post"}</strong><small>{post.vacancies == null ? "Vacancies not specified" : `${post.vacancies} vacancies`} <span aria-hidden="true">·</span> {(post.educations || []).length} education <span aria-hidden="true">·</span> {(post.fees || []).length} fee categories</small></span>
                      
                    </summary>
                    <div className="post-editor-post-body">
                    <div className="post-editor-post-meta-row">
                      <Input
                        label="Post Number"
                        required
                        value={post.post_number}
                        onChange={(event) => updateJobPost(postIndex, "post_number", event.target.value)}
                        fullWidth
                        size="sm"
                      />
                      <Input
                        type="number"
                        label="Vacancies"
                        min={0}
                        value={post.vacancies ?? ""}
                        onChange={(event) => updateJobPost(postIndex, "vacancies", event.target.value === "" ? null : Number(event.target.value))}
                        fullWidth
                        size="sm"
                      />
                    </div>

                    <div className="post-editor-post-title-section">
                      <div className="post-editor-translation-heading">
                        <span>Post Title</span>
                        <button
                          type="button"
                          className="post-editor-show-translations"
                          aria-expanded={expandedPostLanguages.includes(postIndex)}
                          onClick={() => setExpandedPostLanguages((current) =>
                            current.includes(postIndex)
                              ? current.filter((index) => index !== postIndex)
                              : [...current, postIndex]
                          )}
                        >
                          {expandedPostLanguages.includes(postIndex) ? "− Hide other languages" : "+ Show other languages"}
                        </button>
                      </div>
                      <div className="post-editor-grid post-editor-single-column">
                        {([activeLanguage, ...(expandedPostLanguages.includes(postIndex)
                          ? (["en", "mr", "hi"] as ContentLanguage[]).filter((language) => language !== activeLanguage)
                          : [])] as ContentLanguage[]).map((lang) => (
                          <Input
                            key={lang}
                            label={`Title (${lang.toUpperCase()})`}
                            required={lang === "en"}
                            value={String(post[`post_name_${lang}`] ?? "")}
                            onChange={(event) => updateJobPost(postIndex, `post_name_${lang}`, event.target.value)}
                            fullWidth
                            size="sm"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="post-editor-post-title-section">
                      <div className="post-editor-translation-heading">
                        <span>Department</span>
                        <button
                          type="button"
                          className="post-editor-show-translations"
                          aria-expanded={expandedDepartmentLanguages.includes(postIndex)}
                          onClick={() => setExpandedDepartmentLanguages((current) =>
                            current.includes(postIndex)
                              ? current.filter((index) => index !== postIndex)
                              : [...current, postIndex]
                          )}
                        >
                          {expandedDepartmentLanguages.includes(postIndex) ? "− Hide other languages" : "+ Show other languages"}
                        </button>
                      </div>
                      <div className="post-editor-grid post-editor-single-column">
                        {([activeLanguage, ...(expandedDepartmentLanguages.includes(postIndex)
                          ? (["en", "mr", "hi"] as ContentLanguage[]).filter((language) => language !== activeLanguage)
                          : [])] as ContentLanguage[]).map((lang) => (
                          <Input
                            key={lang}
                            label={`Department (${lang.toUpperCase()})`}
                            value={String(post[`department_${lang}`] ?? "")}
                            onChange={(event) => updateJobPost(postIndex, `department_${lang}`, event.target.value)}
                            fullWidth
                            size="sm"
                          />
                        ))}
                      </div>
                    </div>

                    <h4>Age Criteria</h4>
                    <div className="post-editor-grid post-editor-age-fields">
                      <Select
                        label="Age Criteria"
                        value={post.age_criteria_type}
                        options={[
                          { value: "", label: "Select age criteria for this post" },
                          ...DETAIL_OPTIONS.age_criteria_type.map((option) => ({ value: option, label: detailLabel(option) })),
                        ]}
                        onChange={(event) => updateJobPost(postIndex, "age_criteria_type", event.target.value)}
                        fullWidth
                        size="sm"
                      />

                      {post.age_criteria_type === "age_range" ||
                      post.age_criteria_type === "minimum_only" ? (
                        <Input type="number" label="Minimum Age" min={0} value={post.age_min ?? ""} onChange={(event) => updateJobPost(postIndex, "age_min", event.target.value === "" ? null : Number(event.target.value))} fullWidth size="sm" />
                      ) : null}

                      {post.age_criteria_type === "age_range" ||
                      post.age_criteria_type === "maximum_only" ? (
                        <Input type="number" label="Maximum Age" min={0} value={post.age_max ?? ""} onChange={(event) => updateJobPost(postIndex, "age_max", event.target.value === "" ? null : Number(event.target.value))} fullWidth size="sm" />
                      ) : null}

                      {post.age_criteria_type &&
                      !["dob_range", "text_only"].includes(
                        post.age_criteria_type,
                      ) ? (
                        <Input type="date" label="Age As On Date" value={post.age_as_on_date ?? ""} onChange={(event) => updateJobPost(postIndex, "age_as_on_date", event.target.value)} fullWidth size="sm" />
                      ) : null}

                      {post.age_criteria_type === "dob_range" ? (
                        <>
                          <Input type="date" label="Eligible Date of Birth From" value={post.eligible_dob_from ?? ""} onChange={(event) => updateJobPost(postIndex, "eligible_dob_from", event.target.value)} fullWidth size="sm" />
                          <Input type="date" label="Eligible Date of Birth To" value={post.eligible_dob_to ?? ""} onChange={(event) => updateJobPost(postIndex, "eligible_dob_to", event.target.value)} fullWidth size="sm" />
                        </>
                      ) : null}
                    </div>

                    <div className="post-editor-age-note-section">
                      <div className="post-editor-translation-heading">
                        <span>{post.age_criteria_type === "text_only" ? "Age Criteria (Text)" : "Age Limit Note"}</span>
                        <button
                          type="button"
                          className="post-editor-show-translations"
                          aria-expanded={expandedAgeLanguages.includes(postIndex)}
                          onClick={() => setExpandedAgeLanguages((current) =>
                            current.includes(postIndex)
                              ? current.filter((index) => index !== postIndex)
                              : [...current, postIndex]
                          )}
                        >
                          {expandedAgeLanguages.includes(postIndex) ? "− Hide other languages" : "+ Show other languages"}
                        </button>
                      </div>
                      <div className="post-editor-grid post-editor-single-column">
                        {([form.default_language as ContentLanguage, ...(expandedAgeLanguages.includes(postIndex)
                          ? (["en", "mr", "hi"] as ContentLanguage[]).filter((language) => language !== form.default_language)
                          : [])] as ContentLanguage[]).map((lang) => (
                          <Textarea
                            key={lang}
                            label={`${post.age_criteria_type === "text_only" ? "Age Criteria" : "Age Limit Note"} (${lang.toUpperCase()})`}
                            rows={2}
                            value={String(post[`age_limit_note_${lang}`] ?? "")}
                            onChange={(event) => updateJobPost(postIndex, `age_limit_note_${lang}`, event.target.value)}
                            fullWidth
                            size="sm"
                          />
                        ))}
                      </div>
                    </div>

                    <section className="post-editor-post-detail-section post-editor-fees-section">
                      <div className="post-editor-subsection-heading">
                      <div><h4>Application fees</h4><small>Fees can be different for each post</small></div>
                      <button className="post-editor-add-button" type="button" onClick={() => addJobPostFee(postIndex)}>
                        <span aria-hidden="true">＋</span> Add fee category
                      </button>
                    </div>

                    {post.fees.map((fee, feeIndex) => (
                      <details className="post-editor-repeat-card post-editor-nested-card post-editor-collapsible" key={feeIndex}>
                        <summary className="post-editor-card-summary">
                          <span><strong>Fee category {feeIndex + 1}</strong><small>{fee.category_name_en || "Add category"}{fee.fee_amount !== "" ? ` · ₹${fee.fee_amount}` : ""}</small></span>
                        </summary>

                        <div className="post-editor-fee-fields">
                          <div className="post-editor-fee-amount">
                            <Input type="number" label="Fee Amount" min={0} step="0.01" value={fee.fee_amount} onChange={(event) => updateJobPostFee(postIndex, feeIndex, "fee_amount", event.target.value)} fullWidth size="sm" />
                          </div>

                          <div className="post-editor-fee-translation">
                            <div className="post-editor-translation-heading">
                              <span>Category</span>
                              <button
                                type="button"
                                className="post-editor-show-translations"
                                aria-expanded={expandedFeeCategoryLanguages.includes(`${postIndex}-${feeIndex}`)}
                                onClick={() => {
                                  const feeKey = `${postIndex}-${feeIndex}`;
                                  setExpandedFeeCategoryLanguages((current) =>
                                    current.includes(feeKey)
                                      ? current.filter((key) => key !== feeKey)
                                      : [...current, feeKey]
                                  );
                                }}
                              >
                                {expandedFeeCategoryLanguages.includes(`${postIndex}-${feeIndex}`) ? "− Hide other languages" : "+ Show other languages"}
                              </button>
                            </div>
                            <div className="post-editor-grid post-editor-single-column">
                              {([form.default_language as ContentLanguage, ...(expandedFeeCategoryLanguages.includes(`${postIndex}-${feeIndex}`)
                                ? (["en", "mr", "hi"] as ContentLanguage[]).filter((language) => language !== form.default_language)
                                : [])] as ContentLanguage[]).map((lang) => (
                                <Input
                                  key={lang}
                                  label={`Category (${lang.toUpperCase()})`}
                                  value={String(fee[`category_name_${lang}`] ?? "")}
                                  onChange={(event) => updateJobPostFee(postIndex, feeIndex, `category_name_${lang}`, event.target.value)}
                                  fullWidth
                                  size="sm"
                                />
                              ))}
                            </div>
                          </div>

                          <div className="post-editor-fee-translation">
                            <div className="post-editor-translation-heading">
                              <span>Fee Note</span>
                              <button
                                type="button"
                                className="post-editor-show-translations"
                                aria-expanded={expandedFeeNoteLanguages.includes(`${postIndex}-${feeIndex}`)}
                                onClick={() => {
                                  const feeKey = `${postIndex}-${feeIndex}`;
                                  setExpandedFeeNoteLanguages((current) =>
                                    current.includes(feeKey)
                                      ? current.filter((key) => key !== feeKey)
                                      : [...current, feeKey]
                                  );
                                }}
                              >
                                {expandedFeeNoteLanguages.includes(`${postIndex}-${feeIndex}`) ? "− Hide other languages" : "+ Show other languages"}
                              </button>
                            </div>
                            <div className="post-editor-grid post-editor-single-column">
                              {([form.default_language as ContentLanguage, ...(expandedFeeNoteLanguages.includes(`${postIndex}-${feeIndex}`)
                                ? (["en", "mr", "hi"] as ContentLanguage[]).filter((language) => language !== form.default_language)
                                : [])] as ContentLanguage[]).map((lang) => (
                                <Textarea
                                  key={lang}
                                  label={`Fee Note (${lang.toUpperCase()})`}
                                  rows={2}
                                  value={String(fee[`fee_note_${lang}`] ?? "")}
                                  onChange={(event) => updateJobPostFee(postIndex, feeIndex, `fee_note_${lang}`, event.target.value)}
                                  fullWidth
                                  size="sm"
                                />
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="post-editor-card-actions">
                          <button
                            type="button"
                            className="post-editor-remove"
                            onClick={() => removeJobPostFee(postIndex, feeIndex)}
                          >
                            Remove fee category
                          </button>
                        </div>
                      </details>
                    ))}

                    </section>


                    {details.education_mode === "per_post" ? (
                      <section className="post-editor-post-detail-section post-editor-education-section">
                      <div className="post-editor-subsection-heading">
                        <div><h4>Educational Qualification</h4><small>Post-specific eligibility conditions</small></div>
                        <button className="post-editor-add-button" type="button" onClick={() => addJobPostEducation(postIndex)}>
                          <span aria-hidden="true">＋</span> Add education condition
                        </button>
                      </div>
  
                      {(post.educations || []).map((education, educationIndex) => (
                        <details className="post-editor-repeat-card post-editor-nested-card post-editor-collapsible" key={educationIndex}>
                          <summary className="post-editor-card-summary">
                            <span><strong>Education condition {educationIndex + 1}</strong><small>{education.qualification_en || "Add qualification details"}</small></span>
                          </summary>
                          <div className="post-editor-translation-heading">
                            <span>Qualification</span>
                            <button
                              type="button"
                              className="post-editor-show-translations"
                              aria-expanded={expandedEducationLanguages.includes(`${postIndex}-${educationIndex}`)}
                              onClick={() => {
                                const educationKey = `${postIndex}-${educationIndex}`;
                                setExpandedEducationLanguages((current) =>
                                  current.includes(educationKey)
                                    ? current.filter((key) => key !== educationKey)
                                    : [...current, educationKey]
                                );
                              }}
                            >
                              {expandedEducationLanguages.includes(`${postIndex}-${educationIndex}`) ? "− Hide other languages" : "+ Show other languages"}
                            </button>
                          </div>
                          <div className="post-editor-grid post-editor-single-column">
                            {([form.default_language as ContentLanguage, ...(expandedEducationLanguages.includes(`${postIndex}-${educationIndex}`)
                              ? (["en", "mr", "hi"] as ContentLanguage[]).filter((language) => language !== form.default_language)
                              : [])] as ContentLanguage[]).map((lang) => (
                              <Textarea
                                key={lang}
                                label={`Qualification (${lang.toUpperCase()})`}
                                rows={3}
                                value={String(education[`qualification_${lang}`] ?? "")}
                                onChange={(event) => updateJobPostEducation(postIndex, educationIndex, `qualification_${lang}`, event.target.value)}
                                fullWidth
                                size="sm"
                              />
                            ))}
                          </div>
                          <div className="post-editor-card-actions">
                            <button className="post-editor-remove" type="button" onClick={() => removeJobPostEducation(postIndex, educationIndex)}>
                              Remove condition
                            </button>
                          </div>
                        </details>
                      ))}
                      </section>
                    ) : null}

                    <div className="post-editor-card-actions post-editor-post-actions">
                      <button
                        type="button"
                        className="post-editor-remove"
                        onClick={() => removeJobPost(postIndex)}
                      >
                        Remove post
                      </button>
                    </div>
                    </div>
                  </details>
                ))}
                </div>
              </>
            )}

            {kind.api === "jobs" ? (
              <section id="audit-field-fees" tabIndex={-1} className="post-editor-post-detail-section post-editor-fees-section post-editor-common-application-fee">
                <div className="post-editor-subsection-heading">
                  <div>
                    <h4>Application Fee</h4>
                    <small>Common application fee details for this recruitment</small>
                  </div>
                </div>

                <div className="post-editor-common-fee-fields">
                  <div className="post-editor-fee-amount">
                    <Input
                      label="Application Fee"
                      value={String(details.application_fee ?? "")}
                      onChange={(event) => updateDetail("application_fee", event.target.value)}
                      placeholder="e.g. 394"
                      fullWidth
                      size="sm"
                    />
                  </div>

                  <div className="post-editor-age-note-section post-editor-common-fee-note">
                    <div className="post-editor-translation-heading">
                      <span>Application Fee Note</span>
                      <button
                        type="button"
                        className="post-editor-show-translations"
                        aria-expanded={expandedApplicationFeeLanguages}
                        onClick={() => setExpandedApplicationFeeLanguages((current) => !current)}
                      >
                        {expandedApplicationFeeLanguages ? "− Hide other languages" : "+ Show other languages"}
                      </button>
                    </div>
                    <div className="post-editor-grid post-editor-single-column">
                      {([form.default_language as ContentLanguage, ...(expandedApplicationFeeLanguages
                        ? (["en", "mr", "hi"] as ContentLanguage[]).filter((language) => language !== form.default_language)
                        : [])] as ContentLanguage[]).map((lang) => (
                        <Textarea
                          key={lang}
                          label={`Application Fee Note (${lang.toUpperCase()})`}
                          rows={2}
                          value={String(details[`application_fee_note_${lang}`] ?? "")}
                          onChange={(event) => updateDetail(`application_fee_note_${lang}`, event.target.value)}
                          fullWidth
                          size="sm"
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {kind.api === "tools" && (
              <div className="post-editor-grid post-editor-job-primary-fields">
                <Select
                  label="Tool Type"
                  value={String(details.tool_type ?? "calculator")}
                  options={DETAIL_OPTIONS.tool_type.map((option) => ({ value: option, label: detailLabel(option) }))}
                  onChange={(event) => {
                    const type = event.target.value;
                    setDetails((current) => ({
                      ...current,
                      tool_type: type,
                      tool_key: typeof current.tool_key === "string" && isUtility(current.tool_key) && toolTypes[current.tool_key] === type ? current.tool_key : "",
                    }));
                  }}
                  fullWidth size="sm"
                />
                <Select
                  label="Select Tool"
                  value={typeof details.tool_key === "string" && isUtility(details.tool_key) && toolTypes[details.tool_key] === details.tool_type ? details.tool_key : ""}
                  options={[
                    { value: "", label: "Select Tool" },
                    ...Object.keys(titles).filter(isUtility).filter((key) => toolTypes[key] === details.tool_type).map((key) => ({ value: key, label: titles[key][0] })),
                  ]}
                  onChange={(event) => updateDetail("tool_key", event.target.value)}
                  fullWidth size="sm"
                />
                <Select
                  label="Display Mode"
                  value={(details.configuration as Record<string, unknown> | null)?.display_mode === "both" ? "both" : "page"}
                  options={[{ value: "page", label: "Page Only" }, { value: "both", label: "Page + Modal" }]}
                  onChange={(event) => {
                    const mode = event.target.value;
                    setDetails((current) => ({
                      ...current,
                      configuration: { ...(current.configuration && typeof current.configuration === "object" && !Array.isArray(current.configuration) ? current.configuration : {}), display_mode: mode },
                    }));
                  }}
                  fullWidth size="sm"
                />
                <Checkbox label="Is Interactive" checked={Boolean(details.is_interactive)}
                  onChange={(event) => updateDetail("is_interactive", event.target.checked)} size="sm" />
              </div>
            )}

            {kind.api === "tools" && typeof details.tool_key === "string" && isUtility(details.tool_key) && (
              <div className="post-editor-translation-group">
                <div className="post-editor-translation-heading"><span>Tool Icon</span></div>
                <div className="utility-admin-icon-preview">
                  <ToolIcon toolKey={details.tool_key} />
                  <div><strong>{titles[details.tool_key][0]} Icon</strong><small>Automatically assigned to selected tool</small></div>
                </div>
              </div>
            )}

            {kind.api === "tools" && (() => {
              const instructions = readToolInstructions(details.configuration);
              const getInstructionLanguages = (expanded: boolean): ContentLanguage[] => [
                form.default_language as ContentLanguage,
                ...(expanded ? (["en", "mr", "hi"] as const).filter((language) => language !== form.default_language) : []),
              ];
              const noteLanguages = getInstructionLanguages(expandedToolNoteLanguages);
              const renderFieldHeading = (label: string, id: string, index: number, expanded: number[], setExpanded: Dispatch<SetStateAction<number[]>>) => (
                <div className="post-editor-translation-heading">
                  <span>{label}</span>
                  <button type="button" className="post-editor-show-translations"
                    aria-expanded={expanded.includes(index)} aria-controls={id}
                    onClick={() => setExpanded((current) => current.includes(index)
                      ? current.filter((i) => i !== index) : [...current, index])}>
                    {expanded.includes(index) ? "− Hide other languages" : "+ Show other languages"}
                  </button>
                </div>
              );
              const legacyLanguages = (["en", "mr", "hi"] as const).filter((language) => String(details[`instructions_${language}`] ?? "").trim());
              return (
                <>
                  <div className="post-editor-translation-group">
                    <div className="post-editor-translation-heading">
                      <span>Instructions</span>
                    </div>
                    <div className="post-editor-grid post-editor-single-column">
                      <section className="post-editor-post-detail-section">
                        <div className="post-editor-subsection-heading">
                          <div><h4>How to Use</h4><small>Step-by-step instructions</small></div>
                          <button type="button" className="post-editor-add-button" onClick={() => updateToolInstructions((current) => ({
                            ...current, steps: [...current.steps, { title: emptyInstructionText(), description: emptyInstructionText() }],
                          }))}><span aria-hidden="true">＋</span> Add step</button>
                        </div>
                        <div className="post-editor-grid post-editor-single-column">
                          {instructions.steps.map((step, index) => (
                            <div className="post-editor-repeat-card post-editor-nested-card" key={index}>
                              <div className="post-editor-translation-heading"><span>Step {index + 1}</span></div>
                              <div className="post-editor-post-title-section">
                                {renderFieldHeading("Step Title", `tool-step-title-languages-${index}`, index, expandedToolStepTitleLanguages, setExpandedToolStepTitleLanguages)}
                                <div id={`tool-step-title-languages-${index}`} className="post-editor-grid post-editor-single-column">
                                  {getInstructionLanguages(expandedToolStepTitleLanguages.includes(index)).map((language) => (
                                    <Input key={language} label={`Step Title (${language.toUpperCase()})`} value={step.title[language]} fullWidth size="sm"
                                      onChange={(event) => { const value = event.target.value; updateToolInstructions((current) => ({ ...current, steps: current.steps.map((row, i) => i === index ? { ...row, title: { ...row.title, [language]: value } } : row) })); }} />
                                  ))}
                                </div>
                              </div>
                              <div className="post-editor-post-title-section">
                                {renderFieldHeading("Description", `tool-step-description-languages-${index}`, index, expandedToolStepDescriptionLanguages, setExpandedToolStepDescriptionLanguages)}
                                <div id={`tool-step-description-languages-${index}`} className="post-editor-grid post-editor-single-column">
                                  {getInstructionLanguages(expandedToolStepDescriptionLanguages.includes(index)).map((language) => (
                                    <Textarea key={language} label={`Description (${language.toUpperCase()})`} value={step.description[language]} rows={2} fullWidth size="sm"
                                      onChange={(event) => { const value = event.target.value; updateToolInstructions((current) => ({ ...current, steps: current.steps.map((row, i) => i === index ? { ...row, description: { ...row.description, [language]: value } } : row) })); }} />
                                  ))}
                                </div>
                              </div>
                              <div className="post-editor-card-actions">
                                <button type="button" className="post-editor-remove" onClick={() => removeToolInstructionRow("steps", index)}>Remove step</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                      <section className="post-editor-post-detail-section">
                        <div className="post-editor-subsection-heading">
                          <div><h4>Important Guidelines</h4><small>Important conditions and tips</small></div>
                          <button type="button" className="post-editor-add-button" onClick={() => updateToolInstructions((current) => ({
                            ...current, guidelines: [...current.guidelines, emptyInstructionText()],
                          }))}><span aria-hidden="true">＋</span> Add guideline</button>
                        </div>
                        <div className="post-editor-grid post-editor-single-column">
                          {instructions.guidelines.map((guideline, index) => (
                            <div className="post-editor-repeat-card post-editor-nested-card" key={index}>
                              {renderFieldHeading(`Guideline ${index + 1}`, `tool-guideline-languages-${index}`, index, expandedToolGuidelineLanguages, setExpandedToolGuidelineLanguages)}
                              <div id={`tool-guideline-languages-${index}`} className="post-editor-grid post-editor-single-column">
                                {getInstructionLanguages(expandedToolGuidelineLanguages.includes(index)).map((language) => (
                                  <Textarea key={language} label={`Guideline (${language.toUpperCase()})`} value={guideline[language]} rows={2} fullWidth size="sm"
                                    onChange={(event) => { const value = event.target.value; updateToolInstructions((current) => ({ ...current, guidelines: current.guidelines.map((row, i) => i === index ? { ...row, [language]: value } : row) })); }} />
                                ))}
                              </div>
                              <div className="post-editor-card-actions">
                                <button type="button" className="post-editor-remove" onClick={() => removeToolInstructionRow("guidelines", index)}>Remove guideline</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                      {legacyLanguages.length > 0 && (
                        <section className="post-editor-post-detail-section">
                          <div className="post-editor-subsection-heading"><div><h4>Previous Instructions</h4><small>Existing text is preserved. Move it to the new fields before clearing it.</small></div></div>
                          <div className="post-editor-grid post-editor-single-column">
                            {legacyLanguages.map((language) => (
                              <Textarea key={language} label={`Previous Instructions (${language.toUpperCase()})`} rows={4}
                                value={String(details[`instructions_${language}`] ?? "")}
                                onChange={(event) => updateDetail(`instructions_${language}`, event.target.value)} fullWidth size="sm" />
                            ))}
                          </div>
                        </section>
                      )}
                    </div>
                  </div>
                  <div className="post-editor-translation-group">
                    <div className="post-editor-subsection-heading">
                      <div><h4>Please Note</h4><small>Optional separate note below Instructions</small></div>
                      <button type="button" className="post-editor-show-translations"
                        aria-expanded={expandedToolNoteLanguages} aria-controls="tool-note-languages"
                        onClick={() => setExpandedToolNoteLanguages((current) => !current)}>
                        {expandedToolNoteLanguages ? "− Hide other languages" : "+ Show other languages"}
                      </button>
                    </div>
                    <div id="tool-note-languages" className="post-editor-grid post-editor-single-column">
                      {noteLanguages.map((language) => (
                        <Textarea key={language} label={`Note (${language.toUpperCase()})`} value={instructions.note[language]} rows={3} fullWidth size="sm"
                          onChange={(event) => { const value = event.target.value; updateToolInstructions((current) => ({ ...current, note: { ...current.note, [language]: value } })); }} />
                      ))}
                    </div>
                  </div>
                </>
              );
            })()}

            <div className="post-editor-grid post-editor-detail-grid">
              {Object.entries(details).map(([key, value]) => {
                if (kind.api === "guides" && key === "sections") return null;
                if (kind.api === "schemes" && (["scheme_type", "benefit_rows"].includes(key) || schemeTextFields.some(([field]) => key === field || key === field + "_mr" || key === field + "_hi"))) return null;
                if (kind.api === "exams" && (["groups", "fees"].includes(key) || examTextFields.some(([field]) => key === field || key === `${field}_mr` || key === `${field}_hi`))) return null;
                if (workflowTextFields(kind.api).some(([field]) => key === field || key === `${field}_mr` || key === `${field}_hi`)) return null;
                if (kind.api === "tools" && ["tool_type", "tool_key", "configuration", "is_interactive", "instructions_en", "instructions_mr", "instructions_hi"].includes(key)) return null;
                if (kind.api === "jobs") {
                  const hiddenJobFields = [
                    "advertisement_no",
                    "application_mode",
                    "applications_open",
                    "post_details",
                    "recruitment_type",
                    "department",
                    "designation",
                    "apply_url",
                    "apply_email",
                    "selection_process",
                    "exam_pattern",
                    "syllabus",
                    "physical_test_details",
                    "interview_details",
                    "official_notification_url",
                    "official_website",
                    "age_mode",
                    "fee_mode",
                    "educational_qualification",
                    "educational_qualification_en",
                    "educational_qualification_mr",
                    "educational_qualification_hi",
                    "age_criteria_type",
                    "age_min",
                    "age_max",
                    "age_as_on_date",
                    "eligible_dob_from",
                    "eligible_dob_to",
                    "age_limit_note_en",
                    "age_limit_note_mr",
                    "age_limit_note_hi",
                    "application_fee",
                    "application_fee_note_en",
                    "application_fee_note_mr",
                    "application_fee_note_hi",
                  ];
                  if (
                    hiddenJobFields.includes(key) ||
                    key === "education_mode" ||
                    key === "posts" ||
                    key === "total_vacancies" ||
                    key === "vacancy_breakdowns"
                  ) {
                    return null;
                  }
                }

                const criteriaType = String(
                  details.age_criteria_type || "age_range",
                );
                if (
                  (key === "age_min" &&
                    ["maximum_only", "dob_range", "text_only"].includes(
                      criteriaType,
                    )) ||
                  (key === "age_max" &&
                    ["minimum_only", "dob_range", "text_only"].includes(
                      criteriaType,
                    )) ||
                  (key === "age_as_on_date" &&
                    ["dob_range", "text_only"].includes(criteriaType)) ||
                  ((key === "eligible_dob_from" || key === "eligible_dob_to") &&
                    criteriaType !== "dob_range")
                ) {
                  return null;
                }

                const label = kind.api === "guides" ? ({article_type: "Guide Type", reading_time_minutes: "Reading Time (Minutes)", source_url: "Source URL"} as Record<string, string>)[key] || detailLabel(key) : detailLabel(key);
                const isBoolean = typeof value === "boolean";
                const isArray = Array.isArray(value);
                const isObject =
                  value !== null && typeof value === "object" && !isArray;
                const isNumber =
                  typeof value === "number" ||
                  (value === null &&
                    /count|minutes|marks|seconds|age_min|age_max|vacancies|duration/i.test(
                      key,
                    ));
                const isDate =
                  /date$|_date$/.test(key) ||
                  key === "eligible_dob_from" ||
                  key === "eligible_dob_to";
                const isLongText =
                  /details|description|qualification|eligibility|benefits|documents|instructions|syllabus|pattern|process|credentials|relaxation|beneficiaries|configuration|age_limit_note|application_fee_note|application_fees|examination_centres/i.test(
                    key,
                  );
                if (kind.api === "videos" && key === "upload_datetime") {
                  return <div key={key}>
                    <Input label={label} type="text" value={String(value ?? "")} onChange={event => updateDetail(key, event.target.value)} fullWidth size="sm" placeholder="2020-02-29T12:30:00Z" />
                    <small>Copy the exact original provider timestamp with its timezone. Leave blank if only the date is known. Required for VideoObject eligibility in this portal; do not guess a time.</small>
                  </div>;
                }
                if (kind.api === "videos" && key === "upload_date") {
                  return (
                    <div key={key}>
                      <Input
                        label={label}
                        type="date"
                        value={String(value ?? "")}
                        onChange={(event) => updateDetail(key, event.target.value || null)}
                        fullWidth
                        size="sm"
                      />
                      <small>Use the original publication date from the video provider. Leave blank if unknown; do not use this post&apos;s date.</small>
                    </div>
                  );
                }
                if (kind.api === "videos" && key === "available_languages") {
                  const languages = [
                    { value: "en", label: "English" },
                    { value: "mr", label: "Marathi" },
                    { value: "hi", label: "Hindi" },
                  ];
                  const selected = Array.isArray(value) ? value : ["en"];
                  return (
                    <div key={key}>
                      <span className="post-editor-field-label" id="video-available-languages-label">{label}</span>
                      <details style={{ border: "1px solid var(--shivanya-color-border, #777)", borderRadius: 6, padding: "8px 12px" }}>
                        <summary aria-labelledby="video-available-languages-label" style={{ cursor: "pointer" }}>
                          {languages.filter((language) => selected.includes(language.value)).map((language) => language.label).join(", ") || "Select languages"}
                        </summary>
                        <div style={{ display: "grid", gap: 8, paddingTop: 10 }}>
                          {languages.map((language) => (
                            <Checkbox
                              key={language.value}
                              label={language.label}
                              checked={selected.includes(language.value)}
                              onChange={(event) => updateDetail(key, event.target.checked
                                ? [...selected.filter((item) => item !== language.value), language.value]
                                : selected.filter((item) => item !== language.value))}
                              size="sm"
                            />
                          ))}
                        </div>
                      </details>
                    </div>
                  );
                }
                if (isBoolean)
                  return (
                    <Checkbox
                      key={key}
                      label={label}
                      checked={value}
                      onChange={(event) => updateDetail(key, event.target.checked)}
                      size="sm"
                    />
                  );
                if (DETAIL_OPTIONS[key])
                  return (
                    <Select
                      key={key}
                      label={label}
                      value={String(value ?? "")}
                      options={(kind.api === "schemes" && key === "application_mode" ? Object.keys(schemeModeLabels) : kind.api === "exams" && key === "application_mode" ? ["", "online", "offline", "both", "not_required"] : DETAIL_OPTIONS[key]).map((option) => ({ value: option, label: option === "" ? "Not specified" : option === "mcq" ? "Multiple Choice (MCQ)" : key === "article_type" ? guideTypeLabels[option] || detailLabel(option) : kind.api === "schemes" ? (({ ...schemeGovernmentLabels, ...schemeCategoryLabels, ...schemeStatusLabels, ...schemeModeLabels } as Record<string, {en: string}>)[option]?.en || detailLabel(option)) : detailLabel(option) }))}
                      onChange={(event) => updateDetail(key, event.target.value)}
                      fullWidth
                      size="sm"
                    />
                  );
                if (isArray)
                  return (
                    <Input
                      key={key}
                      label={label}
                      value={value.join(", ")}
                      onChange={(event) => updateDetail(key, event.target.value.split(",").map((item) => item.trim()).filter(Boolean))}
                      placeholder="Comma-separated values"
                      fullWidth
                      size="sm"
                    />
                  );
                if (isObject)
                  return (
                    <Textarea
                      key={key}
                      label={label}
                      rows={5}
                      value={JSON.stringify(value, null, 2)}
                      onChange={(event) => {
                        try {
                          updateDetail(key, JSON.parse(event.target.value));
                        } catch {
                          /* Keep the last valid object while typing. */
                        }
                      }}
                      fullWidth
                      size="sm"
                    />
                  );
                return isLongText ? (
                  <Textarea
                    key={key}
                    label={label}
                    rows={4}
                    value={String(value ?? "")}
                    onChange={(event) => updateDetail(key, event.target.value)}
                    fullWidth
                    size="sm"
                  />
                ) : (
                  <Input
                    key={key}
                    label={label}
                    type={isDate ? "date" : isNumber ? "number" : /url/i.test(key) || (["admit-cards", "results", "schemes"].includes(kind.api) && key === "official_website") ? "url" : "text"}
                    value={value === null ? "" : String(value)}
                    onChange={(event) => updateDetail(key, isNumber ? (event.target.value === "" ? null : Number(event.target.value)) : isDate && ["admit-cards", "results"].includes(kind.api) ? event.target.value || null : event.target.value)}
                    fullWidth
                    size="sm"
                  />
                );
              })}
            </div>
            {kind.api === "schemes" && <>
              {schemeTextFields.slice(0, 6).map(([field, label, , , long]) => <ExamTranslatedField key={field} field={field} label={label} row={details} language={form.default_language as ContentLanguage} onChange={updateDetail} long={long} legacyEnglish />)}
              <section className="post-editor-post-detail-section">
                <div className="post-editor-subsection-heading">
                  <div><h4>Scheme Benefits — Benefit Rows ({examRows(details.benefit_rows).length})</h4><small>Add one name and value per benefit, such as amount, instalments per year, payment method or funding. Leave blank if not applicable.</small></div>
                  <button type="button" className="post-editor-add-button" onClick={() => updateDetail("benefit_rows", [...examRows(details.benefit_rows), {name_en:"", name_mr:"", name_hi:"", value_en:"", value_mr:"", value_hi:""}])}>＋ Add Benefit Row</button>
                </div>
                <div className="post-editor-grid post-editor-single-column">
                  {examRows(details.benefit_rows).map((row, index) => (
                    <div key={index} className="post-editor-repeat-card post-editor-nested-card">
                      {(["name", "value"] as const).map(field => <ExamTranslatedField key={field} field={field} label={field === "name" ? "Benefit Name" : "Benefit Value / Description"} row={row} language={form.default_language as ContentLanguage} long={field === "value"} onChange={(key, value) => updateDetail("benefit_rows", examRows(details.benefit_rows).map((entry, i) => i === index ? {...entry, [key]: value} : entry))} />)}
                      <div className="post-editor-card-actions"><button type="button" className="post-editor-remove" onClick={() => updateDetail("benefit_rows", examRows(details.benefit_rows).filter((_, i) => i !== index))}>Remove benefit</button></div>
                    </div>
                  ))}
                </div>
              </section>
              {schemeTextFields.slice(6).map(([field, label, , , long]) => <ExamTranslatedField key={field} field={field} label={label} row={details} language={form.default_language as ContentLanguage} onChange={updateDetail} long={long} legacyEnglish />)}
            </>}
            {kind.api === "exams" && <ExamStructuredFields details={details} language={form.default_language as ContentLanguage} update={updateDetail} />}
            {workflowTextFields(kind.api).map(([field, label, long]) => <ExamTranslatedField key={`${kind.api}-${field}`} field={field} label={label} row={details} language={form.default_language as ContentLanguage} onChange={updateDetail} long={long} legacyEnglish />)}
          </section>
          {kind.api === "guides" && <GuideSectionEditor sections={Array.isArray(details.sections) ? details.sections as GuideSection[] : []} language={form.default_language as ContentLanguage} onChange={sections => updateDetail("sections", sections)} onImageBusy={setImageUploading} />}
          {!isTools && (
          <section id="audit-field-dates" tabIndex={-1} className="post-editor-important-dates">
            <div className="post-editor-section-heading">
              <h2>Important Dates</h2>
              <div className="post-editor-date-type-toggle"><Checkbox label="Show all date types" size="sm" checked={showAllDateTypes} onChange={event=>setShowAllDateTypes(event.target.checked)}/></div>
              <button
                type="button"
                onClick={() =>
                  setImportantDates((items) => [
                    ...items,
                    { ...createEmptyDate(items.length), date_type: (DATE_TYPES_BY_CATEGORY[kind.api] ?? DATE_TYPE_OPTIONS)[0] },
                  ])
                }
              >
                ＋ Add date
              </button>
            </div>
            {importantDates.map((item, index) => {
              const updateDate = (changes: Partial<DateInput>) =>
                setImportantDates((rows) =>
                  rows.map((row, rowIndex) =>
                    rowIndex === index ? { ...row, ...changes } : row,
                  ),
                );

              const changeFormat = (date_format: string) =>
                updateDate({
                  date_format,
                  date: "",
                  time: "",
                  start_date: "",
                  end_date: "",
                  month: "",
                  year: "",
                  month_years: [],
                  old_date: "",
                  new_date: "",
                  old_time: "",
                  new_time: "",
                });

              return (
                <details className="post-editor-repeat-card post-editor-collapsible" key={index}>
                  <summary className="post-editor-card-summary">
                    <span><strong>{item.label_en || `Date ${index + 1}`}</strong><small>{detailLabel(item.date_type)} · {DATE_FORMAT_OPTIONS.find((format) => format.value === item.date_format)?.label || "Date"}</small></span>
                  </summary>
                  <div className="post-editor-grid post-editor-date-controls-row">
                    <Input
                      label="Display order"
                      type="number"
                      min={0}
                      step={1}
                      value={String(item.sort_order)}
                      onChange={(event) => updateDate({ sort_order: Number(event.target.value) || 0 })}
                      fullWidth
                      size="sm"
                    />
                    <Select
                      label="Date type"
                      value={item.date_type}
                      options={DATE_TYPE_OPTIONS.filter((value) => showAllDateTypes || (DATE_TYPES_BY_CATEGORY[kind.api] ?? DATE_TYPE_OPTIONS).includes(value) || value === item.date_type).map((value) => ({ value, label: detailLabel(value) }))}
                      onChange={(event) => updateDate({ date_type: event.target.value })}
                      fullWidth
                      size="sm"
                    />
                    <Select
                      label="Date format"
                      value={item.date_format}
                      options={DATE_FORMAT_OPTIONS.map((format) => ({ value: format.value, label: format.label }))}
                      onChange={(event) => changeFormat(event.target.value)}
                      fullWidth
                      size="sm"
                    />
                  </div>

                  {item.date_format === "single" || item.date_format === "tentative" ? (
                    <div className="post-editor-grid post-editor-date-value-grid">
                      <Input label="Date" type="date" required value={item.date} onChange={(event) => updateDate({ date: event.target.value })} fullWidth size="sm" />
                      <Input label="Time (Optional)" type="time" value={item.time} onChange={(event) => updateDate({ time: event.target.value })} fullWidth size="sm" />
                    </div>
                  ) : null}

                  {item.date_format === "range" ? (
                    <div className="post-editor-grid post-editor-date-value-grid">
                      <Input label="Start date" type="date" required value={item.start_date} onChange={(event) => updateDate({ start_date: event.target.value })} fullWidth size="sm" />
                      <Input label="End date" type="date" required min={item.start_date || undefined} value={item.end_date} onChange={(event) => updateDate({ end_date: event.target.value })} fullWidth size="sm" />
                    </div>
                  ) : null}

                  {item.date_format === "month_year" ? (
                    <div className="post-editor-month-year-section">
                      <div className="post-editor-field">
                        <span className="post-editor-field-label">Month / Year *</span>
                        {item.month_years.map((entry, pairIndex) => (
                          <div key={pairIndex} className="post-editor-grid post-editor-month-year-row">
                            <Select
                              label="Month"
                              value={entry.month}
                              options={[
                                { value: "", label: "Select month" },
                                ...MONTH_OPTIONS.map((month, monthIndex) => ({ value: String(monthIndex + 1), label: month })),
                              ]}
                              onChange={(event) => {
                                const updated = [...item.month_years];
                                updated[pairIndex] = { ...entry, month: event.target.value };
                                updateDate({ month_years: updated });
                              }}
                              fullWidth
                              size="sm"
                            />
                            <Input
                              label="Year"
                              type="number"
                              required
                              min={1}
                              max={9999}
                              step={1}
                              placeholder="Year"
                              value={entry.year}
                              onChange={(event) => {
                                const updated = [...item.month_years];
                                updated[pairIndex] = { ...entry, year: event.target.value };
                                updateDate({ month_years: updated });
                              }}
                              fullWidth
                              size="sm"
                            />
                            <button
                              type="button"
                              onClick={() => updateDate({ month_years: item.month_years.filter((_, removeIndex) => removeIndex !== pairIndex) })}
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="post-editor-add-month-year"
                          onClick={() => updateDate({ month_years: [...item.month_years, { month: "", year: "" }] })}
                        >
                          + Add Month / Year
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {item.date_format === "revised" || item.date_format === "revised_with_time" ? (
                    <div className="post-editor-grid post-editor-date-value-grid">
                      <Input label="Original date" type="date" required value={item.old_date} onChange={(event) => updateDate({ old_date: event.target.value })} fullWidth size="sm" />
                      <Input label="Revised date" type="date" required value={item.new_date} onChange={(event) => updateDate({ new_date: event.target.value })} fullWidth size="sm" />
                      {item.date_format === "revised_with_time" ? (
                        <>
                          <Input label="Original time" type="time" required value={item.old_time} onChange={(event) => updateDate({ old_time: event.target.value })} fullWidth size="sm" />
                          <Input label="Revised time" type="time" required value={item.new_time} onChange={(event) => updateDate({ new_time: event.target.value })} fullWidth size="sm" />
                        </>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="post-editor-date-label-section">
                    <div className="post-editor-translation-heading">
                      <span>Label</span>
                      <button
                        type="button"
                        className="post-editor-show-translations"
                        aria-expanded={expandedImportantDateLanguages.includes(index)}
                        onClick={() => setExpandedImportantDateLanguages((current) =>
                          current.includes(index) ? current.filter((dateIndex) => dateIndex !== index) : [...current, index]
                        )}
                      >
                        {expandedImportantDateLanguages.includes(index) ? "− Hide other languages" : "+ Show other languages"}
                      </button>
                    </div>
                    <div className="post-editor-grid post-editor-single-column">
                      {([activeLanguage, ...(expandedImportantDateLanguages.includes(index)
                        ? (["en", "mr", "hi"] as ContentLanguage[]).filter((language) => language !== activeLanguage)
                        : [])] as ContentLanguage[]).map((lang) => (
                        <Input
                          key={lang}
                          label={`Label (${lang.toUpperCase()})${lang === "en" ? " " : ""}`}
                          required={lang === "en"}
                          maxLength={180}
                          value={String(item[`label_${lang}`] ?? "")}
                          onChange={(event) => updateDate({ [`label_${lang}`]: event.target.value })}
                          fullWidth
                          size="sm"
                        />
                      ))}
                    </div>
                  </div>

                  <div className="post-editor-date-description-section">
                    <div className="post-editor-translation-heading-description">
                      <span>Description</span>
                      <button
                        type="button"
                        className="post-editor-show-translations"
                        aria-expanded={expandedImportantDateDescriptionLanguages.includes(index)}
                        onClick={() => setExpandedImportantDateDescriptionLanguages((current) =>
                          current.includes(index) ? current.filter((dateIndex) => dateIndex !== index) : [...current, index]
                        )}
                      >
                        {expandedImportantDateDescriptionLanguages.includes(index) ? "− Hide other languages" : "+ Show other languages"}
                      </button>
                    </div>
                    <div className="post-editor-grid post-editor-single-column">
                      {([activeLanguage, ...(expandedImportantDateDescriptionLanguages.includes(index)
                        ? (["en", "mr", "hi"] as ContentLanguage[]).filter((language) => language !== activeLanguage)
                        : [])] as ContentLanguage[]).map((lang) => (
                        <Textarea
                          key={lang}
                          label={`Description (${lang.toUpperCase()})`}
                          rows={3}
                          maxLength={500}
                          value={String(item[`description_${lang}`] ?? "")}
                          onChange={(event) => updateDate({ [`description_${lang}`]: event.target.value })}
                          fullWidth
                          size="sm"
                        />
                      ))}
                    </div>
                  </div>

                  <div className="post-editor-card-actions">
                    <button
                      type="button"
                      className="post-editor-remove"
                      onClick={() => setImportantDates((rows) => rows.filter((_, rowIndex) => rowIndex !== index))}
                    >
                      Remove date
                    </button>
                  </div>
                </details>
              );
            })}
          </section>
          )}
<LinkedPostPicker kind="suggested" options={postLibrary.filter(item => item.id !== (staffMode?staffEditor?.targetId:renderedPostId)).map(item => ({ id: item.id, title_en: `${item.category__slug} · ${item.title_en || item.slug}`, isActive: item.is_active !== false && item.status === "published" && Boolean(item.published_at) }))} selectedIds={otherRelations.filter(row => row.relation_type === "suggested").map(row => row.target_post_id)} setSelectedIds={action => updateExamRelations("suggested", action)} loading={libraryState === "loading"} error={libraryState === "error" ? "Unable to load suggested posts." : undefined} />
{parentKinds.map(type => <LinkedPostPicker key={type} parent kind={type} options={(examLibraries[type] || []).filter(item=>item.id !== (staffMode?staffEditor?.targetId:renderedPostId))} selectedIds={otherRelations.filter(row=>row.relation_type===type).map(row=>row.target_post_id)} setSelectedIds={action=>updateExamRelations(type, action)} loading={examLibraryLoading} error={examLibraryError} />)}
          {["schemes", "guides"].includes(kind.api) && <LinkedPostPicker kind="related" options={(examLibraries.related || []).filter(item => item.id !== (staffMode?staffEditor?.targetId:renderedPostId))} selectedIds={otherRelations.filter(row => row.relation_type === "related").map(row => row.target_post_id)} setSelectedIds={action => updateExamRelations("related", action)} loading={examLibraryLoading} error={examLibraryError} />}
          {kind.api === "results" && <p className="post-editor-section-description">Select either a parent admit card or a parent exam, not both.</p>}
          {["jobs", "exams", "admit-cards", "results"].includes(kind.api) && (
            <section className="post-editor-videos">
              <div className="post-editor-section-heading"><div><h2>Connected Posts</h2><p className="post-editor-section-description">Saved connections are shown automatically. Manage a child from its own post editor.</p></div></div>
              <div className="post-editor-video-selected">
                {workflowConnections.length ? workflowConnections.map(({direction, post}) => (
                  <div key={post.id} className="post-editor-video-selected-row">
                    <span className="post-editor-video-selected-title">{direction === "parent" ? "Parent" : "Child"} · {post.category.slug} · {post.title_en} ({post.status})</span>
                    {!staffMode && <button type="button" className="post-editor-video-remove" onClick={() => router.push(`/admin/edit-post/${post.category.slug}/${encodeURIComponent(post.slug)}`)}>Edit</button>}
                  </div>
                )) : <p className="post-editor-video-empty">No saved workflow connections yet.</p>}
              </div>
            </section>
          )}
{kind.api !== "videos" && (
          <LinkedPostPicker kind="video" options={availableVideos} selectedIds={selectedVideoIds} setSelectedIds={setSelectedVideoIds} />
        )}
          {!isTools && (
          <>
          <LinkedPostPicker kind="tool" options={availableTools.filter(item => item.id !== (staffMode?staffEditor?.targetId:renderedPostId))} selectedIds={selectedToolIds} setSelectedIds={setSelectedToolIds} error={toolLibraryError} loading={toolLibraryLoading} />
          <section id="audit-field-links" tabIndex={-1} className="post-editor-important-links">
            <div className="post-editor-section-heading">
              <div>
                <h2>Important Links</h2>
                <p className="post-editor-section-description">Group related destinations under one title. Each group can have multiple action buttons.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const groupKey = `links-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
                  setImportantLinks((items) => [...items, {
                    name_en: "", name_mr: "", name_hi: "", group_key: groupKey,
                    action_text_en: "Click Here", action_text_mr: "", action_text_hi: "",
                    url: "", sort_order: items.length, is_active: true,
                  }]);
                }}
              >
                ＋ Add link group
              </button>
            </div>
            {Array.from(new Set(importantLinks.map((item) => item.group_key))).map((groupKey, groupIndex) => {
              const groupItems = importantLinks.filter((item) => item.group_key === groupKey);
              const first = groupItems[0];
              const titleLanguages: ContentLanguage[] = expandedImportantLinkTitleLanguages.includes(groupKey) ? ["en", "mr", "hi"] : [activeLanguage];
              const updateGroupTitle = (changes: Partial<LinkInput>) =>
                setImportantLinks((rows) => rows.map((row) => row.group_key === groupKey ? { ...row, ...changes } : row));
              const updateAction = (actionIndex: number, changes: Partial<LinkInput>) =>
                setImportantLinks((rows) => {
                  let current = 0;
                  return rows.map((row) => {
                    if (row.group_key !== groupKey) return row;
                    if (current++ === actionIndex) return { ...row, ...changes };
                    return row;
                  });
                });
              return (
                <details className="post-editor-repeat-card post-editor-collapsible post-editor-link-group" key={groupKey}>
                  <summary className="post-editor-card-summary">
                    <span>
                      <strong>{first.name_en || `Important Link Group ${groupIndex + 1}`}</strong>
                      <small>{groupItems.length} action {groupItems.length === 1 ? "link" : "links"}</small>
                    </span>
                  </summary>
                  <div className="post-editor-important-link-fields">
                    <div className="post-editor-link-translation">
                      <div className="post-editor-translation-heading">
                        <span>Group Title</span>
                        <button type="button" className="post-editor-show-translations"
                          aria-expanded={expandedImportantLinkTitleLanguages.includes(groupKey)}
                          onClick={() => setExpandedImportantLinkTitleLanguages((current) => current.includes(groupKey) ? current.filter((key) => key !== groupKey) : [...current, groupKey])}>
                          {expandedImportantLinkTitleLanguages.includes(groupKey) ? "− Hide other languages" : "+ Show other languages"}
                        </button>
                      </div>
                      <div className="post-editor-grid post-editor-link-language-grid">
                        {titleLanguages.map((lang) => (
                          <Input key={lang} label={`Group title (${lang.toUpperCase()})`}
                            value={String(first[`name_${lang}`] ?? "")}
                            onChange={(event) => updateGroupTitle({ [`name_${lang}`]: event.target.value })}
                            fullWidth size="sm" />
                        ))}
                      </div>
                    </div>
                    <div className="post-editor-link-actions-editor">
                      <div className="post-editor-link-actions-heading">
                        <strong>Action Links</strong>
                        <button type="button" onClick={() => setImportantLinks((rows) => [...rows, {
                          ...first,
                          action_text_en: "Click Here", action_text_mr: "", action_text_hi: "",
                          url: "", sort_order: rows.length, is_active: true,
                        }])}>＋ Add action</button>
                      </div>
                      {groupItems.map((action, actionIndex) => {
                        const actionKey = `${groupKey}-${actionIndex}`;
                        const actionLanguages: ContentLanguage[] = expandedImportantLinkActionLanguages.includes(actionKey) ? ["en", "mr", "hi"] : [activeLanguage];
                        return (
                          <div className="post-editor-link-action-card" key={actionIndex}>
                            <div className="post-editor-link-action-topline">
                              <span>Action {actionIndex + 1}</span>
                              <button type="button" className="post-editor-remove" onClick={() => setImportantLinks((rows) => {
                                const remaining = rows.filter((row) => !(row.group_key === groupKey && row === action));
                                return remaining;
                              })}>Remove</button>
                            </div>
                            <div className="post-editor-link-translation">
                              <div className="post-editor-translation-heading2">
                                <span>Button Text</span>
                                <button type="button" className="post-editor-show-translations"
                                  aria-expanded={expandedImportantLinkActionLanguages.includes(actionKey)}
                                  onClick={() => setExpandedImportantLinkActionLanguages((current) => current.includes(actionKey) ? current.filter((key) => key !== actionKey) : [...current, actionKey])}>
                                  {expandedImportantLinkActionLanguages.includes(actionKey) ? "− Hide other languages" : "+ Show other languages"}
                                </button>
                              </div>
                              <div className="post-editor-grid post-editor-link-language-grid">
                                {actionLanguages.map((lang) => (
                                  <Input key={lang} label={`Button text (${lang.toUpperCase()})`}
                                    value={String(action[`action_text_${lang}`] ?? "")}
                                    onChange={(event) => updateAction(actionIndex, { [`action_text_${lang}`]: event.target.value })}
                                    placeholder={lang === "en" ? "Apply Online / Download PDF" : ""}
                                    fullWidth size="sm" />
                                ))}
                              </div>
                            </div>
                            <Input type="url" label="Destination URL" value={action.url}
                              onChange={(event) => updateAction(actionIndex, { url: event.target.value })}
                              placeholder="https://" fullWidth size="sm" />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="post-editor-card-actions">
                    <button type="button" className="post-editor-remove"
                      onClick={() => setImportantLinks((rows) => rows.filter((row) => row.group_key !== groupKey))}>
                      Remove link group
                    </button>
                  </div>
                </details>
              );
            })}
          </section>
          <section className="post-editor-required-documents">
            <div className="post-editor-section-heading">
              <div><h2>Photo Requirements</h2><p className="post-editor-section-description">Set photo type, size, quantity, background and instructions. All fields are optional.</p></div>
              <button type="button" onClick={() => setPhotoRequirements((items) => [...items, createEmptyPhotoRequirement(items.length)])}>＋ Add Photo Requirement</button>
            </div>
            {photoRequirements.map((photo, index) => {
              const updatePhoto = (changes: Partial<PhotoRequirementInput>) => setPhotoRequirements((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item));
              return <details className="post-editor-repeat-card post-editor-collapsible post-editor-required-document-card" key={index}>
                <summary className="post-editor-card-summary"><span><strong>{photo.photo_type ? photo.photo_type.replaceAll("_", " ") : `Photo Requirement ${index + 1}`}</strong><small>{photo.photo_size || "Photo specifications not added"}</small></span></summary>
                <div className="post-editor-faq-fields">
                  <div className="post-editor-grid">
                    <label>Photo Type<select value={photo.photo_type} onChange={(event) => updatePhoto({ photo_type: event.target.value })}><option value="">Not specified</option><option value="passport_size">Passport Size</option><option value="live_photo">Live Photo</option><option value="other">Other</option><option value="not_applicable">Not Applicable</option></select></label>
                    <Input label="Photo Size" placeholder="e.g. 35 × 45 mm" value={photo.photo_size} onChange={(event) => updatePhoto({ photo_size: event.target.value })} fullWidth size="sm" />
                    <Input type="number" label="Photo Quantity" min="0" value={photo.photo_quantity} onChange={(event) => updatePhoto({ photo_quantity: event.target.value })} fullWidth size="sm" />
                    <Input label="Photo Background" placeholder="e.g. White" value={photo.photo_background} onChange={(event) => updatePhoto({ photo_background: event.target.value })} fullWidth size="sm" />
                  </div>
                  <Textarea label="Other Specifications" rows={2} value={photo.other_specifications} onChange={(event) => updatePhoto({ other_specifications: event.target.value })} fullWidth />
                  <div className="post-editor-link-translation"><strong>Instructions</strong>{(["en", "mr", "hi"] as ContentLanguage[]).map((lang) => <Textarea key={lang} label={`Instructions (${lang.toUpperCase()})`} rows={2} value={photo[`instructions_${lang}`]} onChange={(event) => updatePhoto({ [`instructions_${lang}`]: event.target.value })} fullWidth />)}</div>
                  <label className="post-editor-check"><input type="checkbox" checked={photo.is_active} onChange={(event) => updatePhoto({ is_active: event.target.checked })} />Show this photo requirement on the public post</label>
                </div>
                <div className="post-editor-card-actions"><button type="button" className="post-editor-remove" onClick={() => setPhotoRequirements((items) => items.filter((_, itemIndex) => itemIndex !== index))}>Remove photo requirement</button></div>
              </details>;
            })}
          </section>
          <section className="post-editor-required-documents">
            <div className="post-editor-section-heading">
              <div><h2>Signature Requirements</h2><p className="post-editor-section-description">Set signature type, format, size and instructions. All fields are optional.</p></div>
              <button type="button" onClick={() => setSignatureRequirements((items) => [...items, createEmptySignatureRequirement(items.length)])}>＋ Add Signature Requirement</button>
            </div>
            {signatureRequirements.map((signature, index) => {
              const updateSignature = (changes: Partial<SignatureRequirementInput>) => setSignatureRequirements((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item));
              return <details className="post-editor-repeat-card post-editor-collapsible post-editor-required-document-card" key={index}>
                <summary className="post-editor-card-summary"><span><strong>{signature.signature_type ? signature.signature_type.replaceAll("_", " ") : `Signature Requirement ${index + 1}`}</strong><small>{signature.signature_format || "Signature specifications not added"}</small></span></summary>
                <div className="post-editor-faq-fields">
                  <div className="post-editor-grid">
                    <label>Signature Type<select value={signature.signature_type} onChange={(event) => updateSignature({ signature_type: event.target.value })}><option value="">Not specified</option><option value="scanned">Scanned</option><option value="physical">Physical</option><option value="other">Other</option><option value="not_applicable">Not Applicable</option></select></label>
                    <Input label="Signature Format" placeholder="e.g. JPG, JPEG, PNG" value={signature.signature_format} onChange={(event) => updateSignature({ signature_format: event.target.value })} fullWidth size="sm" />
                    <Input label="Signature Size" placeholder="e.g. 10–20 KB" value={signature.signature_size} onChange={(event) => updateSignature({ signature_size: event.target.value })} fullWidth size="sm" />
                  </div>
                  <Textarea label="Other Specifications" rows={2} value={signature.other_specifications} onChange={(event) => updateSignature({ other_specifications: event.target.value })} fullWidth />
                  <div className="post-editor-link-translation"><strong>Instructions</strong>{(["en", "mr", "hi"] as ContentLanguage[]).map((lang) => <Textarea key={lang} label={`Instructions (${lang.toUpperCase()})`} rows={2} value={signature[`instructions_${lang}`]} onChange={(event) => updateSignature({ [`instructions_${lang}`]: event.target.value })} fullWidth />)}</div>
                  <label className="post-editor-check"><input type="checkbox" checked={signature.is_active} onChange={(event) => updateSignature({ is_active: event.target.checked })} />Show this signature requirement on the public post</label>
                </div>
                <div className="post-editor-card-actions"><button type="button" className="post-editor-remove" onClick={() => setSignatureRequirements((items) => items.filter((_, itemIndex) => itemIndex !== index))}>Remove signature requirement</button></div>
              </details>;
            })}
          </section>
          <section id="audit-field-documents" tabIndex={-1} className="post-editor-required-documents post-editor-faqs">
            <div className="post-editor-section-heading">
              <div><h2>Required Documents</h2><p className="post-editor-section-description">Add document names, descriptions, compulsory/optional status, original and photocopy requirements, copies and multilingual instructions. All fields are optional.</p></div>
              <button type="button" onClick={() => setRequiredDocuments((items) => [...items, createEmptyRequiredDocument(items.length)])}>＋ Add Required Document</button>
            </div>
            {requiredDocuments.map((document, index) => {
              const updateDocument = (changes: Partial<RequiredDocumentInput>) => setRequiredDocuments((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item));
              const showLanguages = expandedRequiredDocumentLanguages.includes(index);
              const languages: ContentLanguage[] = showLanguages ? ["en", "mr", "hi"] : [activeLanguage];
              return (
                <details className="post-editor-repeat-card post-editor-collapsible post-editor-required-document-card" key={index}>
                  <summary className="post-editor-card-summary"><span><strong>{document.name_en || `Required Document ${index + 1}`}</strong><small>{document.category || "Category not selected"} · {document.requirement || "Requirement not selected"}</small></span></summary>
                  <div className="post-editor-faq-fields">
                    <div className="post-editor-link-translation">
                      <div className="post-editor-translation-heading"><span>Document Name</span><button type="button" className="post-editor-show-translations" aria-expanded={showLanguages} onClick={() => setExpandedRequiredDocumentLanguages((current) => current.includes(index) ? current.filter((value) => value !== index) : [...current, index])}>{showLanguages ? "− Hide other languages" : "+ Show other languages"}</button></div>
                      {languages.map((lang) => <Input key={lang} label={`Document name (${lang.toUpperCase()})`} value={document[`name_${lang}`]} onChange={(event) => updateDocument({ [`name_${lang}`]: event.target.value })} fullWidth size="sm" />)}
                    </div>
                    <div className="post-editor-link-translation"><div className="post-editor-translation-heading"><span>Description</span></div>{languages.map((lang) => <Textarea key={lang} label={`Description (${lang.toUpperCase()})`} rows={3} value={document[`description_${lang}`]} onChange={(event) => updateDocument({ [`description_${lang}`]: event.target.value })} fullWidth />)}</div>
                    <div className="post-editor-grid">
                      <label>Category<select value={document.category} onChange={(event) => updateDocument({ category: event.target.value })}><option value="">Not specified</option><option value="identity_proof">Identity Proof</option><option value="address_proof">Address Proof</option><option value="dob_proof">Date of Birth Proof</option><option value="educational_certificate">Educational Certificate</option><option value="school_leaving">School Leaving Certificate</option><option value="marksheet">Marksheet</option><option value="degree_certificate">Degree Certificate</option><option value="caste_certificate">Caste Certificate</option><option value="caste_validity">Caste Validity Certificate</option><option value="non_creamy_layer">Non-Creamy Layer Certificate</option><option value="ews_certificate">EWS Certificate</option><option value="income_certificate">Income Certificate</option><option value="domicile_certificate">Domicile Certificate</option><option value="nationality_certificate">Nationality Certificate</option><option value="residence_certificate">Residence Certificate</option><option value="experience_certificate">Experience Certificate</option><option value="employment_registration">Employment Registration</option><option value="disability_certificate">Disability Certificate</option><option value="medical_fitness">Medical Fitness Certificate</option><option value="ex_serviceman">Ex-Serviceman Certificate</option><option value="sports_certificate">Sports Certificate</option><option value="orphan_certificate">Orphan Certificate</option><option value="aadhaar_document">Aadhaar Related Document</option><option value="bank_proof">Bank Account Proof</option><option value="passport">Passport</option><option value="photograph">Photograph</option><option value="signature">Signature</option><option value="affidavit">Affidavit / Declaration</option><option value="noc">NOC (No Objection Certificate)</option><option value="other">Other Supporting Document</option></select></label>
                      <label>Requirement<select value={document.requirement} onChange={(event) => updateDocument({ requirement: event.target.value })}><option value="">Not specified</option><option value="compulsory">Compulsory</option><option value="optional">Optional</option></select></label>
                      <label>Original Required<select value={document.original_required} onChange={(event) => updateDocument({ original_required: event.target.value })}><option value="">Not specified</option><option value="true">Yes</option><option value="false">No</option></select></label>
                      <label>Photocopy Required<select value={document.photocopy_required} onChange={(event) => updateDocument({ photocopy_required: event.target.value })}><option value="">Not specified</option><option value="true">Yes</option><option value="false">No</option></select></label>
                      <Input type="number" label="Number of Copies" min="0" value={document.number_of_copies} onChange={(event) => updateDocument({ number_of_copies: event.target.value })} fullWidth size="sm" />
                      <Input type="number" label="Quantity" min="0" value={document.quantity} onChange={(event) => updateDocument({ quantity: event.target.value })} fullWidth size="sm" />
                    </div>
                    <div className="post-editor-link-translation"><div className="post-editor-translation-heading"><span>Additional Instructions</span></div>{(["en", "mr", "hi"] as ContentLanguage[]).map((lang) => <Textarea key={lang} label={`Additional instructions (${lang.toUpperCase()})`} rows={3} value={document[`instructions_${lang}`]} onChange={(event) => updateDocument({ [`instructions_${lang}`]: event.target.value })} fullWidth />)}</div>
                    <label className="post-editor-check"><input type="checkbox" checked={document.is_active} onChange={(event) => updateDocument({ is_active: event.target.checked })} />Show this document on the public post</label>
                  </div>
                  <div className="post-editor-card-actions"><button type="button" className="post-editor-remove" onClick={() => setRequiredDocuments((items) => items.filter((_, itemIndex) => itemIndex !== index))}>Remove document</button></div>
                </details>
              );
            })}
          </section>
          </>
          )}
          <section id="audit-field-faqs" tabIndex={-1} className="post-editor-faqs">
            <div className="post-editor-section-heading"><div><h2>Frequently Asked Questions</h2><p className="post-editor-section-description">Add common questions and answers. Translate each question and answer independently.</p></div>
              <button type="button" onClick={() => setFaqs((items) => [...items, { question_en: "", question_mr: "", question_hi: "", answer_en: "", answer_mr: "", answer_hi: "", sort_order: items.length, is_active: true }])}>＋ Add FAQ</button>
            </div>
            {faqs.map((faq, index) => {
              const questionLanguages: ContentLanguage[] = expandedFaqQuestionLanguages.includes(index) ? ["en", "mr", "hi"] : [activeLanguage];
              const answerLanguages: ContentLanguage[] = expandedFaqAnswerLanguages.includes(index) ? ["en", "mr", "hi"] : [activeLanguage];
              const updateFAQ = (changes: Partial<FAQInput>) => setFaqs((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item));
              return <details className="post-editor-repeat-card post-editor-collapsible post-editor-faq-card" key={index}>
                <summary className="post-editor-card-summary"><span><strong>{faq.question_en || `Question ${index + 1}`}</strong><small>FAQ {index + 1}</small></span></summary>
                <div className="post-editor-faq-fields">
                  <div className="post-editor-link-translation">
                    <div className="post-editor-translation-heading"><span>Question</span><button type="button" className="post-editor-show-translations" aria-expanded={expandedFaqQuestionLanguages.includes(index)} onClick={() => setExpandedFaqQuestionLanguages((current) => current.includes(index) ? current.filter((value) => value !== index) : [...current, index])}>{expandedFaqQuestionLanguages.includes(index) ? "− Hide other languages" : "+ Show other languages"}</button></div>
                    {questionLanguages.map((lang) => <Input key={lang} label={`Question (${lang.toUpperCase()})`} value={String(faq[`question_${lang}`] ?? "")} onChange={(event) => updateFAQ({ [`question_${lang}`]: event.target.value })} fullWidth size="sm" />)}
                  </div>
                  <div className="post-editor-link-translation">
                    <div className="post-editor-translation-heading"><span>Answer</span><button type="button" className="post-editor-show-translations" aria-expanded={expandedFaqAnswerLanguages.includes(index)} onClick={() => setExpandedFaqAnswerLanguages((current) => current.includes(index) ? current.filter((value) => value !== index) : [...current, index])}>{expandedFaqAnswerLanguages.includes(index) ? "− Hide other languages" : "+ Show other languages"}</button></div>
                    {answerLanguages.map((lang) => <Textarea key={lang} label={`Answer (${lang.toUpperCase()})`} value={String(faq[`answer_${lang}`] ?? "")} onChange={(event) => updateFAQ({ [`answer_${lang}`]: event.target.value })} rows={4} fullWidth />)}
                  </div>
                  <label className="post-editor-check"><input type="checkbox" checked={faq.is_active} onChange={(event) => updateFAQ({ is_active: event.target.checked })} />Show this FAQ on the public post</label>
                </div>
                <div className="post-editor-card-actions"><button type="button" className="post-editor-remove" onClick={() => setFaqs((items) => items.filter((_, itemIndex) => itemIndex !== index))}>Remove FAQ</button></div>
              </details>;
            })}
          </section>
          <section id="audit-field-settings" tabIndex={-1}>
            <h2>Post Settings</h2>
            <div className="post-editor-settings-grid">
              {(
                [
                  ["is_active", "Post is active"],
                  ["is_featured", "Feature this post"],
                  ["comments_enabled", "Allow comments"],
                  ["reactions_enabled", "Allow likes and dislikes"],
                ] as const
              ).map(([key, label]) => (
                <label className="post-editor-check" key={key}>
                  <input
                    type="checkbox"
                    checked={form[key]}
                    onChange={(event) => update(key, event.target.checked)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </section>
          <ContentAuditEditorPanel key={kind.api} category={kind.api} document={payload} revision={currentSnapshot} postId={staffMode?staffEditor?.targetId:renderedPostId} onCorrect={focusAuditSection}/>
          <section id="audit-field-seo" tabIndex={-1} className="post-editor-seo">
            <div className="post-editor-section-heading">
              <div>
                <h2><SearchIcon size={20} decorative /> Search Engine Optimization</h2>
                <p className="post-editor-section-description">Improve how this post appears in search results. Suggestions are advisory and never block publishing.</p>
              </div>
            </div>
            {kind.api === "guides" && <Select label="SEO language" value={seoPreviewLanguage} onChange={event => setSeoPreviewLanguage(event.target.value as ContentLanguage)} options={[{ value: "en", label: "English" }, { value: "mr", label: "Marathi" }, { value: "hi", label: "Hindi" }]} size="sm" />}
            {kind.api === "guides" && <small>Each language uses its own saved SEO title and description, with post content and English metadata as fallbacks.</small>}
            <div className="post-editor-seo-score" data-tone={seoTone} role="status">
              <svg viewBox="0 0 110 110" width="72" height="72" aria-hidden="true">
                <circle cx="55" cy="55" r="46" fill="none" stroke="currentColor" opacity=".14" strokeWidth="8" />
                <circle cx="55" cy="55" r="46" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" pathLength="100" strokeDasharray={seo.score + " 100"} transform="rotate(-90 55 55)" />
                <text x="55" y="54" textAnchor="middle" fontSize="28" fontWeight="700" fill="currentColor">{seo.score}</text>
                <text x="55" y="72" textAnchor="middle" fontSize="12" fill="currentColor">/ 100</text>
              </svg>
              <div>
                <h3>{seoLevel} SEO</h3>
                <p>{`${seo.coverage}% of applicable weighted checks verified. Unverified checks are not treated as passes.`}</p>
                <small>Score covers verified applicable checks only; not a Google ranking score.</small>
              </div>
            </div>
            <details className="post-editor-seo-disclosure" open><summary><span>Search metadata</span><span className="post-editor-seo-disclosure-icons" aria-hidden="true"><ChevronDownIcon size={14} className="seo-disclosure-down"/><ChevronUpIcon size={14} className="seo-disclosure-up"/></span></summary><div className="post-editor-seo-disclosure-body">
            <div className="post-editor-seo-field">
              <Input label={`SEO Title (${seoLanguageLabel})`} maxLength={240} value={form[`meta_title_${seoLanguage}`]} placeholder="Uses post title when empty" onChange={event => update(`meta_title_${seoLanguage}`, event.target.value)} fullWidth size="sm" />
              <div className="post-editor-seo-counter"><small>Recommended: 30–60 characters</small><small data-pass={seo.titleLength >= 30 && seo.titleLength <= 60}>{seo.titleLength} / 60</small></div>
            </div>
            <div className="post-editor-seo-field">
              <Textarea label={`SEO Description (${seoLanguageLabel})`} maxLength={320} rows={3} value={form[`meta_description_${seoLanguage}`]} placeholder="Uses post summary when empty" onChange={event => update(`meta_description_${seoLanguage}`, event.target.value)} fullWidth />
              <div className="post-editor-seo-counter"><small>Recommended: 120–160 characters</small><small data-pass={seo.descriptionLength >= 120 && seo.descriptionLength <= 160}>{seo.descriptionLength} / 160</small></div>
            </div>
            <div className="post-editor-seo-field">
              <Input label="Focus Keyword" value={tags[0] || ""} placeholder="Main topic or search phrase" onChange={event => { const value = event.target.value; setTags(current => [value, ...current.slice(1)]); }} onBlur={() => setTags(current => seoTags(current))} fullWidth size="sm" />
              <small>The first related tag is the focus keyword. Editing it also updates that tag.</small>
            </div>
            <div id="audit-field-tags" tabIndex={-1} className="post-editor-tags-field">
              <div className="post-editor-tags-heading"><label htmlFor="post-related-tags">Related Tags</label><span>{tags.filter(tag=>tag.trim()).length} tags</span></div>
              <div className="post-editor-tags-input" onClick={() => document.getElementById("post-related-tags")?.focus()}>
                {tags.map((tag, index) => tag.trim() ? (
                  <span className="post-editor-tag-chip" data-focus={index===0} key={tag + "-" + index}>
                    <span>{tag}</span>{index===0&&<small className="post-editor-focus-tag">Focus</small>}
                    <button type="button" aria-label={"Remove " + tag} onClick={event=>{event.stopPropagation();setTags(current=>current.filter((_,tagIndex)=>tagIndex!==index));}}>×</button>
                  </span>
                ) : null)}
                <input
                  id="post-related-tags"
                  value={tagInput}
                  onChange={(event) => handleTagInputChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") { event.preventDefault(); commitTagInput(); }
                    else if (event.key === "Backspace" && !tagInput && tags.length) setTags((current) => current.slice(0, -1));
                  }}
                  onBlur={commitTagInput}
                  placeholder={tags.length ? "Add another tag..." : "Type a tag and press comma or Enter"}
                  aria-label="Add related tag"
                />
              </div>
              <small>Press comma or Enter to add a tag. The first tag is also the focus keyword.</small>
            </div>
            </div></details>
            <details className="post-editor-seo-disclosure"><summary><span>Google Search Preview</span><span className="post-editor-seo-disclosure-icons" aria-hidden="true"><ChevronDownIcon size={14} className="seo-disclosure-down"/><ChevronUpIcon size={14} className="seo-disclosure-up"/></span></summary><div className="post-editor-seo-preview">
              <div className="post-editor-seo-heading">
                <h3>Google Search Preview</h3>
              </div>
              <div className="post-editor-seo-snippet">
                <strong>ShivanyaMS</strong>
                <small>{seoSiteUrl} › {kind.slug} › {seo.slug || "post-slug"}</small>
                <p className="post-editor-seo-snippet-title">{seo.title ? seo.title + " | SHIVANYAMS" : "Your post title | SHIVANYAMS"}</p>
                <p>{seo.description || "Add a description or summary; otherwise the public page uses its category description."}</p>
              </div>
              <small>Illustrative preview; search engines may rewrite or shorten titles and descriptions.</small>
            </div>
            </details>
            <PostEditorSeoAnalysis seo={seo}/>
          </section>
          </fieldset>
          <fieldset disabled={imageUploading} className="post-editor-actions post-editor-actions-draft" style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
            <div className="post-editor-transfer-actions">
              {staffEditor?.canImport && <ImportPostButton key={"staff-import-"+(staffDraftId??kind.api)} staff staffDraft={staffDraftId&&staffRevision!==undefined?{id:staffDraftId,revision:staffRevision,category:kind.api}:undefined} initialCategory={kind.api} singleCreate allowedCategories={staffEditor.categories} disabled={saving||autosaveBusy||hasUnsavedChanges||Boolean(staffEditor.targetId&&!staffDraftId)} />}
              {!staffMode && <ImportPostButton key={renderedPostId || kind.api} target={renderedPostId ? { id: renderedPostId, category: kind.api } : undefined} initialCategory={kind.api} singleCreate={!renderedPostId} disabled={Boolean((editing && !renderedPostId) || hasUnsavedChanges || autosaveBusy || autosaveState === "saving" || saving)} />}
            </div>
            <div className="post-editor-action-buttons">
              <button type="button" disabled={imageUploading||saving||autosaveBusy||autosaveState==="saving"||(!(staffMode?staffDraftId:renderedPostId)&&(!currentTitle||slugAvailable!==true))} onClick={()=>void previewSavedPost()}><EyeIcon size={16} decorative/><span>Preview</span></button>
              {staffEditor?.canExport && staffDraftId && <button type="button" className="admin-secondary-button admin-post-export-trigger" disabled={saving||autosaveBusy} onClick={()=>void exportStaffDraft()}><DownloadIcon size={16} decorative/><span>Export JSON</span></button>}
              {!staffMode && (editing || postCreated) && <ExportPostButton category={kind.api} getSlug={() => currentSlugRef.current} disabled={hasUnsavedChanges || autosaveBusy || autosaveState === "saving" || saving} />}
              {!staffMode && !editing && <button type="button" disabled={saving || autosaveBusy || autosaveState === "saving" || !activeCategory || !hasPendingActionChanges} onClick={() => void changePostStatus("draft")}>Save as Draft</button>}
              <button type="submit" disabled={saving || autosaveBusy || autosaveState === "saving" || !activeCategory || (staffMode ? !currentTitle || !form.slug : (!renderedPostId && !hasPendingActionChanges))}>{saving ? "Saving..." : "Save & Exit"}</button>
              {staffMode ? staffEditor?.canSubmit && <button type="button" className="post-editor-publish-button post-editor-submit-review" disabled={saving||autosaveBusy||!currentTitle||!form.slug} onClick={()=>void submitStaffReview()}>Submit for review</button> : <button type="button" className="post-editor-publish-button" disabled={saving || autosaveBusy || autosaveState === "saving" || !canPublish} onClick={() => void changePostStatus("published")}>Publish</button>}
            </div>
          </fieldset>
        </form>
      </div>
    </main>
  );
}
