# File Location: shivanyams/backend/apps/portal/admin.py
# References:
#   shivanya-sdk v1.0.0 (branch sdk-v2)
#   shivanya-auth v1.0.0 (branch auth-v2)
#
# Repository Commit: 54f3e2e0a7aa2787c2318d5f16305b9e23555dc3
# Both repositories are read-only references.
#
# Cleanup Status: Cleanup Pending
# Cleanup Info: Batch 14 audit. Reviewed model registrations, list/search/filter configuration, inline relationships and readonly protections. The large admin module still needs a dedicated model-by-model permission and maintainability audit; no behavior changes made. Import ordering only; application body unchanged. UI/SDK/CSS: 0. Ruff and Django verification pending. D4: preserve both slug prepopulation dictionaries with targeted RUF012 annotations. UI/SDK/CSS: 0. Runtime pending.

from django.contrib import admin

from .models import (
    AdmitCardDetails,
    ArticleGuideDetails,
    Category,
    Comment,
    CommentReaction,
    CommentReport,
    ContactMessage,
    ExaminationDetails,
    ImportantLink,
    JobDetails,
    JobPost,
    JobPostEducation,
    JobPostFee,
    JobVacancyBreakdown,
    NewsletterSubscription,
    NewsletterSubscriptionEvent,
    Post,
    PostDate,
    PostFAQ,
    PostLink,
    PostPhotoRequirement,
    PostQuestion,
    PostQuestionHelpfulVote,
    PostReaction,
    PostRelation,
    PostReport,
    PostRequiredDocument,
    PostResource,
    PostShare,
    PostSignatureRequirement,
    PostStatusHistory,
    PostVersion,
    PostView,
    PostVisitor,
    ResultDetails,
    SavedPost,
    SchemeDetails,
    SearchHistory,
    ToolDetails,
    VideoDetails,
    WebsiteView,
    WebsiteVisitor,
)


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name_en", "slug", "sort_order", "is_active", "created_at")
    list_display_links = ("name_en",)
    list_filter = ("is_active",)
    search_fields = ("name_en", "name_mr", "name_hi", "slug")
    ordering = ("sort_order", "name_en")
    prepopulated_fields = {"slug": ("name_en",)}  # noqa: RUF012 - Django ModelAdmin configuration
    readonly_fields = ("created_at", "updated_at")


@admin.register(ImportantLink)
class ImportantLinkAdmin(admin.ModelAdmin):
    list_display = ("name_en", "name_mr", "name_hi", "url", "sort_order", "active")
    list_filter = ("active",)
    search_fields = ("name_en", "name_mr", "name_hi", "url")
    list_editable = ("sort_order", "active")
    ordering = ("sort_order", "name_en")
    readonly_fields = ("created_at", "updated_at")


class PostLinkInline(admin.TabularInline):
    model = PostLink
    extra = 0
    fields = ("group_key", "name_en", "name_mr", "name_hi", "action_text_en", "action_text_mr", "action_text_hi", "url", "sort_order", "is_active")
    ordering = ("sort_order", "id")


class PostFAQInline(admin.StackedInline):
    model = PostFAQ
    extra = 0
    fields = (("sort_order", "is_active"), "question_en", ("question_mr", "question_hi"), "answer_en", ("answer_mr", "answer_hi"))
    ordering = ("sort_order", "id")


