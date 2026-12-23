/* File Location: shivanyams/src/app/admin/AdminDashboard.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 054ca371592eea5f50bc9ba5966e5c480a543db9
 * Both repositories are read-only references.
 */
// Cleanup Status: Cleanup Pending
// Visitor grouping: existing admin table, links and pagination reused; canonical visitor drill-down and page scope; no UI components or CSS added. Runtime pending.
// React F: precompile filter inputs, single-pass status totals, memoize analytics sorting and shared view lookup; local verification pending.

// Cleanup Information: Mobile dashboard actions reuse SDK Dropdown components; responsive statistics and post toolbar use existing admin CSS. Post table uses actual publication and latest saved content timestamps; matching date filters/sort and status-analytics dates, no UI component or CSS changes. Large legacy admin dashboard and legacy CSS import require a dedicated dependency/component/stylesheet audit; runtime verification pending. Default post ordering now uses latest saved change (including drafts), shared with status tables and CSV. Website analytics header switches mutually exclusive views and external clicks; existing reaction controls and pagination reused. Silent revision-aware dashboard refresh; stable rows/counters, open top-level analytics update without filter or page resets. Existing UI/CSS retained; no new component types/selectors. Runtime pending.

"use client";

import { ModalCloseButton } from "../../components/admin/ModalCloseButton";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { postExportFilename } from "../../lib/post-export-filename";
import { runBulkPostAction, selectBulkPostRows, type BulkPostAction, type BulkPostRow } from "../../lib/admin-bulk-post-actions";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { previewHref, readDashboardState, rememberDashboardPosition, restoreDashboardPosition } from "../../lib/preview-navigation";
import { useAuth } from "shivanya-auth";
import {
  ConfirmDialog,
  Checkbox,
  Dropdown,
  DropdownTrigger,
  DropdownContent,
  DropdownItem,
  IconButton,
  ArrowLeftIcon,
  CloseIcon,
  Select,
  DownloadIcon,
  RefreshIcon,
  PlusIcon,
  StocksIcon,
  MessagesIcon,
  MailIcon,
  ReportIcon,
  QuestionMarkCircleIcon,
  TagIcon,
  AnalyticsIcon,
  GridIcon,
  GlobeIcon,
  BadgeIcon,
  UsersIcon,
  SearchIcon,
  FilterIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CheckIcon,
} from "shivanya-ui";
import { AdminBarChart } from "../../components/admin/AdminBarChart";
import {
  API_URL,
  categoryConfig,
  normalizeCategorySlug,
} from "../../components/portal/category/CategoryGrid";
import { ImportPostButton } from "../../components/admin/PostTransfer";
import { ExportManagerButton, type ExportManagerHandle } from "../../components/admin/ExportManager";
import { StatisticsCards } from "./statistics/StatisticsCards";
import { adminFetch, formatCompactNumber } from "./admin-utils";
import { AdminNotificationCount, useAdminNotificationCounts, type AdminNotificationCounts } from "../../components/admin/AdminNotificationCount";
import { PostManagementTable, PostTableColumns } from "../../components/admin/PostManagementTable";
import { PostVersionBadge } from "../../components/admin/PostVersionBadge";
import { createAdminPostFilter, summarizeAdminPosts } from "../../lib/admin-post-derivations";
import { subscribePortalDataChanges } from "../../lib/authenticated-fetch";
import type { Category } from "../../components/portal/category/CategoryGrid";

import "./../../styles/legacy/app/admin/admin.css";


type WebsiteAnalyticsPage = {
  path: string;
  views: number;
  unique_visitors: number;
  last_viewed: string | null;
};
type PostAnalyticsPage = { id: number; title: string; slug: string; category?: string; views: number; unique_visitors: number; last_viewed: string | null; };
type Attribution = Record<string, string>;
type OutboundClickRow = { target_url: string; clicks: number; last_clicked: string };
type PostViewEvent = { ip_address?: string | null; attribution?: Attribution; view_type?: "page" | "quick_use"; viewed_at: string; visitor_type: "user" | "anonymous"; full_name: string; visitor_id: string; browser: string; device: string; language: string; referrer_url: string; };
type SavedPostAnalyticsRow = { post_id: number; post_title: string; post_slug: string; saves: number; users: number; };
type SubscriberAnalyticsRow = { id: number; full_name: string; email: string; subscribed_at: string; visitor_id?: string; event_type?: "subscribed" | "unsubscribed"; };
type QuestionAnalyticsRow = { id: number; post: number; post_title: string; post_slug: string; author_name: string; user_auth_id: string; question: string; language: string; answer: string; answer_visibility: "public" | "private" | "hidden"; answered: boolean; status: "active" | "deleted"; created_at: string; answered_at: string | null; };
type SubscriberAnalyticsTotals = { total: number; registered: number; subscriptions: number; resubscriptions: number; unsubscriptions: number };
type TagAnalyticsTotals = { total: number; used: number; unused: number };
type ShareAnalyticsEvent = { post_id: number; post__title_en: string; post__slug: string; user_auth_id: string; visitor_id: string; channel: string; created_at: string; user_name: string; visitor_type: "user" | "anonymous"; visitor_label: string };
type ShareAnalyticsPayload = { total: number; unique_visitors: number; posts_shared: number; channels: Record<string, number>; events: ShareAnalyticsEvent[] };
type SharePostSelection = { post_id: number; title: string; slug: string };
const SHARE_CHANNEL_LABELS: Record<string, string> = { copy: "Copy Link", native: "Native Share", dismissed: "Share Menu Closed", whatsapp: "WhatsApp", facebook: "Facebook", telegram: "Telegram", x: "X/Twitter", twitter: "X/Twitter", threads: "Threads", instagram: "Instagram", linkedin: "LinkedIn", email: "Email" };
type ReportAnalyticsEvent = {
  id: string; report_id: number; target_type: "post" | "comment" | "reply";
  post_id: number; post_title: string; post_slug: string; content: string;
  parent_content?: string; reason: string; details: string; status: string;
  reporter_name: string; reporter_email: string; visitor_id: string; created_at: string;
};
type LikeAnalyticsEvent = {
  id: string;
  target_type: "post" | "comment" | "reply";
  post_id: number;
  post_title: string;
  post_slug: string;
  content: string;
  parent_content: string;
  user_name: string;
  user_email: string;
  visitor_id: string;
  created_at: string;
  comment_id?: number | null;
  parent_id?: number | null;
};
type AdminLikeComment = {
  id: number;
  parent?: number | null;
  parent_comment?: AdminLikeComment | null;
  replies?: AdminLikeComment[];
  content: string;
  author_name?: string;
  created_at?: string;
  status?: string;
  edited?: boolean;
  is_admin_reply?: boolean;
  likes_count?: number;
  dislikes_count?: number;
  report_count?: number;
  post_title?: string;
  liked_target?: "comment" | "reply";
};

type WebsiteVisitorRow = {
  visitor_id: string;
  visitor_type: "user" | "anonymous";
  full_name: string;
  ip_address: string | null;
  first_seen: string;
  last_seen: string;
  last_viewed: string | null;
  total_views: number;
  total_pages: number;
  device: string;
  browser: string;
  language: string;
  post_id?: number;
  post_history?: boolean;
};
type WebsiteViewEvent = {
  post_history?: boolean;
  viewed_at: string;
  visitor_type: "user" | "anonymous";
  full_name: string;
  ip_address: string | null;
  visitor_id: string;
  device: string;
  browser: string;
  language: string;
  referrer_url: string;
  attribution?: Attribution;
};

type AnalyticsPaginationProps = {
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  className?: string;
  alwaysShow?: boolean;
  showPageSize?: boolean;
};

