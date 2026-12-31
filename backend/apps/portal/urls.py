# File Location: shivanyams/backend/apps/portal/urls.py
# References:
#   shivanya-sdk v1.0.0 (branch sdk-v2)
#   shivanya-auth v1.0.0 (branch auth-v2)
#
# Repository Commit: 344bbda937ab79a9bc24a7b5d07b9d43083a32d8
# Both repositories are read-only references.
# Cleanup Status: Cleanup Pending
# Cleanup Info: Removed retired PDF utility API; content and other endpoints retained. UI/CSS: 0. Public and admin content revision routes; UI/CSS: 0. Runtime pending. Import ordering only; application body unchanged. UI/SDK/CSS: 0. Ruff and Django verification pending.

from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .achievements import (
    AchievementAcknowledgement,
    AchievementCorrections,
    AchievementExport,
    AchievementInbox,
    Achievements,
    AchievementSettings,
)
from .activity_tracking import TrackPortalActivity
from .admin_command_inventory import AdminCommandInventory
from .admin_command_summary import AdminCommandSummary
from .admin_command_traffic import AdminCommandTraffic
from .admin_content_audit import (
    AdminContentAudit,
    ContentAuditScores,
    ContentDocumentAudit,
    ContentItemAudit,
    PublishedContentAuditDetail,
    StaffContentAudit,
)
from .admin_live_terminal import AdminLiveTerminal, AdminLiveTerminalPage
from .admin_live_views import AdminLiveWebsiteViews
from .admin_notification_counts import AdminNotificationCounts, StaffNotificationCounts
from .admin_vps_health import AdminVpsHealth
from .adsense_readiness import AdsenseReadiness, WebsiteReadinessVerification
from .analytics_explorer import AdminAnalyticsExplorer, StaffAnalyticsExplorer
from .article_images import ArticleImageFile, ArticleImageUpload
from .content_verification import ContentVerificationView
from .geoip_language import VisitorLanguage
from .notification_inbox import AdminContentNotifications, StaffContentNotifications
from .notification_review import AdminNotificationReview
from .post_export_manager import AdminPostExportManager, StaffPostExportManager
from .post_seo_audit import PostSeoAudit
from .post_transfer import (
    PostTransferBulkExport,
    PostTransferContract,
    PostTransferExport,
    PostTransferImport,
)
from .preview_posts import AdminPreviewPosts, StaffPreviewPosts
from .seo_corrections import (
    SeoCorrectionCreate,
    SeoCorrectionPreview,
    SeoCorrectionQueue,
)
from .seo_metrics import AdminSeoMetrics
from .staff_dashboard import StaffAccess, StaffDashboard, StaffWelcome
from .staff_features import (
    StaffComments,
    StaffContact,
    StaffContentHub,
    StaffFeatureQueue,
    StaffQuestions,
    StaffReports,
    StaffTags,
)
from .staff_management import (
    AdminCreatorPosts,
    AdminPostCreators,
    AdminStaffAccounts,
    AdminStaffActivity,
    AdminStaffConfiguration,
    AdminStaffRegistry,
)
from .staff_statistics import (
    AdminStaffStatistics,
    StaffStatistics,
    StaffWebsiteStatistics,
)
from .staff_submissions import (
    AdminStaffSubmissionDetail,
    AdminStaffSubmissionPreview,
    AdminStaffSubmissions,
    StaffEditorLibrary,
    StaffEditorOrganizationTypes,
    StaffEditorSlugAvailability,
    StaffOwnPostExport,
    StaffPostContract,
    StaffPostPreview,
    StaffPostStatistics,
    StaffRevisionSource,
    StaffRevisionTargets,
    StaffSubmissionDetail,
    StaffSubmissionExport,
    StaffSubmissionImport,
    StaffSubmissionPreview,
    StaffSubmissions,
)
from .statistics_auth import AdminAuthAccountRecords
from .statistics_card_details import AdminStatisticsCardDetails
from .statistics_records import AdminStatisticsRecords
from .views import (
    AdminBulkPostActivity,
    AdminComments,
    AdminContactMessages,
    AdminContent,
    AdminContentRevision,
    AdminDashboardStats,
    AdminOrganizationTypes,
    AdminPostEngagement,
    AdminPostListing,
    AdminPostReview,
    AdminPostVersionPublish,
    AdminPostVersionRestore,
    AdminPostVersions,
    AdminQuestions,
    AdminSelectedPostDelete,
    AdminSharesAnalytics,
    AdminSlugAvailability,
    AdminTags,
    AdminWebsiteAnalytics,
    Categories,
    ImportantLinks,
    NewsletterSubscribe,
    PostCommentDetail,
    PostCommentReactions,
    PostCommentReports,
    PostComments,
    PostQuestionHelpful,
    PostQuestions,
    PostReactions,
    PostReports,
    PostShares,
    PublicContactMessage,
    PublicContent,
    PublicContentRevision,
    PublicSearchResults,
    SavedPosts,
    SearchHistoryView,
    SearchSuggestions,
    TrackOutboundLink,
    TrackPostView,
    TrackWebsiteView,
    UnsavePost,
)
from .visitor_profile import AdminVisitorProfile