class PostDateInline(admin.StackedInline):
    model = PostDate
    extra = 0
    show_change_link = True

    fieldsets = (
        (
            "Date Category and Format",
            {"fields": (("date_type", "date_format", "sort_order"),)},
        ),
        (
            "Multilingual Labels",
            {"fields": (("label_en", "label_mr", "label_hi"),)},
        ),
        (
            "Single Date",
            {
                "fields": (("date", "time"),),
                "classes": ("collapse",),
            },
        ),
        (
            "Date Range",
            {
                "fields": (("start_date", "end_date"),),
                "classes": ("collapse",),
            },
        ),
        (
            "Month and Year",
            {
                "fields": (
                    ("month", "year"),
                    "month_years",
                ),
                "classes": ("collapse",),
            },
        ),
        (
            "Revised Date",
            {
                "fields": (
                    ("old_date", "new_date"),
                    ("old_time", "new_time"),
                ),
                "classes": ("collapse",),
            },
        ),
        (
            "Descriptions",
            {
                "fields": (
                    "description_en",
                    "description_mr",
                    "description_hi",
                ),
                "classes": ("collapse",),
            },
        ),
    )

    ordering = ("sort_order", "id")


class PostResourceInline(admin.TabularInline):
    model = PostResource
    extra = 0
    fields = (
        "resource_type",
        "title_en",
        "title_mr",
        "title_hi",
        "file_url",
        "external_url",
        "sort_order",
        "is_active",
    )
    ordering = ("sort_order", "id")


class PostRelationInline(admin.TabularInline):
    model = PostRelation
    fk_name = "source_post"
    extra = 0
    autocomplete_fields = ("target_post",)
    fields = ("target_post", "relation_type", "sort_order")
    ordering = ("sort_order", "id")


class PostStatusHistoryInline(admin.TabularInline):
    model = PostStatusHistory
    extra = 0
    can_delete = False
    fields = (
        "previous_status",
        "new_status",
        "changed_by_auth_id",
        "note",
        "created_at",
    )
    readonly_fields = fields
    ordering = ("-created_at",)

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = (
        "title_en",
        "category",
        "status",
        "organization_type",
        "owner_auth_id",
        "is_featured",
        "published_at",
        "views_count",
    )
    list_display_links = ("title_en",)
    list_filter = (
        "category",
        "status",
        "default_language",
        "is_featured",
        "is_active",
        "comments_enabled",
        "reactions_enabled",
    )
    search_fields = (
        "title_en",
        "title_mr",
        "title_hi",
        "slug",
        "summary_en",
        "owner_auth_id",
    )
    autocomplete_fields = ("category",)
    prepopulated_fields = {"slug": ("title_en",)}  # noqa: RUF012 - Django ModelAdmin configuration
    readonly_fields = (
        "created_at",
        "updated_at",
        "views_count",
        "unique_visitors_count",
        "likes_count",
        "dislikes_count",
        "comments_count",
        "saves_count",
    )
    date_hierarchy = "created_at"
    ordering = ("-created_at",)
    list_select_related = ("category",)
    inlines = (
        PostLinkInline,
        PostFAQInline,
        PostDateInline,
        PostResourceInline,
        PostRelationInline,
        PostStatusHistoryInline,
    )
    fieldsets = (
        (
            "Post",
            {
                "fields": (
                    "category",
                    "organization_type",
                    "owner_auth_id",
                    "title_en",
                    "title_mr",
                    "title_hi",
                    "slug",
                    "summary_en",
                    "summary_mr",
                    "summary_hi",
                    "body_en",
                    "body_mr",
                    "body_hi",
                )
            },
        ),
        (
            "Location and media",
            {
                "fields": (
                    "location",
                    "state",
                    "country",
                    "featured_image_url",
                    "start_date",
                    "end_date",
                    "event_date",
                    "default_language",
                )
            },
        ),
        (
            "Review and publishing",
            {
                "fields": (
                    "status",
                    "submitted_at",
                    "reviewed_at",
                    "reviewed_by_auth_id",
                    "approved_at",
                    "approved_by_auth_id",
                    "review_note",
                    "scheduled_at",
                    "published_at",
                    "published_by_auth_id",
                )
            },
        ),
        (
            "SEO",
            {
                "fields": (
                    "meta_title_en",
                    "meta_title_mr",
                    "meta_title_hi",
                    "meta_description_en",
                    "meta_description_mr",
                    "meta_description_hi",
                    "meta_keywords",
                ),
                "classes": ("collapse",),
            },
        ),
        (
            "Engagement and visibility",
            {
                "fields": (
                    "comments_enabled",
                    "reactions_enabled",
                    "is_featured",
                    "is_active",
                )
            },
        ),
        (
            "Analytics counters (managed by application services)",
            {
                "fields": (
                    "views_count",
                    "unique_visitors_count",
                    "likes_count",
                    "dislikes_count",
                    "comments_count",
                    "saves_count",
                ),
                "classes": ("collapse",),
            },
        ),
        (
            "Timestamps",
            {"fields": ("created_at", "updated_at"), "classes": ("collapse",)},
        ),
    )