function AnalyticsPagination({
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  className,
  alwaysShow = true,
  showPageSize = true,
}: AnalyticsPaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  if (!alwaysShow && total <= pageSize) return null;
  const firstItem = total > 0 ? (page - 1) * pageSize + 1 : 0;
  const lastItem = Math.min(page * pageSize, total);
  return (
    <div className={`admin-table-footer admin-analytics-pagination ${className || ""}`.trim()}>
      <span>
        Showing {firstItem.toLocaleString("en-IN")}–{lastItem.toLocaleString("en-IN")} of {formatCompactNumber(total)}
      </span>
      <div className="admin-pagination">
        {showPageSize && (
          <label>
            Rows
            <select
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
              aria-label="Rows per page"
            >
              {[10, 15, 25, 50].map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
          </label>
        )}
        <button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Previous</button>
        <span>Page {page} of {pageCount}</span>
        <button type="button" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>Next</button>
      </div>
    </div>
  );
}

type AdminPost = {
  id: number;
  slug: string;
  title_en: string;
  title_mr?: string;
  category: Category;
  status: string;
  published_at?: string | null;
  created_at?: string;
  updated_at?: string;
  views_count?: number;
  author_label?: string;
  revision_author_label?: string;
  publisher_label?: string | null;
  is_own?: boolean;
  seo_score?: number | null;
  unique_visitors_count?: number;
  users_count?: number;
  is_active?: boolean;
  has_unpublished_changes?: boolean;
  latest_version_number?: number | null;
  content_version?: string;
  working_version?: string;
  published_version_number?: number | null;
  latest_version_updated_at?: string | null;
};

const CONTENT_KINDS = [
  { slug: "jobs", label: "Jobs", api: "jobs" },
  { slug: "schemes", label: "Schemes", api: "schemes" },
  { slug: "exams", label: "Exams", api: "exams" },
  { slug: "admit-cards", label: "Admit Cards", api: "admit-cards" },
  { slug: "results", label: "Results", api: "results" },
  { slug: "guides", label: "Guides", api: "guides" },
  { slug: "videos", label: "Videos", api: "videos" },
  { slug: "tools", label: "Tools", api: "tools" },
];

const STATUS_OPTIONS = [
  "all",
  "draft",
  "pending_review",
  "changes_requested",
  "approved",
  "published",
  "rejected",
  "archived",
];

// Post timestamps are independent of engagement counters.
function postDateTimestamp(value?: string | null): number {
  if (!value) return 0;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : 0;
}

function getLastChangedDate(post: AdminPost): string | undefined {
  const dates = [post.updated_at, post.latest_version_updated_at, post.created_at];
  return dates.reduce<string | undefined>((latest, value) =>
    postDateTimestamp(value) > postDateTimestamp(latest) ? value || undefined : latest,
  undefined);
}

function compareLastChangedDates(a: AdminPost, b: AdminPost, oldest = false): number {
  const aChanged = postDateTimestamp(getLastChangedDate(a));
  const bChanged = postDateTimestamp(getLastChangedDate(b));
  if (!aChanged && bChanged) return 1;
  if (aChanged && !bChanged) return -1;
  return (oldest ? aChanged - bChanged : bChanged - aChanged) || b.id - a.id;
}

function comparePublishedDates(a: AdminPost, b: AdminPost, oldest = false): number {
  const aPublished = postDateTimestamp(a.published_at);
  const bPublished = postDateTimestamp(b.published_at);
  // Posts without a publication date stay below published posts in either order.
  if (!aPublished && bPublished) return 1;
  if (aPublished && !bPublished) return -1;
  return (oldest ? aPublished - bPublished : bPublished - aPublished)
    || postDateTimestamp(getLastChangedDate(b)) - postDateTimestamp(getLastChangedDate(a))
    || b.id - a.id;
}

// Category slugs match the canonical Django Category records.
function getContentKindForCategory(categorySlug: string | null | undefined) {
  return CONTENT_KINDS.find((item) => item.slug === categorySlug);
}

function formatPersonName(name: string | null | undefined) {
  const value = (name || "").trim();
  if (value.includes("@")) return value;
  return value
    .trim()
    .toLowerCase()
    .replace(
      /(^|[\\s'-])([a-z])/g,
      (_match, separator, letter) => separator + letter.toUpperCase(),
    );
}

function statusLabel(status: string) {
  return status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatAdminDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
}


function retainEqual<T>(current: T, next: T): T {
  return JSON.stringify(current) === JSON.stringify(next) ? current : next;
}

function AdminSelectionSkeleton() {
  return <div className="admin-toolbar-actions admin-bulk-activity admin-selection-toolbar admin-post-skeleton" aria-hidden="true">
    <span className="admin-post-placeholder admin-selection-placeholder-control" />
    <span className="admin-post-placeholder admin-selection-placeholder-count" />
    <div className="admin-selection-actions">
      {Array.from({ length: 6 }, (_, index) => <span key={index} className="admin-post-placeholder admin-selection-placeholder-button" />)}
    </div>
  </div>;
}

function AdminPostsSkeleton({ pageSize }: { pageSize: number }) {
  return (
    <div className="admin-table-wrap" role="status" aria-label="Loading posts" aria-busy="true">
              <table className="admin-post-table admin-post-table-stable admin-management-table admin-post-skeleton" aria-hidden="true">
                <PostTableColumns/>
                <tbody>
                  {Array.from({ length: Math.min(pageSize, 15) }, (_, index) => (
                    <tr key={index}>
                      <td><div className="admin-post-select-row">
                        <span className="admin-post-placeholder admin-post-placeholder-check" />
                        <div>
                          <span className="admin-post-placeholder admin-post-placeholder-title" />
                          <span className="admin-post-placeholder admin-post-placeholder-slug" />
                        </div>
                      </div></td>
                      {Array.from({ length: 5 }, (_, column) => <td key={column}><span className="admin-post-placeholder admin-post-placeholder-badge" /></td>)}
                      {Array.from({ length: 2 }, (_, column) => <td key={column}><span className="admin-post-placeholder admin-post-placeholder-date" /></td>)}
                      <td><div className="admin-row-actions">{Array.from({ length: 5 }, (_, column) => <span key={column} className="admin-post-placeholder admin-post-placeholder-action" />)}</div></td>
                      {Array.from({length:2},(_,column)=><td key={"score-"+column}><span className="admin-post-placeholder admin-post-placeholder-badge" /></td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
  );
}

function AdminInitialSkeleton() {
  return <main className="admin-page" aria-busy="true" aria-label="Checking access">
    <div className="admin-shell admin-post-skeleton">
      <header className="admin-topbar">
        <div><span className="admin-post-placeholder admin-auth-eyebrow" /><span className="admin-post-placeholder admin-auth-title" /><span className="admin-post-placeholder admin-auth-description" /></div>
        <div className="admin-top-actions">{Array.from({ length: 4 }, (_, index) => <span key={index} className="admin-post-placeholder admin-selection-placeholder-button" />)}</div>
      </header>
      <section className="admin-post-panel">
        <div className="admin-panel-heading"><span className="admin-post-placeholder admin-auth-title" /></div>
        <div className="admin-filters">{Array.from({ length: 6 }, (_, index) => <span key={index} className="admin-post-placeholder admin-selection-placeholder-filter" />)}</div>
        <AdminSelectionSkeleton />
        <AdminPostsSkeleton pageSize={15} />
      </section>
    </div>
  </main>;
}

function DashboardNumber({ value }: { value: number }) {
  return <>{formatCompactNumber(value)}</>;
}

export default function AdminDashboard({ statisticsMode = false }: { statisticsMode?: boolean }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const isAdmin = user?.roles?.includes("admin") === true;
  const notificationCounts=useAdminNotificationCounts(isAdmin && user?.id != null && !statisticsMode ? String(user.id) : null);
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [usersCount, setUsersCount] = useState(0);
  const [websiteViewsCount, setWebsiteViewsCount] = useState(0);
  const [websiteVisitorsCount, setWebsiteVisitorsCount] = useState(0);
  const [postVisitorsMode, setPostVisitorsMode] = useState(false);
  const [editedPostsCount, setEditedPostsCount] = useState(0);
  const [analyticsType, setAnalyticsType] = useState<
    "views" | "visitors" | "users" | "posts" | "drafts" | "edited" | "review" | "likes" | "dislikes" | "comments" | "replies" | "reports" | "saved" | "subscribers" | "tags" | "shares" | "questions" | null
  >(null);
  const [analyticsPages, setAnalyticsPages] = useState<WebsiteAnalyticsPage[]>(
    [],
  );
  const [outboundClicks, setOutboundClicks] = useState<OutboundClickRow[]>([]);
  const [outboundClicksCount, setOutboundClicksCount] = useState(0);
  const [outboundPage, setOutboundPage] = useState(1);
  const [outboundDetails, setOutboundDetails] = useState<{id: number; source_path: string; ip_address: string | null; clicked_at: string}[]>([]);
  const [outboundTarget, setOutboundTarget] = useState<string | null>(null);
  const [outboundDetailLoading, setOutboundDetailLoading] = useState(false);
  const [websiteAnalyticsView, setWebsiteAnalyticsView] = useState<"views" | "external">("views");
  const [postAnalyticsPages, setPostAnalyticsPages] = useState<PostAnalyticsPage[]>([]);
  const [selectedPost, setSelectedPost] = useState<PostAnalyticsPage | null>(null);
  const [postAnalyticsEvents, setPostAnalyticsEvents] = useState<PostViewEvent[]>([]);
  const [likeAnalyticsEvents, setLikeAnalyticsEvents] = useState<LikeAnalyticsEvent[]>([]);
  const [reportAnalyticsEvents, setReportAnalyticsEvents] = useState<ReportAnalyticsEvent[]>([]);
  const [savedPostRows, setSavedPostRows] = useState<SavedPostAnalyticsRow[]>([]);
  const [savedPostTotals, setSavedPostTotals] = useState({ posts: 0, saves: 0, users: 0 });
  const [savedPostsPage, setSavedPostsPage] = useState(1);
  const [subscriberRows, setSubscriberRows] = useState<SubscriberAnalyticsRow[]>([]);
  const [questionAnalyticsRows, setQuestionAnalyticsRows] = useState<QuestionAnalyticsRow[]>([]);
  const [questionsAnalyticsPage, setQuestionsAnalyticsPage] = useState(1);
  const [questionAnalyticsView, setQuestionAnalyticsView] = useState<"all" | "unanswered" | "answered" | "deleted">("all");
  const [questionAuthorFilter, setQuestionAuthorFilter] = useState<string | null>(null);
  const [subscriberView, setSubscriberView] = useState<"active" | "registered" | "subscriptions" | "resubscriptions" | "unsubscriptions">("active");
  const [subscribersPage, setSubscribersPage] = useState(1);
  const [subscriberTotals, setSubscriberTotals] = useState<SubscriberAnalyticsTotals>({ total: 0, registered: 0, subscriptions: 0, resubscriptions: 0, unsubscriptions: 0 });
  const [tagTotals, setTagTotals] = useState<TagAnalyticsTotals>({ total: 0, used: 0, unused: 0 });
  const [shareAnalytics, setShareAnalytics] = useState<ShareAnalyticsPayload>({ total: 0, unique_visitors: 0, posts_shared: 0, channels: {}, events: [] });
  const [shareAnalyticsPage, setShareAnalyticsPage] = useState(1);
  const [shareAnalyticsView, setShareAnalyticsView] = useState<"events" | "posts">("events");
  const [showAllShareAnalytics, setShowAllShareAnalytics] = useState(false);
  const [selectedSharePost, setSelectedSharePost] = useState<SharePostSelection | null>(null);
  const [selectedSharePostPage, setSelectedSharePostPage] = useState(1);
  const [selectedReport, setSelectedReport] = useState<ReportAnalyticsEvent | null>(null);
  const [reportsAnalyticsPage, setReportsAnalyticsPage] = useState(1);
  const [selectedLikeComment, setSelectedLikeComment] = useState<AdminLikeComment | null>(null);
  const [likeAnalyticsPage, setLikeAnalyticsPage] = useState(1);
  const [commentsAnalyticsPage, setCommentsAnalyticsPage] = useState(1);
  const [repliesAnalyticsPage, setRepliesAnalyticsPage] = useState(1);
  const [reactionPostsOnly, setReactionPostsOnly] = useState(false);
  const likeContentRefs = useRef<Map<string, HTMLSpanElement>>(new Map());
  const likePostRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsVisitors, setAnalyticsVisitors] = useState<
    WebsiteVisitorRow[]
  >([]);
  const [selectedVisitor, setSelectedVisitor] =
    useState<WebsiteVisitorRow | null>(null);
  const [visitorReturnState, setVisitorReturnState] =
    useState<WebsiteVisitorRow | null>(null);
  const [visitorPages, setVisitorPages] = useState<WebsiteAnalyticsPage[]>([]);
  const [selectedAnalyticsPath, setSelectedAnalyticsPath] = useState<
    string | null
  >(null);
  const [analyticsEvents, setAnalyticsEvents] = useState<WebsiteViewEvent[]>(
    [],
  );
  const [analyticsPagesPage, setAnalyticsPagesPage] = useState(1);
  const [analyticsVisitorsPage, setAnalyticsVisitorsPage] = useState(1);
  const [visitorPagesPage, setVisitorPagesPage] = useState(1);
  const [analyticsEventsPage, setAnalyticsEventsPage] = useState(1);
  const [analyticsPageSize, setAnalyticsPageSize] = useState(10);
  const [exportingJson, setExportingJson] = useState(false);
  const exportManagerRef = useRef<ExportManagerHandle>(null);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsRefreshing, setPostsRefreshing] = useState(false);
  const adminRevisionRef = useRef<string | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeFilter, setActiveFilter] = useState("all");
  const [updatedWithin, setUpdatedWithin] = useState("all");
  const [refreshKey, setRefreshKey] = useState(0);
  const [busyPost, setBusyPost] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [mobileSelectionOpen, setMobileSelectionOpen] = useState(false);
  const mobileSelectionTrigger = useRef<HTMLButtonElement>(null);
  const [bulkTarget, setBulkTarget] = useState<{ ids: number[]; active: boolean } | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkLifecycleTarget, setBulkLifecycleTarget] = useState<{ action: BulkPostAction; rows: BulkPostRow[] } | null>(null);
  const [bulkProgress, setBulkProgress] = useState(0);
  const bulkLifecycleController = useRef<AbortController | null>(null);
  useEffect(() => () => { bulkLifecycleController.current?.abort(); }, []);
  const [bulkNotice, setBulkNotice] = useState<{ message: string; partial?: boolean } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminPost | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [sortOrder, setSortOrder] = useState("updated");
  const [ownOnly,setOwnOnly] = useState(false);
  useEffect(()=>{const state=readDashboardState(new URLSearchParams(window.location.search),false);queueMicrotask(()=>{setOwnOnly(state.scope==="mine");setPage(state.page);setPageSize(state.page_size);setSearch(state.q);setCategoryFilter(state.category);setStatusFilter(state.status);setActiveFilter(state.active);setUpdatedWithin(state.changed);setSortOrder(state.sort);});},[]);
  const previewBack="/admin?"+new URLSearchParams({scope:ownOnly?"mine":"all",q:search,category:categoryFilter,status:statusFilter,active:activeFilter,changed:updatedWithin,sort:sortOrder,page:String(page),page_size:String(pageSize)}).toString();
  useEffect(()=>{if(!postsLoading && !postsRefreshing)return restoreDashboardPosition(previewBack);},[postsLoading,postsRefreshing,previewBack]);
  const mobileFilterDialog = useRef<HTMLDialogElement>(null);
  const postSearchInput = useRef<HTMLInputElement>(null);
  const [filterDraft, setFilterDraft] = useState({
    category: "all", status: "all", active: "all", changed: "all", sort: "updated",
  });
  const activeFilterCount = Number(categoryFilter !== "all") + Number(statusFilter !== "all") +
    Number(activeFilter !== "all") + Number(updatedWithin !== "all") + Number(sortOrder !== "updated");

  function changePostSearch(value: string) {
    setSearch(value);
    setMobileSelectionOpen(false);
    setSelectedIds(new Set());
    setPage(1);
  }

  function openMobileFilters() {
    setFilterDraft({
      category: categoryFilter, status: statusFilter, active: activeFilter,
      changed: updatedWithin, sort: sortOrder,
    });
    mobileFilterDialog.current?.showModal();
  }

  function commitMobileFilters(values: typeof filterDraft) {
    setCategoryFilter(values.category);
    setStatusFilter(values.status);
    setActiveFilter(values.active);
    setUpdatedWithin(values.changed);
    setSortOrder(values.sort);
    setMobileSelectionOpen(false);
    setSelectedIds(new Set());
    setPage(1);
    mobileFilterDialog.current?.close();
  }

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const closeOnDesktop = () => {
      if (!media.matches) {
        mobileFilterDialog.current?.close();
        setMobileSelectionOpen(false);
      }
    };
    media.addEventListener("change", closeOnDesktop);
    return () => media.removeEventListener("change", closeOnDesktop);
  }, []);

  useEffect(() => {
    if ((analyticsType !== "likes" && analyticsType !== "dislikes" && analyticsType !== "comments" && analyticsType !== "replies") || selectedPost || selectedVisitor || selectedLikeComment) return;

    const measureLikeRows = () => {
      const visibleLikes = likeAnalyticsEvents.slice(
        (likeAnalyticsPage - 1) * analyticsPageSize,
        likeAnalyticsPage * analyticsPageSize,
      );

      visibleLikes.forEach((item) => {
        if (item.target_type === "post") return;
        const content = likeContentRefs.current.get(item.id);
        const post = likePostRefs.current.get(item.id);
        if (!content || !post) return;

        const styles = window.getComputedStyle(content);
        const lineHeight = Number.parseFloat(styles.lineHeight);
        const measuredHeight = content.getBoundingClientRect().height;
        const lines = Number.isFinite(lineHeight) && lineHeight > 0
          ? Math.max(1, Math.min(3, Math.round(measuredHeight / lineHeight)))
          : 3;

        post.style.setProperty("--like-title-lines", String(lines));
      });
    };

    measureLikeRows();
    const observer = new ResizeObserver(measureLikeRows);
    likeContentRefs.current.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [analyticsType, likeAnalyticsEvents, likeAnalyticsPage, analyticsPageSize, selectedPost, selectedVisitor, selectedLikeComment]);


  const loadPostsData = useCallback(async (signal: AbortSignal) => {
    try {
      let revision: string | null = null;
      try {
        const check = await adminFetch(API_URL + "/admin/content-revision/", { cache: "no-store", signal });
        if (check.ok) {
          const payload = await check.json() as { revision?: string };
          if (typeof payload.revision === "string") revision = payload.revision;
        }
      } catch { /* fall back to fresh lists if revision endpoint is unavailable */ }
      if (signal.aborted || (revision !== null && revision === adminRevisionRef.current)) return;
      const response = await adminFetch(API_URL + "/admin/post-listing/", { cache: "no-store", signal });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.detail || `Unable to load posts (${response.status}).`);
      }
      const payload: unknown = await response.json();
      if (!Array.isArray(payload)) throw new Error("Invalid admin post listing response.");
      if (signal.aborted) return;
      const rows = (payload as AdminPost[]).sort(compareLastChangedDates);
      setPosts((current) => {
        const byId = new Map(current.map((row) => [row.id, row]));
        const next = rows.map((row) => {
          const old = byId.get(row.id);
          return old ? retainEqual(old, row) : row;
        });
        return current.length === next.length && next.every((row, index) => row === current[index]) ? current : next;
      });
      adminRevisionRef.current = revision;
    } catch (err) {
      if (!signal.aborted) setError(err instanceof Error ? err.message : "Unable to load posts.");
    } finally {
      if (!signal.aborted) {
        setPostsLoading(false);
        setPostsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!loading && !isAdmin) router.replace("/");
  }, [loading, isAdmin, router]);

  useEffect(() => {
    if (!isAdmin) return;

    let active = true;
    const controller = new AbortController();
    adminFetch(API_URL + "/admin/stats/", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(
            body.detail ||
              "Unable to load user statistics (" + response.status + ").",
          );
        }
        return response.json();
      })
      .then(
        (payload: {
          users_count?: number;
          website_views_count?: number;
          website_visitors_count?: number;
          questions_count?: number;
          post_visitors_count?: number;
          likes_count?: number;
          dislikes_count?: number;
          comments_count?: number;
          replies_count?: number;
          tags_count?: number;
          shares_count?: number;
          saved_count?: number;
          reports_count?: number;
          newsletter_subscribers_count?: number;
          edited_posts_count?: number;
        }) => {
          if (active) {
            setUsersCount(Number(payload.users_count) || 0);
            setWebsiteViewsCount(Number(payload.website_views_count) || 0);
            setWebsiteVisitorsCount(
              Number(payload.website_visitors_count) || 0,
            );
            setEditedPostsCount(Number(payload.edited_posts_count) || 0);
          }
        },
      )
      .catch((err) => {
        if (active)
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load user statistics.",
          );
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [isAdmin, refreshKey]);

  useEffect(() => {
    if (!isAdmin) return;
    const controller = new AbortController();
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      setPostsRefreshing(true);
      void loadPostsData(controller.signal);
    });
    return () => controller.abort();
  }, [isAdmin, loadPostsData, refreshKey]);

  useEffect(() => {
    if (!isAdmin) return;
    let lastCheck = 0;
    const checkVisible = () => {
      if (bulkLifecycleController.current || document.visibilityState !== "visible" || Date.now() - lastCheck < 1000) return;
      lastCheck = Date.now();
      setRefreshKey((value) => value + 1);
    };
    const onMutation = () => {
      if (!bulkLifecycleController.current && document.visibilityState === "visible") {
        lastCheck = Date.now();
        setRefreshKey((value) => value + 1);
      }
    };
    const unsubscribe = subscribePortalDataChanges(onMutation);
    window.addEventListener("focus", checkVisible);
    document.addEventListener("visibilitychange", checkVisible);
    const timer = window.setInterval(checkVisible, 60000);
    return () => {
      unsubscribe();
      window.removeEventListener("focus", checkVisible);
      document.removeEventListener("visibilitychange", checkVisible);
      window.clearInterval(timer);
    };
  }, [isAdmin]);

  // Revalidate open top-level analytics without closing modals or resetting filters.
  // Nested selections have their own explicit loading workflows.
  const lastAnalyticsRefreshRef = useRef(refreshKey);
  useEffect(() => {
    if (lastAnalyticsRefreshRef.current === refreshKey) return;
    lastAnalyticsRefreshRef.current = refreshKey;
    if (!isAdmin || !analyticsType || analyticsLoading || selectedPost || selectedVisitor
      || selectedAnalyticsPath || selectedSharePost || selectedReport || selectedLikeComment || outboundTarget) return;
    const controller = new AbortController();
    async function read<T>(path: string): Promise<T | null> {
      const response = await adminFetch(API_URL + path, { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error(`Analytics refresh failed (${response.status}).`);
      const result = await response.json() as T;
      return controller.signal.aborted ? null : result;
    }
    async function updateAnalytics() {
      if (!analyticsType) return;
      if (analyticsType === "views" || analyticsType === "visitors" || analyticsType === "users") {
        const query = postVisitorsMode ? "?type=visitors&post_visitors=true" : analyticsType === "views" ? "" : `?type=visitors${analyticsType === "users" ? "&authenticated=true" : ""}`;
        const payload = await read<{ pages?: WebsiteAnalyticsPage[]; visitors?: WebsiteVisitorRow[]; outbound_clicks?: OutboundClickRow[]; outbound_clicks_count?: number }>("/admin/website-analytics/" + query);
        if (!payload) return;
        if (!postVisitorsMode) {
          setAnalyticsPages((old) => retainEqual(old, payload.pages ?? []));
          setOutboundClicks((old) => retainEqual(old, payload.outbound_clicks ?? []));
          setOutboundClicksCount(payload.outbound_clicks_count ?? 0);
        }
        setAnalyticsVisitors((old) => retainEqual(old, payload.visitors ?? []));
      } else if (analyticsType === "posts" || (reactionPostsOnly && ["likes", "dislikes", "comments", "replies", "reports"].includes(analyticsType))) {
        const payload = await read<{ posts?: PostAnalyticsPage[] }>("/admin/website-analytics/?type=posts");
        if (payload) setPostAnalyticsPages((old) => retainEqual(old, payload.posts ?? []));
      } else if (["likes", "dislikes", "comments", "replies"].includes(analyticsType)) {
        const type = analyticsType === "replies" ? "comments" : analyticsType;
        const payload = await read<{ results?: LikeAnalyticsEvent[] }>("/admin/stats/?type=" + type);
        if (payload) setLikeAnalyticsEvents((old) => retainEqual(old, payload.results ?? []));
      } else if (analyticsType === "reports") {
        const payload = await read<{ results?: ReportAnalyticsEvent[] }>("/admin/stats/?type=reports");
        if (payload) setReportAnalyticsEvents((old) => retainEqual(old, payload.results ?? []));
      } else if (analyticsType === "questions") {
        const payload = await read<{ results?: QuestionAnalyticsRow[] }>("/admin/questions/?status=all");
        if (payload) setQuestionAnalyticsRows((old) => retainEqual(old, payload.results ?? []));
      } else if (analyticsType === "saved") {
        const payload = await read<{ total_posts?: number; total_saved?: number; total_users?: number; results?: SavedPostAnalyticsRow[] }>("/admin/stats/?type=saved");
        if (payload) {
          setSavedPostTotals((old) => retainEqual(old, { posts: Number(payload.total_posts) || 0, saves: Number(payload.total_saved) || 0, users: Number(payload.total_users) || 0 }));
          setSavedPostRows((old) => retainEqual(old, payload.results ?? []));
        }
      } else if (analyticsType === "subscribers") {
        const payload = await read<{ total_subscribers?: number; registered_users?: number; total_subscriptions?: number; total_resubscriptions?: number; total_unsubscriptions?: number; results?: SubscriberAnalyticsRow[] }>("/admin/stats/?type=subscribers&view=" + subscriberView);
        if (payload) {
          setSubscriberTotals((old) => retainEqual(old, { total: Number(payload.total_subscribers) || 0, registered: Number(payload.registered_users) || 0, subscriptions: Number(payload.total_subscriptions) || 0, resubscriptions: Number(payload.total_resubscriptions) || 0, unsubscriptions: Number(payload.total_unsubscriptions) || 0 }));
          setSubscriberRows((old) => retainEqual(old, payload.results ?? []));
        }
      } else if (analyticsType === "tags") {
        const payload = await read<{ name: string; count: number }[]>("/admin/tags/");
        if (Array.isArray(payload)) {
          const used = payload.filter((tag) => Number(tag.count) > 0).length;
          setTagTotals((old) => retainEqual(old, { total: payload.length, used, unused: payload.length - used }));
        }
      } else if (analyticsType === "shares") {
        const payload = await read<ShareAnalyticsPayload>("/admin/shares/");
        if (payload) setShareAnalytics((old) => retainEqual(old, { total: Number(payload.total) || 0, unique_visitors: Number(payload.unique_visitors) || 0, posts_shared: Number(payload.posts_shared) || 0, channels: payload.channels || {}, events: Array.isArray(payload.events) ? payload.events : [] }));
      }
    }
    void updateAnalytics().catch((error) => {
      if (!controller.signal.aborted) console.warn("Admin analytics refresh failed:", error);
    });
    return () => controller.abort();
  }, [isAdmin, refreshKey, analyticsType, analyticsLoading, selectedPost, selectedVisitor, selectedAnalyticsPath, selectedSharePost, selectedReport, selectedLikeComment, outboundTarget, postVisitorsMode, reactionPostsOnly, subscriberView]);

  const sharePostRows = useMemo(() => {
    const grouped = new Map<number, {
      post_id: number;
      title: string;
      slug: string;
      closed: number;
      useful: number;
      total: number;
    }>();

    shareAnalytics.events.forEach((event) => {
      const row = grouped.get(event.post_id) || {
        post_id: event.post_id,
        title: event.post__title_en || "Untitled post",
        slug: event.post__slug || "",
        closed: 0,
        useful: 0,
        total: 0,
      };
      row.total += 1;
      if (event.channel === "dismissed") row.closed += 1;
      else row.useful += 1;
      grouped.set(event.post_id, row);
    });

    return Array.from(grouped.values()).sort(
      (first, second) => second.total - first.total || first.title.localeCompare(second.title),
    );
  }, [shareAnalytics.events]);

  const selectedSharePostEvents = useMemo(
    () => selectedSharePost ? shareAnalytics.events.filter((event) => event.post_id === selectedSharePost.post_id) : [],
    [selectedSharePost, shareAnalytics.events],
  );

  const selectedSharePostStats = useMemo(() => {
    const channels = new Map<string, number>();
    const visitors = new Set<string>();
    let closed = 0;
    selectedSharePostEvents.forEach((event) => {
      channels.set(event.channel || "other", (channels.get(event.channel || "other") || 0) + 1);
      if (event.visitor_id) visitors.add(event.visitor_id);
      if (event.channel === "dismissed") closed += 1;
    });
    return {
      total: selectedSharePostEvents.length,
      uniqueVisitors: visitors.size,
      closed,
      useful: selectedSharePostEvents.length - closed,
      channels: Array.from(channels, ([channel, value]) => ({ label: SHARE_CHANNEL_LABELS[channel] || statusLabel(channel), value }))
        .sort((first, second) => second.value - first.value || first.label.localeCompare(second.label)),
    };
  }, [selectedSharePostEvents]);

  const [filterTimestamp, setFilterTimestamp] = useState(() => Date.now());
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setFilterTimestamp(Date.now());
    });
    return () => { active = false; };
  }, [posts, categoryFilter, statusFilter, activeFilter, updatedWithin, search]);

  const filteredPosts = useMemo(
    () => posts.filter(post=>!ownOnly||post.is_own).filter(createAdminPostFilter<AdminPost>({
      category: categoryFilter, status: statusFilter, active: activeFilter,
      updatedWithin, search, now: filterTimestamp,
    }, post => postDateTimestamp(getLastChangedDate(post)))),
    [posts, ownOnly, categoryFilter, statusFilter, activeFilter, updatedWithin, search, filterTimestamp],
  );

  const sortedPosts = useMemo(
    () =>
      [...filteredPosts].sort((a, b) => {
        if (sortOrder === "oldest") return comparePublishedDates(a, b, true);
        if (sortOrder === "updated" || sortOrder === "updated_oldest") {
          return compareLastChangedDates(a, b, sortOrder === "updated_oldest");
        }
        if (sortOrder === "title")
          return (a.title_en || "").localeCompare(b.title_en || "");
        if (sortOrder === "views")
          return (b.views_count || 0) - (a.views_count || 0);
        if (sortOrder === "visitors")
          return (
            (b.unique_visitors_count || 0) - (a.unique_visitors_count || 0)
          );
        return comparePublishedDates(a, b);
      }),
    [filteredPosts, sortOrder],
  );
  const sortedAnalyticsPages = useMemo(() => [...analyticsPages].sort((a, b) => b.views - a.views), [analyticsPages]);
  const visibleAnalyticsPages = sortedAnalyticsPages.slice(
    (analyticsPagesPage - 1) * analyticsPageSize, analyticsPagesPage * analyticsPageSize,
  );
  const visibleAnalyticsVisitors = analyticsVisitors.slice(
    (analyticsVisitorsPage - 1) * analyticsPageSize,
    analyticsVisitorsPage * analyticsPageSize,
  );
  const visitorPageSize = 10;
  const visibleVisitorPages = visitorPages.slice(
    (visitorPagesPage - 1) * visitorPageSize,
    visitorPagesPage * visitorPageSize,
  );
  const visibleAnalyticsEvents = analyticsEvents.slice(
    (analyticsEventsPage - 1) * analyticsPageSize,
    analyticsEventsPage * analyticsPageSize,
  );
  const pageCount = Math.max(1, Math.ceil(sortedPosts.length / pageSize));
  const visiblePosts = sortedPosts.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  const selectedMatching = filteredPosts.filter((post) => selectedIds.has(post.id));
  const allPageSelected = visiblePosts.length > 0 && visiblePosts.every((post) => selectedIds.has(post.id));
  const selectionLocked = bulkBusy || bulkTarget !== null || bulkLifecycleTarget !== null || busyPost !== null || postsLoading || postsRefreshing;
  const publishSelectionCount = selectedMatching.filter(post => post.status !== "published").length;

  function selectPosts(rows: AdminPost[], checked: boolean) {
    setSelectedIds((current) => {
      const next = new Set(current);
      rows.forEach((post) => checked ? next.add(post.id) : next.delete(post.id));
      return next;
    });
  }

  function openBulkLifecycle(action: BulkPostAction) {
    if (!isAdmin || selectionLocked || exportingJson) return;
    const rows = selectBulkPostRows(selectedMatching.map(post => ({ id: post.id, status: post.status })), action);
    if (!rows.length) return;
    setBulkProgress(0);
    setBulkLifecycleTarget({ action, rows });
    setError("");
    setBulkNotice(null);
  }

  async function confirmBulkLifecycle() {
    if (!isAdmin || !bulkLifecycleTarget || bulkBusy || bulkLifecycleController.current) return;
    const target = bulkLifecycleTarget;
    const controller = new AbortController();
    bulkLifecycleController.current = controller;
    setBulkBusy(true);
    setError("");
    setBulkNotice(null);
    try {
      const result = await runBulkPostAction(target.rows, target.action, async (_row, request) => {
        const response = await adminFetch(API_URL + request.path, { ...request.init, signal: controller.signal });
        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          throw new Error(typeof payload.detail === "string" ? payload.detail : "Request failed (" + response.status + ").");
        }
      }, completed => { if (!controller.signal.aborted) setBulkProgress(completed); }, controller.signal);
      if (controller.signal.aborted) return;
      const done = new Set(result.completed);
      if (target.action === "delete") setPosts(current => current.filter(post => !done.has(post.id)));
      setSelectedIds(current => new Set([...current].filter(id => !done.has(id))));
      setPage(1);
      setBulkNotice({ message: result.completed.length + " of " + target.rows.length + " selected posts " + (target.action === "delete" ? "deleted." : "published or already published."), partial: Boolean(result.failed) });
      if (result.failed) setError("Stopped at post #" + result.failed.id + ": " + result.failed.message + " Refresh and check its current status before retrying. Remaining posts were not processed.");
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Unable to process selection.");
    } finally {
      bulkLifecycleController.current = null;
      if (!controller.signal.aborted) {
        setBulkBusy(false);
        setBulkLifecycleTarget(null);
        adminRevisionRef.current = null;
        setRefreshKey(value => value + 1);
      }
    }
  }

  async function confirmBulkActivity() {
    if (!bulkTarget || bulkBusy) return;
    setBulkBusy(true);
    setError("");
    setBulkNotice(null);
    try {
      const response = await adminFetch(`${API_URL}/admin/content/bulk-activity/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: bulkTarget.ids, is_active: bulkTarget.active }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || `Activity update failed (${response.status}).`);
      const ids = new Set(bulkTarget.ids);
      setPosts((current) => current.map((post) => ids.has(post.id) ? { ...post, is_active: bulkTarget.active } : post));
      setSelectedIds(new Set());
      setPage(1);
      setBulkNotice({ message: `${payload.updated} posts ${bulkTarget.active ? "activated" : "deactivated"}.` });
      setBulkTarget(null);
      adminRevisionRef.current = null;
      setRefreshKey((value) => value + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update selected posts.");
      setBulkTarget(null);
    } finally {
      setBulkBusy(false);
    }
  }

  const postCounts = useMemo(() => summarizeAdminPosts(posts), [posts]);
  const counts = useMemo(() => ({ edited: editedPostsCount, ...postCounts }), [postCounts, editedPostsCount]);
  const viewsByPost = useMemo(() => new Map(postAnalyticsPages.map(post => [post.id, post.views])), [postAnalyticsPages]);
  const reactionPostRows = useMemo(() => {
    const grouped = new Map<number, { id: number; title: string; slug: string; reactions: number }>();
    likeAnalyticsEvents.forEach((event) => {
      if (event.target_type !== "post") return;
      const current = grouped.get(event.post_id);
      if (current) {
        current.reactions += 1;
      } else {
        grouped.set(event.post_id, {
          id: event.post_id,
          title: event.post_title,
          slug: event.post_slug,
          reactions: 1,
        });
      }
    });
    return Array.from(grouped.values())
      .map((post) => ({ ...post, views: viewsByPost.get(post.id) || 0 }))
      .sort((a, b) => b.reactions - a.reactions || a.title.localeCompare(b.title));
  }, [likeAnalyticsEvents, viewsByPost]);
  const visibleReactionPostRows = reactionPostRows.slice(
    (likeAnalyticsPage - 1) * analyticsPageSize,
    likeAnalyticsPage * analyticsPageSize,
  );
  const commentPostRows = useMemo(() => {
    const grouped = new Map<number, { id: number; title: string; slug: string; comments: number; replies: number }>();
    likeAnalyticsEvents.forEach((event) => {
      const current = grouped.get(event.post_id) || {
        id: event.post_id, title: event.post_title, slug: event.post_slug, comments: 0, replies: 0,
      };
      if (event.target_type === "reply") current.replies += 1;
      else current.comments += 1;
      grouped.set(event.post_id, current);
    });
    return Array.from(grouped.values())
      .map((post) => ({ ...post, views: viewsByPost.get(post.id) || 0 }))
      .sort((a, b) => (b.comments + b.replies) - (a.comments + a.replies) || a.title.localeCompare(b.title));
  }, [likeAnalyticsEvents, viewsByPost]);
  const commentReplyPage = analyticsType === "replies" ? repliesAnalyticsPage : commentsAnalyticsPage;
  const setCommentReplyPage = (nextPage: number) => {
    if (analyticsType === "replies") setRepliesAnalyticsPage(nextPage);
    else setCommentsAnalyticsPage(nextPage);
  };
  const visibleCommentPostRows = commentPostRows.slice(
    (commentReplyPage - 1) * analyticsPageSize,
    commentReplyPage * analyticsPageSize,
  );
  const commentReplyEvents = useMemo(
    () => likeAnalyticsEvents.filter((event) => event.target_type === (analyticsType === "replies" ? "reply" : "comment")),
    [likeAnalyticsEvents, analyticsType],
  );
  const visibleCommentReplyEvents = commentReplyEvents.slice(
    (commentReplyPage - 1) * analyticsPageSize,
    commentReplyPage * analyticsPageSize,
  );
  const reportPostRows = useMemo(() => {
    const grouped = new Map<number, {
      id: number; title: string; slug: string;
      postReports: number; commentReports: number; replyReports: number;
    }>();
    reportAnalyticsEvents.forEach((event) => {
      const current = grouped.get(event.post_id) || {
        id: event.post_id,
        title: event.post_title,
        slug: event.post_slug,
        postReports: 0,
        commentReports: 0,
        replyReports: 0,
      };
      if (event.target_type === "post") current.postReports += 1;
      else if (event.target_type === "reply") current.replyReports += 1;
      else current.commentReports += 1;
      grouped.set(event.post_id, current);
    });
    return Array.from(grouped.values())
      .map((post) => ({ ...post, views: viewsByPost.get(post.id) || 0 }))
      .sort((a, b) =>
        (b.postReports + b.commentReports + b.replyReports) -
        (a.postReports + a.commentReports + a.replyReports) ||
        a.title.localeCompare(b.title)
      );
  }, [reportAnalyticsEvents, viewsByPost]);
  const visibleReportPostRows = reportPostRows.slice((reportsAnalyticsPage - 1) * analyticsPageSize, reportsAnalyticsPage * analyticsPageSize);
  const visibleReportEvents = reportAnalyticsEvents.slice((reportsAnalyticsPage - 1) * analyticsPageSize, reportsAnalyticsPage * analyticsPageSize);
  const statusAnalyticsPosts = useMemo(
    () => (analyticsType === "drafts"
      ? posts.filter((post) => post.status === "draft")
      : analyticsType === "edited"
        ? posts.filter((post) => post.status === "published" && post.has_unpublished_changes)
        : analyticsType === "review"
          ? posts.filter((post) => post.status === "pending_review")
          : []
    ).sort(compareLastChangedDates),
    [analyticsType, posts],
  );

  function openContentStatusAnalytics(type: "drafts" | "edited" | "review") {
    setAnalyticsType(type);
    setSelectedPost(null);
    setPostAnalyticsEvents([]);
    setSelectedVisitor(null);
    setVisitorPages([]);
    setSelectedAnalyticsPath(null);
    setAnalyticsEvents([]);
    setAnalyticsPagesPage(1);
    setAnalyticsVisitorsPage(1);
    setVisitorPagesPage(1);
    setAnalyticsEventsPage(1);
    setAnalyticsLoading(false);
  }

  function openPostVisitorsAnalytics() {
    setAnalyticsType("visitors");
    setPostVisitorsMode(true);
    setSelectedPost(null);
    setSelectedVisitor(null);
    setVisitorPages([]);
    setSelectedAnalyticsPath(null);
    setAnalyticsVisitorsPage(1);
    setAnalyticsLoading(true);
    adminFetch(API_URL + "/admin/website-analytics/?type=visitors&post_visitors=true", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load post visitors (" + response.status + ").");
        return response.json();
      })
      .then((payload: { visitors?: WebsiteVisitorRow[] }) => setAnalyticsVisitors(payload.visitors ?? []))
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load post visitors."))
      .finally(() => setAnalyticsLoading(false));
  }

  function openWebsiteAnalytics(type: "views" | "visitors" | "users") {
    setWebsiteAnalyticsView("views");
    setOutboundTarget(null);
    setOutboundDetails([]);
    setOutboundPage(1);
    setPostVisitorsMode(false);
    setAnalyticsType(type);
    setSelectedPost(null);
    setPostAnalyticsEvents([]);
    setSelectedVisitor(null);
    setVisitorPages([]);
    setSelectedAnalyticsPath(null);
    setAnalyticsEvents([]);
    setAnalyticsPagesPage(1);
    setAnalyticsVisitorsPage(1);
    setVisitorPagesPage(1);
    setAnalyticsEventsPage(1);
    setAnalyticsLoading(true);
    const query =
      type === "views"
        ? ""
        : `?type=visitors${type === "users" ? "&authenticated=true" : ""}`;
    adminFetch(API_URL + "/admin/website-analytics/" + query, {
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok)
          throw new Error(
            `Unable to load website analytics (${response.status}).`,
          );
        return response.json();
      })
      .then(
        (payload: {
          pages?: WebsiteAnalyticsPage[];
          visitors?: WebsiteVisitorRow[];
          outbound_clicks?: OutboundClickRow[];
          outbound_clicks_count?: number;
        }) => {
          setAnalyticsPages(payload.pages ?? []);
          setOutboundClicks(payload.outbound_clicks ?? []);
          setOutboundClicksCount(payload.outbound_clicks_count ?? 0);
          setOutboundPage(1);
          setAnalyticsVisitors(payload.visitors ?? []);
        },
      )
      .catch((err) =>
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load website analytics.",
        ),
      )
      .finally(() => setAnalyticsLoading(false));
  }

  async function showReactionPostsOnly(show: boolean) {
    setLikeAnalyticsPage(1);
    setCommentsAnalyticsPage(1);
    setRepliesAnalyticsPage(1);
    setReportsAnalyticsPage(1);
    setReactionPostsOnly(show);
    if (!show) return;

    setAnalyticsLoading(true);
    try {
      const response = await adminFetch(API_URL + "/admin/website-analytics/?type=posts", { cache: "no-store" });
      if (!response.ok) throw new Error("Unable to load post views (" + response.status + ").");
      const payload = await response.json();
      setPostAnalyticsPages(payload.posts ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load post views.");
      setReactionPostsOnly(false);
    } finally {
      setAnalyticsLoading(false);
    }
  }

  function openSavedPostsAnalytics() {
    setAnalyticsType("saved");
    setSelectedPost(null); setSelectedVisitor(null); setSavedPostsPage(1); setAnalyticsLoading(true);
    adminFetch(API_URL + "/admin/stats/?type=saved", { cache: "no-store" })
      .then(async (response) => { if (!response.ok) throw new Error(`Unable to load saved posts analytics (${response.status}).`); return response.json(); })
      .then((payload: { total_posts?: number; total_saved?: number; total_users?: number; results?: SavedPostAnalyticsRow[] }) => {
        setSavedPostTotals({ posts: Number(payload.total_posts) || 0, saves: Number(payload.total_saved) || 0, users: Number(payload.total_users) || 0 });
        setSavedPostRows(payload.results ?? []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load saved posts analytics."))
      .finally(() => setAnalyticsLoading(false));
  }

  function loadSubscriberView(view: "active" | "registered" | "subscriptions" | "resubscriptions" | "unsubscriptions") {
    setSubscriberView(view);
    setSubscribersPage(1);
    setAnalyticsLoading(true);
    adminFetch(API_URL + "/admin/stats/?type=subscribers&view=" + view, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Unable to load subscriber details (${response.status}).`);
        return response.json();
      })
      .then((payload: { total_subscribers?: number; registered_users?: number; total_subscriptions?: number; total_resubscriptions?: number; total_unsubscriptions?: number; results?: SubscriberAnalyticsRow[] }) => {
        setSubscriberTotals({
          total: Number(payload.total_subscribers) || 0,
          registered: Number(payload.registered_users) || 0,
          subscriptions: Number(payload.total_subscriptions) || 0,
          resubscriptions: Number(payload.total_resubscriptions) || 0,
          unsubscriptions: Number(payload.total_unsubscriptions) || 0,
        });
        setSubscriberRows(payload.results ?? []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load subscribers."))
      .finally(() => setAnalyticsLoading(false));
  }

  function openQuestionsAnalytics() {
    setAnalyticsType("questions");
    setSelectedPost(null);
    setSelectedVisitor(null);
    setSelectedAnalyticsPath(null);
    setQuestionsAnalyticsPage(1);
    setQuestionAnalyticsView("all");
    setQuestionAuthorFilter(null);
    setAnalyticsLoading(true);
    setError("");
    adminFetch(API_URL + "/admin/questions/?status=all", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          throw new Error(payload.detail || `Unable to load questions (${response.status}).`);
        }
        return response.json();
      })
      .then((payload: { results?: QuestionAnalyticsRow[] }) => {
        setQuestionAnalyticsRows(Array.isArray(payload.results) ? payload.results : []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load questions."))
      .finally(() => setAnalyticsLoading(false));
  }

  function openSubscribersAnalytics() {
    setAnalyticsType("subscribers");
    setSelectedPost(null);
    setSelectedVisitor(null);
    setSelectedAnalyticsPath(null);
    loadSubscriberView("subscriptions");
  }

  function openTagsAnalytics() {
    setAnalyticsType("tags");
    setSelectedPost(null);
    setSelectedVisitor(null);
    setSelectedAnalyticsPath(null);
    setAnalyticsLoading(true);
    adminFetch(API_URL + "/admin/tags/", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Unable to load tag statistics (${response.status}).`);
        return response.json();
      })
      .then((payload: { name: string; count: number }[]) => {
        const tags = Array.isArray(payload) ? payload : [];
        const used = tags.filter((tag) => Number(tag.count) > 0).length;
        setTagTotals({ total: tags.length, used, unused: tags.length - used });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load tag statistics."))
      .finally(() => setAnalyticsLoading(false));
  }

  function openSharesAnalytics() {
    setAnalyticsType("shares");
    setSelectedSharePost(null);
    setSelectedPost(null);
    setSelectedVisitor(null);
    setSelectedAnalyticsPath(null);
    setShareAnalyticsPage(1);
    setShareAnalyticsView("events");
    setShowAllShareAnalytics(false);
    setAnalyticsLoading(true);
    adminFetch(API_URL + "/admin/shares/", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Unable to load share analytics (${response.status}).`);
        return response.json();
      })
      .then((payload: ShareAnalyticsPayload) => {
        setShareAnalytics({
          total: Number(payload.total) || 0,
          unique_visitors: Number(payload.unique_visitors) || 0,
          posts_shared: Number(payload.posts_shared) || 0,
          channels: payload.channels || {},
          events: Array.isArray(payload.events) ? payload.events : [],
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load share analytics."))
      .finally(() => setAnalyticsLoading(false));
  }

  function openLikesAnalytics(type: "likes" | "dislikes" = "likes") {
    setSelectedLikeComment(null);
    setAnalyticsType(type);
    setSelectedPost(null);
    setPostAnalyticsEvents([]);
    setSelectedVisitor(null);
    setVisitorPages([]);
    setSelectedAnalyticsPath(null);
    setAnalyticsEvents([]);
    setLikeAnalyticsEvents([]);
    setLikeAnalyticsPage(1);
    setReactionPostsOnly(false);
    setAnalyticsLoading(true);
    adminFetch(API_URL + "/admin/stats/?type=" + type, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok)
          throw new Error(`Unable to load ${type} analytics (${response.status}).`);
        return response.json();
      })
      .then((payload: { results?: LikeAnalyticsEvent[] }) => {
        setLikeAnalyticsEvents(payload.results ?? []);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Unable to load reaction analytics."),
      )
      .finally(() => setAnalyticsLoading(false));
  }

  function openCommentsAnalytics(type: "comments" | "replies" = "comments") {
    setSelectedLikeComment(null);
    setAnalyticsType(type);
    if (type === "comments") setCommentsAnalyticsPage(1);
    else setRepliesAnalyticsPage(1);
    setSelectedPost(null);
    setPostAnalyticsEvents([]);
    setSelectedVisitor(null);
    setVisitorPages([]);
    setSelectedAnalyticsPath(null);
    setAnalyticsEvents([]);
    setLikeAnalyticsEvents([]);
    setLikeAnalyticsPage(1);
    setReactionPostsOnly(false);
    setAnalyticsLoading(true);
    adminFetch(API_URL + "/admin/stats/?type=comments", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load comments analytics (" + response.status + ").");
        return response.json();
      })
      .then((payload: { results?: LikeAnalyticsEvent[] }) => setLikeAnalyticsEvents(payload.results ?? []))
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load comments analytics."))
      .finally(() => setAnalyticsLoading(false));
  }

  function openReportsAnalytics() {
    setSelectedReport(null); setAnalyticsType("reports");
    setSelectedPost(null); setPostAnalyticsEvents([]);
    setSelectedVisitor(null); setVisitorPages([]);
    setSelectedAnalyticsPath(null); setAnalyticsEvents([]);
    setReportAnalyticsEvents([]); setReportsAnalyticsPage(1);
    setReactionPostsOnly(false); setAnalyticsLoading(true);
    adminFetch(API_URL + "/admin/stats/?type=reports", { cache: "no-store" })
      .then(async (response) => { if (!response.ok) throw new Error("Unable to load reports analytics (" + response.status + ")."); return response.json(); })
      .then((payload: { results?: ReportAnalyticsEvent[] }) => setReportAnalyticsEvents(payload.results ?? []))
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load reports analytics."))
      .finally(() => setAnalyticsLoading(false));
  }

  function openPostAnalytics() {
    setAnalyticsType("posts"); setSelectedPost(null); setSelectedVisitor(null); setSelectedAnalyticsPath(null);
    setAnalyticsPagesPage(1); setAnalyticsLoading(true);
    adminFetch(API_URL + "/admin/website-analytics/?type=posts", { cache: "no-store" })
      .then(async (r) => { if (!r.ok) throw new Error("Unable to load post analytics (" + r.status + ")."); return r.json(); })
      .then((data: { posts?: PostAnalyticsPage[] }) => setPostAnalyticsPages(data.posts ?? []))
      .catch((e) => setError(e instanceof Error ? e.message : "Unable to load post analytics."))
      .finally(() => setAnalyticsLoading(false));
  }

  async function openLikeComment(item: LikeAnalyticsEvent, target: "comment" | "reply") {
    const commentId = target === "comment" ? (item.parent_id || item.comment_id) : item.comment_id;
    if (!commentId) { setError("Comment details are not available for this reaction."); return; }
    setAnalyticsLoading(true);
    try {
      const response = await adminFetch(API_URL + "/admin/comments/?post=" + item.post_id, { cache: "no-store" });
      if (!response.ok) throw new Error("Unable to load comment details (" + response.status + ").");
      const comments = (await response.json()) as AdminLikeComment[];
      const findComment = (rows: AdminLikeComment[], id: number): AdminLikeComment | null => {
        for (const row of rows) {
          if (Number(row.id) === Number(id)) return row;
          const nested = findComment(row.replies || [], id);
          if (nested) return nested;
        }
        return null;
      };
      const selected = findComment(comments, Number(commentId));
      if (!selected) throw new Error("This comment is no longer available.");
      const parent = selected.parent ? findComment(comments, Number(selected.parent)) : null;
      setSelectedLikeComment({ ...selected, parent_comment: parent, post_title: item.post_title, liked_target: target });
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to load comment details."); }
    finally { setAnalyticsLoading(false); }
  }
  async function openPostEvents(post: PostAnalyticsPage) {
    setSelectedPost(post); setSelectedAnalyticsPath(null); setAnalyticsEventsPage(1); setAnalyticsLoading(true);
    try {
      const r = await adminFetch(API_URL + "/admin/website-analytics/?type=posts&post_id=" + post.id, { cache: "no-store" });
      if (!r.ok) throw new Error("Unable to load post views (" + r.status + ").");
      const data = await r.json(); setPostAnalyticsEvents(data.events ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load post views."); }
    finally { setAnalyticsLoading(false); }
  }

  async function openQuestionAuthorVisitor(userAuthId: string) {
    if (!userAuthId) {
      setError("This guest question is not linked to a browser visitor.");
      return;
    }
    setAnalyticsLoading(true);
    setSelectedVisitor(null);
    setVisitorPages([]);
    setVisitorPagesPage(1);
    setSelectedAnalyticsPath(null);
    setError("");
    try {
      const response = await adminFetch(
        API_URL + "/admin/website-analytics/?type=visitors&auth_user_id=" + encodeURIComponent(userAuthId),
        { cache: "no-store" },
      );
      if (!response.ok)
        throw new Error(`Unable to load visitor details (${response.status}).`);
      const payload: { visitor?: WebsiteVisitorRow | null; pages?: WebsiteAnalyticsPage[] } = await response.json();
      if (!payload.visitor) throw new Error("No browser visitor history is available for this user.");
      setSelectedVisitor(payload.visitor);
      setVisitorPages(payload.pages ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to open visitor details.");
    } finally {
      setAnalyticsLoading(false);
    }
  }

  async function openVisitorDetails(visitor: WebsiteVisitorRow) {
    setSelectedVisitor(visitor);
    setSelectedAnalyticsPath(null);
    setVisitorPagesPage(1);
    setAnalyticsLoading(true);
    try {
      const response = await adminFetch(
        API_URL +
          "/admin/website-analytics/?type=visitors&visitor_id=" +
          encodeURIComponent(visitor.visitor_id) + (visitor.post_history ? "&post_visitors=true" : ""),
        { cache: "no-store" },
      );
      if (!response.ok)
        throw new Error(`Unable to load visitor pages (${response.status}).`);
      const payload = await response.json();
      setSelectedVisitor(payload.visitor ?? null);
      setVisitorPages(payload.pages ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load visitor pages.",
      );
    } finally {
      setAnalyticsLoading(false);
    }
  }

  async function openPostEventVisitor(visitorId: string, postId?: number, postHistory = false) {
    setAnalyticsLoading(true);
    setSelectedVisitor(null);
    setVisitorPages([]);
    setVisitorPagesPage(1);
    try {
      const query = `type=visitors&visitor_id=${encodeURIComponent(visitorId)}${postId || postHistory ? "&post_visitors=true" : ""}`;
      const response = await adminFetch(
        API_URL + "/admin/website-analytics/?" + query,
        { cache: "no-store" },
      );
      if (!response.ok)
        throw new Error(`Unable to load visitor details (${response.status}).`);
      const payload: { visitor?: WebsiteVisitorRow | null; pages?: WebsiteAnalyticsPage[] } = await response.json();
      if (!payload.visitor) throw new Error("Visitor details are not available.");
      setSelectedVisitor(payload.visitor);
      setSelectedAnalyticsPath(null);
      setVisitorPages(payload.pages ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to open visitor details.");
    } finally {
      setAnalyticsLoading(false);
    }
  }

  async function openPageEvents(path: string, visitor?: WebsiteVisitorRow) {
    setSelectedAnalyticsPath(path);
    setAnalyticsEventsPage(1);
    setAnalyticsLoading(true);
    try {
      const response = await adminFetch(
        API_URL + "/admin/website-analytics/?path=" + encodeURIComponent(path) + (visitor ? "&visitor_id=" + encodeURIComponent(visitor.visitor_id) + (visitor.post_history ? "&post_visitors=true" : "") : ""),
        { cache: "no-store" },
      );
      if (!response.ok)
        throw new Error(`Unable to load page views (${response.status}).`);
      const payload = await response.json();
      setAnalyticsEvents(payload.events ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load page views.",
      );
    } finally {
      setAnalyticsLoading(false);
    }
  }

  async function openVisitorPageEvents(path: string) {
    if (selectedVisitor) {
      setVisitorReturnState(selectedVisitor);
      setSelectedVisitor(null);
    }
    await openPageEvents(path, selectedVisitor ?? undefined);
  }

  function deletePost(post: AdminPost) {
    setError("");
    setDeleteTarget(post);
  }

  async function confirmDeletePost() {
    if (!deleteTarget) return;
    const post = deleteTarget;
    const kind = getContentKindForCategory(post.category.slug);
    if (!kind) return;

    setBusyPost(post.id);
    try {
      const response = await adminFetch(
        `${API_URL}/admin/content/${kind.api}/${post.slug}/`,
        {
          method: "DELETE",
        },
      );
      if (!response.ok) throw new Error(`Delete failed (${response.status}).`);
      setPosts((current) => current.filter((item) => item.id !== post.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete post.");
    } finally {
      setBusyPost(null);
    }
  }

  async function changeStatus(post: AdminPost, status: string) {
    setBusyPost(post.id);
    try {
      const response = await adminFetch(
        `${API_URL}/admin/content/${post.id}/review/`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );
      const payload = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(
          payload.detail || `Status update failed (${response.status}).`,
        );
      setPosts((current) =>
        current.map((item) =>
          item.id === post.id
            ? {
                ...item,
                status: payload.status || status,
                published_at: payload.published_at !== undefined ? payload.published_at : item.published_at,
                updated_at: payload.updated_at ?? item.updated_at,
              }
            : item,
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update post status.",
      );
    } finally {
      setBusyPost(null);
    }
  }

  function saveExport(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCsv() {
    const selected = sortedPosts.filter(post => selectedIds.has(post.id));
    if (!selected.length) return;
    const columns = ["Post ID", "Post Title", "Slug", "Category", "Publishing Status", "Activity Status", "Total Views", "Unique Visitors", "Registered Viewers", "Created Date", "Published Date", "Last Changed Date", "Latest Version", "Published Version", "Unpublished Changes"];
    const rows = selected.map(post => [
      post.id, post.title_en, post.slug, post.category.name_en, post.status,
      post.is_active === false ? "Inactive" : "Active",
      post.views_count ?? 0, post.unique_visitors_count ?? 0, post.users_count ?? 0,
      post.created_at ?? "", post.published_at ?? "", getLastChangedDate(post) ?? "",
      post.working_version ?? "", post.content_version ?? "", post.has_unpublished_changes ? "Yes" : "No",
    ]);
    const totals = ["TOTAL (sum of post counters)", "", "", "", "", "",
      selected.reduce((sum, post) => sum + (post.views_count ?? 0), 0),
      selected.reduce((sum, post) => sum + (post.unique_visitors_count ?? 0), 0),
      selected.reduce((sum, post) => sum + (post.users_count ?? 0), 0),
      "", "", "", "", "", ""];
    const csv = [columns, ...rows, totals].map(row => row.map(value => {
      const raw = String(value ?? "");
      const safe = typeof value === "string" && /^[\\s]*[=+@-]/.test(raw) ? "'" + raw : raw;
      return '"' + safe.replaceAll('"', '""') + '"';
    }).join(",")).join("\r\n");
    saveExport(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" }), postExportFilename({categories:selected.map(post=>post.category.slug),count:selected.length,slug:selected.length===1?selected[0].slug:undefined,scope:"selected",extension:"csv"}));
  }

  async function exportJson(rows: AdminPost[]) {
    if (!rows.length || exportingJson) return;
    setExportingJson(true);
    setError("");
    try {
      const response = await adminFetch(API_URL + "/admin/post-transfer/bulk-export/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: rows.map(post => post.id) }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.detail || `Export failed (${response.status}).`);
      }
      const filename = postExportFilename({categories:rows.map(post=>post.category.slug),count:rows.length,slug:rows.length===1?rows[0].slug:undefined,scope:"selected",extension:rows.length===1?"json":"zip"});
      saveExport(await response.blob(), filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setExportingJson(false);
    }
  }

  const dashboardActions: {href:string;label:string;icon:React.ReactNode;countKey?:keyof AdminNotificationCounts;countLabel?:string}[] = [
    { href: "/admin/contact-messages", label: "Contact", countKey: "contact" as keyof AdminNotificationCounts, countLabel: "new messages", icon: <MailIcon size={16} /> },
    { href: "/admin/tags", label: "Tags", icon: <TagIcon size={16} /> },
    { href: "/admin/seo", label: "SEO", countKey: "seo" as keyof AdminNotificationCounts, countLabel: "pending SEO reviews", icon: <GlobeIcon size={16} /> },
    { href: "/admin/achievements", label: "Achievements", countKey: "achievements" as keyof AdminNotificationCounts, countLabel: "unread achievements", icon: <BadgeIcon size={16} /> },
    { href: "/admin/comments", label: "Comments", countKey: "comments" as keyof AdminNotificationCounts, countLabel: "pending moderation", icon: <MessagesIcon size={16} /> },
    { href: "/admin/questions", label: "Questions", countKey: "questions" as keyof AdminNotificationCounts, countLabel: "unanswered questions", icon: <QuestionMarkCircleIcon size={16} /> },
    { href: "/admin/reports", label: "Reports", countKey: "reports" as keyof AdminNotificationCounts, countLabel: "open reports", icon: <ReportIcon size={16} color="#F59E0B" /> },
    { href: "/admin/notifications", label: "Content Hub", countKey: "content" as keyof AdminNotificationCounts, countLabel: "pending notices", icon: <GridIcon size={16} /> },
    { href: "/admin/staff", label: "Staff", countKey: "staff" as keyof AdminNotificationCounts, countLabel: "pending reviews", icon: <UsersIcon size={16} /> },
  ];

  const actionCount=(action:typeof dashboardActions[number])=>action.countKey?notificationCounts[action.countKey]:undefined;
  const actionHref=(action:typeof dashboardActions[number])=>{
    if(!actionCount(action))return action.href;
    const filters:Record<string,string>={contact:"new",comments:"pending",questions:"unanswered",reports:"open"};
    const filter=action.countKey?filters[action.countKey]:undefined;
    return filter?action.href+"?status="+filter:action.href;
  };
  const notificationTotal=dashboardActions.reduce((sum,action)=>sum+(actionCount(action)??0),0);
  if (loading) return <AdminInitialSkeleton />;
  if (!isAdmin) return null;

  return (
    <main className="admin-page">
      <div className="admin-shell">
        {statisticsMode ? (
          <StatisticsCards key={user?.id} accountId={user?.id ?? ""} refreshKey={refreshKey} onOpen={(key) => {
            switch (key) {
              case "users": openWebsiteAnalytics("users"); break;
              case "website_views": openWebsiteAnalytics("views"); break;
              case "website_visitors": openWebsiteAnalytics("visitors"); break;
              case "post_visitors": openPostVisitorsAnalytics(); break;
              case "post_views": openPostAnalytics(); break;
              case "questions": openQuestionsAnalytics(); break;
              case "edited": case "drafts": case "review": openContentStatusAnalytics(key); break;
              case "likes": case "dislikes": openLikesAnalytics(key); break;
              case "comments": case "replies": openCommentsAnalytics(key); break;
              case "tags": openTagsAnalytics(); break;
              case "shares": openSharesAnalytics(); break;
              case "saved": openSavedPostsAnalytics(); break;
              case "reports": openReportsAnalytics(); break;
              case "subscribers": openSubscribersAnalytics(); break;
            }
          }} />
        ) : (<>
        <header className="admin-topbar">
          <div>
            <span className="admin-eyebrow">SHIVANYAMS CONTENT MANAGEMENT</span>
            <h1>Admin Dashboard</h1>
            <p>Manage posts, publishing status and website content.</p>
          </div>
          <div className="admin-top-actions admin-dashboard-header-actions">
            {dashboardActions.map(action => (
              <Link key={action.href} href={actionHref(action)} className={"admin-secondary-button admin-dashboard-desktop-action"+(action.countKey==="content"||action.countKey==="staff"?" admin-dashboard-upper-action":"")}>
                {action.icon}<span>{action.label}</span><AdminNotificationCount count={actionCount(action)} label={action.countLabel??"pending items"}/>
              </Link>
            ))}
            <Dropdown className="admin-dashboard-mobile-actions" placement="bottom-start" closeOnOutsideClick closeOnEscape closeOnSelect>
              <DropdownTrigger className="admin-secondary-button">Dashboard Actions <AdminNotificationCount count={notificationTotal} label="actionable items"/></DropdownTrigger>
              <DropdownContent>
                {dashboardActions.map(action => (
                  <DropdownItem key={action.href} icon={action.icon} onClick={() => router.push(actionHref(action))}>
                    <span className="admin-notification-menu-label">{action.label}<AdminNotificationCount count={actionCount(action)} label={action.countLabel??"pending items"}/></span>
                  </DropdownItem>
                ))}
                <DropdownItem icon={<DownloadIcon size={16}/>} onClick={()=>exportManagerRef.current?.open()}>Export Manager</DropdownItem>
              </DropdownContent>
            </Dropdown>
            <Link href="/admin/statistics" className="admin-secondary-button admin-statistics-action"><StocksIcon size={16} /><span>Statistics</span></Link>
            <span className="admin-dashboard-desktop-break" aria-hidden="true" />
            <ImportPostButton />
            <ExportManagerButton ref={exportManagerRef}/>
            <Link href="/admin/add-post" className="admin-primary-button admin-dashboard-add-post">
              <PlusIcon size={16} />
              <span>Add New Post</span>
            </Link>
          </div>
        </header>

        {/* {latestUpdatedPost && (
          <section className="admin-latest-updated">
            <div className="admin-latest-updated-copy">
              <span className="admin-latest-updated-label">LATEST UPDATED POST</span>
              <strong>{latestUpdatedPost.title_en || latestUpdatedPost.slug}</strong>
              <small>{latestUpdatedKind?.label || latestUpdatedPost.category.name_en} · Updated {latestUpdatedPost.updated_at ? formatAdminDateTime(latestUpdatedPost.updated_at) : "date unavailable"}</small>
            </div>
            <Link href={`/admin/edit-post/${latestUpdatedKind?.api || "jobs"}/${latestUpdatedPost.slug}`}>Open post ↗</Link>
          </section>
        )} */}

        <section className="admin-post-panel">
          <div className="admin-panel-heading admin-dashboard-posts-heading">
            <div className="admin-dashboard-posts-heading-copy">
              <h2>{ownOnly?"My Posts":"All Posts"}</h2>{ownOnly&&<button type="button" className="admin-secondary-button" onClick={()=>{setOwnOnly(false);setPage(1);setSelectedIds(new Set());}}>All Posts</button>}
              <p>View, search, edit and manage every category.</p>
            </div>
            <div className="admin-toolbar-actions">
              <div className="admin-posts-total" aria-live="polite">
                <strong>{postsLoading ? <span className="admin-post-skeleton"><span className="admin-post-placeholder admin-selection-placeholder-number" /></span> : <DashboardNumber value={posts.filter(post => (!ownOnly||post.is_own) && post.status === "published" && post.is_active !== false && Boolean(post.published_at)).length} />}</strong>
                <span>Published posts</span>
              </div>
              <div className="admin-posts-total" aria-live="polite">
                <strong>{postsLoading ? <span className="admin-post-skeleton"><span className="admin-post-placeholder admin-selection-placeholder-number" /></span> : <DashboardNumber value={posts.filter(post=>!ownOnly||post.is_own).length} />}</strong>
                <span>Total posts</span>
              </div>
              <button
                type="button"
                className="admin-refresh-button admin-toolbar-action admin-toolbar-icon-button"
                onClick={() => { setError(""); setRefreshKey((value) => value + 1); }}
                disabled={postsLoading || postsRefreshing}
                aria-label="Refresh admin posts"
                title="Refresh"
              >
                <RefreshIcon size={16} />
              </button>
            </div>
          </div>

          <div className="admin-filters admin-dashboard-post-filters">
            <div className="portal-topbar-search admin-dashboard-post-search" role="search">
              <SearchIcon size={17} aria-hidden="true" />
              <input
                ref={postSearchInput}
                value={search}
                onChange={event => changePostSearch(event.target.value)}
                placeholder="Search posts or #ID..."
                aria-label="Search by post title or slug"
              />
              {search && <button type="button" className="portal-search-clear" aria-label="Clear post search" onClick={() => { changePostSearch(""); postSearchInput.current?.focus(); }}><CloseIcon size={16} aria-hidden="true" /></button>}
            </div>
            <div className="admin-dashboard-desktop-filters">
            <Select
              size="sm"
              fullWidth
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setSelectedIds(new Set());
                setPage(1);
              }}
              aria-label="Filter by category"
              options={[
                { value: "all", label: "All categories" },
                ...CONTENT_KINDS.map((kind) => ({
                  value: kind.slug,
                  label: kind.label,
                })),
              ]}
            />
            <Select
              size="sm"
              fullWidth
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setSelectedIds(new Set());
                setPage(1);
              }}
              aria-label="Filter by publishing status"
              options={STATUS_OPTIONS.map((status) => ({
                value: status,
                label:
                  status === "all"
                    ? "All publishing statuses"
                    : statusLabel(status),
              }))}
            />
            <Select
              size="sm"
              fullWidth
              value={activeFilter}
              onChange={(event) => {
                setActiveFilter(event.target.value);
                setSelectedIds(new Set());
                setPage(1);
              }}
              aria-label="Filter by active status"
              options={[
                { value: "all", label: "Active & inactive" },
                { value: "active", label: "Active posts" },
                { value: "inactive", label: "Inactive posts" },
              ]}
            />
            <Select
              size="sm"
              fullWidth
              value={updatedWithin}
              onChange={(event) => {
                setUpdatedWithin(event.target.value);
                setSelectedIds(new Set());
                setPage(1);
              }}
              aria-label="Filter by last changed date"
              options={[
                { value: "all", label: "Changed any time" },
                { value: "1", label: "Changed in 24 hours" },
                { value: "7", label: "Changed in 7 days" },
                { value: "30", label: "Changed in 30 days" },
              ]}
            />
            <Select
              size="sm"
              fullWidth
              value={sortOrder}
              onChange={(event) => {
                setSortOrder(event.target.value);
                setPage(1);
              }}
              aria-label="Sort posts"
              options={[
                { value: "updated", label: "Last Changed: newest" },
                { value: "updated_oldest", label: "Last Changed: oldest" },
                { value: "newest", label: "Published: newest" },
                { value: "oldest", label: "Published: oldest" },
                { value: "title", label: "Title A–Z" },
                { value: "views", label: "Most views" },
                { value: "visitors", label: "Most visitors" },
              ]}
            />
            </div>
            <button type="button" className="admin-secondary-button admin-dashboard-filter-trigger" aria-haspopup="dialog" aria-controls="admin-post-filter-dialog" onClick={openMobileFilters}>
              <FilterIcon size={16} aria-hidden="true" /><span>Filters</span>{activeFilterCount > 0 && <span className="admin-dashboard-filter-count">{activeFilterCount}</span>}
            </button>
          </div>

          <dialog ref={mobileFilterDialog} id="admin-post-filter-dialog" className="admin-dashboard-filter-dialog" aria-labelledby="admin-post-filter-title">
            <header className="admin-dashboard-filter-heading">
              <div><h2 id="admin-post-filter-title">Filters</h2><p>Filter and sort website posts.</p></div>
              <ModalCloseButton label="Close filters" onClick={()=>mobileFilterDialog.current?.close()}/>
            </header>
            <div className="admin-dashboard-filter-fields">
            <Select
              size="sm"
              fullWidth
              label="Category"
              value={filterDraft.category}
              onChange={event => setFilterDraft(previous => ({ ...previous, category: event.target.value }))}
              aria-label="Filter by category"
              options={[
                { value: "all", label: "All categories" },
                ...CONTENT_KINDS.map((kind) => ({
                  value: kind.slug,
                  label: kind.label,
                })),
              ]}
            />
            <Select
              size="sm"
              fullWidth
              label="Publishing status"
              value={filterDraft.status}
              onChange={event => setFilterDraft(previous => ({ ...previous, status: event.target.value }))}
              aria-label="Filter by publishing status"
              options={STATUS_OPTIONS.map((status) => ({
                value: status,
                label:
                  status === "all"
                    ? "All publishing statuses"
                    : statusLabel(status),
              }))}
            />
            <Select
              size="sm"
              fullWidth
              label="Active status"
              value={filterDraft.active}
              onChange={event => setFilterDraft(previous => ({ ...previous, active: event.target.value }))}
              aria-label="Filter by active status"
              options={[
                { value: "all", label: "Active & inactive" },
                { value: "active", label: "Active posts" },
                { value: "inactive", label: "Inactive posts" },
              ]}
            />
            <Select
              size="sm"
              fullWidth
              label="Last changed"
              value={filterDraft.changed}
              onChange={event => setFilterDraft(previous => ({ ...previous, changed: event.target.value }))}
              aria-label="Filter by last changed date"
              options={[
                { value: "all", label: "Changed any time" },
                { value: "1", label: "Changed in 24 hours" },
                { value: "7", label: "Changed in 7 days" },
                { value: "30", label: "Changed in 30 days" },
              ]}
            />
            <Select
              size="sm"
              fullWidth
              label="Sort by"
              value={filterDraft.sort}
              onChange={event => setFilterDraft(previous => ({ ...previous, sort: event.target.value }))}
              aria-label="Sort posts"
              options={[
                { value: "updated", label: "Last Changed: newest" },
                { value: "updated_oldest", label: "Last Changed: oldest" },
                { value: "newest", label: "Published: newest" },
                { value: "oldest", label: "Published: oldest" },
                { value: "title", label: "Title A–Z" },
                { value: "views", label: "Most views" },
                { value: "visitors", label: "Most visitors" },
              ]}
            />
            </div>
            <footer className="admin-dashboard-filter-footer">
              <button type="button" className="admin-secondary-button" onClick={() => commitMobileFilters({ category: "all", status: "all", active: "all", changed: "all", sort: "updated" })}>Reset</button>
              <button type="button" className="admin-primary-button" onClick={() => commitMobileFilters(filterDraft)}>Apply filters</button>
            </footer>
          </dialog>

          {error && <div className="admin-error">{error}</div>}
          {bulkNotice && <div className="admin-bulk-notice" data-tone={bulkNotice.partial ? "warning" : "success"}>
            <div className="admin-bulk-notice-icon" aria-hidden="true">{bulkNotice.partial ? <span>!</span> : <CheckIcon size={16} />}</div>
            <div className="admin-bulk-notice-copy" role="status">
              <strong>{bulkNotice.partial ? "Action partially completed" : "Action completed"}</strong>
              <span>{bulkNotice.message}</span>
            </div>
            <button type="button" className="admin-bulk-notice-close" aria-label="Dismiss bulk action message" onClick={() => setBulkNotice(null)}><CloseIcon size={16} /></button>
          </div>}
          {postsLoading ? <AdminSelectionSkeleton /> : (
            <div className="admin-toolbar-actions admin-bulk-activity admin-selection-toolbar" data-has-selection={selectedMatching.length > 0}>
              <div className="admin-mobile-selection" onKeyDown={event => {
                if (event.key === "Escape" && mobileSelectionOpen) {
                  event.preventDefault();
                  setMobileSelectionOpen(false);
                  mobileSelectionTrigger.current?.focus();
                }
              }}>
                <div className="admin-mobile-selection-control">
                  <Checkbox size="sm" aria-label="Select current page" checked={allPageSelected} disabled={selectionLocked || !visiblePosts.length} onChange={event => { selectPosts(visiblePosts, event.target.checked); setMobileSelectionOpen(false); }} />
                  <button ref={mobileSelectionTrigger} type="button" className="admin-mobile-selection-trigger" aria-expanded={mobileSelectionOpen} aria-controls="admin-mobile-selection-options" aria-label={`${selectedMatching.length} selected, selection options`} disabled={selectionLocked || !filteredPosts.length} onClick={() => setMobileSelectionOpen(value => !value)}>
                    <span aria-live="polite">{selectedMatching.length} selected</span>
                    {mobileSelectionOpen ? <ChevronUpIcon size={16} aria-hidden="true" /> : <ChevronDownIcon size={16} aria-hidden="true" />}
                  </button>
                </div>
                {mobileSelectionOpen && <div id="admin-mobile-selection-options" className="admin-mobile-selection-options" role="group" aria-label="Selection options">
                  <button type="button" disabled={selectionLocked || !visiblePosts.length} onClick={() => { selectPosts(visiblePosts, true); setMobileSelectionOpen(false); mobileSelectionTrigger.current?.focus(); }}>
                    <span>Select current page ({visiblePosts.length})</span>{allPageSelected && <CheckIcon size={16} aria-hidden="true" />}
                  </button>
                  <button type="button" disabled={selectionLocked || !filteredPosts.length} onClick={() => { selectPosts(filteredPosts, true); setMobileSelectionOpen(false); mobileSelectionTrigger.current?.focus(); }}>
                    <span>Select all matching posts ({filteredPosts.length})</span>{filteredPosts.length > 0 && selectedMatching.length === filteredPosts.length && <CheckIcon size={16} aria-hidden="true" />}
                  </button>
                  <button type="button" disabled={selectionLocked || !selectedMatching.length} onClick={() => { setSelectedIds(new Set()); setMobileSelectionOpen(false); mobileSelectionTrigger.current?.focus(); }}>Clear selection</button>
                </div>}
              </div>
              <div className="admin-selection-control admin-desktop-selection">
                <Checkbox size="sm" aria-label="Select current page" checked={allPageSelected} disabled={selectionLocked || !visiblePosts.length} onChange={(event) => selectPosts(visiblePosts, event.target.checked)} />
                <Dropdown placement="bottom-start" closeOnOutsideClick closeOnEscape closeOnSelect>
                  <DropdownTrigger className="admin-selection-trigger" aria-label="Selection options" disabled={selectionLocked || !filteredPosts.length}>{null}</DropdownTrigger>
                  <DropdownContent className="admin-selection-menu">
                    <DropdownItem onClick={() => { if (!selectionLocked) selectPosts(visiblePosts, true); }}>Select current page ({visiblePosts.length})</DropdownItem>
                    <DropdownItem onClick={() => { if (!selectionLocked) selectPosts(filteredPosts, true); }}>Select all matching posts ({filteredPosts.length})</DropdownItem>
                    <DropdownItem onClick={() => { if (!selectionLocked) setSelectedIds(new Set()); }}>Clear selection</DropdownItem>
                  </DropdownContent>
                </Dropdown>
              </div>
              <span className="admin-desktop-selection-count" aria-live="polite">{selectedMatching.length} selected</span>
              {selectedMatching.length > 0 && <button type="button" className="admin-selection-clear admin-desktop-selection-clear" aria-label="Clear selection" title="Clear selection" disabled={selectionLocked} onClick={() => setSelectedIds(new Set())}><CloseIcon size={14} /></button>}
              <div className="admin-selection-actions">
                <button type="button" className="admin-refresh-button" disabled={selectionLocked || !selectedMatching.length} onClick={exportCsv}><DownloadIcon size={16} /> Export CSV</button>
                <button type="button" className="admin-refresh-button" disabled={selectionLocked || exportingJson || !selectedMatching.length} onClick={() => void exportJson(selectedMatching)}><DownloadIcon size={16} /> {exportingJson ? "Exporting…" : "Export JSON"}</button>
                <button type="button" className="admin-refresh-button" disabled={selectionLocked || !selectedMatching.length} onClick={() => setBulkTarget({ ids: selectedMatching.map((post) => post.id), active: true })}>Activate</button>
                <button type="button" className="admin-refresh-button" disabled={selectionLocked || !selectedMatching.length} onClick={() => setBulkTarget({ ids: selectedMatching.map((post) => post.id), active: false })}>Deactivate</button>
                <button type="button" className="admin-refresh-button" disabled={selectionLocked || exportingJson || !publishSelectionCount} onClick={() => openBulkLifecycle("publish")}>Publish selected</button>
                <button type="button" className="admin-refresh-button" disabled={selectionLocked || exportingJson || !selectedMatching.length} onClick={() => openBulkLifecycle("delete")}>Delete selected</button>
              </div>
            </div>
          )}
          {postsLoading ? (
            <AdminPostsSkeleton pageSize={pageSize} />
          ) : filteredPosts.length === 0 ? (
            <div className="admin-empty">No posts found for these filters.</div>
          ) : (
            <div className="admin-table-wrap">
              <PostManagementTable rows={visiblePosts.map(post => {
                const kind = getContentKindForCategory(post.category.slug);
                return {
                  key: post.id, title: post.title_en, slug: post.slug, views: post.views_count,
                  auditTarget: {kind:"post",id:post.id,title:post.title_en,score:post.seo_score,editHref:previewHref(`/admin/edit-post/${kind?.api || "jobs"}/${post.slug}`,previewBack)},
                  author: post.author_label, revisionAuthor: post.revision_author_label, publisher: post.publisher_label, seo: post.seo_score,
                  selection: <Checkbox size="sm" aria-label={`Select ${post.title_en || post.slug}`} checked={selectedIds.has(post.id)} disabled={selectionLocked} onChange={event => selectPosts([post],event.target.checked)}/>,
                  category: <span className={`admin-category-badge ${categoryConfig[normalizeCategorySlug(post.category.slug)]?.type || "tool"}`}>{kind?.label || post.category.name_en}</span>,
                  status: post.status === "published" && post.has_unpublished_changes ? <span className="admin-post-status-stack"><PostVersionBadge status="draft" label="Edited" version={post.working_version ?? "—"}/><PostVersionBadge status="published" label="Published" version={post.content_version ?? "—"}/></span> : <PostVersionBadge status={post.status} label={statusLabel(post.status)} version={post.content_version ?? "—"}/>,
                  activity: <span className={`admin-activity-badge ${post.is_active === false ? "inactive" : "active"}`}>{post.is_active === false ? "Inactive" : "Active"}</span>,
                  published: formatAdminDateTime(post.published_at), updated: formatAdminDateTime(getLastChangedDate(post)),
                  actions: <>
                    <Link href={previewHref(`/admin/preview/${kind?.slug || "jobs"}/${post.slug}`,previewBack)} onClick={()=>rememberDashboardPosition(previewBack)}>Preview</Link>
                    <Link href={previewHref(`/admin/edit-post/${kind?.api || "jobs"}/${post.slug}`,previewBack)} onClick={()=>rememberDashboardPosition(previewBack)}>Edit</Link>
                    {post.status === "published" && <Link href={`/admin/engagement/${post.id}`}>Stats</Link>}
                    {post.status !== "published" && <button disabled={selectionLocked} onClick={() => void changeStatus(post,"published")}>Publish</button>}
                    <button type="button" disabled={exportingJson || selectionLocked} onClick={() => void exportJson([post])}>JSON</button>
                    <button className="danger" disabled={selectionLocked} onClick={() => void deletePost(post)}>Delete</button>
                  </>,
                };
              })}/>
            </div>
          )}
          <div className="admin-table-footer" aria-busy={postsLoading}>
            {postsLoading ? <span className="admin-post-skeleton"><span className="admin-post-placeholder admin-auth-description" /></span> : <span>
              Showing {sortedPosts.length ? (page - 1) * pageSize + 1 : 0}–
              {Math.min(page * pageSize, sortedPosts.length)} of{" "}
              {formatCompactNumber(sortedPosts.length)} filtered posts ·{" "}
              {formatCompactNumber(posts.filter((post) => post.is_active !== false).length)} active ·{" "}
              {formatCompactNumber(posts.filter((post) => post.is_active === false).length)} inactive
              · <DashboardNumber value={posts.length} /> total
            </span>}
            <div className="admin-pagination">
              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
                aria-label="Rows per page"
              >
                <option value={10}>10 rows</option>
                <option value={15}>15 rows</option>
                <option value={25}>25 rows</option>
                <option value={50}>50 rows</option>
              </select>
              <button
                disabled={postsLoading || page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous
              </button>
              <span>
                Page {page} of {pageCount}
              </span>
              <button
                disabled={postsLoading || page >= pageCount}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </section>
        </>)}
      </div>
      {analyticsType && (
        <div
          className="admin-analytics-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) { setAnalyticsType(null); setSelectedLikeComment(null); setSelectedReport(null); }
          }}
        >
          <section
            className={`admin-analytics-modal${selectedVisitor ? " admin-analytics-modal-visitor" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-analytics-title"
          >
            <header className={`admin-analytics-header${analyticsType === "views" && !selectedAnalyticsPath && !selectedVisitor && !selectedPost ? " admin-website-analytics-header" : ""}`}>
              {(selectedVisitor || selectedAnalyticsPath || selectedPost || selectedLikeComment || selectedReport || selectedSharePost) && (
                <IconButton
                  size="lg"
                  variant="ghost"
                  className="admin-analytics-back-icon"
                  onClick={() => {
                    if (selectedReport) { setSelectedReport(null); return; }
                    if (selectedSharePost) { setSelectedSharePost(null); setShareAnalyticsPage(1); return; }
                    if (selectedLikeComment) { setSelectedLikeComment(null); return; }
                    if (visitorReturnState) {
                      setSelectedAnalyticsPath(null);
                      setAnalyticsEvents([]);
                      setAnalyticsEventsPage(1);
                      setSelectedVisitor(visitorReturnState);
                      setVisitorReturnState(null);
                      return;
                    }
                    if (selectedVisitor) {
                      setSelectedVisitor(null);
                      setVisitorPages([]);
                      setVisitorPagesPage(1);
                      return;
                    }
                    if (selectedPost) {
                      setSelectedPost(null);
                      setPostAnalyticsEvents([]);
                      setAnalyticsEventsPage(1);
                      return;
                    }
                    setSelectedAnalyticsPath(null);
                    setAnalyticsEvents([]);
                  }}
                  aria-label="Back to list"
                  title="Back to list"
                >
                  <ArrowLeftIcon />
                </IconButton>
              )}
              <div>
                <h2 id="admin-analytics-title">
                  {selectedLikeComment
                    ? `${selectedLikeComment.liked_target === "reply" ? "Reply" : "Comment"} details`
                    : selectedReport
                    ? "Report details"
                    : selectedVisitor
                    ? `Visitor details (${formatCompactNumber(visitorPages.length)})`
                    : selectedPost
                      ? selectedPost.title + " (" + formatCompactNumber(selectedPost.views) + (selectedPost.views === 1 ? " view)" : " views)")
                      : selectedAnalyticsPath
                        ? `Page view details (${formatCompactNumber(analyticsEvents.length)})`
                        : analyticsType === "likes"
                          ? `Likes (${formatCompactNumber(likeAnalyticsEvents.length)})`
                          : analyticsType === "dislikes"
                            ? `Dislikes (${formatCompactNumber(likeAnalyticsEvents.length)})`
                            : analyticsType === "comments"
                              ? `Comments (${formatCompactNumber(commentReplyEvents.length)})`
                              : analyticsType === "replies"
                                ? `Replies (${formatCompactNumber(commentReplyEvents.length)})`
                          : analyticsType === "reports"
                             ? `Reports (${formatCompactNumber(reportAnalyticsEvents.length)})`
                           : analyticsType === "saved"
                             ? `Saved posts (${formatCompactNumber(savedPostTotals.saves)})`
                           : analyticsType === "subscribers"
                             ? `Subscribers (${formatCompactNumber(subscriberTotals.total)})`
                           : analyticsType === "questions"
                             ? <>Questions (<DashboardNumber value={questionAnalyticsRows.length} />)</>
                           : analyticsType === "tags"
                             ? <>Tags (<DashboardNumber value={tagTotals.total} />)</>
                           : selectedSharePost
                            ? `${selectedSharePost.title} (${formatCompactNumber(selectedSharePostStats.total)} shares)`
                          : analyticsType === "shares"
                             ? shareAnalyticsView === "posts"
                               ? `Posts shared (${formatCompactNumber(sharePostRows.length)})`
                               : `Shares (${formatCompactNumber(shareAnalytics.total)})`
                           : analyticsType === "posts"
                            ? `Post Views (${formatCompactNumber(postAnalyticsPages.reduce((total, post) => total + post.views, 0))})`
                            : analyticsType === "drafts"
                            ? `Drafts (${formatCompactNumber(counts.drafts)})`
                            : analyticsType === "edited"
                              ? `Edited Posts (${formatCompactNumber(counts.edited)})`
                            : analyticsType === "review"
                              ? `Pending review (${formatCompactNumber(counts.review)})`
                              : analyticsType === "views"
                        ? websiteAnalyticsView === "external"
                          ? `External Link Clicks (${formatCompactNumber(outboundClicksCount)})`
                          : `Website Views (${formatCompactNumber(websiteViewsCount)})`
                        : analyticsType === "users"
                          ? `Portal Users (${formatCompactNumber(usersCount)})`
                          : postVisitorsMode
                              ? "Post Visitors (" + formatCompactNumber(analyticsVisitors.length) + ")"
                              : `Website Visitors (${formatCompactNumber(websiteVisitorsCount)})`}
                </h2>
                <p>
                  {selectedLikeComment
                    ? `Comment on ${selectedLikeComment.post_title}`
                    : selectedSharePost
                    ? "Individual share actions recorded for this post."
                    : selectedReport
                    ? `Report submitted for ${selectedReport.post_title}.`
                    : selectedVisitor
                    ? postVisitorsMode ? "Post visits recorded for this visitor identity." : "Pages visited by this visitor identity."
                    : postVisitorsMode
                      ? "Unique visitors who have viewed posts on SHIVANYAMS."
                    : selectedPost
                      ? "Individual visits recorded for this post."
                      : selectedAnalyticsPath
                        ? "Individual visits recorded for this page."
                        : analyticsType === "likes"
                          ? reactionPostsOnly ? "Posts with likes and their total views." : "Individual likes across posts, comments, and replies."
                          : analyticsType === "dislikes"
                            ? reactionPostsOnly ? "Posts with dislikes and their total views." : "Individual dislikes across posts, comments, and replies."
                            : analyticsType === "comments"
                              ? reactionPostsOnly ? "Posts with their comment and reply counts, plus total views." : "Individual comments across all posts."
                              : analyticsType === "replies"
                                ? reactionPostsOnly ? "Posts with their comment and reply counts, plus total views." : "Individual replies across all posts."
                          : analyticsType === "reports"
                            ? reactionPostsOnly ? "Posts with their report counts, plus total views." : "Individual reports across posts and comments."
                          : analyticsType === "saved"
                            ? "Saved post totals, total saves, and unique users who saved posts."
                          : analyticsType === "subscribers"
                            ? "Users who subscribed to SHIVANYAMS updates, with their email and subscription date."
                          : analyticsType === "questions"
                            ? "Questions submitted by visitors, including the post, author, language, answer status and date."
                          : analyticsType === "tags"
                            ? "Overview of all tags and how many are assigned to posts."
                          : analyticsType === "shares"
                            ? shareAnalyticsView === "posts"
                              ? "One row per post, with closed share menus, useful share actions, and total shares."
                              : "Share activity across all posts, including the sharing method and visitor details."
                          : analyticsType === "posts"
                            ? "Select a post to inspect its individual views."
                            : analyticsType === "drafts"
                             ? "Draft posts saved but not yet submitted for review."
                             : analyticsType === "edited"
                               ? "Published posts with saved changes that have not yet been published."
                             : analyticsType === "review"
                              ? "Posts waiting for an administrator to review."
                              : analyticsType === "views"
                            ? websiteAnalyticsView === "external"
                              ? "View recorded clicks on external website links."
                              : "Select a page to inspect its individual page views."
                            : postVisitorsMode
                              ? "Unique accounts and anonymous browsers across posts. Shared IP addresses do not merge different accounts."
                              : "Unique accounts and anonymous browsers. Unambiguous browser history is grouped with its account; IP is informational."}
                </p>
              </div>
              {analyticsType === "views" && !selectedAnalyticsPath && !selectedVisitor && !selectedPost && (
                <div className="admin-reaction-view-toggle admin-website-analytics-switch" role="group" aria-label="Website analytics view">
                  <button
                    type="button"
                    className={`admin-reaction-view-button${websiteAnalyticsView === "views" ? " is-active" : ""}`}
                    aria-pressed={websiteAnalyticsView === "views"}
                    onClick={() => { setWebsiteAnalyticsView("views"); setOutboundTarget(null); setAnalyticsPagesPage(1); }}
                  >
                    Website Views
                  </button>
                  <button
                    type="button"
                    className={`admin-reaction-view-button${websiteAnalyticsView === "external" ? " is-active" : ""}`}
                    aria-pressed={websiteAnalyticsView === "external"}
                    onClick={() => { setWebsiteAnalyticsView("external"); setOutboundTarget(null); setOutboundPage(1); }}
                  >
                    External Link Clicks
                  </button>
                </div>
              )}
              {analyticsType === "tags" && !selectedPost && !selectedVisitor ? (
                <div className="admin-reaction-view-toggle">
                  <Link href="/admin/tags" className="admin-reaction-view-button">
                    Manage Tags
                  </Link>
                </div>
              ) : null}
              {analyticsType === "shares" && !selectedSharePost && !selectedVisitor ? (
                <div className="admin-reaction-view-toggle">
                  <button
                    type="button"
                    className={"admin-reaction-view-button" + (showAllShareAnalytics ? " is-active" : "")}
                    aria-pressed={showAllShareAnalytics}
                    onClick={() => {
                      setShareAnalyticsView("events");
                      setShareAnalyticsPage(1);
                      setShowAllShareAnalytics(true);
                    }}
                  >
                    <AnalyticsIcon />
                    <span>Analytics</span>
                  </button>
                </div>
              ) : null}
              {(analyticsType === "likes" || analyticsType === "dislikes" || analyticsType === "comments" || analyticsType === "replies" || analyticsType === "reports") && !selectedVisitor && !selectedAnalyticsPath && !selectedPost && !selectedLikeComment && !selectedReport ? (
                <div className="admin-reaction-view-toggle">
                  <button
                    type="button"
                    className={`admin-reaction-view-button${reactionPostsOnly ? " is-active" : ""}`}
                    aria-pressed={reactionPostsOnly}
                    onClick={() => void showReactionPostsOnly(!reactionPostsOnly)}
                  >
                    {reactionPostsOnly ? "Show all" : "Posts only"}
                  </button>
                </div>
              ) : null}
              <IconButton
                size="lg"
                variant="ghost"
                iconRotateOnHover
                className="admin-analytics-close portal-modal-close"
                onClick={() => {
                  setAnalyticsType(null);
                  setAnalyticsLoading(false);
                  setReactionPostsOnly(false);
                  setSelectedPost(null);
                  setPostAnalyticsEvents([]);
                  setSelectedVisitor(null);
                  setVisitorPages([]);
                  setSelectedAnalyticsPath(null);
                  setAnalyticsEvents([]);
                  setSelectedLikeComment(null);
                  setSelectedReport(null);
                  setSelectedSharePost(null);
                }}
                aria-label="Close"
                title="Close analytics"
              >
                <CloseIcon />
              </IconButton>
            </header>
            <div className="admin-analytics-scroll-area">
            {analyticsLoading ? (
              <div className="admin-empty">Loading analytics...</div>
            ) : selectedSharePost ? (
              <div className="admin-share-post-detail">
                <div className="admin-shares-summary admin-share-post-metrics">
                  <article><span>Total shares</span><strong>{formatCompactNumber(selectedSharePostStats.total)}</strong><small>All recorded actions</small></article>
                  <article><span>Unique visitors</span><strong>{formatCompactNumber(selectedSharePostStats.uniqueVisitors)}</strong><small>Distinct browsers and users</small></article>
                  <article><span>Useful actions</span><strong>{formatCompactNumber(selectedSharePostStats.useful)}</strong><small>Share actions excluding closed menus</small></article>
                  <article><span>Closed menus</span><strong>{formatCompactNumber(selectedSharePostStats.closed)}</strong><small>Share menu dismissed</small></article>
                </div>
                <section className="admin-share-post-chart-section">
                  <h3>Sharing methods</h3>
                  <AdminBarChart
                    data={selectedSharePostStats.channels}
                    direction="horizontal"
                    size="lg"
                    showGrid
                    showLabels
                    showValues
                    animate
                  />
                </section>
                <section className="admin-share-post-events-section">
                  <h3>Share activity</h3>
                  {selectedSharePostEvents.length === 0 ? <div className="admin-empty">No share activity recorded for this post.</div> : (
                    <div className="admin-analytics-table-wrap admin-share-post-table-wrap">
                      <table className="admin-analytics-table admin-likes-analytics-table admin-shares-table">
                        <thead><tr><th>Visitor</th><th>Sharing method</th><th>Date</th></tr></thead>
                        <tbody>{selectedSharePostEvents.slice((selectedSharePostPage - 1) * analyticsPageSize, selectedSharePostPage * analyticsPageSize).map((event, index) => (
                          <tr key={`${event.post_id}-${event.created_at}-${index}`}>
                            <td>{event.user_name ? formatPersonName(event.user_name) : event.user_auth_id ? "Registered user" : event.visitor_id ? `Anonymous (${event.visitor_id.slice(0, 8)})` : "Anonymous visitor"}</td>
                            <td>{SHARE_CHANNEL_LABELS[event.channel] || statusLabel(event.channel || "other")}</td>
                            <td>{formatAdminDateTime(event.created_at)}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                  )}
                  <AnalyticsPagination total={selectedSharePostEvents.length} page={selectedSharePostPage} pageSize={analyticsPageSize} onPageChange={setSelectedSharePostPage} onPageSizeChange={(size) => { setAnalyticsPageSize(size); setSelectedSharePostPage(1); }} alwaysShow className="admin-share-post-pagination" />
                </section>
              </div>
            ) : selectedReport ? (
              <div className="admin-analytics-detail admin-like-comment-detail">
                <section className="admin-like-comment-section">
                  <h3>{selectedReport.target_type === "post" ? "Reported post" : selectedReport.target_type === "reply" ? "Reported reply" : "Reported comment"}</h3>
                  <p>{selectedReport.content}</p>
                  <div className="admin-like-comment-meta"><span>{selectedReport.post_title}</span><span>{formatAdminDateTime(selectedReport.created_at)}</span><span>Status: {statusLabel(selectedReport.status)}</span></div>
                </section>
                <section className="admin-like-comment-section">
                  <h3>Report details</h3>
                  <p><strong>Reason:</strong> {statusLabel(selectedReport.reason)}</p>
                  <p>{selectedReport.details || "No additional details provided."}</p>
                  <div className="admin-like-comment-meta"><span>Reported by: {selectedReport.reporter_name || selectedReport.reporter_email || "Registered user"}</span></div>
                </section>
              </div>
            ) : selectedLikeComment ? (
              <div className="admin-analytics-detail admin-like-comment-detail">
                {selectedLikeComment.parent_comment ? <section className="admin-like-comment-section"><h3>Parent comment</h3><p>{selectedLikeComment.parent_comment.content}</p><div className="admin-like-comment-meta"><span>{selectedLikeComment.parent_comment.author_name || "User"}</span><span>{formatAdminDateTime(selectedLikeComment.parent_comment.created_at)}</span></div></section> : null}
                <section className="admin-like-comment-section">
                  <h3>{selectedLikeComment.parent ? "Reply" : "Comment"}</h3>
                  <p>{selectedLikeComment.content}</p>
                  <div className="admin-like-comment-meta"><span>{selectedLikeComment.author_name || "User"}</span><span>{formatAdminDateTime(selectedLikeComment.created_at)}</span><span>Status: {statusLabel(selectedLikeComment.status || "unknown")}</span>{selectedLikeComment.edited ? <span>Edited</span> : null}{selectedLikeComment.is_admin_reply ? <span>Admin reply</span> : null}</div>
                  <div className="admin-like-comment-stats"><span>{formatCompactNumber(selectedLikeComment.likes_count || 0)} likes</span><span>{formatCompactNumber(selectedLikeComment.dislikes_count || 0)} dislikes</span><span>{formatCompactNumber(selectedLikeComment.report_count || 0)} reports</span></div>
                </section>
                {!selectedLikeComment.parent && selectedLikeComment.replies?.length ? <section className="admin-like-comment-section"><h3>Replies ({selectedLikeComment.replies.length})</h3><div className="admin-like-comment-replies">{selectedLikeComment.replies.map((reply) => <article key={reply.id}><p>{reply.content}</p><div className="admin-like-comment-meta"><span>{reply.author_name || "User"}</span><span>{formatAdminDateTime(reply.created_at)}</span>{reply.is_admin_reply ? <span>Admin reply</span> : null}</div></article>)}</div></section> : null}
              </div>
             ) : analyticsType === "tags" && !selectedPost && !selectedVisitor ? (
                analyticsLoading ? (
                  <div className="admin-empty">Loading tag statistics...</div>
                ) : (
                  <div className="admin-tags-summary">
                    <article><span>Total tags</span><strong><DashboardNumber value={tagTotals.total} /></strong><small>All created tags</small></article>
                    <article><span>Used tags</span><strong><DashboardNumber value={tagTotals.used} /></strong><small>Used in at least one post</small></article>
                    <article><span>Unused tags</span><strong><DashboardNumber value={tagTotals.unused} /></strong><small>Not assigned to any post</small></article>
                  </div>
                )
             ) : analyticsType === "shares" && !selectedPost && !selectedVisitor ? (
                analyticsLoading ? (
                  <div className="admin-empty">Loading share analytics...</div>
                ) : (
                  <>
                    <div className="admin-shares-summary">
                      <button type="button" className={`admin-shares-summary-card${shareAnalyticsView === "events" ? " is-active" : ""}`} onClick={() => { setShareAnalyticsView("events"); setShareAnalyticsPage(1); setShowAllShareAnalytics(false); }} aria-pressed={shareAnalyticsView === "events"}>
                        <span>Total shares</span><strong>{formatCompactNumber(shareAnalytics.total)}</strong><small>All recorded share actions</small>
                      </button>
                      <article><span>Unique visitors</span><strong>{formatCompactNumber(shareAnalytics.unique_visitors)}</strong><small>Users and anonymous visitors</small></article>
                      <button type="button" className={`admin-shares-summary-card${shareAnalyticsView === "posts" ? " is-active" : ""}`} onClick={() => { setShareAnalyticsView("posts"); setShareAnalyticsPage(1); setShowAllShareAnalytics(false); }} aria-pressed={shareAnalyticsView === "posts"}>
                        <span>Posts shared</span><strong>{formatCompactNumber(shareAnalytics.posts_shared)}</strong><small>Posts with at least one share</small>
                      </button>
                    </div>
                    {showAllShareAnalytics ? (
                      <section className="admin-share-post-chart-section">
                        <div className="admin-share-chart-heading">
                          <h3>Sharing methods across all posts</h3>
                          <IconButton
                            size="md"
                            variant="ghost"
                            iconRotateOnHover
                            className="admin-share-chart-close portal-modal-close"
                            onClick={() => setShowAllShareAnalytics(false)}
                            aria-label="Close sharing methods analytics"
                            title="Close"
                          >
                            <CloseIcon />
                          </IconButton>
                        </div>
                        <AdminBarChart
                          data={Object.entries(shareAnalytics.channels).map(([channel, value]) => ({
                            id: channel,
                            label: SHARE_CHANNEL_LABELS[channel] || statusLabel(channel || "other"),
                            value: Number(value) || 0,
                          }))}
                          direction="horizontal"
                          size="lg"
                          showGrid
                          showLabels
                          showValues
                          animate
                        />
                      </section>
                    ) : null}
                    {shareAnalyticsView === "posts" ? (
                      sharePostRows.length === 0 ? <div className="admin-empty">No shared posts recorded yet.</div> : <>
                        <div className="admin-analytics-table-wrap">
                          <table className="admin-analytics-table admin-likes-analytics-table admin-shares-table admin-shares-posts-table">
                            <thead><tr><th>Post</th><th>Closed</th><th>Useful</th><th>Total shares</th></tr></thead>
                            <tbody>{sharePostRows.slice((shareAnalyticsPage - 1) * analyticsPageSize, shareAnalyticsPage * analyticsPageSize).map((item) => (
                              <tr key={item.post_id}>
                                <td><button type="button" className="admin-analytics-link admin-likes-post-link" title={item.title} onClick={() => { setSelectedSharePost({ post_id: item.post_id, title: item.title, slug: item.slug }); setSelectedSharePostPage(1); }}>{item.title}</button></td>
                                <td>{formatCompactNumber(item.closed)}</td>
                                <td>{formatCompactNumber(item.useful)}</td>
                                <td><strong>{formatCompactNumber(item.total)}</strong></td>
                              </tr>
                            ))}</tbody>
                          </table>
                        </div>
                        <AnalyticsPagination total={sharePostRows.length} page={shareAnalyticsPage} pageSize={analyticsPageSize} onPageChange={setShareAnalyticsPage} onPageSizeChange={(size) => { setAnalyticsPageSize(size); setShareAnalyticsPage(1); }} />
                      </>
                    ) : (
                      <>
                    {shareAnalytics.events.length === 0 ? <div className="admin-empty">No shares recorded yet.</div> : <>
                    <div className="admin-analytics-table-wrap">
                      <table className="admin-analytics-table admin-likes-analytics-table admin-shares-table">
                        <thead><tr><th>Post</th><th>Visitor</th><th>Sharing method</th><th>Date</th></tr></thead>
                        <tbody>{shareAnalytics.events.slice((shareAnalyticsPage - 1) * analyticsPageSize, shareAnalyticsPage * analyticsPageSize).map((item, index) => {
                          const channelLabels: Record<string, string> = { copy: "Copy Link", native: "Native Share", dismissed: "Share Menu Closed", whatsapp: "WhatsApp", facebook: "Facebook", telegram: "Telegram", x: "X/Twitter", twitter: "X/Twitter", threads: "Threads", instagram: "Instagram", linkedin: "LinkedIn", email: "Email" };
                          return <tr key={`${item.post_id}-${item.created_at}-${index}`}>
                            <td><button type="button" className="admin-analytics-link admin-likes-post-link" title={item.post__title_en} onClick={() => { setSelectedSharePost({ post_id: item.post_id, title: item.post__title_en || "Untitled post", slug: item.post__slug || "" }); setShareAnalyticsPage(1); }}>{item.post__title_en || "Untitled post"}</button></td>
                            <td className="admin-shares-visitor-cell">
                              {item.visitor_id ? (
                                <button
                                  type="button"
                                  className="admin-analytics-link admin-likes-user-link"
                                  title={item.user_name ? formatPersonName(item.user_name) : item.visitor_id}
                                  onClick={() => void openPostEventVisitor(item.visitor_id)}
                                >
                                  {item.user_name ? formatPersonName(item.user_name) : item.user_auth_id ? "Registered user" : `Anonymous (${item.visitor_id.slice(0, 8)})`}
                                </button>
                              ) : item.user_name ? formatPersonName(item.user_name) : item.user_auth_id ? "Registered user" : "Anonymous visitor"}
                            </td>
                            <td>{channelLabels[item.channel] || statusLabel(item.channel || "other")}</td>
                            <td>{formatAdminDateTime(item.created_at)}</td>
                          </tr>;
                        })}</tbody>
                      </table>
                    </div>
                    <AnalyticsPagination total={shareAnalytics.events.length} page={shareAnalyticsPage} pageSize={analyticsPageSize} onPageChange={setShareAnalyticsPage} onPageSizeChange={(size) => { setAnalyticsPageSize(size); setShareAnalyticsPage(1); }} />
                    </>}
                      </>
                    )}
                  </>
                )
             ) : analyticsType === "saved" && !selectedPost && !selectedVisitor ? (
                savedPostRows.length === 0 ? <div className="admin-empty">No saved posts recorded yet.</div> : (
                  <>
                    <div className="admin-saved-posts-summary">
                      <article><span>Total posts</span><strong>{formatCompactNumber(savedPostTotals.posts)}</strong></article>
                      <article><span>Total saved</span><strong>{formatCompactNumber(savedPostTotals.saves)}</strong></article>
                      <article><span>Total users</span><strong>{formatCompactNumber(savedPostTotals.users)}</strong></article>
                    </div>
                    <div className="admin-analytics-table-wrap">
                      <table className="admin-analytics-table admin-likes-analytics-table admin-saved-posts-table">
                        <thead><tr><th>Post</th><th>Total saves</th><th>Total users</th></tr></thead>
                        <tbody>{savedPostRows.slice((savedPostsPage - 1) * analyticsPageSize, savedPostsPage * analyticsPageSize).map((item) => (
                          <tr key={item.post_id}>
                            <td><button type="button" className="admin-analytics-link admin-likes-post-link" title={item.post_title} onClick={() => void openPostEvents({ id: item.post_id, title: item.post_title, slug: item.post_slug, views: 0, unique_visitors: 0, last_viewed: null })}>{item.post_title}</button></td>
                            <td>{formatCompactNumber(item.saves)}</td><td>{formatCompactNumber(item.users)}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                    <AnalyticsPagination total={savedPostRows.length} page={savedPostsPage} pageSize={analyticsPageSize} onPageChange={setSavedPostsPage} onPageSizeChange={(size) => { setAnalyticsPageSize(size); setSavedPostsPage(1); }} />
                  </>
                )
             ) : analyticsType === "questions" && !selectedPost && !selectedVisitor ? (
                analyticsLoading ? (
                  <div className="admin-empty">Loading questions...</div>
                ) : questionAnalyticsRows.length === 0 ? (
                  <div className="admin-empty">No questions submitted yet.</div>
                ) : (
                  <>
                    <div className="admin-subscribers-summary admin-questions-analytics-summary">
                      <button type="button" className={questionAnalyticsView === "all" ? "is-active" : ""} aria-pressed={questionAnalyticsView === "all"} onClick={() => { setQuestionAnalyticsView("all"); setQuestionAuthorFilter(null); setQuestionsAnalyticsPage(1); }}><span>Total questions</span><strong><DashboardNumber value={questionAnalyticsRows.length} /></strong></button>
                      <button type="button" className={questionAnalyticsView === "unanswered" ? "is-active" : ""} aria-pressed={questionAnalyticsView === "unanswered"} onClick={() => { setQuestionAnalyticsView("unanswered"); setQuestionAuthorFilter(null); setQuestionsAnalyticsPage(1); }}><span>Awaiting answer</span><strong><DashboardNumber value={questionAnalyticsRows.filter((item) => item.status !== "deleted" && !item.answered).length} /></strong></button>
                      <button type="button" className={questionAnalyticsView === "answered" ? "is-active" : ""} aria-pressed={questionAnalyticsView === "answered"} onClick={() => { setQuestionAnalyticsView("answered"); setQuestionAuthorFilter(null); setQuestionsAnalyticsPage(1); }}><span>Answered</span><strong><DashboardNumber value={questionAnalyticsRows.filter((item) => item.status !== "deleted" && item.answered).length} /></strong></button>
                      <button type="button" className={questionAnalyticsView === "deleted" ? "is-active" : ""} aria-pressed={questionAnalyticsView === "deleted"} onClick={() => { setQuestionAnalyticsView("deleted"); setQuestionAuthorFilter(null); setQuestionsAnalyticsPage(1); }}><span>Deleted</span><strong><DashboardNumber value={questionAnalyticsRows.filter((item) => item.status === "deleted").length} /></strong></button>
                    </div>
                    {questionAuthorFilter ? <div className="admin-reaction-view-toggle"><span>Asked by: {questionAuthorFilter}</span><button type="button" className="admin-reaction-view-button" onClick={() => { setQuestionAuthorFilter(null); setQuestionsAnalyticsPage(1); }}>Clear filter</button></div> : null}
                    {(() => {
                      const filteredQuestions = questionAnalyticsRows.filter((item) => (questionAnalyticsView === "all" ? true : questionAnalyticsView === "deleted" ? item.status === "deleted" : item.status !== "deleted" && (questionAnalyticsView === "answered" ? item.answered : !item.answered)) && (!questionAuthorFilter || (item.author_name || "Guest") === questionAuthorFilter));
                      return filteredQuestions.length === 0 ? <div className="admin-empty">No questions found for this selection.</div> : <>
                    <div className="admin-analytics-table-wrap">
                      <table className="admin-analytics-table admin-likes-analytics-table admin-questions-analytics-table">
                        <thead><tr><th>Question</th><th>Post</th><th>Asked by</th><th>Language</th><th>Status</th><th>Date</th></tr></thead>
                        <tbody>{filteredQuestions.slice((questionsAnalyticsPage - 1) * analyticsPageSize, questionsAnalyticsPage * analyticsPageSize).map((item) => (
                          <tr key={item.id}>
                            <td className="admin-question-truncate" title={item.question}><span>{item.question}</span></td>
                            <td className="admin-question-truncate" title={item.post_title || `Post #${item.post}`}><button type="button" className="admin-analytics-link admin-likes-post-link" onClick={() => void openPostEvents({ id: item.post, title: item.post_title || `Post #${item.post}`, slug: item.post_slug || "", views: 0, unique_visitors: 0, last_viewed: null })}>{item.post_title || `Post #${item.post}`}</button></td>
                            <td><button type="button" className="admin-analytics-link admin-likes-user-link" onClick={() => void openQuestionAuthorVisitor(item.user_auth_id)} disabled={!item.user_auth_id} title={item.user_auth_id ? "View visitor details" : "Guest questions are not linked to a browser visitor"}>{item.author_name || "Guest"}</button></td>
                            <td>{({ en: "English", mr: "Marathi", hi: "Hindi" } as Record<string, string>)[item.language] || item.language.toUpperCase()}</td>
                            <td><span className={`admin-status ${item.status === "deleted" ? "status-deleted" : item.answered ? "status-approved" : "status-pending"}`}>{item.status === "deleted" ? "Deleted" : item.answered ? "Answered" : "Awaiting answer"}</span></td>
                            <td>{formatAdminDateTime(item.created_at)}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                    <AnalyticsPagination total={filteredQuestions.length} page={questionsAnalyticsPage} pageSize={analyticsPageSize} onPageChange={setQuestionsAnalyticsPage} onPageSizeChange={(size) => { setAnalyticsPageSize(size); setQuestionsAnalyticsPage(1); }} />
                  </>;
                    })()}
                  </>
                )
             ) : analyticsType === "subscribers" && !selectedPost && !selectedVisitor ? (
                analyticsLoading ? (
                  <div className="admin-empty admin-subscribers-loading">Refreshing subscriber analytics...</div>
                ) : (
                  <>
                    <div className="admin-subscribers-summary">
                      <button type="button" className={subscriberView === "active" ? "is-active" : ""} aria-pressed={subscriberView === "active"} onClick={() => loadSubscriberView("active")}><span>Active subscribers</span><strong>{formatCompactNumber(subscriberTotals.total)}</strong></button>
                      <button type="button" className={subscriberView === "registered" ? "is-active" : ""} aria-pressed={subscriberView === "registered"} onClick={() => loadSubscriberView("registered")}><span>Registered users</span><strong>{formatCompactNumber(subscriberTotals.registered)}</strong></button>
                      <button type="button" className={subscriberView === "subscriptions" ? "is-active" : ""} aria-pressed={subscriberView === "subscriptions"} onClick={() => loadSubscriberView("subscriptions")}><span>Total subscriptions</span><strong>{formatCompactNumber(subscriberTotals.subscriptions)}</strong></button>
                      <button type="button" className={subscriberView === "resubscriptions" ? "is-active" : ""} aria-pressed={subscriberView === "resubscriptions"} onClick={() => loadSubscriberView("resubscriptions")}><span>Resubscriptions</span><strong>{formatCompactNumber(subscriberTotals.resubscriptions)}</strong></button>
                      <button type="button" className={subscriberView === "unsubscriptions" ? "is-active" : ""} aria-pressed={subscriberView === "unsubscriptions"} onClick={() => loadSubscriberView("unsubscriptions")}><span>Unsubscriptions</span><strong>{formatCompactNumber(subscriberTotals.unsubscriptions)}</strong></button>
                    </div>
                    {subscriberRows.length === 0 ? (
                      <div className="admin-empty">No {subscriberView === "active" ? "active subscribers" : subscriberView === "registered" ? "registered subscribers" : subscriberView} found.</div>
                    ) : (() => {
                      const filteredSubscribers = subscriberRows;
                      const isHistory = subscriberView === "subscriptions" || subscriberView === "resubscriptions" || subscriberView === "unsubscriptions";
                      return filteredSubscribers.length === 0 ? <div className="admin-empty">No subscribers match your search.</div> : (
                        <>
                          <div className="admin-analytics-table-wrap">
                            <table className={`admin-analytics-table admin-likes-analytics-table admin-subscribers-table${isHistory ? " is-history" : ""}`}>
                              <thead><tr><th>Full name</th><th>Email</th>{isHistory ? <><th>Activity</th><th>Date</th></> : <th>Subscribed at</th>}</tr></thead>
                              <tbody>{filteredSubscribers.slice((subscribersPage - 1) * analyticsPageSize, subscribersPage * analyticsPageSize).map((item) => {
                                const dateTime = formatAdminDateTime(item.subscribed_at);
                                return <tr key={item.id}>
                                  <td>
                                    {item.full_name ? (
                                      <button type="button" className="admin-analytics-link admin-likes-user-link" title={formatPersonName(item.full_name)}
                                        onClick={() => item.visitor_id ? void openPostEventVisitor(item.visitor_id) : window.location.href = `mailto:${encodeURIComponent(item.email)}`}>
                                        {formatPersonName(item.full_name)}
                                      </button>
                                    ) : "—"}
                                  </td>
                                  <td>{item.email}</td>
                                  {isHistory ? <><td>{item.event_type === "unsubscribed" ? "Unsubscribed" : "Subscribed"}</td><td>{dateTime}</td></> : <td>{dateTime}</td>}
                                </tr>;
                              })}</tbody>
                            </table>
                          </div>
                          <AnalyticsPagination total={filteredSubscribers.length} page={subscribersPage} pageSize={analyticsPageSize} onPageChange={setSubscribersPage} onPageSizeChange={(size) => { setAnalyticsPageSize(size); setSubscribersPage(1); }} />
                        </>
                      );
                    })()}
                  </>
                )
             ) : analyticsType === "reports" && !selectedPost && !selectedVisitor ? (
                reactionPostsOnly ? (
                  reportPostRows.length === 0 ? <div className="admin-empty">No reports recorded yet.</div> : (
                    <>
                      <div className="admin-analytics-table-wrap">
                        <table className="admin-analytics-table admin-reaction-posts-table admin-report-posts-summary-table">
                          <thead><tr><th>Post</th><th>Views</th><th>Post reports</th><th>Comment reports</th><th>Reply reports</th><th>Total reports</th></tr></thead>
                          <tbody>{visibleReportPostRows.map((post) => (
                            <tr key={post.id}>
                              <td><button type="button" className="admin-analytics-link" title={post.title} onClick={() => void openPostEvents({ id: post.id, title: post.title, slug: post.slug, views: post.views, unique_visitors: 0, last_viewed: null })}>{post.title}</button></td>
                              <td>{formatCompactNumber(post.views)}</td>
                              <td><DashboardNumber value={post.postReports} /></td>
                              <td><DashboardNumber value={post.commentReports} /></td>
                              <td><DashboardNumber value={post.replyReports} /></td>
                              <td><DashboardNumber value={post.postReports + post.commentReports + post.replyReports} /></td>
                            </tr>
                          ))}</tbody>
                        </table>
                      </div>
                      <AnalyticsPagination total={reportPostRows.length} page={reportsAnalyticsPage} pageSize={analyticsPageSize} onPageChange={setReportsAnalyticsPage} onPageSizeChange={(size) => { setAnalyticsPageSize(size); setReportsAnalyticsPage(1); }} />
                    </>
                  )
                ) : reportAnalyticsEvents.length === 0 ? <div className="admin-empty">No reports recorded yet.</div> : (
                  <>
                    <div className="admin-analytics-table-wrap">
                      <table className="admin-analytics-table admin-reports-analytics-table">
                        <thead><tr><th>Type</th><th>Post</th><th>Reported content</th><th>Reason</th><th>Reported by</th><th>Reported at</th></tr></thead>
                        <tbody>{visibleReportEvents.map((item) => (
                          <tr key={item.id}>
                            <td><span className="admin-analytics-type-label">{item.target_type === "post" ? "Post" : item.target_type === "reply" ? "Reply" : "Comment"}</span></td>
                            <td><button type="button" className="admin-analytics-link admin-likes-post-link" title={item.post_title} onClick={() => void openPostEvents({ id: item.post_id, title: item.post_title, slug: item.post_slug, views: 0, unique_visitors: 0, last_viewed: null })}>{item.post_title}</button></td>
                            <td><button type="button" className="admin-likes-content-link is-comment" onClick={() => setSelectedReport(item)}><span className="admin-analytics-like-content">{item.content}</span></button></td>
                            <td>{statusLabel(item.reason)}</td>
                            <td className="admin-reports-reporter-cell">
                              {item.visitor_id ? (
                                <button
                                  type="button"
                                  className="admin-analytics-link admin-likes-user-link"
                                  title={item.reporter_name || item.reporter_email || "Registered user"}
                                  onClick={() => { setSelectedReport(null); void openPostEventVisitor(item.visitor_id); }}
                                >
                                  {item.reporter_name ? formatPersonName(item.reporter_name) : item.reporter_email || "Registered user"}
                                </button>
                              ) : (
                                item.reporter_name ? formatPersonName(item.reporter_name) : item.reporter_email || "Registered user"
                              )}
                            </td>
                            <td className="admin-reports-date-cell">
                              {formatAdminDateTime(item.created_at)}
                            </td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                    <AnalyticsPagination total={reportAnalyticsEvents.length} page={reportsAnalyticsPage} pageSize={analyticsPageSize} onPageChange={setReportsAnalyticsPage} onPageSizeChange={(size) => { setAnalyticsPageSize(size); setReportsAnalyticsPage(1); }} />
                  </>
                )
             ) : (analyticsType === "comments" || analyticsType === "replies") && !selectedPost && !selectedVisitor ? (
               reactionPostsOnly ? (
                 commentPostRows.length === 0 ? (
                   <div className="admin-empty">No posts with comments or replies recorded yet.</div>
                 ) : (
                   <>
                     <div className="admin-analytics-table-wrap">
                       <table className="admin-analytics-table admin-reaction-posts-table">
                         <thead><tr><th>Post</th><th>Views</th><th>Comments</th><th>Replies</th></tr></thead>
                         <tbody>
                           {visibleCommentPostRows.map((post) => (
                             <tr key={post.id}>
                               <td><button type="button" className="admin-analytics-link" title={post.title} onClick={() => void openPostEvents({ id: post.id, title: post.title, slug: post.slug, views: post.views, unique_visitors: 0, last_viewed: null })}>{post.title}</button></td>
                               <td>{formatCompactNumber(post.views)}</td>
                               <td>{formatCompactNumber(post.comments)}</td>
                               <td>{formatCompactNumber(post.replies)}</td>
                             </tr>
                           ))}
                         </tbody>
                       </table>
                     </div>
                     <AnalyticsPagination total={commentPostRows.length} page={commentReplyPage} pageSize={analyticsPageSize} onPageChange={setCommentReplyPage} onPageSizeChange={(size) => { setAnalyticsPageSize(size); setCommentReplyPage(1); }} />
                   </>
                 )
               ) : commentReplyEvents.length === 0 ? (
                  <div className="admin-empty">No {analyticsType === "replies" ? "replies" : "comments"} recorded yet.</div>
               ) : (
                 <>
                   <div className="admin-analytics-table-wrap">
                     <table className="admin-analytics-table admin-likes-analytics-table">
                       <thead><tr><th>{analyticsType === "replies" ? "Reply" : "Comment"}</th><th>Post</th><th>Content</th><th>{analyticsType === "replies" ? "Replied by" : "Commented by"}</th><th>{analyticsType === "replies" ? "Replied at" : "Commented at"}</th></tr></thead>
                       <tbody>
                         {visibleCommentReplyEvents.map((item) => (
                            <tr key={item.id}>
                              <td><span className="admin-analytics-type-label">{analyticsType === "replies" ? "Reply" : "Comment"}</span></td>
                             <td>
                               <button type="button" className="admin-analytics-link admin-likes-post-link" title={item.post_title} onClick={() => void openPostEvents({ id: item.post_id, title: item.post_title, slug: item.post_slug, views: 0, unique_visitors: 0, last_viewed: null })}>{item.post_title}</button>
                             </td>
                             <td title={item.target_type === "reply" ? `Reply: ${item.content}` : item.content}>
                               {item.target_type === "reply" ? (
                                 <div className="admin-likes-reply-content">
                                   <button type="button" className="admin-likes-content-link is-reply-content" onClick={() => void openLikeComment(item, analyticsType === "replies" ? "reply" : "comment")} aria-label={analyticsType === "replies" ? "Open reply details" : "Open comment details"}>
                                     <span className="admin-analytics-like-content">{item.content}</span>
                                   </button>
                                 </div>
                               ) : (
                                 <button type="button" className="admin-likes-content-link is-comment" onClick={() => void openLikeComment(item, analyticsType === "replies" ? "reply" : "comment")} aria-label={analyticsType === "replies" ? "Open reply details" : "Open comment details"}>
                                   <span className="admin-analytics-like-content">{item.content}</span>
                                 </button>
                               )}
                             </td>
                             <td className="admin-likes-user-cell">
                               {item.visitor_id ? (
                                 <button type="button" className="admin-analytics-link admin-likes-user-link" onClick={() => void openPostEventVisitor(item.visitor_id)} title={item.user_name || item.user_email || "Registered user"}>
                                   {item.user_name ? formatPersonName(item.user_name) : item.user_email || "Registered user"}
                                 </button>
                               ) : item.user_name ? formatPersonName(item.user_name) : item.user_email || "Registered user"}
                             </td>
                             <td>{formatAdminDateTime(item.created_at)}</td>
                           </tr>
                         ))}
                       </tbody>
                     </table>
                   </div>
                   <AnalyticsPagination total={commentReplyEvents.length} page={commentReplyPage} pageSize={analyticsPageSize} onPageChange={setCommentReplyPage} onPageSizeChange={(size) => { setAnalyticsPageSize(size); setCommentReplyPage(1); }} />
                 </>
               )
             ) : (analyticsType === "likes" || analyticsType === "dislikes") && !selectedPost && !selectedVisitor ? (
              reactionPostsOnly ? (
                reactionPostRows.length === 0 ? (
                  <div className="admin-empty">No posts with {analyticsType === "dislikes" ? "dislikes" : "likes"} recorded yet.</div>
                ) : (
                  <>
                    <div className="admin-analytics-table-wrap">
                      <table className="admin-analytics-table admin-reaction-posts-table">
                        <thead>
                          <tr>
                            <th>Post</th>
                            <th>Views</th>
                            <th>{analyticsType === "dislikes" ? "Dislikes" : "Likes"}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {visibleReactionPostRows.map((post) => (
                            <tr key={post.id}>
                              <td>
                                <button
                                  type="button"
                                  className="admin-analytics-link"
                                  title={post.title}
                                  onClick={() => void openPostEvents({
                                    id: post.id,
                                    title: post.title,
                                    slug: post.slug,
                                    views: post.views,
                                    unique_visitors: 0,
                                    last_viewed: null,
                                  })}
                                >
                                  {post.title}
                                </button>
                              </td>
                              <td>{formatCompactNumber(post.views)}</td>
                              <td>{formatCompactNumber(post.reactions)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <AnalyticsPagination
                      total={reactionPostRows.length}
                      page={likeAnalyticsPage}
                      pageSize={analyticsPageSize}
                      onPageChange={setLikeAnalyticsPage}
                      onPageSizeChange={(size) => {
                        setAnalyticsPageSize(size);
                        setLikeAnalyticsPage(1);
                      }}
                    />
                  </>
                )
              ) : likeAnalyticsEvents.length === 0 ? (
                <div className="admin-empty">No {analyticsType === "dislikes" ? "dislikes" : "likes"} recorded yet.</div>
              ) : (
                <>
                  <div className="admin-analytics-table-wrap">
                    <table className="admin-analytics-table admin-likes-analytics-table">
                      <thead>
                        <tr>
                          <th>{analyticsType === "dislikes" ? "Disliked item" : "Liked item"}</th>
                          <th>Post</th>
                          <th>Content</th>
                          <th>{analyticsType === "dislikes" ? "Disliked by" : "Liked by"}</th>
                          <th>{analyticsType === "dislikes" ? "Disliked at" : "Liked at"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {likeAnalyticsEvents.slice((likeAnalyticsPage - 1) * analyticsPageSize, likeAnalyticsPage * analyticsPageSize).map((item) => (
                          <tr key={item.id}>
                            <td>
                              <span className="admin-analytics-type-label">
                                {item.target_type === "post" ? "Post" : item.target_type === "comment" ? "Comment" : "Reply"}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="admin-analytics-link admin-likes-post-link"
                                ref={(element) => {
                                  if (element) likePostRefs.current.set(item.id, element);
                                  else likePostRefs.current.delete(item.id);
                                }}
                                title={item.post_title}
                                onClick={() => void openPostEvents({
                                  id: item.post_id,
                                  title: item.post_title,
                                  slug: item.post_slug,
                                  views: 0,
                                  unique_visitors: 0,
                                  last_viewed: null,
                                })}
                              >
                                {item.post_title}
                              </button>
                            </td>
                            <td title={item.target_type === "reply" ? `Reply: ${item.content}` : item.content}>
                              {item.target_type === "post" ? (
                                <span className="admin-analytics-like-content">{analyticsType === "dislikes" ? "Disliked this post" : "Liked this post"}</span>
                              ) : item.target_type === "comment" ? (
                                <button
                                  type="button"
                                  className="admin-likes-content-link is-comment"
                                  onClick={() => void openLikeComment(item, "comment")}
                                  aria-label="Open comment details"
                                >
                                  <span className="admin-analytics-like-content" ref={(element) => { if (element) likeContentRefs.current.set(item.id, element); else likeContentRefs.current.delete(item.id); }}>{item.content}</span>
                                </button>
                              ) : (
                                <div className="admin-likes-reply-content">
                                  <button
                                    type="button"
                                    className="admin-likes-content-link is-reply-content"
                                    onClick={() => void openLikeComment(item, "reply")}
                                    aria-label="Open reply details"
                                  >
                                    <span className="admin-analytics-like-content">{item.content}</span>
                                  </button>
                                </div>
                              )}
                            </td>
                            <td className="admin-likes-user-cell">
                              {item.visitor_id ? (
                                <button
                                  type="button"
                                  className="admin-analytics-link admin-likes-user-link"
                                  onClick={() => void openPostEventVisitor(item.visitor_id)}
                                  title={item.user_name || item.user_email || "Registered user"}
                                >
                                  {item.user_name
                                    ? formatPersonName(item.user_name)
                                    : item.user_email || "Registered user"}
                                </button>
                              ) : (
                                item.user_name
                                  ? formatPersonName(item.user_name)
                                  : item.user_email || "Registered user"
                              )}
                            </td>
                            <td>{formatAdminDateTime(item.created_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <AnalyticsPagination
                    total={likeAnalyticsEvents.length}
                    page={likeAnalyticsPage}
                    pageSize={analyticsPageSize}
                    onPageChange={setLikeAnalyticsPage}
                    onPageSizeChange={(size) => {
                      setAnalyticsPageSize(size);
                      setLikeAnalyticsPage(1);
                    }}
                  />
                </>
              )
            ) : selectedVisitor ? (
              <div className="admin-analytics-detail">
                <div className="admin-visitor-summary">
                  <strong>
                    {selectedVisitor.visitor_type === "user"
                      ? formatPersonName(selectedVisitor.full_name) ||
                        "Registered user"
                      : "Anonymous"}
                  </strong>
                  <span>
                    IP: {selectedVisitor.ip_address || "Not available"}
                  </span>
                  <span>
                    {formatCompactNumber(selectedVisitor.total_pages)} pages ·{" "}
                    {formatCompactNumber(selectedVisitor.total_views)} total views
                  </span>
                  <span>
                    First visit:{" "}
                    {formatAdminDateTime(selectedVisitor.first_seen)}
                  </span>
                  <span>
                    Last visit:{" "}
                    {formatAdminDateTime(selectedVisitor.last_seen)}
                  </span>
                  <span>Browser: {selectedVisitor.browser || "Unknown"}</span>
                  <span>
                    Device: {selectedVisitor.device} · Language:{" "}
                    {selectedVisitor.language || "—"}
                  </span>
                </div>
                <div className="admin-analytics-table-wrap admin-visitor-details-table-wrap">
                  <table className="admin-analytics-table admin-visitor-details-table">
                    <thead>
                      <tr>
                        <th>Page visited</th>
                        <th>Views</th>
                        <th>Last viewed</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleVisitorPages.map((item) => (
                        <tr key={item.path}>
                          <td>
                            <button
                              type="button"
                              className="admin-analytics-link"
                              title={item.path}
                              aria-label={`Open analytics for ${item.path}`}
                              onClick={() => void openVisitorPageEvents(item.path)}
                            >
                              {item.path}
                            </button>
                          </td>
                          <td>{formatCompactNumber(item.views)}</td>
                          <td>
                            {item.last_viewed
                              ? formatAdminDateTime(item.last_viewed)
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <AnalyticsPagination
                  className="admin-visitor-details-pagination"
                  total={visitorPages.length}
                  page={visitorPagesPage}
                  pageSize={visitorPageSize}
                  onPageChange={setVisitorPagesPage}
                  onPageSizeChange={() => setVisitorPagesPage(1)}
                  alwaysShow
                  showPageSize={false}
                />
              </div>
            ) : selectedPost ? (
              <>
                <div className="admin-analytics-table-wrap">
                  <table className="admin-analytics-table">
                    <thead><tr><th>Visitor</th><th>IP address</th><th>Browser</th><th>Device</th><th>Language</th>{selectedPost.category === "tools" && <th>View Type</th>}<th>Referrer</th><th>Viewed at</th></tr></thead>
                    <tbody>
                      {postAnalyticsEvents.slice((analyticsEventsPage - 1) * analyticsPageSize, analyticsEventsPage * analyticsPageSize).map((event, index) => (
                        <tr key={event.visitor_id + event.viewed_at + index}>
                          <td>
                            <button
                              type="button"
                              className="admin-analytics-link"
                              onClick={() => void openPostEventVisitor(event.visitor_id, selectedPost?.id)}
                            >
                              {event.visitor_type === "user"
                                ? formatPersonName(event.full_name) || "Registered user"
                                : "Anonymous"}
                            </button>
                          </td>
                          <td>{event.ip_address || "—"}</td><td>{event.browser || "Unknown"}</td><td>{event.device}</td><td>{event.language || "—"}</td>
                          {selectedPost.category === "tools" && <td>{event.view_type === "quick_use" ? "Quick Use" : "Page View"}</td>}
                          <td className="admin-analytics-referrer"><span>{event.referrer_url || "Direct"}</span>{event.attribution && Object.entries(event.attribution).map(([key, value]) => <div key={key}><small>{key}: {value}</small></div>)}</td>
                          <td>{formatAdminDateTime(event.viewed_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <AnalyticsPagination total={postAnalyticsEvents.length} page={analyticsEventsPage} pageSize={analyticsPageSize} onPageChange={setAnalyticsEventsPage} onPageSizeChange={(size) => { setAnalyticsPageSize(size); setAnalyticsEventsPage(1); }} />
              </>
            ) : selectedAnalyticsPath ? (
              <>
              <div className="admin-analytics-table-wrap">
                <table className="admin-analytics-table">
                  <thead>
                    <tr>
                      <th>Visitor</th>
                      <th>IP address</th>
                      <th>Browser</th>
                      <th>Device</th>
                      <th>Language</th>
                      <th>Referrer</th>
                      <th>Viewed at</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleAnalyticsEvents.map((event, index) => (
                      <tr key={event.visitor_id + event.viewed_at + index}>
                        <td>
                          <button
                            type="button"
                            className="admin-analytics-link"
                            onClick={() => void openPostEventVisitor(event.visitor_id, undefined, event.post_history)}
                          >
                            {event.visitor_type === "user"
                              ? formatPersonName(event.full_name) || "Registered user"
                              : "Anonymous"}
                          </button>
                        </td>
                        <td>{event.ip_address || "—"}</td>
                        <td>{event.browser || "Unknown"}</td>
                        <td>{event.device}</td>
                        <td>{event.language || "—"}</td>
                        <td className="admin-analytics-referrer">
                          <span>{event.referrer_url || "Direct"}</span>{event.attribution && Object.entries(event.attribution).map(([key, value]) => <div key={key}><small>{key}: {value}</small></div>)}
                        </td>
                        <td>{formatAdminDateTime(event.viewed_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <AnalyticsPagination
                total={analyticsEvents.length}
                page={analyticsEventsPage}
                pageSize={analyticsPageSize}
                onPageChange={setAnalyticsEventsPage}
                onPageSizeChange={(size) => {
                  setAnalyticsPageSize(size);
                  setAnalyticsEventsPage(1);
                }}
              />
              </>
            ) : analyticsType === "drafts" || analyticsType === "edited" || analyticsType === "review" ? (
              statusAnalyticsPosts.length === 0 ? (
                <div className="admin-empty">
                  {analyticsType === "drafts" ? "No draft posts found." : analyticsType === "edited" ? "No edited posts found." : "No posts are waiting for review."}
                </div>
              ) : (
                <>
                  <div className="admin-analytics-table-wrap">
                    <table className="admin-analytics-table admin-post-views-table admin-content-status-table">
                      <thead><tr><th>Post</th><th>Category</th><th>Last Changed</th><th>Status</th></tr></thead>
                      <tbody>
                        {statusAnalyticsPosts.slice((analyticsPagesPage - 1) * analyticsPageSize, analyticsPagesPage * analyticsPageSize).map((post) => {
                          const kind = getContentKindForCategory(post.category?.slug);
                          return (
                            <tr key={post.id}>
                              <td><Link className="admin-analytics-link" href={`/admin/edit-post/${kind?.api || "jobs"}/${post.slug}`} title={post.title_en}>{post.title_en}</Link></td>
                              <td>
                                <span className={`admin-category-badge ${categoryConfig[normalizeCategorySlug(post.category?.slug || kind?.slug || "")]?.type || "tool"}`}>
                                  {kind?.label || post.category?.name_en || "—"}
                                </span>
                              </td>
                              <td>{formatAdminDateTime(getLastChangedDate(post))}</td>
                              <td>
                                {analyticsType === "edited" ? (
                                  <span className="admin-post-status-stack">
                                    <span className="admin-status status-draft">Edited <span className="admin-status-version"><span className="admin-status-version-dot" />v{post.working_version ?? post.content_version ?? "—"}</span></span>
                                    <span className="admin-status status-published">Published <span className="admin-status-version"><span className="admin-status-version-dot" />v{post.content_version ?? "—"}</span></span>
                                  </span>
                                ) : (
                                  <span className={`admin-status status-${post.status}`}>
                                    {statusLabel(post.status)}
                                    <span className="admin-status-version"><span className="admin-status-version-dot" />v{post.working_version ?? post.content_version ?? "—"}</span>
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <AnalyticsPagination total={statusAnalyticsPosts.length} page={analyticsPagesPage} pageSize={analyticsPageSize} onPageChange={setAnalyticsPagesPage} onPageSizeChange={(size) => { setAnalyticsPageSize(size); setAnalyticsPagesPage(1); }} />
                </>
              )
            ) : analyticsType === "posts" ? (
              postAnalyticsPages.length === 0 ? (
                <div className="admin-empty">No post views recorded yet.</div>
              ) : (
                <>
                  <div className="admin-analytics-table-wrap">
                    <table className="admin-analytics-table admin-post-views-table">
                      <thead><tr><th>Post</th><th>Total views</th><th>Unique visitors</th><th>Last viewed</th></tr></thead>
                      <tbody>
                        {postAnalyticsPages.slice((analyticsPagesPage - 1) * analyticsPageSize, analyticsPagesPage * analyticsPageSize).map((item) => (
                          <tr key={item.id}>
                            <td><button type="button" className="admin-analytics-link" title={item.title} aria-label={"View details for " + item.title} onClick={() => void openPostEvents(item)}>{item.title}</button></td>
                            <td>{formatCompactNumber(item.views)}</td><td>{formatCompactNumber(item.unique_visitors)}</td>
                            <td>{item.last_viewed ? formatAdminDateTime(item.last_viewed) : "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <AnalyticsPagination total={postAnalyticsPages.length} page={analyticsPagesPage} pageSize={analyticsPageSize} onPageChange={setAnalyticsPagesPage} onPageSizeChange={(size) => { setAnalyticsPageSize(size); setAnalyticsPagesPage(1); }} />
                </>
              )
            ) : analyticsType === "views" ? (
              websiteAnalyticsView === "views" ? (
              analyticsPages.length === 0 ? (
                <div className="admin-empty">
                  No website views recorded yet.
                </div>
              ) : (
                <>
                <div className="admin-analytics-table-wrap">
                  <table className="admin-analytics-table admin-website-views-table">
                    <thead>
                      <tr>
                        <th>Page link</th>
                        <th>Total views</th>
                        <th>Unique visitors</th>
                        <th>Last viewed</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleAnalyticsPages.map((item) => (
                          <tr key={item.path}>
                            <td>
                              <button
                                type="button"
                                className="admin-analytics-link"
                                title={item.path}
                                aria-label={`View details for ${item.path}`}
                                onClick={() => void openPageEvents(item.path)}
                              >
                                {item.path}
                              </button>
                            </td>
                            <td>{formatCompactNumber(item.views)}</td>
                            <td>
                              {formatCompactNumber(item.unique_visitors)}
                            </td>
                            <td>
                              {item.last_viewed
                                ? formatAdminDateTime(item.last_viewed)
                                : "—"}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                <AnalyticsPagination
                  total={analyticsPages.length}
                  page={analyticsPagesPage}
                  pageSize={analyticsPageSize}
                  onPageChange={setAnalyticsPagesPage}
                  onPageSizeChange={(size) => {
                    setAnalyticsPageSize(size);
                    setAnalyticsPagesPage(1);
                    setOutboundPage(1);
                  }}
                />
                </>
              )
              ) : outboundTarget ? (
                <>
                  <div className="admin-reaction-view-toggle">
                    <button type="button" className="admin-reaction-view-button" onClick={() => setOutboundTarget(null)}>Back to external links</button>
                  </div>
                  <div className="admin-analytics-table-wrap">
                    <table className="admin-analytics-table">
                      <thead><tr><th>Source page</th><th>IP address</th><th>Clicked at</th></tr></thead>
                      <tbody>{outboundDetails.map(event => <tr key={event.id}><td>{event.source_path}</td><td>{event.ip_address || "—"}</td><td>{formatAdminDateTime(event.clicked_at)}</td></tr>)}</tbody>
                    </table>
                    {outboundDetailLoading ? <div className="admin-empty">Loading clicks...</div> : outboundDetails.length === 0 ? <div className="admin-empty">No click details available.</div> : null}
                  </div>
                </>
              ) : outboundClicks.length === 0 ? (
                <div className="admin-empty">No external link clicks recorded yet.</div>
              ) : (
              <>
              <div className="admin-analytics-table-wrap">
                <table className="admin-analytics-table">
                  <thead><tr><th>External link</th><th>Total clicks</th><th>Last clicked</th></tr></thead>
                  <tbody>{outboundClicks.slice((outboundPage - 1) * analyticsPageSize, outboundPage * analyticsPageSize).map(item => <tr key={item.target_url}><td className="admin-analytics-referrer"><button type="button" className="admin-analytics-link" onClick={() => {
                    setOutboundTarget(item.target_url);
                    setOutboundDetails([]);
                    setOutboundDetailLoading(true);
                    void adminFetch(API_URL + "/admin/website-analytics/?outbound_target=" + encodeURIComponent(item.target_url), { cache: "no-store" })
                      .then(response => { if (!response.ok) throw new Error("Unable to load click details."); return response.json(); })
                      .then(payload => setOutboundDetails(payload.events ?? []))
                      .catch(error => setError(error instanceof Error ? error.message : "Unable to load click details."))
                      .finally(() => setOutboundDetailLoading(false));
                  }}>{item.target_url}</button></td><td>{formatCompactNumber(item.clicks)}</td><td>{formatAdminDateTime(item.last_clicked)}</td></tr>)}</tbody>
                </table>
              </div>
              <AnalyticsPagination total={outboundClicks.length} page={outboundPage} pageSize={analyticsPageSize} onPageChange={setOutboundPage} onPageSizeChange={size => { setAnalyticsPageSize(size); setOutboundPage(1); setAnalyticsPagesPage(1); }} />
              </>
              )
            ) : analyticsVisitors.length === 0 ? (
              <div className="admin-empty">{postVisitorsMode ? "No post visitors recorded yet." : "No visitors recorded yet."}</div>
            ) : (
              <>
              <div className="admin-analytics-table-wrap">
                <table className="admin-analytics-table">
                  <thead>
                    <tr>
                      <th>Visitor</th>
                      <th>IP address</th>
                      <th>Browser</th>
                      <th>Device</th>
                      <th>Pages</th>
                      <th>Total views</th>
                      <th>Language</th>
                      <th>First visit</th>
                      <th>Last visit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleAnalyticsVisitors.map((visitor) => (
                      <tr key={postVisitorsMode ? `${visitor.visitor_id}-${visitor.post_id ?? "post"}` : visitor.visitor_id}>
                        <td>
                          <button
                            type="button"
                            className="admin-analytics-link"
                            onClick={() => void openVisitorDetails(visitor)}
                          >
                            {visitor.visitor_type === "user"
                              ? formatPersonName(visitor.full_name) ||
                                "Registered user"
                              : "Anonymous"}
                          </button>
                        </td>
                        <td>{visitor.ip_address || "—"}</td>
                        <td>{visitor.browser || "Unknown"}</td>
                        <td>{visitor.device}</td>
                        <td>{formatCompactNumber(visitor.total_pages)}</td>
                        <td>{formatCompactNumber(visitor.total_views)}</td>
                        <td>{visitor.language || "—"}</td>
                        <td>{formatAdminDateTime(visitor.first_seen)}</td>
                        <td>{formatAdminDateTime(visitor.last_seen)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <AnalyticsPagination
                total={analyticsVisitors.length}
                page={analyticsVisitorsPage}
                pageSize={analyticsPageSize}
                onPageChange={setAnalyticsVisitorsPage}
                onPageSizeChange={(size) => {
                  setAnalyticsPageSize(size);
                  setAnalyticsVisitorsPage(1);
                }}
              />
              </>
            )}
            </div>
            <footer>
              <span>
                {selectedSharePost
                  ? formatCompactNumber(selectedSharePostEvents.length) + " share events"
                  : selectedVisitor
                  ? formatCompactNumber(visitorPages.length) + (postVisitorsMode ? " post visits" : " pages visited")
                  : selectedPost
                    ? formatCompactNumber(postAnalyticsEvents.length) + " post view events"
                    : selectedAnalyticsPath
                      ? analyticsEvents.length + " recent view events"
                      : analyticsType === "likes"
                        ? formatCompactNumber(likeAnalyticsEvents.length) + " like events"
                        : analyticsType === "reports"
                          ? formatCompactNumber(reportAnalyticsEvents.length) + " reports"
                        : analyticsType === "dislikes"
                          ? formatCompactNumber(likeAnalyticsEvents.length) + " dislike events"
                          : analyticsType === "comments"
                            ? formatCompactNumber(commentReplyEvents.length) + " comment events"
                            : analyticsType === "replies"
                              ? formatCompactNumber(commentReplyEvents.length) + " reply events"
                        : analyticsType === "drafts" || analyticsType === "edited" || analyticsType === "review"
                          ? formatCompactNumber(statusAnalyticsPosts.length) + " posts"
                        : analyticsType === "posts"
                          ? formatCompactNumber(postAnalyticsPages.length) + " posts tracked"
                          : analyticsType === "views"
                          ? websiteAnalyticsView === "external"
                            ? outboundTarget ? formatCompactNumber(outboundDetails.length) + " recent click events" : formatCompactNumber(outboundClicks.length) + " external links tracked"
                            : formatCompactNumber(analyticsPages.length) + " pages tracked"
                          : analyticsType === "shares"
                            ? formatCompactNumber(shareAnalytics.total) + " shares"
                            : analyticsType === "saved"
                              ? formatCompactNumber(savedPostTotals.saves) + " saved posts"
                              : analyticsType === "subscribers"
                                ? formatCompactNumber(subscriberTotals.total) + " subscribers"
                              : analyticsType === "questions"
                                ? formatCompactNumber(questionAnalyticsRows.length) + " questions"
                                : analyticsType === "tags"
                                  ? formatCompactNumber(tagTotals.total) + " tags"
                                  : analyticsType === "users"
                                    ? formatCompactNumber(usersCount) + " portal users"
                                    : analyticsType === "visitors"
                                      ? postVisitorsMode
                                        ? formatCompactNumber(analyticsVisitors.length) + " post visitors"
                                        : formatCompactNumber(websiteVisitorsCount) + " website visitors"
                                      : formatCompactNumber(analyticsVisitors.length) + " unique browsers/devices"}
              </span>
            </footer>
          </section>
        </div>
      )}
      <ConfirmDialog
        open={bulkTarget !== null}
        title={bulkTarget?.active ? "Activate selected posts?" : "Deactivate selected posts?"}
        message={`${bulkTarget?.ids.length ?? 0} selected posts will change activity. Publishing statuses and relationships will remain unchanged.`}
        confirmText={bulkTarget?.active ? "Activate" : "Deactivate"}
        cancelText="Cancel"
        variant={bulkTarget?.active ? "primary" : "warning"}
        loading={bulkBusy}
        closeOnOverlayClick={!bulkBusy}
        closeOnEscape={!bulkBusy}
        onCancel={() => { if (!bulkBusy) setBulkTarget(null); }}
        onConfirm={() => void confirmBulkActivity()}
      />
      <ConfirmDialog
        open={bulkLifecycleTarget !== null}
        title={bulkLifecycleTarget?.action === "delete" ? "Permanently delete selected posts?" : "Publish selected posts?"}
        message={bulkBusy
          ? "Processed " + bulkProgress + " / " + (bulkLifecycleTarget?.rows.length ?? 0) + ". Keep this tab open."
          : bulkLifecycleTarget?.action === "delete"
            ? "Permanently delete " + bulkLifecycleTarget.rows.length + " selected posts, including any published posts, their versions and associated post data? This cannot be undone. Export a backup first."
            : "Publish " + (bulkLifecycleTarget?.rows.length ?? 0) + " selected unpublished posts using their saved content. Already published posts are excluded. Activity status is unchanged."}
        confirmText={bulkLifecycleTarget?.action === "delete" ? "Delete selected" : "Publish selected"}
        cancelText="Cancel"
        variant={bulkLifecycleTarget?.action === "delete" ? "danger" : "primary"}
        loading={bulkBusy}
        closeOnOverlayClick={!bulkBusy}
        closeOnEscape={!bulkBusy}
        onCancel={() => { if (!bulkBusy) setBulkLifecycleTarget(null); }}
        onConfirm={() => void confirmBulkLifecycle()}
      />
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete post?"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.title_en}"? This action cannot be undone.`
            : "This action cannot be undone."
        }
        confirmText="Delete post"
        cancelText="Cancel"
        variant="danger"
        size="md"
        loading={deleteTarget !== null && busyPost === deleteTarget.id}
        closeOnOverlayClick={busyPost === null}
        closeOnEscape={busyPost === null}
        onCancel={() => {
          if (busyPost === null) setDeleteTarget(null);
        }}
        onConfirm={() => void confirmDeletePost()}
      />
      <footer className="admin-footer">
        SHIVANYAMS · Content Administration
      </footer>
    </main>
  );
}
