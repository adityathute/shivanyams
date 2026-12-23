import type { RecordKey, NestedRecordScope } from "./statistics-navigation";
import type { StatisticsRow } from "./statistics-api";

type Option = { value: string; label: string };
export type Column = { label: string; keys: string[]; format?: "date" };
type Filter = { key: string; label: string; options?: Option[] };
const col = (label: string, ...keys: string[]): Column => ({ label, keys });
const date = (label: string, ...keys: string[]): Column => ({ label, keys, format: "date" });
const post = col("Post", "post__title_en", "comment__post__title_en", "title", "title_en");
const user = col("Account / visitor", "user_name", "author_name", "full_name", "reporter_name", "user_email", "reporter_email", "user_auth_id", "auth_user_id", "reporter_auth_id", "visitor_id");
const created = date("Created", "created_at");
const category = col("Category", "post__category__slug", "comment__post__category__slug", "category__slug");
const visitColumns = [user, col("Type", "visitor_type"), col("Views", "total_views"), col("Pages / posts", "total_pages"), col("Device", "device"), col("Browser", "browser"), col("Language", "language"), date("First visit", "first_seen"), date("Last visit", "last_seen")];
export const POST_COLUMNS = [post, category, col("Status", "status"), created, date("Updated", "updated_at")];
const reactionColumns = [post, user, col("Target", "source"), col("Reaction", "reaction"), created];
const commentColumns = [post, user, col("Content", "content"), col("Status", "status"), col("Language", "language"), created];

export const RECORD_COLUMNS: Record<RecordKey, Column[]> = {
  users: visitColumns, website_visitors: visitColumns, post_visitors: visitColumns,
  website_views: [col("Path", "path"), user, col("Type", "visitor_type"), col("Device", "device"), col("Browser", "browser"), col("Language", "language"), date("Viewed", "viewed_at")],
  post_views: [post, user, col("View type", "view_type"), col("Device", "device"), col("Language", "language"), date("Viewed", "viewed_at")],
  questions: [post, user, col("Question", "question"), col("Answer", "answer"), col("Visibility", "answer_visibility"), date("Answered", "answered_at"), created],
  edited: POST_COLUMNS, drafts: POST_COLUMNS, review: POST_COLUMNS,
  likes: reactionColumns, dislikes: reactionColumns,
  comments: commentColumns, replies: [col("Parent ID", "parent_id"), ...commentColumns],
  tags: [col("Tag", "name"), col("Posts using tag", "count")],
  shares: [post, user, col("Channel", "channel"), created],
  saved: [post, user, created],
  reports: [post, user, col("Target", "source"), col("Reason", "reason"), col("Status", "status"), created],
  subscribers: [col("Email", "email"), user, col("Language", "language"), col("Active", "is_active"), created, date("Updated", "updated_at")],
  "auth-accounts": [col("Email", "email"), col("First name", "first_name"), col("Last name", "last_name"), col("Roles", "roles"), col("Active", "is_active"), col("Email verified", "email_verified"), date("Registered", "date_joined")],
  "auth-registrations": [col("Email", "email"), col("First name", "first_name"), col("Last name", "last_name"), col("Roles", "roles"), col("Active", "is_active"), col("Email verified", "email_verified"), date("Registered", "date_joined")],
};

const options = (values: string[]): Option[] => values.map(value => ({ value, label: value.replaceAll("_", " ").replaceAll("-", " ").replace(/\b\w/g, char => char.toUpperCase()) }));
const device = { key: "device", label: "Device", options: options(["desktop", "mobile", "tablet", "unknown"]) };
const language = { key: "language", label: "Language", options: [{value:"en",label:"English"},{value:"mr",label:"मराठी"},{value:"hi",label:"हिंदी"}] };
const type = { key: "visitor_type", label: "Visitor type", options: [{value:"user",label:"Registered"},{value:"anonymous",label:"Anonymous"}] };
const categoryFilter = { key: "category", label: "Category", options: options(["jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools"]) };
const target = { key: "target", label: "Target", options: options(["post", "comment"]) };
const status = { key: "status", label: "Status", options: options(["pending", "approved", "rejected", "hidden"]) };

