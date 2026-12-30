import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
test("compact management headers have accessible icon controls and shared scope",()=>{
 const css=read("./management-compact.css");
 assert.match(css,/max-width:700px/);
 assert.match(css,/management-icon-back>span/);
 assert.match(css,/color:#111111/);
 for(const path of ["tags/AdminTagsPage.tsx","notifications/ContentNotificationsWorkspace.tsx","contact-messages/AdminContactMessagesPage.tsx","comments/AdminCommentsPage.tsx","questions/AdminQuestionsPage.tsx","reports/AdminReportsPage.tsx","staff/page.tsx","statistics/StatisticsCards.tsx","seo/review/page.tsx"]){
  const source=read("./"+path);
  assert.match(source,/management-compact-header/);
  assert.match(source,/management-icon-back/);
  assert.match(source,/aria-label=/);
 }
});
test("SEO authorization always uses the same public-safe skeleton",()=>{
 const source=read("./seo/page.tsx");
 const fallback=read("./seo/SeoAccessFallback.tsx");
 assert.match(fallback,/return <WebsiteSeoSkeleton\/>/);
 assert.doesNotMatch(fallback,/localStorage|sessionStorage|readSavedAudit|readSeoMetricsCache/);
 assert.match(source,/<StatisticsAccess loadingFallback={<SeoAccessFallback\/>}/);
});
test("management loading states use page-specific skeletons",()=>{
 const source=read("../../components/admin/ManagementPageSkeleton.tsx");
 for(const title of ["Manage Tags","Content Hub","AdSense Readiness Audit","SEO Review Queue","Contact & Feedback","Comments & Replies","Questions","Reports","Staff Review Queue","Staff Statistics","Statistics"])assert.ok(source.includes(title));
 assert.match(source,/StaffListSkeleton headings=\{page.columns\}/);
 assert.match(source,/if\(kind==="hub"\)return <ContentHubSkeleton/);
});

test("remaining detailed records, achievements and VPS pages use matched loading layouts",()=>{
 const records=read("./statistics/StatisticsRecordClient.tsx");
 assert.match(records,/management-compact-header/);
 assert.match(records,/StatisticsRecordPageSkeleton metric=\{metric\}/);
 assert.match(records,/RecordMobileSkeleton columns=\{columns\}/);
 const vps=read("./vps-health/VpsHealthClient.tsx");
 assert.match(vps,/workspace-panel-refresh/);
 assert.match(vps,/loading&&!report\?<HealthSkeleton/);
 const achievements=read("../../components/achievements/AchievementsDashboard.tsx");
 assert.match(achievements,/management-compact-header/);
 assert.match(achievements,/achievement-refresh-website/);
 assert.match(achievements,/Refresh website totals/);
});

test("Admin segment provides an immediate public-safe loading boundary",()=>{
 const fallback=read("./loading.tsx");
 assert.match(fallback,/Loading workspace/);
 assert.match(fallback,/aria-busy="true"/);
 assert.doesNotMatch(fallback,/authenticatedFetch|localStorage|sessionStorage|useAuth/);
 const access=read("./statistics/StatisticsAccess.tsx");
 assert.match(access,/if \(!isAdmin \|\| !user\) return <main/);
 assert.match(access,/Returning to website/);
});

test("Add New Post never returns a blank authorization-loading screen",()=>{
 const page=read("./add-post/page.tsx");
 const route=read("./add-post/loading.tsx");
 const skeleton=read("../../components/admin/PostEditorSkeleton.tsx");
 assert.match(page,/if \(loading\) return <PostEditorSkeleton creating/);
 assert.match(page,/if \(!isAdmin\) return <main/);
 assert.match(page,/router.replace\("\/"\)/);
 assert.match(page,/loading: \(\) => <PostEditorSkeleton creating/);
 assert.match(route,/<PostEditorSkeleton creating/);
 assert.match(skeleton,/aria-busy="true"/);
 assert.doesNotMatch(skeleton,/useAuth|authenticatedFetch|localStorage|sessionStorage/);
});

test("Add New Post uses one skeleton at the parent, route, auth and editor boundaries",()=>{
 const parent=read("./loading.tsx");
 const route=read("./add-post/loading.tsx");
 const page=read("./add-post/page.tsx");
 assert.match(parent,/usePathname\(\)/);
 assert.ok(parent.includes('route === "/admin/add-post") return <PostEditorSkeleton creating />;'));
 assert.ok(parent.indexOf('return <PostEditorSkeleton creating />;') < parent.indexOf('return <main'));
 assert.match(route,/return <PostEditorSkeleton creating\s*\/>/);
 assert.match(page,/if \(loading\) return <PostEditorSkeleton creating\s*\/>/);
 assert.match(page,/loading: \(\) => <PostEditorSkeleton creating\s*\/>/);
 assert.match(page,/if \(!isAdmin\) return <main/);
});

test("Content Hub collection refresh stays available in the card and matches its skeleton",()=>{
 const page=read("./notifications/ContentNotificationsWorkspace.tsx");
 const header=page.slice(page.indexOf("<header"),page.indexOf("</header>"));
 assert.match(header,/\{staff && <button/);
 assert.doesNotMatch(header,/notification-collection-refresh/);
 assert.match(page,/<section className="admin-post-panel">/);
 assert.match(page,/notification-collection-refresh.*aria-label="Refresh notifications"/);
 assert.match(page,/<HubCollectionSkeletonBody staff=\{staff\}\/>/);
 const sk=read("../../components/admin/ManagementPageSkeleton.tsx");
 const hubSkeleton=read("../../components/admin/ContentHubSkeleton.tsx");
 assert.match(hubSkeleton,/notification-collection-refresh/);
 assert.match(sk,/if\(kind==="hub"\)return <ContentHubSkeleton/);
});

test("admin loading uses existing route-specific skeletons before generic fallback",()=>{
 const parent=read("./loading.tsx");
 for(const route of ["/admin/notifications","/admin/tags","/admin/seo/adsense-readiness","/admin/seo/review","/admin/contact-messages","/admin/comments","/admin/questions","/admin/reports","/admin/staff","/admin/staff/review","/admin/staff/statistics","/admin/statistics","/admin/posts","/admin/achievements","/admin/seo","/admin/vps-health"])assert.ok(parent.includes('"'+route+'"'));
 assert.match(parent,/if \(Object.hasOwn\(managementPages,route\)&&kind\) return <ManagementPageSkeleton/);
 assert.match(parent,/<StatisticsRecordPageSkeleton metric=\{metric\}/);
 assert.match(parent,/<PreviewLoadingSkeleton/);
 const hub=read("./notifications/ContentNotificationsWorkspace.tsx");
 assert.match(hub,/sources checked<\/strong>\{control.finished_at && <span className="notification-finished"/);
});

test("Staff access gate uses matching public-safe loading components",()=>{
 const gate=read("../../components/admin/StaffAccessLoading.tsx");
 for(const route of ["/staff/editor","/staff/preview/","/staff/achievements","/staff/statistics","/staff/website-statistics","/staff/submissions","/staff/revisions","/staff/content-hub","/staff/seo","/staff/seo/adsense-readiness"])assert.ok(gate.includes('"'+route+'"'));
 assert.match(gate,/if\(!redirecting\)\{/);
 assert.match(gate,/if\(Object.hasOwn\(features,feature\)&&kind\)return <ManagementPageSkeleton kind=\{kind\} staff/);
 assert.doesNotMatch(gate,/authenticatedFetch|useAuth|localStorage|sessionStorage/);
});

test("shared management pages use matched skeletons for staff too",()=>{
 for(const [path,kind] of [["tags/AdminTagsPage.tsx","tags"],["contact-messages/AdminContactMessagesPage.tsx","contact"],["comments/AdminCommentsPage.tsx","comments"],["questions/AdminQuestionsPage.tsx","questions"],["reports/AdminReportsPage.tsx","reports"]]){
  const page=read("./"+path);
  assert.ok(page.includes('return <ManagementPageSkeleton kind="'+kind+'" staff={staff}/>;'));
  assert.ok(kind==="tags"?page.includes("<TagsRowsSkeleton readOnly={readOnly}/>"):kind==="contact"?/<ContactRowsSkeleton(?:\s|\/>)/.test(page):kind==="comments"?page.includes("<CommentsRowsSkeleton count={allComments.length?Math.max(1,visibleComments.length):pageSize} readOnly={readOnly}/>"):new RegExp("<CommunityRowsSkeleton kind=\\{kind\\} count=\\{[^}]+\\} readOnly=\\{readOnly\\}").test(page));
 }
 const hub=read("./notifications/ContentNotificationsWorkspace.tsx");
 assert.match(hub,/return <ContentHubSkeleton staff=\{staff\}/);
});

test("Content Hub loading uses the live responsive classes, table columns and page size",()=>{
 const skeleton=read("../../components/admin/ContentHubSkeleton.tsx");
 const live=read("./notifications/ContentNotificationsWorkspace.tsx");
 for(const cls of ["notification-admin","notification-toolbar","notification-summary","notification-summary-heading","notification-metrics","notification-metric","notification-tabs","notification-inbox-heading","notification-inbox-filters","notification-inbox-scroll","notification-pagination"]) {
  assert.ok(skeleton.includes(cls));assert.ok(live.includes(cls));
 }
 assert.match(skeleton,/TABLE_PAGE_SIZE = 15/);
 assert.match(skeleton,/count=TABLE_PAGE_SIZE/);
 assert.match(live,/<HubRowsSkeleton staff=\{staff\}\/>/);
 assert.match(live,/INBOX_COLUMNS.map/);
 assert.match(skeleton,/inbox:INBOX_COLUMNS/);
 assert.doesNotMatch(live,/ManagementRowsSkeleton/);
});

test("Manage Tags refresh and total share the responsive card heading",()=>{
 const page=read("./tags/AdminTagsPage.tsx");
 const header=page.slice(page.indexOf("<header"),page.indexOf("</header>"));
 assert.doesNotMatch(header,/RefreshGlyph|admin-tags-refresh/);
 assert.match(page,/className="admin-secondary-button admin-tags-refresh"/);
 assert.ok(page.indexOf('className="admin-tags-total"')<page.indexOf('className="admin-secondary-button admin-tags-refresh"'));
 const skeleton=read("../../components/admin/ManagementPageSkeleton.tsx");
 assert.match(skeleton,/kind!=="seoReview"&&kind!=="tags"/);
 assert.match(skeleton,/admin-tags-total.*admin-tags-refresh/);
 const css=read("../../styles/legacy/app/admin/tags/tags.css");
 assert.ok(css.includes('grid-template-areas:"heading total refresh"'));
 assert.ok(css.includes('grid-template-areas:"heading total refresh" "description description description"'));
 for(const source of [page,skeleton]){
  assert.ok(source.includes('className="admin-tags-heading-copy"'));
  assert.ok(source.includes('className="admin-tags-label-desktop">Total tags</span>'));
  assert.ok(source.includes('className="admin-tags-label-mobile">Total</span>'));
 }
 assert.match(css,/admin-tags-heading-copy \{display:contents;\}/);
 assert.match(css,/grid-area:description/);
 assert.match(css,/admin-tags-label-mobile \{display:inline;\}/);
});

test("Manage Tags skeleton shares the live table, controls and 15-row page size",()=>{
 const live=read("./tags/AdminTagsPage.tsx");
 const skeleton=read("../../components/admin/TagsLoadingSkeleton.tsx");
 const full=read("../../components/admin/ManagementPageSkeleton.tsx");
 for(const cls of ["admin-tags-filters","admin-tags-table-wrap","admin-tags-table","admin-tag-actions","admin-table-footer","admin-pagination"]){assert.ok(live.includes(cls));assert.ok(skeleton.includes(cls));}
 assert.match(skeleton,/TAGS_PAGE_SIZE = 15/);
 assert.match(live,/const \[pageSize,setPageSize\]=useState\(TAGS_PAGE_SIZE\)/);
  assert.match(live,/<ManagementPageSize value=\{pageSize\}/);
 assert.match(full,/<TagsFiltersSkeleton\/><TagsRowsSkeleton readOnly=\{staff\}\/><TagsPaginationSkeleton\/>/);
 assert.match(live,/loadingTags && !hasLoadedTags \? \(/);
 assert.match(live,/<AnimatedNumber value=\{tags.length\} fromCurrent\/>/);
 assert.doesNotMatch(live,/ManagementRowsSkeleton/);
});

test("Website SEO retains saved audit and measurements during refresh",()=>{
 const page=read("./seo/page.tsx");
 const skeleton=read("./seo/WebsiteSeoSkeleton.tsx");
 const external=read("./seo/ExternalSeoMetrics.tsx");
 assert.match(page,/busy&&!report&&<div className="seo-audit-running"/);
 assert.match(page,/report&&busy&&<div className="seo-audit-running seo-audit-running-compact"/);
 assert.ok(page.indexOf("<SeoAuditChecks rows=")<page.indexOf('className="seo-audit-running seo-audit-running-compact"'));
 assert.match(page,/report\?<div className="seo-compact-overview-grid"/);
 assert.match(external,/summaryLoading&&!cached\)return <ExternalMetricsSkeleton/);
 for(const cls of ["seo-compact-overview-grid","seo-audit-note","seo-flow-heading","seo-audit-search-box","seo-metric-card-heading","seo-device-tabs","seo-metric-footer"])assert.ok(skeleton.includes(cls));
 assert.match(skeleton,/<WebsiteAuditHeading disabled\/>/);
 assert.match(skeleton,/<Select size="sm" fullWidth disabled/);
 assert.match(skeleton,/seo-dashboard-back/);
});

test("Content Quality Audit shares toolbar, page-size controls and loading layout",()=>{
 const page=read("./seo/content-audit/page.tsx");
 const layout=read("./seo/content-audit/AuditLayout.tsx");
 const css=read("./seo/content-audit/content-audit.css");
 assert.doesNotMatch(page,/onlySelected|Clear selection|Selected only|AdminLoadingSkeleton/);
 assert.match(layout,/href="\/admin"/);
 assert.doesNotMatch(layout,/AdSense Readiness Audit/);
 assert.match(layout,/<Select size="sm" fullWidth aria-label=\{label\}/);
 assert.doesNotMatch(layout,/ChevronUpIcon|ChevronDownIcon|audit-filter-chevrons/);
 assert.match(layout,/AUDIT_PAGE_SIZES = \[15,30,50,100\]/);
 assert.match(page,/onSize=\{size=>\{setPageSize\(size\);setPage\(0\);\}\}/);
 assert.match(page,/Math.ceil\(total\/pageSize\)/);
 assert.match(page,/tags.slice\(current\*pageSize,\(current\+1\)\*pageSize\)/);
 assert.match(page,/loadingFallback={<ContentAuditSkeleton\/>}/);
 assert.match(page,/fallback={<ContentAuditSkeleton\/>}/);
 assert.match(page,/!report&&\(restoring\|\|busy\)&&<AuditResultsSkeleton\/>/);
 assert.match(page,/selected.length\?\(report\?\.rows\?\?\[\]\).filter/);
 assert.match(layout,/<AuditToolbar disabled\/>/);
 assert.match(layout,/<AuditPagination disabled\/>/);
 assert.match(css,/appearance:none;padding-inline-end:28px/);
 assert.match(read("./loading.tsx"),/route === "\/admin\/seo\/content-audit"\) return <ContentAuditSkeleton/);
});

test("Content audit uses the existing modal, centered action columns and ordered pagination",()=>{
 const page=read("./seo/content-audit/page.tsx");
 const layout=read("./seo/content-audit/AuditLayout.tsx");
 const css=read("./seo/content-audit/content-audit.css");
 assert.match(page,/<PostSeoAuditModal key=\{detailTarget.target.id/);
 assert.match(page,/initialTab=\{detailTarget.tab\}/);
 assert.doesNotMatch(page,/audit-evidence-cell|setExpanded/);
 assert.match(read("../../lib/admin-audit-actions.ts"),/window.addEventListener\(CONTENT_AUDIT_UPDATED,refresh\)/);
 for(const source of [page,layout]){
  assert.match(source,/<PreviewAuditScoreButtons/);
  assert.match(source,/<PreviewActionIcon name="edit"\/>/);
 }
 assert.match(css,/audit-post-table :is\(th,td\):nth-child\(n\+3\) \{text-align:center/);
 assert.ok(layout.indexOf('className="audit-page-range"')<layout.indexOf('className="audit-page-size"'));
 assert.ok(layout.indexOf('className="audit-page-size"')<layout.indexOf('className="audit-page-nav"'));
 assert.match(css,/audit-page-range \{margin-inline-end:auto;text-align:start/);
 assert.match(layout,/audit-header-actions/);
 assert.match(css,/audit-header-actions \{grid-column:2;grid-row:1/);
});

test("Website SEO audit modes precede Refresh on desktop and retain mobile rows",()=>{
 const page=read("./seo/page.tsx");
 const skeleton=read("./seo/WebsiteSeoSkeleton.tsx");
 const heading=read("./seo/WebsiteAuditHeading.tsx");
 const css=read("./seo/external-seo-metrics.css");
 assert.match(page,/<WebsiteAuditHeading mode=\{mode\} busy=\{busy\} onMode=\{setMode\}/);
 assert.match(skeleton,/<WebsiteAuditHeading disabled\/>/);
 assert.ok(heading.indexOf('className="seo-audit-mode"')<heading.indexOf('seo-audit-overview-refresh'));
 assert.match(heading,/aria-pressed=\{mode===item\}/);
 assert.match(heading,/onClick=\{onRefresh\}/);
 assert.ok(css.includes('grid-template-areas:"copy mode refresh"'));
 assert.ok(css.includes('grid-template-areas:"copy refresh" "mode mode"'));
});

test("Website SEO audit modes use a compact segmented control matched to refresh height",()=>{
 const heading=read("./seo/WebsiteAuditHeading.tsx");
 const css=read("./seo/external-seo-metrics.css");
 assert.match(heading,/className="seo-audit-mode-option" aria-pressed=\{mode===item\}/);
 assert.match(css,/--seo-audit-control-height:38px/);
 assert.match(css,/\.seo-audit-overview-heading \.seo-audit-mode\{[\s\S]*?height:var\(--seo-audit-control-height\)/);
 assert.match(css,/\.seo-audit-overview-heading \.seo-audit-overview-refresh\{[\s\S]*?height:var\(--seo-audit-control-height\)/);
 assert.match(css,/\.seo-audit-mode-option\[aria-pressed=true\]\{[\s\S]*?background:var\(--stats-surface/);
 assert.ok(css.includes('grid-template-areas:"copy refresh" "mode mode"'));
});

test("Audit and Content Hub filters share the SDK single chevron Select",()=>{
 const audit=read("./seo/content-audit/AuditLayout.tsx");
 const hub=read("./notifications/ContentNotificationsWorkspace.tsx");
 const skeleton=read("../../components/admin/ContentHubSkeleton.tsx");
 assert.match(audit,/<Select size="sm" fullWidth aria-label=\{label\}/);
 assert.doesNotMatch(audit,/audit-filter-chevrons|ChevronUpIcon|ChevronDownIcon/);
 for(const source of [hub,skeleton]){
  assert.match(source,/<Select size="sm" fullWidth(?: disabled)? aria-label="Review status"/);
  assert.match(source,/<Select size="sm" fullWidth(?: disabled)? aria-label="Notice type"/);
  assert.match(source,/options=\{REVIEW_STATUS_OPTIONS\}/);
  assert.match(source,/options=\{NOTICE_TYPE_OPTIONS\}/);
 }
});

test("Content Quality Audit uses preview score actions and seven matching columns",()=>{
 const page=read("./seo/content-audit/page.tsx");
 const layout=read("./seo/content-audit/AuditLayout.tsx");
 const preview=read("../../components/admin/PreviewAuditActions.tsx");
 assert.match(page,/<PreviewAuditScoreButtons seo=\{row.seo_score\} audit=\{row.audit_score\?\?null\}/);
 assert.match(page,/initialTab=\{detailTarget.tab\}/);
 assert.match(page,/colSpan=\{8\} className="audit-empty"/);
 assert.match(layout,/<PreviewAuditScoreButtons disabled\/>/);
 assert.match(preview,/export function PreviewAuditScoreButtons/);
 assert.match(preview,/<PreviewAuditScoreButtons seo=\{scores.seo\} audit=\{scores.audit\}/);
 assert.match(preview,/onOpen\?\.\(kind==="seo"\?"improve":"content"\)/);
 for(const source of [page,layout])assert.doesNotMatch(source,/SEO \/ coverage|className="audit-score"|<PreviewAuditActions target=/);
});

test("Content audit shares category colors, sort arrows and export icons",()=>{
 const page=read("./seo/content-audit/page.tsx");
 const layout=read("./seo/content-audit/AuditLayout.tsx");
 const management=read("../../components/admin/PostManagementTable.tsx");
 assert.match(page,/categoryConfig\[normalizeCategorySlug\(row.category\)\]/);
 assert.match(page,/const orderedRows=useMemo\(\(\)=>sortAuditRows\(rows,sort\)/);
 assert.match(page,/const visible=orderedRows.slice/);
 assert.match(layout,/<AuditPostHeaders disabled\/>/);
 assert.match(layout,/<PostSortHeader key=\{field\}/);
 assert.match(management,/<PostSortHeader key=\{label\}/);
 assert.match(layout,/<DownloadIcon size=\{14\}/);
});

test("Content Hub filter icons match in live and loading controls",()=>{
 const hub=read("./notifications/ContentNotificationsWorkspace.tsx");
 const skeleton=read("../../components/admin/ContentHubSkeleton.tsx");
 for(const source of [hub,skeleton]){
   assert.match(source,/<HubFilterIcon kind="review"\/>/);
   assert.match(source,/<HubFilterIcon kind="notice"\/>/);
 }
});

test("management search controls share Post Management presentation and preserve category values",()=>{
 const search=read("../../components/admin/ManagementSearch.tsx");
 assert.match(search,/portal-topbar-search management-search/);
 assert.match(search,/<SearchIcon size=\{17\}/);
 assert.match(search,/portal-search-clear/);
 assert.match(search,/onValueChange\?\.\(""\)/);
 const layout=read("./seo/content-audit/AuditLayout.tsx");
 assert.match(layout,/label:formatAdminCategoryLabel\(value\)/);
 for(const path of ["./seo/content-audit/AuditLayout.tsx","./tags/AdminTagsPage.tsx","./contact-messages/AdminContactMessagesPage.tsx","./comments/AdminCommentsPage.tsx","./questions/AdminQuestionsPage.tsx","./reports/AdminReportsPage.tsx","./statistics/StatisticsRecordClient.tsx","./seo/ExternalSeoMetrics.tsx","../../components/admin/AdsenseReadinessPanel.tsx","../../components/admin/StaffSubmissionsPanel.tsx","../../components/achievements/AchievementsDashboard.tsx","../../components/admin/StaffContentWorkspace.tsx","../staff/revisions/page.tsx","../staff/seo/content-audit/page.tsx"])assert.match(read(path),/<ManagementSearch/);
});

test("Admin and Staff pagination share first/last and labeled previous/next",()=>{
 const nav=read("../../components/admin/ManagementPagination.tsx");
 const css=read("../../components/admin/ManagementPagination.css");
 const layout=read("./seo/content-audit/AuditLayout.tsx");
 assert.match(nav,/aria-label="First page"/);
 assert.match(nav,/aria-label="Last page"/);
 assert.match(nav,/<ChevronLeftIcon size=\{14\} decorative\/><span>Previous<\/span>/);
 assert.match(nav,/<span>Next<\/span><ChevronRightIcon size=\{14\} decorative\/>/);
 assert.match(nav,/disabled=\{!canJumpLast\|\|!onPage\}/);
 assert.match(layout,/<ManagementPaginationNav page=\{current\+1\} pages=\{pages\}/);
 assert.match(layout,/<AuditPagination disabled\/>/);
 assert.match(css,/--management-page-height:34px/);
 assert.match(css,/--management-page-height:32px/);
 for(const path of ["./AdminDashboard.tsx","./tags/AdminTagsPage.tsx","./comments/AdminCommentsPage.tsx","./contact-messages/AdminContactMessagesPage.tsx","./questions/AdminQuestionsPage.tsx","./reports/AdminReportsPage.tsx","./staff/page.tsx","./notifications/ContentNotificationsWorkspace.tsx","./statistics/StatisticsRecordClient.tsx","./seo/ExternalSeoMetrics.tsx","../staff/page.tsx","../staff/revisions/page.tsx","../staff/seo/content-audit/page.tsx","../../components/admin/StaffSubmissionsPanel.tsx","../../components/admin/StaffContentWorkspace.tsx","../../components/admin/StaffStatisticsPanel.tsx","../../components/admin/ContentHubSkeleton.tsx","../../components/admin/TagsLoadingSkeleton.tsx","../../components/admin/AdminLoadingSkeleton.tsx"])assert.match(read(path),/<ManagementPaginationNav/);
 for(const path of ["./AdminDashboard.tsx","./CommandTraffic.tsx","./statistics/NonPublicStatistics.tsx","./statistics/StatisticsCards.tsx","./statistics/AdvancedStatistics.tsx","../../components/admin/StaffStatisticsPanel.tsx"])assert.match(read(path),/<ManagementLocalTable/);
});

test("Admin SEO review queue uses one back link and matching refresh beside status",()=>{
 const page=read("./seo/review/page.tsx");
 const queue=read("../../components/admin/SeoCorrectionQueue.tsx");
 const skeleton=read("../../components/admin/ManagementPageSkeleton.tsx");
 const css=read("../../components/admin/seo-correction-queue.css");
 assert.match(page,/href="\/admin"/);
 assert.match(page,/aria-label="Back to Dashboard"/);
 assert.match(page,/>Back to Dashboard<\/span>/);
 assert.doesNotMatch(page,/href="\/admin\/seo"|Admin Dashboard<\/Link>/);
 assert.match(skeleton,/kind==="seoReview"&&!staff\?<><span className="management-back-full">Back to Dashboard<\/span>/);
 assert.match(page,/onRefreshCounts=/);
 assert.match(queue,/function refresh\(\)\{setError\(""\);setLoading\(true\);setRevision/);
 assert.match(queue,/onClick=\{refresh\}><RefreshGlyph size=\{16\} spinning=\{loading\}/);
 assert.match(queue,/disabled=\{loading\|\|busy!==null\}/);
 assert.match(skeleton,/seo-queue-refresh" disabled aria-label="Refresh SEO review queue"/);
 assert.match(css,/grid-template-columns:minmax\(0,1fr\) var\(--seo-queue-control-height\)/);
});

test("Admin SEO corrections use compact review actions and ten-row server pagination",()=>{
 const queue=read("../../components/admin/SeoCorrectionQueue.tsx");
 const layout=read("../../components/admin/SeoReviewQueueLayout.tsx");
 const css=read("../../components/admin/seo-correction-queue.css");
 const skeleton=read("../../components/admin/ManagementPageSkeleton.tsx");
 assert.match(queue,/admin\?"&page="\+page:""/);
 assert.match(queue,/setData\(null\);setPage\(1\);setStatus\(next\)/);
 assert.match(queue,/aria-expanded=\{expanded\} aria-controls=\{changesId\}/);
 assert.match(queue,/data-tone=\{scoreTone\(item.before_score\)\}/);
 assert.match(queue,/data-tone=\{scoreTone\(item.proposed_score\)\}/);
 assert.match(queue,/data-side="before"/);
 assert.match(queue,/data-side="proposed"/);
 assert.match(queue,/onPage=\{changePage\}/);
 assert.match(layout,/SEO_REVIEW_PAGE_SIZE=10/);
 assert.match(layout,/<ManagementPaginationNav/);
 assert.match(layout,/Array.from\(\{length:SEO_REVIEW_PAGE_SIZE\}/);
 assert.match(skeleton,/kind==="seoReview"&&!staff\?<SeoReviewQueueSkeleton\/>/);
 assert.match(css,/transition:transform 180ms ease/);
 assert.match(css,/transform:rotate\(180deg\)/);
 assert.match(css,/\.seo-compact-review-comparison\[hidden\] \{display:none;\}/);
});