class ReadOnlyActivityAdmin(admin.ModelAdmin):
    """Keep recorded engagement and analytics events immutable in Django admin."""

    def get_readonly_fields(self, request, obj=None):
        return tuple(field.name for field in self.model._meta.concrete_fields)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


class RelatedContentAdmin(admin.ModelAdmin):
    """Refresh parent revisions for standalone Django admin content edits."""
    content_parent_path = "post_id"

    def parent_id(self, obj):
        value = obj
        for field in self.content_parent_path.split("."):
            value = getattr(value, field, None)
            if value is None:
                break
        return value

    def save_model(self, request, obj, form, change):
        from .content_index_signals import touch_content_revision
        previous = self.model.objects.filter(pk=obj.pk).first() if change else None
        super().save_model(request, obj, form, change)
        touch_content_revision({pk for pk in (self.parent_id(obj), self.parent_id(previous)) if pk})

    def save_related(self, request, form, formsets, change):
        from .content_index_signals import touch_content_revision
        super().save_related(request, form, formsets, change)
        pk = self.parent_id(form.instance)
        if pk:
            touch_content_revision([pk])

    def delete_model(self, request, obj):
        from .content_index_signals import touch_content_revision
        pk = self.parent_id(obj)
        super().delete_model(request, obj)
        if pk:
            touch_content_revision([pk])

    def delete_queryset(self, request, queryset):
        from .content_index_signals import touch_content_revision
        ids = set(queryset.values_list(self.content_parent_path.replace(".", "__"), flat=True))
        super().delete_queryset(request, queryset)
        touch_content_revision(ids)


class PostDetailAdmin(RelatedContentAdmin):
    list_display = ("post", "created_at", "updated_at")
    search_fields = ("post__title_en", "post__slug")
    autocomplete_fields = ("post",)
    readonly_fields = ("created_at", "updated_at")
    list_select_related = ("post",)


class JobPostInline(admin.StackedInline):
    model = JobPost
    extra = 0
    show_change_link = True
    ordering = ("sort_order", "id")

    fieldsets = (
        (
            "Post Information",
            {
                "fields": (
                    ("post_number", "sort_order"),
                    ("post_name_en", "post_name_mr", "post_name_hi"),
                    ("department_en", "department_mr", "department_hi"),
                    "vacancies",
                )
            },
        ),
        (
            "Educational Qualification",
            {
                "fields": (
                    "educational_qualification_en",
                    "educational_qualification_mr",
                    "educational_qualification_hi",
                )
            },
        ),
        (
            "Post-specific Age Eligibility",
            {
                "fields": (
                    "age_criteria_type",
                    ("age_min", "age_max"),
                    "age_as_on_date",
                    ("eligible_dob_from", "eligible_dob_to"),
                    "age_limit_note_en",
                    "age_limit_note_mr",
                    "age_limit_note_hi",
                ),
                "classes": ("collapse",),
            },
        ),
    )