router = DefaultRouter()

# Public content
content_list = PublicContent.as_view({"get": "list"})
content_detail = PublicContent.as_view({"get": "retrieve"})

# Admin content management
admin_content_list = AdminContent.as_view({"get": "list", "post": "create"})
admin_content_detail = AdminContent.as_view(
    {
        "get": "retrieve",
        "put": "update",
        "patch": "partial_update",
        "delete": "destroy",
    }
)

urlpatterns = [
    path('plugin/v1/', include('apps.portal.plugin_api.urls')),
    path("", include(router.urls)),
    path("visitor-language/", VisitorLanguage.as_view(), name="visitor-language"),
    # Search suggestions and authenticated search history
    path("search/results/", PublicSearchResults.as_view(), name="search-results"),
    path("search/suggestions/", SearchSuggestions.as_view(), name="search-suggestions"),
    path("search/history/", SearchHistoryView.as_view(), name="search-history"),
    # Categories
    path("categories/", Categories.as_view(), name="categories"),
    path("editor/article-images/<str:kind>/", ArticleImageUpload.as_view(), name="article-image-upload"),
    path("article-images/<str:name>", ArticleImageFile.as_view(), name="article-image-file"),
    path("newsletter/subscribe/", NewsletterSubscribe.as_view(), name="newsletter-subscribe"),
    path("contact-messages/", PublicContactMessage.as_view(), name="contact-messages"),
    path("admin/contact-messages/", AdminContactMessages.as_view(), name="admin-contact-messages"),
    path("content/<int:post_id>/reports/", PostReports.as_view(), name="post-reports"),
    # Important links
    path("important-links/", ImportantLinks.as_view(), name="important-links"),
    path("outbound-clicks/", TrackOutboundLink.as_view(), name="track-outbound-link"),
    # Public content: jobs, schemes, exams, admit cards,
    # results, guides, videos and tools.
    path("content-revision/", PublicContentRevision.as_view(), name="content-revision"),
    path("content/<str:kind>/", content_list, name="content-list"),

    # Post-specific endpoints must come before the generic
    # content/<kind>/<slug>/ route below.
    path(
        "content/<int:post_id>/views/",
        TrackPostView.as_view(),
        name="track-post-view",
    ),
    path(
        "content/<int:post_id>/comments/",
        PostComments.as_view(),
        name="post-comments",
    ),
    path(
        "content/<int:post_id>/questions/",
        PostQuestions.as_view(),
        name="post-questions",
    ),
    path(
        "content/<int:post_id>/questions/<int:question_id>/",
        PostQuestions.as_view(),
        name="post-question-detail",
    ),
    path(
        "questions/<int:question_id>/helpful/",
        PostQuestionHelpful.as_view(),
        name="post-question-helpful",
    ),
    path(
        "content/<int:post_id>/reactions/",
        PostReactions.as_view(),
        name="post-reactions",
    ),
    path(
        "content/<int:post_id>/shares/",
        PostShares.as_view(),
        name="post-shares",
    ),
    path("comments/<int:comment_id>/", PostCommentDetail.as_view(), name="comment-detail"),
    path("comments/<int:comment_id>/reactions/", PostCommentReactions.as_view(), name="comment-reactions"),
    path("comments/<int:comment_id>/reports/", PostCommentReports.as_view(), name="comment-reports"),

    # Generic public content detail must stay after integer post endpoints.
    path(
        "content/<str:kind>/<slug:slug>/",
        content_detail,
        name="content-detail",
    ),

    # Website-wide page analytics
    path("website-views/", TrackWebsiteView.as_view(), name="track-website-view"),
    path("portal-activity/", TrackPortalActivity.as_view(), name="track-portal-activity"),
    path("admin/website-analytics/", AdminWebsiteAnalytics.as_view(), name="admin-website-analytics"),
    # Admin dashboard statistics
    path("achievements/", Achievements.as_view(), name="achievements"),
    path("achievements/settings/", AchievementSettings.as_view(), name="achievement-settings"),
    path("achievements/corrections/", AchievementCorrections.as_view(), name="achievement-corrections"),
    path("achievements/inbox/", AchievementInbox.as_view(), name="achievement-inbox"),
    path("achievements/export/", AchievementExport.as_view(), name="achievement-export"),
    path("achievements/acknowledge/", AchievementAcknowledgement.as_view(), name="achievement-acknowledge"),
    path("staff/notification-counts/", StaffNotificationCounts.as_view(), name="staff-notification-counts"),
    path("admin/notification-counts/", AdminNotificationCounts.as_view(), name="admin-notification-counts"),
    path("admin/command-summary/", AdminCommandSummary.as_view(), name="admin-command-summary"),
    path("admin/command-traffic/", AdminCommandTraffic.as_view(), name="admin-command-traffic"),
    path("admin/command-inventory/", AdminCommandInventory.as_view(), name="admin-command-inventory"),
    path("admin/vps-health/", AdminVpsHealth.as_view(), name="admin-vps-health"),
    path("admin/live-website-views/", AdminLiveWebsiteViews.as_view(), name="admin-live-website-views"),
    path("admin/live-terminal/", AdminLiveTerminal.as_view(), name="admin-live-terminal"),
    path("admin/live-terminal/page/", AdminLiveTerminalPage.as_view(), name="admin-live-terminal-page"),
    path("admin/stats/", AdminDashboardStats.as_view(), name="admin-dashboard-stats"),
    path("seo/corrections/<int:post_id>/preview/", SeoCorrectionPreview.as_view(), name="seo-correction-preview"),
    path("seo/corrections/<int:post_id>/create/", SeoCorrectionCreate.as_view(), name="seo-correction-create"),
    path("seo/corrections/", SeoCorrectionQueue.as_view(), name="seo-correction-queue"),
    path("seo/corrections/<int:correction_id>/review/", SeoCorrectionQueue.as_view(), name="seo-correction-review"),
    path("seo/audit/<str:kind>/<int:item_id>/", PostSeoAudit.as_view(), name="post-seo-audit"),
    path("admin/seo/metrics/<str:service>/", AdminSeoMetrics.as_view(), name="admin-seo-metrics"),
    path("seo/adsense-readiness/", AdsenseReadiness.as_view(), name="adsense-readiness"),
    path("seo/adsense-readiness/website-verification/", WebsiteReadinessVerification.as_view(), name="website-readiness-verification"),
    path("admin/seo/content-audit/", AdminContentAudit.as_view(), name="admin-content-audit"),
    path("admin/seo/content-verification/<int:post_id>/", ContentVerificationView.as_view(), name="content-verification"),
    path("seo/content-audit/post/<int:post_id>/", PublishedContentAuditDetail.as_view(), name="published-content-audit-detail"),
    path("seo/content-audit/document/", ContentDocumentAudit.as_view(), name="content-document-audit"),
    path("seo/content-audit/scores/", ContentAuditScores.as_view(), name="content-audit-scores"),
    path("seo/content-audit/item/<str:kind>/<int:item_id>/", ContentItemAudit.as_view(), name="content-item-audit"),
    path("staff/seo/content-audit/", StaffContentAudit.as_view(), name="staff-content-audit"),
    path("admin/statistics/visitor-profile/", AdminVisitorProfile.as_view(), name="admin-visitor-profile"),
    path("admin/statistics/card-details/", AdminStatisticsCardDetails.as_view(), name="admin-statistics-card-details"),
    path("admin/statistics/records/", AdminStatisticsRecords.as_view(), name="admin-statistics-records"),
    path("admin/statistics/explorer/", AdminAnalyticsExplorer.as_view(), name="admin-analytics-explorer"),
    path("staff/website-statistics/explorer/", StaffAnalyticsExplorer.as_view(), name="staff-analytics-explorer"),
    path("admin/statistics/auth-accounts/", AdminAuthAccountRecords.as_view(), name="admin-statistics-auth-accounts"),
    path("admin/post-listing/", AdminPostListing.as_view(), name="admin-post-listing"),
    path("admin/preview-posts/", AdminPreviewPosts.as_view(), name="admin-preview-posts"),
    path("staff/access/", StaffAccess.as_view(), name="staff-access"),
    path("staff/content-notifications/", StaffContentNotifications.as_view(), name="staff-content-notifications"),
    path("staff/content-hub/", StaffContentHub.as_view(), name="staff-content-hub"),
    path("staff/contact-messages/", StaffContact.as_view(), name="staff-contact-messages"),
    path("staff/questions/", StaffQuestions.as_view(), name="staff-questions"),
    path("staff/reports/", StaffReports.as_view(), name="staff-reports"),
    path("staff/comments/", StaffComments.as_view(), name="staff-comments"),
    path("staff/tags/", StaffTags.as_view(), name="staff-tags"),
    path("staff/features/<str:feature>/", StaffFeatureQueue.as_view(), name="staff-feature-queue"),
    path("staff/dashboard/", StaffDashboard.as_view(), name="staff-dashboard"),
    path("staff/preview-posts/", StaffPreviewPosts.as_view(), name="staff-preview-posts"),
    path("staff/welcome/", StaffWelcome.as_view(), name="staff-welcome"),
    path("staff/statistics/", StaffStatistics.as_view(), name="staff-statistics"),
    path("staff/website-statistics/", StaffWebsiteStatistics.as_view(), name="staff-website-statistics"),
    path("admin/staff-statistics/", AdminStaffStatistics.as_view(), name="admin-staff-statistics"),
    path("staff/posts/export/", StaffOwnPostExport.as_view(), name="staff-own-post-export"),
    path("staff/posts/export-manager/", StaffPostExportManager.as_view(), name="staff-post-export-manager"),
    path("staff/posts/<int:pk>/preview/", StaffPostPreview.as_view(), name="staff-post-preview"),
    path("staff/posts/<int:pk>/statistics/", StaffPostStatistics.as_view(), name="staff-post-statistics"),
    path("staff/submissions/<int:pk>/preview/", StaffSubmissionPreview.as_view(), name="staff-submission-preview"),
    path("staff/submissions/", StaffSubmissions.as_view(), name="staff-submissions"),
    path("staff/submissions/import/", StaffSubmissionImport.as_view(), name="staff-submission-import"),
    path("staff/submissions/<int:pk>/", StaffSubmissionDetail.as_view(), name="staff-submission-detail"),
    path("staff/revision-source/<int:post_id>/", StaffRevisionSource.as_view(), name="staff-revision-source"),
    path("staff/revision-targets/", StaffRevisionTargets.as_view(), name="staff-revision-targets"),
    path("staff/editor/library/", StaffEditorLibrary.as_view(), name="staff-editor-library"),
    path("staff/editor/organization-types/", StaffEditorOrganizationTypes.as_view(), name="staff-editor-organization-types"),
    path("staff/editor/slug-availability/", StaffEditorSlugAvailability.as_view(), name="staff-editor-slug-availability"),
    path("staff/contract/<str:kind>/", StaffPostContract.as_view(), name="staff-post-contract"),
    path("staff/submissions/<int:pk>/export/", StaffSubmissionExport.as_view(), name="staff-submission-export"),
    path("admin/staff-submissions/", AdminStaffSubmissions.as_view(), name="admin-staff-submissions"),
    path("admin/staff-submissions/<int:pk>/", AdminStaffSubmissionDetail.as_view(), name="admin-staff-submission-detail"),
    path("admin/staff-submissions/<int:pk>/preview/", AdminStaffSubmissionPreview.as_view(), name="admin-staff-submission-preview"),
    path("admin/staff/", AdminStaffRegistry.as_view(), name="admin-staff-registry"),
    path("admin/staff/accounts/", AdminStaffAccounts.as_view(), name="admin-staff-accounts"),
    path("admin/staff/activity/", AdminStaffActivity.as_view(), name="admin-staff-activity"),
    path("admin/staff/<str:auth_user_id>/", AdminStaffConfiguration.as_view(), name="admin-staff-configuration"),
    path("admin/post-creators/", AdminPostCreators.as_view(), name="admin-post-creators"),
    path("admin/post-creators/posts/", AdminCreatorPosts.as_view(), name="admin-creator-posts"),
    path("admin/content-revision/", AdminContentRevision.as_view(), name="admin-content-revision"),
    path("admin/shares/", AdminSharesAnalytics.as_view(), name="admin-shares-analytics"),
    path("admin/content-notifications/", AdminContentNotifications.as_view(), name="admin-content-notifications"),
    path("admin/content-notifications/<int:notice_id>/review/", AdminNotificationReview.as_view(), name="admin-notification-review"),
    # Admin post transfer (draft-only)
    path("admin/post-transfer/contract/<str:kind>/", PostTransferContract.as_view(), name="post-transfer-contract"),
    path("admin/post-transfer/import/", PostTransferImport.as_view(), name="post-transfer-import"),
    path("admin/post-transfer/bulk-export/", PostTransferBulkExport.as_view(), name="post-transfer-bulk-export"),
    path("admin/post-export-manager/", AdminPostExportManager.as_view(), name="admin-post-export-manager"),
    path("admin/post-transfer/export/<str:kind>/<slug:slug>/", PostTransferExport.as_view(), name="post-transfer-export"),
    # Admin content management
    path("admin/tags/", AdminTags.as_view(), name="admin-tags"),
    path("admin/content/slug-availability/", AdminSlugAvailability.as_view(), name="admin-slug-availability"),
    path("admin/content/bulk-activity/", AdminBulkPostActivity.as_view(), name="admin-bulk-post-activity"),
    path("admin/content/<str:kind>/", admin_content_list, name="admin-content-list"),
    path("admin/content/<int:post_id>/delete/", AdminSelectedPostDelete.as_view(), name="admin-selected-post-delete"),
    path("admin/content/<int:post_id>/versions/", AdminPostVersions.as_view(), name="admin-post-versions"),
    path("admin/content/<int:post_id>/versions/<int:version_id>/publish/", AdminPostVersionPublish.as_view(), name="admin-post-version-publish"),
    path("admin/content/<int:post_id>/versions/<int:version_id>/restore/", AdminPostVersionRestore.as_view(), name="admin-post-version-restore"),
    path(
        "admin/content/<int:post_id>/review/",
        AdminPostReview.as_view(),
        name="admin-post-review",
    ),
    # Specific post engagement route must precede the generic
    # <kind>/<slug>/ detail route, otherwise "post_id/engagement"
    # is interpreted as a content category and returns Unknown content category.
    path("admin/content/<int:post_id>/engagement/", AdminPostEngagement.as_view(), name="admin-post-engagement"),
    path(
        "admin/content/<str:kind>/<slug:slug>/",
        admin_content_detail,
        name="admin-content-detail",
    ),
    path("admin/comments/", AdminComments.as_view(), name="admin-comments"),
    path("admin/questions/", AdminQuestions.as_view(), name="admin-questions"),

    # Saved posts
    path("saved-posts/", SavedPosts.as_view(), name="saved-posts"),
    path(
        "saved-posts/<int:post_id>/",
        UnsavePost.as_view(),
        name="unsave-post",
    ),
    # Post analytics
    path(
        "admin/organization-types/",
        AdminOrganizationTypes.as_view(),
        name="admin-organization-types",
    ),
]