export const RECORD_FILTERS: Record<RecordKey, Filter[]> = {
  users: [device, language], website_visitors: [device, language, type], post_visitors: [device, language, type],
  website_views: [device, language], post_views: [device, language, categoryFilter, {key:"view_type",label:"View type",options:options(["page","quick_use"])}],
  questions: [{key:"answered",label:"Answer status",options:[{value:"yes",label:"Answered"},{value:"no",label:"Unanswered"}]}, language, categoryFilter],
  edited: [categoryFilter], drafts: [categoryFilter], review: [categoryFilter],
  likes: [target, categoryFilter], dislikes: [target, categoryFilter],
  comments: [status, language, categoryFilter], replies: [status, language, categoryFilter],
  tags: [], shares: [{key:"channel",label:"Share channel"}, categoryFilter],
  saved: [categoryFilter], reports: [target,{key:"status",label:"Status",options:options(["open","reviewed","dismissed"])},categoryFilter],
  subscribers: [language], "auth-accounts": [{key:"active",label:"Account active",options:options(["yes","no"])},{key:"verified",label:"Email verified",options:options(["yes","no"])}],
  "auth-registrations": [{key:"active",label:"Account active",options:options(["yes","no"])},{key:"verified",label:"Email verified",options:options(["yes","no"])}],
};
export const VISITOR_METRICS = new Set<RecordKey>(["users","website_visitors","post_visitors"]);

export function sortOptions(metric: RecordKey, tag?: string): Option[] {
  if (metric === "tags" && !tag) return [
    {value:"count_desc",label:"Most used"},{value:"count_asc",label:"Least used"},
    {value:"name_asc",label:"Tag A–Z"},{value:"name_desc",label:"Tag Z–A"},
  ];
  const result = [{value:"newest",label:VISITOR_METRICS.has(metric)?"Most recent visit":"Newest first"},{value:"oldest",label:VISITOR_METRICS.has(metric)?"Oldest last visit":"Oldest first"}];
  if (metric === "auth-accounts" || metric === "auth-registrations") result.push({value:"email_asc",label:"Email A–Z"},{value:"email_desc",label:"Email Z–A"});
  if (VISITOR_METRICS.has(metric)) result.push({value:"views_desc",label:"Most views"},{value:"views_asc",label:"Fewest views"});
  return result;
}

export function readNestedScope(metric: RecordKey, params: {get(key: string): string | null}): NestedRecordScope {
  const nested: NestedRecordScope = {};
  const isTraffic = VISITOR_METRICS.has(metric) || metric === "website_views" || metric === "post_views";
  const isPostMetric = !["users","website_visitors","website_views","subscribers","tags","auth-accounts","auth-registrations"].includes(metric);
  const validId = (value: string | null): value is string => Boolean(value && /^[1-9]\d{0,18}$/.test(value));
  const visitor = params.get("visitor_id"), path = params.get("path"), postId = params.get("post_id"), commentId = params.get("comment_id"), tag = params.get("tag");
  if (isTraffic && visitor && visitor.length <= 128) nested.visitor_id = visitor;
  if (isTraffic && !["post_views","post_visitors"].includes(metric) && path?.startsWith("/") && path.length <= 1000) nested.path = path;
  if (isPostMetric && validId(postId)) nested.post_id = postId;
  if (["replies","likes","dislikes","reports"].includes(metric) && validId(commentId)) nested.comment_id = commentId;
  if (metric === "tags" && tag?.trim() && tag.length <= 100) nested.tag = tag;
  // Explorer scopes remain fixed until explicitly cleared.
  if (metric === "website_views" || metric === "post_views") {
    const device=params.get("device"),language=params.get("language");
    if(device&&["desktop","mobile","tablet","unknown"].includes(device))nested.device=device;
    if(language&&["en","mr","hi"].includes(language))nested.language=language;
    if(metric==="post_views"){
      const category=params.get("category"),viewType=params.get("view_type");
      if(category&&category.length<=100)nested.category=category;
      if(viewType&&["page","quick_use"].includes(viewType))nested.view_type=viewType;
    }
  }
  const answered = params.get("answered");
  if(metric==="questions"&&(answered==="yes"||answered==="no"))nested.answered=answered;
  return nested;
}

export function rowPostId(metric: RecordKey, row: StatisticsRow, nested: NestedRecordScope): string | undefined {
  const value = row.post_id ?? row.comment__post_id ?? ((["edited","drafts","review"].includes(metric) || (metric === "tags" && nested.tag)) ? row.id : undefined) ?? nested.post_id;
  return (typeof value === "number" || typeof value === "string") && /^[1-9]\d*$/.test(String(value)) ? String(value) : undefined;
}