@admin.register(JobDetails)
class JobDetailsAdmin(PostDetailAdmin):
    inlines = (JobPostInline,)

    list_display = (
        "post",
        "recruitment_type",
        "total_vacancies",
        "age_criteria_type",
        "age_min",
        "age_max",
        "application_fee",
        "applications_open",
        "application_mode",
        "updated_at",
    )

    list_filter = (
        "recruitment_type",
        "age_criteria_type",
        "applications_open",
        "application_mode",
    )

    search_fields = (
        "post__title_en",
        "post__slug",
        "department",
        "designation",
        "advertisement_no",
    )

    fieldsets = (
        (
            "Recruitment Information",
            {
                "fields": (
                    "post",
                    "advertisement_no",
                    "recruitment_type",
                    "total_vacancies",
                    "department",
                    "designation",
                    "post_details",
                    "educational_qualification",
                )
            },
        ),
        (
            "Age Eligibility",
            {
                "fields": (
                    "age_criteria_type",
                    ("age_min", "age_max"),
                    "age_as_on_date",
                    ("eligible_dob_from", "eligible_dob_to"),
                    "age_limit_note_en",
                    "age_limit_note_mr",
                    "age_limit_note_hi",
                )
            },
        ),
        (
            "Application Fee",
            {
                "fields": (
                    "application_fee",
                    "application_fee_note_en",
                    "application_fee_note_mr",
                    "application_fee_note_hi",
                )
            },
        ),
        (
            "Application Details",
            {
                "fields": (
                    "application_mode",
                    "apply_url",
                    "apply_email",
                    "applications_open",
                )
            },
        ),
        (
            "Selection Process",
            {
                "fields": (
                    "selection_process",
                    "exam_pattern",
                    "syllabus",
                    "physical_test_details",
                    "interview_details",
                )
            },
        ),
        (
            "Official Links",
            {
                "fields": (
                    "official_notification_url",
                    "official_website",
                )
            },
        ),
        (
            "Timestamps",
            {
                "fields": (
                    "created_at",
                    "updated_at",
                ),
                "classes": ("collapse",),
            },
        ),
    )


class JobPostEducationInline(admin.TabularInline):
    model = JobPostEducation
    extra = 0
    fields = (
        "qualification_en",
        "qualification_mr",
        "qualification_hi",
        "sort_order",
    )
    ordering = ("sort_order", "id")


class JobPostFeeInline(admin.TabularInline):
    model = JobPostFee
    extra = 0
    fields = (
        "category_name_en",
        "category_name_mr",
        "category_name_hi",
        "fee_amount",
        "fee_note_en",
        "fee_note_mr",
        "fee_note_hi",
        "sort_order",
    )
    ordering = ("sort_order", "id")


@admin.register(JobPost)
class JobPostAdmin(RelatedContentAdmin):
    content_parent_path = "job.post_id"
    list_display = (
        "post_number",
        "post_name_en",
        "job",
        "vacancies",
        "age_criteria_type",
        "age_min",
        "age_max",
        "sort_order",
    )

    list_filter = (
        "age_criteria_type",
        "job__recruitment_type",
    )

    search_fields = (
        "post_number",
        "post_name_en",
        "post_name_mr",
        "post_name_hi",
        "department_en",
        "job__post__title_en",
    )

    autocomplete_fields = ("job",)

    list_select_related = ("job", "job__post")

    ordering = ("job", "sort_order", "id")

    readonly_fields = ("created_at", "updated_at")

    inlines = (JobPostEducationInline, JobPostFeeInline)

@admin.register(JobVacancyBreakdown)
class JobVacancyBreakdownAdmin(RelatedContentAdmin):
    content_parent_path = "job.post_id"
    list_display = ("job", "category_name_en", "vacancies", "sort_order")
    search_fields = ("job__post__title_en", "category_name_en")
    autocomplete_fields = ("job",)
    ordering = ("job", "sort_order", "id")
    list_select_related = ("job", "job__post")
    readonly_fields = ("created_at", "updated_at")


@admin.register(SchemeDetails)
class SchemeDetailsAdmin(PostDetailAdmin):
    list_display = ("post", "scheme_type", "application_mode", "updated_at")
    list_filter = ("scheme_type", "application_mode")
    search_fields = ("post__title_en", "post__slug", "beneficiaries", "eligibility")


