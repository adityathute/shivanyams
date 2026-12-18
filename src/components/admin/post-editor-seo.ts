import { getVideoThumbnail, validVideoUrl } from "../../lib/video-availability";
import { isUtility, readToolInstructions, toolTypes } from "../tools/utilities";
import { slugify } from "../../app/admin/admin-utils";

export const EMPTY = {
  title_en: "",
  title_mr: "",
  title_hi: "",
  slug: "",
  summary_en: "",
  summary_mr: "",
  summary_hi: "",
  body_en: "",
  body_mr: "",
  body_hi: "",
  location: "",
  state: "",
  country: "India",
  featured_image_url: "",
  default_language: "en",
  meta_title_en: "",
  meta_title_mr: "",
  meta_title_hi: "",
  meta_description_en: "",
  meta_description_mr: "",
  meta_description_hi: "",
  meta_keywords: "",
  comments_enabled: true,
  reactions_enabled: true,
  is_featured: false,
  is_active: true,
};

export type FormState = typeof EMPTY;
export type ContentLanguage = "en" | "mr" | "hi";

export const seoSiteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.shivanyams.com").replace(/\/+$/, "");

function seoNormalize(value: string) {
  return value.normalize("NFKC").toLocaleLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
}

export function seoTags(tags: string[]) {
  const seen = new Set<string>();
  return tags.map(tag => tag.trim()).filter(tag => {
    const key = tag.toLocaleLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Only editorial text counts; identifiers, enum values, links and empty templates do not.
function seoEditorialText(value: unknown): string {
  if (typeof value === "string") return /^https?:\/\//i.test(value.trim()) ? "" : value.trim();
  if (Array.isArray(value)) return value.map(seoEditorialText).filter(Boolean).join(" ");
  if (!value || typeof value !== "object") return "";
  return Object.entries(value).filter(([key]) => /^(?:title|body|text|description|name|post_name|value|note|answer|question|caption|alt|step|instructions?|educational_qualification)(?:_|$)|^(?:en|mr|hi|items|rows|columns|cells|steps|guidelines|subjects|education|qualifications)$/.test(key))
    .map(([, item]) => seoEditorialText(item)).filter(Boolean).join(" ");
}

export function analyzePostSeo(form: FormState, kind: string, details: Record<string, unknown>, tags: string[], links: {is_active:boolean;name_en:string;url:string}[], relatedCount: number, language: ContentLanguage, slugAvailable: boolean | null) {
  const first = (...values: string[]) => values.find(value => value.trim())?.trim() || "";
  const localized = kind === "guides" && language !== "en";
  const rawTitle = first(localized ? form[`meta_title_${language}`] : "", localized ? form[`title_${language}`] : "", form.meta_title_en, form.title_en, form.title_mr, form.title_hi);
  const title = rawTitle.replace(/\s*\|\s*SHIVANYAMS\s*$/i, "");
  const previewTitle = kind === "tools" ? title.replace(/(^|[\s\-–—/(:])([a-z])/g, (_, prefix: string, initial: string) => prefix + initial.toUpperCase()) : title;
  const description = first(localized ? form[`meta_description_${language}`] : "", localized ? form[`summary_${language}`] : "", form.meta_description_en, form.summary_en, form.summary_mr, form.summary_hi);
  const slug = form.slug || slugify(form.title_en);
  const keyword = seoNormalize(tags[0] || "");
  const contains = (value: string) => Boolean(keyword && (" " + seoNormalize(value) + " ").includes(" " + keyword + " "));
  const titleLength = Array.from(title).length;
  const descriptionLength = Array.from(description).length;
  const fieldGroups: Record<string, string[]> = {
    jobs: ["department", "designation", "post_details", "educational_qualification", "selection_process", "exam_pattern", "syllabus", "posts"],
    schemes: ["scheme_name", "benefits", "eligibility", "application_process", "instructions", "benefit_rows"],
    exams: ["exam_name", "conducting_authority", "eligibility", "exam_pattern", "syllabus", "instructions", "groups"],
    "admit-cards": ["exam_name", "issuing_authority", "required_credentials", "download_instructions", "important_instructions"],
    results: ["examination_name", "issuing_authority", "required_credentials", "download_instructions", "instructions"],
    guides: ["sections"],
    videos: [],
    tools: ["instructions"],
  };
  const extra = Object.entries(details).filter(([key]) => (fieldGroups[kind] || []).includes(key.replace(/_(en|mr|hi)$/, ""))).map(([key, value]) => key === "sections" ? (Array.isArray(value) ? value as Record<string, unknown>[] : []).map(section => seoEditorialText(Object.fromEntries(Object.entries(section).filter(([field]) => !/^title_(en|mr|hi)$/.test(field))))).join(" ") : seoEditorialText(value)).join(" ");
  const toolInstructions = kind === "tools" ? seoEditorialText(readToolInstructions(details.configuration)) : "";
  const body = [form.body_en, form.body_mr, form.body_hi, extra, toolInstructions].join(" ").trim();
  const summary = [form.summary_en, form.summary_mr, form.summary_hi].join(" ");
  const content = [summary, body].join(" ");
  const video = { featured_image_url: form.featured_image_url, video_details: { video_url: String(details.video_url ?? ""), embed_url: String(details.embed_url ?? ""), thumbnail_url: String(details.thumbnail_url ?? "") } };
  const videoReady = Boolean(validVideoUrl(video.video_details.video_url) || validVideoUrl(video.video_details.embed_url));
  const toolReady = typeof details.tool_key === "string" && isUtility(details.tool_key) && toolTypes[details.tool_key] === details.tool_type;
  const imageReady = Boolean(validVideoUrl(form.featured_image_url) || (kind === "videos" && getVideoThumbnail(video)));
  const linkReady = relatedCount > 0 || links.some(link => link.is_active && link.name_en.trim() && validVideoUrl(link.url)) ||
    Object.entries(details).some(([key, value]) => /(?:_url|_website)$/.test(key) && typeof value === "string" && validVideoUrl(value));
  const instructionsReady = Boolean(seoNormalize(body));
  const contentReady = kind === "videos" ? videoReady && Boolean(seoNormalize(content)) : kind === "tools" ? Boolean(toolReady || instructionsReady) && Boolean(seoNormalize(content)) : Boolean(seoNormalize(body));
  type Status = "passed" | "warning" | "failed" | "critical" | "not applicable" | "not verified";
  type Check = { good: string; fix: string; status: Status; pass: boolean; weight: number; group: string };
  const checks: Check[] = [];
  const add = (group: string, weight: number, good: string, fix: string, result: boolean | Status, advisory = false) => {
    const status: Status = typeof result === "boolean" ? result ? "passed" : advisory ? "warning" : "failed" : result;
    checks.push({ group, weight, good, fix, status, pass: status === "passed" });
  };
  const has = (value: string) => Boolean(seoNormalize(value));
  const languages = ["en", "mr", "hi"] as const;
  const contentGroup = "Content quality";
  const applicableReference = kind !== "tools" && kind !== "videos";
  add("Metadata", 3, "Effective title present", "Add a descriptive title.", has(title));
  add("Metadata", 1, "Title length guidance", "Review title length; 30–60 characters is a guideline.", titleLength >= 30 && titleLength <= 60, true);
  add("Metadata", 3, "Effective description present", "Add a useful, distinct description.", has(description));
  add("Metadata", 1, "Description length guidance", "Review description length; 120–160 characters is a guideline.", descriptionLength >= 120 && descriptionLength <= 160, true);
  add("Metadata", 2, "Metadata uniqueness", "Compare rendered metadata against other indexed posts.", "not verified");
  add("Search intent", 2, "Focus topic identified", "Add a relevant focus topic for editorial review.", Boolean(keyword), true);
  add("Search intent", 1, "Focus topic in title", "Use the topic naturally where helpful.", keyword ? contains(title) : "not applicable", true);
  add("Search intent", 1, "Focus topic in description", "Describe the topic naturally.", keyword ? contains(description) : "not applicable", true);
  add("Search intent", 6, "Search intent satisfaction", "Review whether the post answers the user's actual question.", "not verified");
  add(contentGroup, 5, "Category-specific content present", "Add useful category-specific content.", contentReady);
  add(contentGroup, 3, "Summary present", "Add a useful summary.", has(summary));
  add(contentGroup, 5, "Factual accuracy", "Compare claims and dates with official sources.", "not verified");
  add(contentGroup, 4, "Completeness", "Review all category-specific requirements and missing facts.", "not verified");
  add(contentGroup, 4, "Original value", "Review for useful original explanations rather than copied or thin content.", "not verified");
  add(contentGroup, 2, "Natural topic coverage", "Review topic coverage; avoid forced keyword repetition.", keyword ? contains(content) : "not applicable", true);
  add(contentGroup, 2, "Category functionality or reference", "Check tool instructions, playable video or relevant references.", kind === "tools" ? instructionsReady : kind === "videos" ? videoReady : linkReady);
  add("Structure", 3, "Rendered heading hierarchy", "Inspect H1/H2/H3 in the rendered page.", "not verified");
  add("Structure", 3, "Readability", "Review clear language and formatting.", "not verified");
  add("Structure", 2, "Accessible tables and lists", "Inspect rendered tables and list semantics where applicable.", "not verified");
  add("Structure", 2, "Related topic tags", "Use relevant tags if useful for navigation.", seoTags(tags).length > 1, true);
  add("URL", 2, "Readable URL slug", "Use a descriptive URL slug.", Boolean(slug && /^[\p{L}\p{M}\p{N}]+(?:-[\p{L}\p{M}\p{N}]+)*$/u.test(slug)));
  add("URL", 1, "Slug availability", "Verify URL availability.", slugAvailable === null ? "not verified" : slugAvailable);
  add("URL", 2, "Rendered canonical", "Verify the public canonical and HTTP status.", "not verified");
  add("Links", 2, "Related post links", "Link relevant posts when useful.", relatedCount > 0, true);
  add("Links", 3, "Reference link present", "Add relevant reference links.", applicableReference ? linkReady : "not applicable");
  add("Links", 3, "Official source credibility", "Verify source authority and relevance.", applicableReference ? "not verified" : "not applicable");
  add("Links", 2, "Link health", "Verify link destinations and HTTP responses.", "not verified");
  add("Media", 2, "Preview image or tool configured", "Add a relevant preview or configured tool.", kind === "tools" ? Boolean(toolReady || imageReady) : imageReady, true);
  add("Media", 2, "Media accessibility", "Review alt text, captions and accessibility where applicable.", imageReady || kind === "videos" ? "not verified" : "not applicable");
  add("Media", 1, "Media performance", "Check actual media size and loading.", imageReady || kind === "videos" ? "not verified" : "not applicable");
  add("Structured data", 4, "Applicable schema rendered", "Inspect the public page structured data.", "not verified");
  add("Structured data", 4, "Schema validity", "Validate applicable schema and required fields.", "not verified");
  add("Structured data", 2, "Rich result eligibility", "Verify eligibility and visible content consistency where relevant.", "not verified");
  add("Credibility", 3, "Freshness and dates", "Verify current status, deadlines and update dates.", "not verified");
  add("Credibility", 3, "Editorial attribution", "Review publisher and author transparency.", "not verified");
  add("Credibility", 2, "Independent publisher clarity", "Ensure the post does not imply false official affiliation.", "not verified");
  add("Credibility", 2, "Corrections and update accuracy", "Review changes against authoritative evidence.", "not verified");
  add("Languages", 2, "Titles in all three languages", "Complete English, Marathi and Hindi titles.", languages.every(lang => has(form[`title_${lang}`])));
  add("Languages", 1, "Summaries in all three languages", "Complete English, Marathi and Hindi summaries.", languages.every(lang => has(form[`summary_${lang}`])));
  add("Languages", 2, "Translation accuracy", "Review translation accuracy and language consistency.", "not verified");
  const applicable = checks.filter(check => check.status !== "not applicable");
  const verified = applicable.filter(check => check.status !== "not verified");
  const possible = verified.reduce((sum, check) => sum + check.weight, 0);
  const earned = verified.reduce((sum, check) => sum + (check.pass ? check.weight : 0), 0);
  const passed = checks.filter(check => check.pass).length;
  const totalWeight = applicable.reduce((sum, check) => sum + check.weight, 0);
  const coverage = totalWeight ? Math.round(possible * 100 / totalWeight) : 0;
  return { title: previewTitle, description, slug, titleLength, descriptionLength, checks, passed, coverage, score: possible ? Math.round(earned * 100 / possible) : 0 };
}