@admin.register(ExaminationDetails)
class ExaminationDetailsAdmin(PostDetailAdmin):
    list_display = ("post", "exam_type", "exam_mode", "exam_name", "updated_at")
    list_filter = ("exam_type", "exam_mode")
    search_fields = (
        "post__title_en",
        "post__slug",
        "exam_name",
        "conducting_authority",
    )


@admin.register(AdmitCardDetails)
class AdmitCardDetailsAdmin(PostDetailAdmin):
    list_display = ("post", "issuing_authority", "exam_name", "release_date")
    search_fields = (
        "post__title_en",
        "post__slug",
        "issuing_authority",
        "exam_name",
    )
    list_filter = ("release_date", "examination_date")


@admin.register(ResultDetails)
class ResultDetailsAdmin(PostDetailAdmin):
    list_display = ("post", "result_type", "examination_name", "result_date")
    list_filter = ("result_type", "result_date")
    search_fields = ("post__title_en", "post__slug", "examination_name")


@admin.register(ArticleGuideDetails)
class ArticleGuideDetailsAdmin(PostDetailAdmin):
    list_display = ("post", "article_type", "reading_time_minutes", "updated_at")
    list_filter = ("article_type",)
    search_fields = ("post__title_en", "post__slug", "source_name")


@admin.register(VideoDetails)
class VideoDetailsAdmin(PostDetailAdmin):
    list_display = ("post", "provider", "video_url", "upload_date", "duration_seconds", "updated_at")
    list_filter = ("provider",)
    search_fields = ("post__title_en", "post__slug", "video_url")


@admin.register(ToolDetails)
class ToolDetailsAdmin(PostDetailAdmin):
    list_display = ("post", "tool_key", "tool_type", "is_interactive", "updated_at")
    list_filter = ("tool_type", "is_interactive")
    search_fields = ("post__title_en", "post__slug", "tool_key")


@admin.register(PostLink)
class PostLinkAdmin(RelatedContentAdmin):
    list_display = ("name_en", "post", "url", "sort_order", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name_en", "name_mr", "name_hi", "post__title_en", "url")
    autocomplete_fields = ("post",)
    ordering = ("post", "sort_order", "id")
    list_select_related = ("post",)
    readonly_fields = ("created_at", "updated_at")


@admin.register(PostDate)
class PostDateAdmin(RelatedContentAdmin):
    list_display = (
        "label_en",
        "post",
        "date_type",
        "date_format",
        "get_display_date",
        "sort_order",
    )

    list_filter = (
        "date_type",
        "date_format",
        "post__category",
    )

    search_fields = (
        "label_en",
        "label_mr",
        "label_hi",
        "description_en",
        "post__title_en",
        "post__slug",
    )

    autocomplete_fields = ("post",)

    ordering = ("post", "sort_order", "id")

    list_select_related = ("post", "post__category")

    readonly_fields = ("created_at", "updated_at")

    fieldsets = (
        (
            "Date Category",
            {
                "fields": (
                    "post",
                    ("date_type", "date_format", "sort_order"),
                )
            },
        ),
        (
            "Labels",
            {"fields": (("label_en", "label_mr", "label_hi"),)},
        ),
        (
            "Single Date",
            {
                "fields": (("date", "time"),),
                "classes": ("collapse",),
            },
        ),
        (
            "Date Range",
            {
                "fields": (("start_date", "end_date"),),
                "classes": ("collapse",),
            },
        ),
        (
            "Month and Year",
            {
                "fields": (
                    ("month", "year"),
                    "month_years",
                ),
                "classes": ("collapse",),
            },
        ),
        (
            "Revised Date",
            {
                "fields": (
                    ("old_date", "new_date"),
                    ("old_time", "new_time"),
                ),
                "classes": ("collapse",),
            },
        ),
        (
            "Descriptions",
            {
                "fields": (
                    "description_en",
                    "description_mr",
                    "description_hi",
                ),
                "classes": ("collapse",),
            },
        ),
        (
            "Timestamps",
            {
                "fields": ("created_at", "updated_at"),
                "classes": ("collapse",),
            },
        ),
    )

    def get_display_date(self, obj):
        if obj.date_format == PostDate.DateFormat.SINGLE:
            return obj.date or "-"

        if obj.date_format == PostDate.DateFormat.RANGE:
            return f"{obj.start_date or '-'} to {obj.end_date or '-'}"

        if obj.date_format == PostDate.DateFormat.MONTH_YEAR:
            if obj.month and obj.year:
                import calendar

                return f"{calendar.month_name[obj.month]} {obj.year}"
            return "-"

        if obj.date_format in (
            PostDate.DateFormat.REVISED,
            PostDate.DateFormat.REVISED_WITH_TIME,
        ):
            return f"{obj.old_date or '-'} → {obj.new_date or '-'}"

        return "-"

    get_display_date.short_description = "Important Date"


@admin.register(PostResource)
class PostResourceAdmin(RelatedContentAdmin):
    list_display = (
        "title_en",
        "post",
        "resource_type",
        "file_size_bytes",
        "sort_order",
        "is_active",
    )
    list_filter = ("resource_type", "is_active")
    search_fields = ("title_en", "title_mr", "title_hi", "post__title_en")
    autocomplete_fields = ("post",)
    ordering = ("post", "sort_order", "id")
    list_select_related = ("post",)
    readonly_fields = ("created_at", "updated_at")


@admin.register(PostRelation)
class PostRelationAdmin(RelatedContentAdmin):
    content_parent_path = "source_post_id"
    list_display = ("source_post", "relation_type", "target_post", "sort_order")
    list_filter = ("relation_type",)
    search_fields = (
        "source_post__title_en",
        "source_post__slug",
        "target_post__title_en",
        "target_post__slug",
    )
    autocomplete_fields = ("source_post", "target_post")
    ordering = ("source_post", "sort_order")
    list_select_related = ("source_post", "target_post")
    readonly_fields = ("created_at", "updated_at")


@admin.register(PostReaction)
class PostReactionAdmin(ReadOnlyActivityAdmin):
    list_display = ("post", "user_auth_id", "reaction", "created_at")
    list_filter = ("reaction", "created_at")
    search_fields = ("post__title_en", "user_auth_id")
    autocomplete_fields = ("post",)
    date_hierarchy = "created_at"
    list_select_related = ("post",)
    readonly_fields = ("created_at", "updated_at")


@admin.register(SavedPost)
class SavedPostAdmin(admin.ModelAdmin):
    list_display = ("post", "user_auth_id", "created_at")
    search_fields = ("post__title_en", "user_auth_id")
    autocomplete_fields = ("post",)
    date_hierarchy = "created_at"
    list_select_related = ("post",)
    readonly_fields = ("created_at", "updated_at")


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "post",
        "user_auth_id",
        "language",
        "status",
        "parent",
        "created_at",
    )
    list_filter = ("status", "language", "created_at")
    search_fields = ("content", "user_auth_id", "post__title_en")
    autocomplete_fields = ("post", "parent")
    date_hierarchy = "created_at"
    list_select_related = ("post", "parent")
    readonly_fields = ("created_at", "updated_at")


@admin.register(CommentReaction)
class CommentReactionAdmin(ReadOnlyActivityAdmin):
    list_display = ("comment", "user_auth_id", "reaction", "created_at")
    list_filter = ("reaction", "created_at")
    search_fields = ("comment__content", "user_auth_id", "comment__post__title_en")
    autocomplete_fields = ("comment",)
    readonly_fields = ("created_at", "updated_at")


@admin.register(CommentReport)
class CommentReportAdmin(admin.ModelAdmin):
    list_display = ("comment", "reporter_auth_id", "reason", "status", "created_at")
    list_filter = ("status", "reason", "created_at")
    search_fields = ("comment__content", "reporter_auth_id", "comment__post__title_en", "details")
    autocomplete_fields = ("comment",)
    readonly_fields = ("created_at", "updated_at")


@admin.register(NewsletterSubscription)
class NewsletterSubscriptionAdmin(admin.ModelAdmin):
    list_display = ("email", "user_auth_id", "language", "is_active", "created_at", "updated_at")
    list_filter = ("is_active", "language", "created_at")
    search_fields = ("email", "user_auth_id")
    readonly_fields = ("is_active", "created_at", "updated_at")

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(NewsletterSubscriptionEvent)
class NewsletterSubscriptionEventAdmin(admin.ModelAdmin):
    list_display = ("subscription", "event_type", "user_auth_id", "created_at")
    list_filter = ("event_type", "created_at")
    search_fields = ("subscription__email", "user_auth_id")
    readonly_fields = ("subscription", "event_type", "user_auth_id", "created_at")

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(PostShare)
class PostShareAdmin(ReadOnlyActivityAdmin):
    list_display = ("post", "channel", "user_auth_id", "visitor_id", "created_at")
    list_filter = ("channel", "created_at")
    search_fields = ("post__title_en", "user_auth_id", "visitor_id")
    autocomplete_fields = ("post",)
    readonly_fields = ("created_at", "updated_at")


@admin.register(PostVisitor)
class PostVisitorAdmin(ReadOnlyActivityAdmin):
    list_display = (
        "post",
        "visitor_id",
        "auth_user_id",
        "visit_count",
        "first_seen_at",
        "last_seen_at",
    )
    search_fields = ("post__title_en", "visitor_id", "auth_user_id")
    autocomplete_fields = ("post",)
    date_hierarchy = "last_seen_at"
    list_select_related = ("post",)
    readonly_fields = (
        "created_at",
        "updated_at",
        "first_seen_at",
        "last_seen_at",
    )


@admin.register(PostView)
class PostViewAdmin(ReadOnlyActivityAdmin):
    list_display = (
        "post",
        "ip_address",
        "visitor",
        "auth_user_id",
        "language",
        "device",
        "viewed_at",
    )
    list_filter = ("language", "device", "viewed_at")
    search_fields = ("post__title_en", "visitor__visitor_id", "auth_user_id")
    autocomplete_fields = ("post", "visitor")
    date_hierarchy = "viewed_at"
    list_select_related = ("post", "visitor")
    readonly_fields = ("viewed_at",)


@admin.register(PostStatusHistory)
class PostStatusHistoryAdmin(admin.ModelAdmin):
    list_display = (
        "post",
        "previous_status",
        "new_status",
        "changed_by_auth_id",
        "created_at",
    )
    list_filter = ("previous_status", "new_status", "created_at")
    search_fields = ("post__title_en", "changed_by_auth_id", "note")
    autocomplete_fields = ("post",)
    date_hierarchy = "created_at"
    list_select_related = ("post",)
    readonly_fields = (
        "post",
        "previous_status",
        "new_status",
        "changed_by_auth_id",
        "note",
        "created_at",
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


# Additional content, moderation, analytics and inbox models.
@admin.register(PostRequiredDocument)
class PostRequiredDocumentAdmin(RelatedContentAdmin):
    list_display = ("name_en", "post", "category", "requirement", "is_active", "sort_order")
    list_filter = ("category", "requirement", "is_active")
    search_fields = ("name_en", "name_mr", "name_hi", "post__title_en")
    autocomplete_fields = ("post",)
    list_select_related = ("post",)
    ordering = ("post", "sort_order", "id")


@admin.register(PostPhotoRequirement)
class PostPhotoRequirementAdmin(RelatedContentAdmin):
    list_display = ("post", "photo_type", "photo_size", "photo_quantity", "is_active", "sort_order")
    list_filter = ("photo_type", "is_active")
    search_fields = ("post__title_en", "photo_size", "other_specifications")
    autocomplete_fields = ("post",)
    list_select_related = ("post",)
    ordering = ("post", "sort_order", "id")


@admin.register(PostSignatureRequirement)
class PostSignatureRequirementAdmin(RelatedContentAdmin):
    list_display = ("post", "signature_type", "signature_format", "signature_size", "is_active", "sort_order")
    list_filter = ("signature_type", "is_active")
    search_fields = ("post__title_en", "signature_format", "signature_size", "other_specifications")
    autocomplete_fields = ("post",)
    list_select_related = ("post",)
    ordering = ("post", "sort_order", "id")


@admin.register(PostQuestion)
class PostQuestionAdmin(admin.ModelAdmin):
    list_display = ("post", "author_name", "status", "answer_visibility", "answered_at", "created_at")
    list_filter = ("status", "answer_visibility", "language")
    search_fields = ("question", "answer", "author_name", "user_auth_id", "post__title_en")
    autocomplete_fields = ("post",)
    list_select_related = ("post",)
    readonly_fields = ("created_at", "updated_at", "answered_at")
    ordering = ("-created_at",)


@admin.register(PostQuestionHelpfulVote)
class PostQuestionHelpfulVoteAdmin(ReadOnlyActivityAdmin):
    list_display = ("question", "visitor_hash", "user_auth_id", "created_at")
    search_fields = ("visitor_hash", "user_auth_id", "question__question")
    list_select_related = ("question",)


@admin.register(WebsiteVisitor)
class WebsiteVisitorAdmin(admin.ModelAdmin):
    list_display = ("visitor_id", "auth_user_id", "full_name", "browser", "first_seen_at", "last_seen_at")
    search_fields = ("visitor_id", "auth_user_id", "full_name", "ip_address")
    list_filter = ("browser",)
    readonly_fields = tuple(field.name for field in WebsiteVisitor._meta.concrete_fields)
    ordering = ("-last_seen_at",)

    def has_add_permission(self, request):
        return False


@admin.register(WebsiteView)
class WebsiteViewAdmin(ReadOnlyActivityAdmin):
    list_display = ("path", "visitor", "auth_user_id", "ip_address", "language", "device", "viewed_at")
    list_filter = ("language", "device", "browser")
    search_fields = ("path", "auth_user_id", "full_name", "visitor__visitor_id")
    list_select_related = ("visitor",)
    date_hierarchy = "viewed_at"


@admin.register(PostVersion)
class PostVersionAdmin(ReadOnlyActivityAdmin):
    list_display = ("post", "version_number", "is_published", "created_by_auth_id", "published_at", "created_at")
    list_filter = ("is_published",)
    search_fields = ("post__title_en", "post__slug", "created_by_auth_id")
    autocomplete_fields = ("post",)
    list_select_related = ("post",)
    ordering = ("-created_at",)


@admin.register(PostReport)
class PostReportAdmin(admin.ModelAdmin):
    list_display = ("post", "reporter_auth_id", "reason", "status", "created_at")
    list_filter = ("status", "reason")
    search_fields = ("post__title_en", "post__slug", "reporter_auth_id", "reason", "details")
    autocomplete_fields = ("post",)
    list_select_related = ("post",)
    readonly_fields = ("created_at", "updated_at")
    ordering = ("-created_at",)


@admin.register(SearchHistory)
class SearchHistoryAdmin(ReadOnlyActivityAdmin):
    list_display = ("query", "normalized_query", "user_auth_id", "updated_at", "created_at")
    search_fields = ("query", "normalized_query", "user_auth_id")
    ordering = ("-updated_at",)


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ("subject", "submission_type", "name", "email", "category", "status", "created_at")
    list_filter = ("submission_type", "status", "category")
    search_fields = ("subject", "name", "email", "message", "admin_reply")
    readonly_fields = ("created_at", "updated_at", "replied_at")
    ordering = ("-created_at",)
