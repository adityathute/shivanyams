# File Location: shivanyams/backend/apps/portal/serializers.py
# References:
#   shivanya-sdk v1.0.0 (branch sdk-v2)
#   shivanya-auth v1.0.0 (branch auth-v2)
#
# Repository Commit: 6936193e7d9ecf45d7cc519355ca7d5f65f98b1c
# Both repositories are read-only references.
# Cleanup Status: Cleanup Pending
# Result ancestor lookup: public-only exam inherited through admit card; admin writable relations unchanged. UI/CSS: 0; runtime tests pending.
# Cleanup Info: Existing tool metadata validation retained; related tool metadata, active/public filtering and target/category/duplicate validation added. Validated structured instruction shapes within existing configuration JSON; no migration. UI/CSS: 0. Runtime checks pending. Document Generator registration; runtime verification pending. Validated exam relationships and reciprocal published links; admin edits only outgoing relationships. Job linked exam summary and date separation; runtime verification pending. Nested exam groups, subjects and fee serializers with name and nonnegative amount validation; omitted lists preserve existing records; explicit empty lists clear them. Runtime verification pending. Linked examination summary includes exam type and custom Other Important Date rows; recruitment application dates remain excluded. Runtime verification pending. Linked exam summary mirrors all saved examination dates in admin order, including notification and application schedule; parent job dates are independent. UI/CSS: 0. Runtime verification pending. Published exam summaries include deduplicated admit-card/result descendants; child summaries expose all saved dates and active links plus detail-field fallbacks. Independent serializer fields included automatically. UI/CSS: 0. Runtime pending. Published examination summaries include active important links and official website fallback through the same workflow link helper as admit cards/results. Group keys, translations and ordering preserved. UI/CSS: 0; runtime pending. Validated localized benefit rows; existing generic nested save and public serialization handle all scheme fields. UI/CSS: 0. Runtime pending. Validated guide section types, localized text, stable unique IDs, HTTPS images, table shapes and bounded nesting. Generic detail save/public serializer reused. UI/CSS: 0. Runtime pending. Import ordering only; application body unchanged. UI/SDK/CSS: 0. Ruff and Django verification pending. D3: preserve ImportantLink fields and explicit JobPostFee validators override with targeted RUF012 annotations. UI/SDK/CSS: 0. Runtime pending. D: Reuse shared graph, ranks and relation types; retain neighbour traversal and write validation. UI/SDK/custom/CSS: 0. Local runtime verification pending. Ruff I001 workflow import formatting corrected; UI/SDK/custom/CSS: 0; runtime verification pending. G: remove redundant read relation prefetch or batch FAQ helpful counts; UI/SDK/custom/CSS: 0; local verification pending. I: batch public descendant dates, active links and category details; UI/SDK/custom/CSS: 0; runtime verification pending. J: public thread depth batching and reaction/report annotations; UI/SDK/custom/CSS: 0; local verification pending. L: reuse thread batching for selected moderation rows and deduplicate overlapping traversal; UI/SDK/custom/CSS: 0; local verification pending. O: single-query bidirectional adjacency and serializer-context cache; UI/SDK/custom/CSS: 0; runtime verification pending. P: batch outgoing list relationships and reuse public exam summaries in serializer context; UI/SDK/custom/CSS: 0; runtime verification pending. Q: batch root adjacency across list serialization with visibility parity; UI/SDK/custom/CSS: 0; runtime verification pending. R: batch public admit descendant adjacency before exam summary expansion; UI/SDK/custom/CSS: 0; runtime verification pending. S: narrow related-post query projection; UI/SDK/custom/CSS: 0; runtime verification pending.

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.db.models import Count, Max, Prefetch, Q, prefetch_related_objects
from django.utils import timezone
from rest_framework import serializers

from .application_expiry import application_expired
from .comment_moderation import validate_comment_content
from .content_versions import label, post_label
from .models import (
    AdmitCardDetails,
    ArticleGuideDetails,
    Category,
    Comment,
    ExaminationDetails,
    ExaminationFee,
    ExaminationGroup,
    ExaminationSubject,
    ImportantLink,
    JobDetails,
    JobPost,
    JobPostEducation,
    JobPostFee,
    JobVacancyBreakdown,
    Post,
    PostDate,
    PostFAQ,
    PostLink,
    PostPhotoRequirement,
    PostReaction,
    PostRelation,
    PostRequiredDocument,
    PostResource,
    PostSignatureRequirement,
    ResultDetails,
    SavedPost,
    SchemeDetails,
    ToolDetails,
    VideoDetails,
)
from .workflow import (
    WORKFLOW_CATEGORY_PAIRS,
    WORKFLOW_CATEGORY_RANKS,
    WORKFLOW_RELATION_TYPES,
)


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = (
            "id",
            "name_en",
            "name_mr",
            "name_hi",
            "slug",
            "description_en",
            "description_mr",
            "description_hi",
            "sort_order",
            "is_active",
        )
        read_only_fields = ("id",)


class ContentVersionMixin:
    def get_content_version(self, obj):
        # Use the read-only listing annotation when available. Preserve the
        # exact legacy fallback, including formerly published versions.
        if hasattr(obj, "public_has_version_history"):
            if (obj.status == "published" and obj.content_major == 0 and obj.content_minor == 1
                    and not obj.public_has_version_history):
                return label(1, 0)
            return label(obj.content_major, obj.content_minor)
        return post_label(obj)

    def get_working_version(self, obj):
        major = getattr(obj, "latest_content_major", None)
        minor = getattr(obj, "latest_content_minor", None)
        return label(major, minor) if major is not None and minor is not None else self.get_content_version(obj)


class AdminPostListingSerializer(ContentVersionMixin, serializers.ModelSerializer):
    """Only fields consumed by the admin dashboard table and its filters."""

    category = CategorySerializer(read_only=True)
    content_version = serializers.SerializerMethodField()
    working_version = serializers.SerializerMethodField()
    users_count = serializers.IntegerField(read_only=True)
    has_unpublished_changes = serializers.BooleanField(read_only=True)
    latest_version_number = serializers.IntegerField(read_only=True, allow_null=True)
    latest_version_updated_at = serializers.DateTimeField(read_only=True, allow_null=True)
    published_version_number = serializers.IntegerField(read_only=True, allow_null=True)

    class Meta:
        model = Post
        fields = (
            "id", "slug", "title_en", "title_mr", "category", "status",
            "published_at", "created_at", "updated_at", "views_count",
            "unique_visitors_count", "users_count", "is_active",
            "has_unpublished_changes", "latest_version_number",
            "published_version_number", "latest_version_updated_at", "content_version", "working_version",
        )
        read_only_fields = fields


class ImportantLinkSerializer(serializers.ModelSerializer):
    click_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = ImportantLink
        fields = ["id", "name_en", "name_mr", "name_hi", "url", "sort_order", "active", "click_count"]  # noqa: RUF012 - DRF serializer Meta declaration


class PostLinkSerializer(serializers.ModelSerializer):
    class Meta:
        model = PostLink
        fields = (
            "id",
            "post",
            "name_en",
            "name_mr",
            "name_hi",
            "action_text_en",
            "action_text_mr",
            "action_text_hi",
            "group_key",
            "url",
            "sort_order",
            "is_active",
        )
        read_only_fields = ("id", "post")


class PostFAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = PostFAQ
        fields = ("id", "question_en", "question_mr", "question_hi", "answer_en", "answer_mr", "answer_hi", "sort_order", "is_active")
        read_only_fields = ("id",)


class PostRequiredDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = PostRequiredDocument
        fields = (
            "id", "name_en", "name_mr", "name_hi",
            "description_en", "description_mr", "description_hi",
            "category", "requirement", "original_required", "photocopy_required",
            "number_of_copies", "quantity",
            "instructions_en", "instructions_mr", "instructions_hi",
            "sort_order", "is_active",
        )
        read_only_fields = ("id",)


class PostPhotoRequirementSerializer(serializers.ModelSerializer):
    class Meta:
        model = PostPhotoRequirement
        fields = (
            "id", "photo_type", "photo_size", "photo_quantity", "photo_background",
            "other_specifications", "instructions_en", "instructions_mr", "instructions_hi",
            "sort_order", "is_active",
        )
        read_only_fields = ("id",)


class PostSignatureRequirementSerializer(serializers.ModelSerializer):
    class Meta:
        model = PostSignatureRequirement
        fields = (
            "id", "signature_type", "signature_format", "signature_size",
            "other_specifications", "instructions_en", "instructions_mr", "instructions_hi",
            "sort_order", "is_active",
        )
        read_only_fields = ("id",)


class PostDateSerializer(serializers.ModelSerializer):
    class Meta:
        model = PostDate
        fields = (
            "id",
            "date_type",
            "date_format",
            # Multilingual labels
            "label_en",
            "label_mr",
            "label_hi",
            # Single date
            "date",
            "time",
            # Date range
            "start_date",
            "end_date",
            # Month and year
            "month",
            "year",
            "month_years",
            # Revised date
            "old_date",
            "new_date",
            "old_time",
            "new_time",
            # Multilingual descriptions
            "description_en",
            "description_mr",
            "description_hi",
            # Ordering
            "sort_order",
        )
        read_only_fields = ("id",)

    def validate(self, attrs):
        # Validate the complete object, including existing values
        # if this serializer is used for an individual instance update.
        if self.instance:
            for field in self.Meta.fields:
                if field == "id":
                    continue
                if field not in attrs:
                    attrs[field] = getattr(self.instance, field)

        candidate = PostDate(**attrs)

        try:
            candidate.clean()
        except DjangoValidationError as exc:
            if hasattr(exc, "message_dict"):
                raise serializers.ValidationError(exc.message_dict)
            raise serializers.ValidationError(exc.messages)

        # Revised date with time requires both original and revised times.
        if candidate.date_format == PostDate.DateFormat.REVISED_WITH_TIME:
            errors = {}

            if not candidate.old_time:
                errors["old_time"] = "Original time is required."

            if not candidate.new_time:
                errors["new_time"] = "Revised time is required."

            if errors:
                raise serializers.ValidationError(errors)

        return attrs


class PostResourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = PostResource
        fields = (
            "id",
            "resource_type",
            "title_en",
            "title_mr",
            "title_hi",
            "file_url",
            "external_url",
            "file_size_bytes",
            "sort_order",
            "is_active",
        )
        read_only_fields = ("id",)


# Related posts use summaries, not complete article bodies or review metadata.
_RELATED_POST_FIELDS = (
    "id", "category", "title_en", "title_mr", "title_hi",
    "summary_en", "summary_mr", "summary_hi", "meta_keywords", "slug",
    "featured_image_url", "status", "published_at", "is_active", "event_date",
    "video_details", "tool_details",
)


def _related_post_projection(*prefixes):
    return tuple(f"{prefix}__{field}" for prefix in prefixes for field in _RELATED_POST_FIELDS)


class RelatedPostSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    video_details = serializers.SerializerMethodField()
    tool_details = serializers.SerializerMethodField()
    examination_summary = serializers.SerializerMethodField()
    workflow_update = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = ("id", "title_en", "title_mr", "title_hi", "summary_en", "summary_mr", "summary_hi", "meta_keywords", "slug", "category", "featured_image_url", "video_details", "tool_details", "examination_summary", "workflow_update")

    def get_examination_summary(self, obj):
        # Do not expose an unpublished exam or its dates via a related post.
        if (obj.category.slug != "exams" or obj.status != Post.Status.PUBLISHED
                or not obj.published_at or not obj.is_active or not obj.category.is_active):
            return None
        summaries = self.context.setdefault("workflow_exam_summary_cache", {})
        if obj.pk in summaries:
            return summaries[obj.pk]
        detail = getattr(obj, "examination_details", None)
        # Every date belongs to this published exam, including its notification
        # and application schedule. Never filter by the parent job's date types.
        dates = getattr(obj, "workflow_dates", None)
        if dates is None:
            dates = obj.important_dates.order_by("sort_order", "id")
        targets = {}
        cache = self.context.setdefault("workflow_neighbour_cache", {})
        neighbours = PostSerializer._workflow_neighbours(obj, cache=cache)
        PostSerializer._load_workflow_neighbours(
            [child for child, direction, _ in neighbours
             if direction == "child" and child.category.slug == "admit-cards"],
            True, cache,
        )
        for child, direction, _ in neighbours:
            if direction != "child":
                continue
            candidates = [child]
            if child.category.slug == "admit-cards":
                candidates.extend(target for target, child_direction, _ in PostSerializer._workflow_neighbours(child, cache=cache)
                                  if child_direction == "child" and target.category.slug == "results")
            for target in candidates:
                targets.setdefault(target.pk, target)
        self._load_workflow_metadata(list(targets.values()))
        updates = [update for target in targets.values() if (update := self.get_workflow_update(target))]
        updates.sort(key=lambda update: (update["category_slug"] != "admit-cards", update["id"]))
        summary = {
            "exam_type": detail.exam_type if detail else "",
            "exam_mode": detail.exam_mode if detail else "",
            "event_date": obj.event_date.isoformat() if obj.event_date else None,
            "important_dates": PostDateSerializer(dates, many=True).data,
            "important_links": self._workflow_links(obj, detail),
            "updates": updates,
        }
        summaries[obj.pk] = summary
        return summary

    @staticmethod
    def _load_workflow_metadata(posts):
        """Batch the exact ordered date and active-link rows for public descendants."""
        prefetch_related_objects(
            posts,
            Prefetch("important_dates", queryset=PostDate.objects.order_by("sort_order", "id"),
                     to_attr="workflow_dates"),
            Prefetch("important_links", queryset=PostLink.objects.filter(is_active=True).order_by("sort_order", "id"),
                     to_attr="workflow_links"),
        )
        for kind, detail in (("admit-cards", "admit_card_details"), ("results", "result_details")):
            prefetch_related_objects([post for post in posts if post.category.slug == kind], detail)

    def get_workflow_update(self, obj):
        """Small public child summary; never expose draft or inactive content."""
        kind = obj.category.slug
        if (kind not in ("admit-cards", "results") or obj.status != Post.Status.PUBLISHED
                or not obj.published_at or not obj.is_active or not obj.category.is_active):
            return None
        date_rows = getattr(obj, "workflow_dates", None)
        if date_rows is None:
            date_rows = obj.important_dates.order_by("sort_order", "id")
        dates = list(PostDateSerializer(date_rows, many=True).data)
        admit = getattr(obj, "admit_card_details", None) if kind == "admit-cards" else None
        result = getattr(obj, "result_details", None) if kind == "results" else None

        def add_date(date_type, value, en, mr, hi, equivalent=None):
            if not value:
                return
            matching = [index for index, row in enumerate(dates) if row["date_type"] in (equivalent or (date_type,))]
            if matching:
                # A single expected date can be replaced by the actual release.
                # Never remove an ambiguous multi-session schedule.
                if len(matching) == 1 and dates[matching[0]]["date_format"] in ("announced_later", "tentative", "month_year"):
                    index = matching[0]
                    dates[index] = {**dates[index], "date_type": date_type, "date_format": "single",
                                    "date": value.isoformat(), "time": None}
                return
            dates.append({"date_type": date_type, "date_format": "single",
                          "label_en": en, "label_mr": mr, "label_hi": hi, "date": value.isoformat()})

        if admit:
            add_date("admit_card", admit.release_date, "Admit Card Release", "प्रवेशपत्र प्रसिद्ध", "प्रवेश पत्र जारी")
        if result:
            if result.result_type == "answer_key":
                add_date("answer_key", result.result_date, "Answer Key Release", "उत्तरतालिका प्रसिद्ध", "उत्तर कुंजी जारी")
            else:
                add_date("result", result.result_date, "Result Date", "निकालाची तारीख", "परिणाम की तिथि")
        detail = admit or result
        if detail:
            add_date("exam_date", detail.examination_date, "Examination Date", "परीक्षेची तारीख", "परीक्षा की तिथि",
                     ("exam_date", "preliminary_exam", "main_exam", "other_exam"))

        return {"id": obj.pk, "slug": obj.slug, "category_slug": kind,
                "title_en": obj.title_en, "title_mr": obj.title_mr, "title_hi": obj.title_hi,
                "important_dates": dates, "important_links": self._workflow_links(obj, detail)}

    @staticmethod
    def _workflow_links(obj, detail):
        # Preserve saved groups and translations; detail URLs are fallbacks.
        link_rows = getattr(obj, "workflow_links", None)
        if link_rows is None:
            link_rows = obj.important_links.filter(is_active=True).order_by("sort_order", "id")
        links = list(PostLinkSerializer(link_rows, many=True).data)
        def add_link(url, en, mr, hi):
            if url and not any(row["url"] == url for row in links):
                links.append({"url": url, "name_en": en, "name_mr": mr, "name_hi": hi,
                              "action_text_en": "Click Here", "action_text_mr": "येथे क्लिक करा", "action_text_hi": "यहाँ क्लिक करें"})

        if obj.category.slug == "admit-cards" and detail:
            add_link(detail.download_url, "Download Admit Card", "प्रवेशपत्र डाउनलोड करा", "प्रवेश पत्र डाउनलोड करें")
            add_link(detail.login_url, "Candidate Login", "उमेदवार लॉगिन", "उम्मीदवार लॉगिन")
        if obj.category.slug == "results" and detail:
            add_link(detail.result_url, "Check Result", "निकाल पहा", "परिणाम देखें")
            add_link(detail.scorecard_url, "Scorecard", "गुणपत्रक", "स्कोरकार्ड")
            add_link(detail.merit_list_url, "Merit List", "गुणवत्ता यादी", "मेरिट सूची")
            add_link(detail.cut_off_url, "Cut-off", "कट ऑफ", "कट ऑफ")
        if detail:
            add_link(detail.official_website, "Official Website", "अधिकृत संकेतस्थळ", "आधिकारिक वेबसाइट")
        return links

    def get_tool_details(self, obj):
        if obj.category.slug != "tools":
            return None
        try:
            detail = obj.tool_details
        except (AttributeError, ToolDetails.DoesNotExist):
            return None
        return {
            "tool_key": detail.tool_key,
            "is_interactive": detail.is_interactive,
            "configuration": detail.configuration,
        }

    def get_video_details(self, obj):
        try:
            detail = obj.video_details
        except (AttributeError, VideoDetails.DoesNotExist):
            return None
        return {
            "video_url": detail.video_url or "",
            "embed_url": detail.embed_url or "",
            "thumbnail_url": detail.thumbnail_url or "",
            "available_languages": detail.available_languages or [],
        }


class PostRelationSerializer(serializers.ModelSerializer):
    target_post = RelatedPostSerializer(read_only=True)
    target_post_id = serializers.PrimaryKeyRelatedField(
        source="target_post",
        queryset=Post.objects.all(),
        write_only=True,
    )

    class Meta:
        model = PostRelation
        fields = (
            "id",
            "target_post",
            "target_post_id",
            "relation_type",
            "sort_order",
        )
        read_only_fields = ("id", "target_post")

    def to_representation(self, instance):
        # Preserve writable relation IDs in saved draft/version snapshots.
        return {**super().to_representation(instance), "target_post_id": instance.target_post_id}


class JobVacancyBreakdownSerializer(serializers.ModelSerializer):
    class Meta:
        model = JobVacancyBreakdown
        fields = (
            "id",
            "category_name_en",
            "category_name_mr",
            "category_name_hi",
            "vacancies",
            "sort_order",
        )
        read_only_fields = ("id",)


class JobPostEducationSerializer(serializers.ModelSerializer):
    class Meta:
        model = JobPostEducation
        fields = (
            "id",
            "qualification_en",
            "qualification_mr",
            "qualification_hi",
            "sort_order",
        )
        read_only_fields = ("id",)


class JobPostFeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = JobPostFee
        fields = (
            "id",
            "category_name_en",
            "category_name_mr",
            "category_name_hi",
            "fee_amount",
            "fee_note_en",
            "fee_note_mr",
            "fee_note_hi",
            "sort_order",
        )
        read_only_fields = ("id",)
        validators = []  # noqa: RUF012 - DRF serializer Meta declaration


class JobPostSerializer(serializers.ModelSerializer):
    fees = JobPostFeeSerializer(many=True, required=False)
    educations = JobPostEducationSerializer(many=True, required=False)

    class Meta:
        model = JobPost
        fields = (
            "id",
            "post_number",
            "post_name_en",
            "post_name_mr",
            "post_name_hi",
            "department_en",
            "department_mr",
            "department_hi",
            "vacancies",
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
            "sort_order",
            "fees",
            "educations",
        )
        read_only_fields = ("id",)


    def validate(self, attrs):
        values = {}

        if self.instance:
            for field in self.Meta.fields:
                if field in ("id", "fees", "educations"):
                    continue
                values[field] = getattr(self.instance, field)

        values.update({
            key: value
            for key, value in attrs.items()
            if key not in ("fees", "educations")
        })

        if self.instance:
            values["job"] = self.instance.job

        candidate = JobPost(**values)

        try:
            candidate.clean()
        except DjangoValidationError as exc:
            if hasattr(exc, "message_dict"):
                raise serializers.ValidationError(exc.message_dict)
            raise serializers.ValidationError(exc.messages)

        # Prevent duplicate fee categories within the same post.
        fees = attrs.get("fees")
        if fees is not None:
            categories = [
                fee["category_name_en"].strip().casefold()
                for fee in fees
            ]

            if len(categories) != len(set(categories)):
                raise serializers.ValidationError({
                    "fees": "Duplicate fee categories are not allowed."
                })

        return attrs


class JobDetailsSerializer(serializers.ModelSerializer):
    vacancy_breakdowns = JobVacancyBreakdownSerializer(
        many=True,
        required=False,
    )

    posts = JobPostSerializer(
        many=True,
        required=False,
    )

    class Meta:
        model = JobDetails
        exclude = ("id", "post", "created_at", "updated_at")



    def validate(self, attrs):
        # For nested updates, retrieve the existing JobDetails
        # from the parent PostWriteSerializer.
        detail_instance = self.instance

        if detail_instance is None:
            parent_instance = getattr(self.parent, "instance", None)

            if parent_instance is not None:
                try:
                    detail_instance = parent_instance.job_details
                except (JobDetails.DoesNotExist, AttributeError):
                    detail_instance = None

        # Start with existing values when updating.
        values = {}

        if detail_instance:
            for field in JobDetails._meta.concrete_fields:
                if field.name in ("id", "post", "created_at", "updated_at"):
                    continue

                values[field.name] = getattr(detail_instance, field.name)

        # Apply submitted changes.
        values.update({
            key: value
            for key, value in attrs.items()
            if key not in ("vacancy_breakdowns", "posts")
        })

        candidate = JobDetails(**values)

        try:
            candidate.clean()
        except DjangoValidationError as exc:
            if hasattr(exc, "message_dict"):
                raise serializers.ValidationError(exc.message_dict)
            raise serializers.ValidationError(exc.messages)

        # Prevent duplicate post numbers in one submission.
        posts = attrs.get("posts")

        if posts is not None:
            post_numbers = [
                item["post_number"].strip().casefold()
                for item in posts
            ]

            if len(post_numbers) != len(set(post_numbers)):
                raise serializers.ValidationError({
                    "posts": "Duplicate post numbers are not allowed."
                })

        return attrs



    @staticmethod
    def sync_total_vacancies(job):
        vacancies = list(job.posts.values_list("vacancies", flat=True))
        if vacancies and all(value is not None for value in vacancies):
            job.total_vacancies = sum(vacancies)
        # With incomplete or absent post-wise counts, retain the supplied notification total.
        job.save(update_fields=("total_vacancies", "updated_at"))

    @classmethod
    def create_job_posts(cls, job, posts):
        for post_data in posts:
            post_data = dict(post_data)
            fees = post_data.pop("fees", [])
            educations = post_data.pop("educations", [])

            job_post = JobPost.objects.create(
                job=job,
                **post_data,
            )

            for fee in fees:
                JobPostFee.objects.create(
                    job_post=job_post,
                    **fee,
                )

            for education in educations:
                JobPostEducation.objects.create(
                    job_post=job_post,
                    **education,
                )

        # The notification total is derived from its individual post vacancies.
        cls.sync_total_vacancies(job)

    @classmethod
    def replace_job_posts(cls, job, posts):
        # Replace existing posts and their fees.
        job.posts.all().delete()

        cls.create_job_posts(job, posts)

    @staticmethod
    def replace_vacancy_breakdowns(job, breakdowns):
        job.vacancy_breakdowns.all().delete()

        for breakdown in breakdowns:
            JobVacancyBreakdown.objects.create(
                job=job,
                **breakdown,
            )

    @transaction.atomic
    def create(self, validated_data):
        breakdowns = validated_data.pop("vacancy_breakdowns", [])
        posts = validated_data.pop("posts", [])

        job = JobDetails.objects.create(**validated_data)

        self.replace_vacancy_breakdowns(job, breakdowns)
        self.create_job_posts(job, posts)

        return job

    @transaction.atomic
    def update(self, instance, validated_data):
        breakdowns = validated_data.pop("vacancy_breakdowns", None)
        posts = validated_data.pop("posts", None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        instance.save()

        if breakdowns is not None:
            self.replace_vacancy_breakdowns(instance, breakdowns)

        if posts is not None:
            self.replace_job_posts(instance, posts)

        return instance


class SchemeBenefitSerializer(serializers.Serializer):
    name_en = serializers.CharField(max_length=240, required=False, allow_blank=True)
    name_mr = serializers.CharField(max_length=240, required=False, allow_blank=True)
    name_hi = serializers.CharField(max_length=240, required=False, allow_blank=True)
    value_en = serializers.CharField(max_length=500, required=False, allow_blank=True)
    value_mr = serializers.CharField(max_length=500, required=False, allow_blank=True)
    value_hi = serializers.CharField(max_length=500, required=False, allow_blank=True)

    def validate(self, attrs):
        for field in ("name", "value"):
            if not any(attrs.get(f"{field}_{language}", "").strip() for language in ("en", "mr", "hi")):
                raise serializers.ValidationError(f"Enter a benefit {field} in at least one language.")
        return attrs


class SchemeDetailsSerializer(serializers.ModelSerializer):
    benefit_rows = SchemeBenefitSerializer(many=True, required=False, max_length=100)

    class Meta:
        model = SchemeDetails
        exclude = ("id", "post", "created_at", "updated_at")


class ExaminationNamedRowSerializer(serializers.ModelSerializer):
    def validate(self, attrs):
        if not any(attrs.get(f"name_{language}", "").strip() for language in ("en", "mr", "hi")):
            raise serializers.ValidationError({"name_en": "Enter a name in at least one language."})
        return attrs


class ExaminationSubjectSerializer(ExaminationNamedRowSerializer):
    marks = serializers.DecimalField(max_digits=8, decimal_places=2, min_value=0, allow_null=True, required=False)

    class Meta:
        model = ExaminationSubject
        fields = ("name_en", "name_mr", "name_hi", "questions", "marks", "sort_order")


class ExaminationGroupSerializer(ExaminationNamedRowSerializer):
    subjects = ExaminationSubjectSerializer(many=True, required=False)

    class Meta:
        model = ExaminationGroup
        fields = ("name_en", "name_mr", "name_hi", "qualification_en", "qualification_mr", "qualification_hi", "duration_minutes", "sort_order", "subjects")


class ExaminationFeeSerializer(ExaminationNamedRowSerializer):
    amount = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=0, allow_null=True, required=False)

    class Meta:
        model = ExaminationFee
        fields = ("name_en", "name_mr", "name_hi", "amount", "description_en", "description_mr", "description_hi", "sort_order")


class ExaminationDetailsSerializer(serializers.ModelSerializer):
    groups = ExaminationGroupSerializer(many=True, required=False)
    fees = ExaminationFeeSerializer(many=True, required=False)

    class Meta:
        model = ExaminationDetails
        exclude = ("id", "post", "created_at", "updated_at")

    @staticmethod
    def replace_groups(examination, groups):
        examination.groups.all().delete()
        for row in groups:
            subjects = row.pop("subjects", [])
            group = ExaminationGroup.objects.create(examination=examination, **row)
            ExaminationSubject.objects.bulk_create([
                ExaminationSubject(group=group, **subject) for subject in subjects
            ])

    @staticmethod
    def replace_fees(examination, fees):
        examination.fees.all().delete()
        ExaminationFee.objects.bulk_create([
            ExaminationFee(examination=examination, **row) for row in fees
        ])


class AdmitCardDetailsSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdmitCardDetails
        exclude = ("id", "post", "created_at", "updated_at")


class ResultDetailsSerializer(serializers.ModelSerializer):
    class Meta:
        model = ResultDetails
        exclude = ("id", "post", "created_at", "updated_at")


class GuideSectionTextSerializer(serializers.Serializer):
    title_en = serializers.CharField(max_length=240, required=False, allow_blank=True)
    title_mr = serializers.CharField(max_length=240, required=False, allow_blank=True)
    title_hi = serializers.CharField(max_length=240, required=False, allow_blank=True)
    body_en = serializers.CharField(max_length=12000, required=False, allow_blank=True)
    body_mr = serializers.CharField(max_length=12000, required=False, allow_blank=True)
    body_hi = serializers.CharField(max_length=12000, required=False, allow_blank=True)


class GuideSectionItemSerializer(GuideSectionTextSerializer):
    image_url = serializers.URLField(max_length=1000, required=False, allow_blank=True)

    def validate_image_url(self, value):
        if value and not value.lower().startswith("https://"):
            # Local uploaded images can be previewed on the development API.
            from urllib.parse import urlsplit
            parsed = urlsplit(value)
            if not (parsed.scheme == "http" and parsed.hostname in {"localhost", "127.0.0.1", "::1"}
                    and not parsed.username and not parsed.password
                    and parsed.path.startswith("/api/v1/portal/article-images/")):
                raise serializers.ValidationError("Use an HTTPS image URL.")
        return value


class GuideTableRowSerializer(serializers.Serializer):
    cells = GuideSectionTextSerializer(many=True, max_length=8)


def guide_has_text(data, fields=("title", "body")):
    return any(data.get(f"{field}_{language}", "").strip()
               for field in fields for language in ("en", "mr", "hi"))


class GuideSectionSerializer(GuideSectionTextSerializer):
    id = serializers.RegexField(r"^[a-zA-Z0-9_-]{1,64}$")
    type = serializers.ChoiceField(choices=["text","steps","bullets","table","image","gallery","info","tips","warning","checklist","comparison","troubleshooting"])
    items = GuideSectionItemSerializer(many=True, required=False, max_length=50)
    columns = GuideSectionTextSerializer(many=True, required=False, max_length=8)
    rows = GuideTableRowSerializer(many=True, required=False, max_length=50)

    def validate(self, attrs):
        kind = attrs["type"]
        items = attrs.get("items", [])
        columns = attrs.get("columns", [])
        rows = attrs.get("rows", [])
        if kind in ("table", "comparison"):
            if not columns or not rows or any(len(row["cells"]) != len(columns) for row in rows):
                raise serializers.ValidationError("Add table columns and rows with matching cell counts.")
            if not any(guide_has_text(cell, ("body",)) for row in rows for cell in row["cells"]):
                raise serializers.ValidationError("Enter at least one table cell value.")
        elif kind in ("steps", "bullets", "checklist", "troubleshooting", "image", "gallery"):
            if not items:
                raise serializers.ValidationError("Add at least one section item.")
            if kind == "image" and len(items) != 1:
                raise serializers.ValidationError("An image section accepts one image.")
            for item in items:
                if kind in ("image", "gallery"):
                    if not item.get("image_url") or not guide_has_text(item, ("title",)):
                        raise serializers.ValidationError("Each image needs an HTTPS URL and an accessible title.")
                elif kind == "troubleshooting":
                    if not guide_has_text(item, ("title",)) or not guide_has_text(item, ("body",)):
                        raise serializers.ValidationError("Enter both the problem and its solution.")
                elif not guide_has_text(item):
                    raise serializers.ValidationError("Enter a title or description for every item.")
        elif not guide_has_text(attrs, ("body",)):
            raise serializers.ValidationError("Enter section text in at least one language.")
        return attrs


class ArticleGuideDetailsSerializer(serializers.ModelSerializer):
    sections = GuideSectionSerializer(many=True, required=False, max_length=40)

    def validate_sections(self, sections):
        ids = [section["id"] for section in sections]
        if len(ids) != len(set(ids)):
            raise serializers.ValidationError("Guide section IDs must be unique.")
        return sections

    class Meta:
        model = ArticleGuideDetails
        exclude = ("id", "post", "created_at", "updated_at")


class VideoDetailsSerializer(serializers.ModelSerializer):
    # A video post can be saved as a draft before its media URL is ready.
    # Keep the field in the payload, but accept an empty value during draft editing.
    video_url = serializers.URLField(required=False, allow_blank=True)
    upload_date = serializers.DateField(required=False, allow_null=True, input_formats=["iso-8601"])
    upload_datetime = serializers.CharField(required=False, allow_blank=True, max_length=40)

    def validate_upload_datetime(self, value):
        from .video_dates import verified_video_timestamp
        if value and not verified_video_timestamp(value):
            raise serializers.ValidationError("Enter a verified ISO 8601 timestamp with timezone, not a future or guessed time.")
        return value

    def validate(self, attrs):
        if attrs.get("upload_datetime"):
            from .video_dates import verified_video_timestamp
            stamp = verified_video_timestamp(attrs["upload_datetime"])
            if stamp is None:
                raise serializers.ValidationError({"upload_datetime": "Invalid original publication timestamp."})
            if attrs.get("upload_date") and attrs["upload_date"] != stamp.date():
                raise serializers.ValidationError({"upload_date": "Date must match the provider timestamp in its supplied timezone."})
            attrs["upload_date"] = stamp.date()
        return attrs

    def validate_upload_date(self, value):
        if value is not None and value > timezone.localdate():
            raise serializers.ValidationError("Original video publication date cannot be in the future.")
        return value

    class Meta:
        model = VideoDetails
        exclude = ("id", "post", "created_at", "updated_at")


class ToolDetailsSerializer(serializers.ModelSerializer):
    tool_key = serializers.SlugField(
        max_length=120,
        required=False,
        allow_blank=True,
        allow_null=True,
    )

    def validate_tool_key(self, value):
        if value and value not in ("age", "passport-photo", "signature", "image-compressor", "image-converter", "image-resizer", "passport-sheet", "background-remover", "document-scanner", "image-to-pdf", "qr-code", "pdf-compressor", "pdf-resizer", "pdf-unlock", "pdf-protect", "pdf-merge", "pdf-split", "pdf-rotate", "pdf-remove-pages", "pdf-organizer", "document-generator"):
            raise serializers.ValidationError("Only registered tool implementations are accepted.")
        return value or None

    def validate_configuration(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("Tool configuration must be an object.")
        if value.get("display_mode", "page") not in ("page", "both"):
            raise serializers.ValidationError("Select Page Only or Page + Modal.")
        if "instructions" in value:
            instructions = value["instructions"]

            def valid_text(text):
                return isinstance(text, dict) and all(
                    key in ("en", "mr", "hi") and isinstance(content, str)
                    for key, content in text.items()
                )

            if not isinstance(instructions, dict) or set(instructions) - {"steps", "guidelines", "note"}:
                raise serializers.ValidationError("Instructions must be an object containing steps, guidelines and note.")
            steps = instructions.get("steps", [])
            guidelines = instructions.get("guidelines", [])
            if not isinstance(steps, list) or not all(
                isinstance(step, dict) and set(step) == {"title", "description"}
                and valid_text(step["title"]) and valid_text(step["description"])
                for step in steps
            ):
                raise serializers.ValidationError("Each instruction step requires translated title and description objects.")
            if not isinstance(guidelines, list) or not all(valid_text(item) for item in guidelines):
                raise serializers.ValidationError("Guidelines must be a list of translated text objects.")
            if not valid_text(instructions.get("note", {})):
                raise serializers.ValidationError("The note must be a translated text object.")
        return value

    def validate(self, attrs):
        if attrs.get("tool_key") == "age" and attrs.get("tool_type", "calculator") != "calculator":
            raise serializers.ValidationError({"tool_type": "Age Calculator requires Calculator type."})
        if attrs.get("tool_key") == "passport-photo" and attrs.get("tool_type") != "generator":
            raise serializers.ValidationError({"tool_type": "Passport Size Photo Maker requires Generator type."})
        if attrs.get("tool_key") == "signature" and attrs.get("tool_type") != "generator":
            raise serializers.ValidationError({"tool_type": "Signature Resizer requires Generator type."})
        image_tool_types = {
            "image-compressor": "converter",
            "image-converter": "converter",
            "image-resizer": "converter",
            "passport-sheet": "generator",
            "background-remover": "converter",
            "document-scanner": "converter",
            "image-to-pdf": "converter",
            "qr-code": "generator",
            "pdf-compressor": "converter",
            "pdf-resizer": "converter",
            "pdf-unlock": "converter",
            "pdf-protect": "converter",
            "pdf-merge": "converter",
            "pdf-split": "converter",
            "pdf-rotate": "converter",
            "pdf-remove-pages": "converter",
            "pdf-organizer": "converter",
            "document-generator": "generator",
        }
        expected = image_tool_types.get(attrs.get("tool_key"))
        if expected and attrs.get("tool_type") != expected:
            raise serializers.ValidationError({"tool_type": f"This tool requires {expected} type."})
        return attrs

    class Meta:
        model = ToolDetails
        exclude = ("id", "post", "created_at", "updated_at")


DETAIL_SERIALIZERS = {
    "job_details": JobDetailsSerializer,
    "scheme_details": SchemeDetailsSerializer,
    "examination_details": ExaminationDetailsSerializer,
    "admit_card_details": AdmitCardDetailsSerializer,
    "result_details": ResultDetailsSerializer,
    "article_guide_details": ArticleGuideDetailsSerializer,
    "video_details": VideoDetailsSerializer,
    "tool_details": ToolDetailsSerializer,
}


class PostListSerializer(serializers.ListSerializer):
    def to_representation(self, data):
        posts = list(data.all() if hasattr(data, "all") else data)
        if not (
            self.child.context.get("ssr_public_listing", False)
            or self.child.context.get("search_public_listing", False)
        ):
            self.child.load_outgoing_relations(posts)
            self.child.load_listing_neighbours(posts)
            if not self.child.context.get("include_unpublished_relations", False):
                self.child.load_listing_workflow_metadata(posts)
        return super().to_representation(posts)


class PostSerializer(ContentVersionMixin, serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    content_version = serializers.SerializerMethodField()
    working_version = serializers.SerializerMethodField()
    important_links = PostLinkSerializer(many=True, read_only=True)
    faqs = serializers.SerializerMethodField()
    required_documents = PostRequiredDocumentSerializer(many=True, read_only=True)
    photo_requirements = PostPhotoRequirementSerializer(many=True, read_only=True)
    signature_requirements = PostSignatureRequirementSerializer(many=True, read_only=True)
    important_dates = PostDateSerializer(many=True, read_only=True)
    resources = PostResourceSerializer(many=True, read_only=True)
    related_posts = serializers.SerializerMethodField()
    workflow_connections = serializers.SerializerMethodField()
    users_count = serializers.IntegerField(read_only=True, default=0)
    has_unpublished_changes = serializers.BooleanField(read_only=True, default=False)
    latest_version_number = serializers.IntegerField(read_only=True, allow_null=True)
    latest_version_updated_at = serializers.DateTimeField(read_only=True, allow_null=True)
    published_version_number = serializers.IntegerField(read_only=True, allow_null=True)

    job_details = serializers.SerializerMethodField()
    scheme_details = serializers.SerializerMethodField()
    examination_details = serializers.SerializerMethodField()
    admit_card_details = serializers.SerializerMethodField()
    result_details = serializers.SerializerMethodField()
    article_guide_details = serializers.SerializerMethodField()
    video_details = serializers.SerializerMethodField()
    tool_details = serializers.SerializerMethodField()

    class Meta:
        model = Post
        list_serializer_class = PostListSerializer
        fields = (
            "id",
            "category",
            "organization_type",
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
            "location",
            "state",
            "country",
            "featured_image_url",
            "start_date",
            "end_date",
            "event_date",
            "default_language",
            "status",
            "submitted_at",
            "reviewed_at",
            "approved_at",
            "scheduled_at",
            "published_at",
            "meta_title_en",
            "meta_title_mr",
            "meta_title_hi",
            "meta_description_en",
            "meta_description_mr",
            "meta_description_hi",
            "meta_keywords",
            "comments_enabled",
            "reactions_enabled",
            "views_count",
            "unique_visitors_count",
            "users_count",
            "has_unpublished_changes",
            "latest_version_number",
            "latest_version_updated_at",
            "published_version_number",
            "content_version", "working_version",
            "likes_count",
            "dislikes_count",
            "comments_count",
            "saves_count",
            "shares_count",
            "is_featured",
            "is_active",
            "important_links",
            "faqs",
            "required_documents",
            "photo_requirements",
            "signature_requirements",
            "important_dates",
            "resources",
            "related_posts",
            "workflow_connections",
            "job_details",
            "scheme_details",
            "examination_details",
            "admit_card_details",
            "result_details",
            "article_guide_details",
            "video_details",
            "tool_details",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields

    def get_fields(self):
        fields = super().get_fields()
        if self.context.get("compact_public_listing", False):
            # Keep all listing metadata, filters and related workflow fields.
            # Full-text search continues to use the original full contract.
            for key in (
                "body_en", "body_mr", "body_hi", "faqs",
                "required_documents", "photo_requirements",
                "signature_requirements", "resources",
            ):
                fields.pop(key, None)
        if (
            self.context.get("ssr_public_listing", False)
            or self.context.get("search_public_listing", False)
        ):
            # SSR and browser search listings do not render workflow graphs.
            # Avoid serializing related-post trees that are only needed on detail pages.
            fields.pop("related_posts", None)
            fields.pop("workflow_connections", None)
        if self.context.get("search_public_listing", False):
            # Search cards need the public identity, summary, dates, tags and
            # primary links—not editorial/workflow counters or full article data.
            for key in (
                "body_en", "body_mr", "body_hi", "faqs",
                "required_documents", "photo_requirements",
                "signature_requirements", "resources",
                "submitted_at", "reviewed_at", "approved_at", "scheduled_at",
                "meta_title_en", "meta_title_mr", "meta_title_hi",
                "meta_description_en", "meta_description_mr", "meta_description_hi",
                "has_unpublished_changes", "latest_version_number",
                "latest_version_updated_at", "published_version_number",
                "content_version", "working_version", "likes_count",
                "dislikes_count", "comments_count", "saves_count", "shares_count",
                "users_count", "unique_visitors_count", "is_featured", "is_active",
                "scheme_details", "examination_details", "admit_card_details",
                "result_details", "article_guide_details", "tool_details",
            ):
                fields.pop(key, None)
        return fields

    def _get_detail(self, obj, related_name, serializer_class):
        try:
            detail = getattr(obj, related_name)
        except (
            AttributeError,
            JobDetails.DoesNotExist,
            SchemeDetails.DoesNotExist,
            ExaminationDetails.DoesNotExist,
            AdmitCardDetails.DoesNotExist,
            ResultDetails.DoesNotExist,
            ArticleGuideDetails.DoesNotExist,
            VideoDetails.DoesNotExist,
            ToolDetails.DoesNotExist,
        ):
            return None
        # All rows of one SSR listing share the same read-only projection.
        # Reuse bound field definitions, not serialized values or model instances.
        ssr = self.context.get("ssr_public_listing", False)
        if ssr:
            cache = self.__dict__.setdefault("_ssr_detail_serializers", {})
            if related_name in cache:
                return cache[related_name].to_representation(detail)
        serializer = serializer_class(None if ssr else detail, context=self.context)
        if self.context.get("compact_public_listing", False):
            # Do not remove fields used by listing filters or link selection.
            # Retain the job structure until browser search is decoupled.
            omit = {
                "article_guide_details": ("sections",),
                "scheme_details": (
                    "benefits", "eligibility", "residence_requirements",
                    "exclusions", "required_documents", "application_process",
                    "selection_process", "disbursement", "renewal_process",
                    "instructions", "office_details", "benefit_rows",
                ),
                "examination_details": (
                    "eligibility", "application_fees", "application_process",
                    "examination_centres", "exam_pattern", "syllabus",
                    "instructions", "groups", "fees",
                ),
                "admit_card_details": (
                    "required_credentials", "download_instructions",
                    "important_instructions",
                ),
                "result_details": (
                    "required_credentials", "download_instructions", "instructions",
                ),
            }.get(related_name, ())
            for key in omit:
                for suffix in ("", "_en", "_mr", "_hi"):
                    serializer.fields.pop(key + suffix, None)
        if ssr:
            cache[related_name] = serializer
            return serializer.to_representation(detail)
        return serializer.data

    def get_job_details(self, obj):
        if self.context.get("search_public_listing", False):
            # Search cards use only the shared recruitment summary. Per-post
            # vacancy/fee/education trees remain available on full post pages.
            detail = getattr(obj, "job_details", None)
            data = None if detail is None else {
                "department": detail.department,
                "designation": detail.designation,
                "advertisement_no": detail.advertisement_no,
                "total_vacancies": detail.total_vacancies,
                "post_details": detail.post_details,
                "educational_qualification": detail.educational_qualification,
                "age_criteria_type": detail.age_criteria_type,
                "age_min": detail.age_min,
                "age_max": detail.age_max,
                "age_as_on_date": detail.age_as_on_date,
                "eligible_dob_from": detail.eligible_dob_from,
                "eligible_dob_to": detail.eligible_dob_to,
                "age_limit_note_en": detail.age_limit_note_en,
                "age_limit_note_mr": detail.age_limit_note_mr,
                "age_limit_note_hi": detail.age_limit_note_hi,
                "application_fee": detail.application_fee,
                "application_fee_note_en": detail.application_fee_note_en,
                "application_fee_note_mr": detail.application_fee_note_mr,
                "application_fee_note_hi": detail.application_fee_note_hi,
                "application_mode": detail.application_mode,
                "apply_url": detail.apply_url,
                "official_notification_url": detail.official_notification_url,
                "official_website": detail.official_website,
                "applications_open": detail.applications_open,
            }
        elif self.context.get("ssr_public_listing", False):
            # The initial catalogue discards job_details after extracting
            # the official link. Keep its link precedence and deadline status.
            detail = getattr(obj, "job_details", None)
            data = None if detail is None else {
                "apply_url": detail.apply_url,
                "official_notification_url": detail.official_notification_url,
                "official_website": detail.official_website,
                "applications_open": detail.applications_open,
                "total_vacancies": detail.total_vacancies,
            }
        else:
            data = self._get_detail(obj, "job_details", JobDetailsSerializer)
        if (data and data.get("applications_open") and obj.status == Post.Status.PUBLISHED
                and obj.is_active and application_expired(obj)):
            data["applications_open"] = False
        return data

    def get_scheme_details(self, obj):
        return self._get_detail(obj, "scheme_details", SchemeDetailsSerializer)

    def get_examination_details(self, obj):
        return self._get_detail(
            obj, "examination_details", ExaminationDetailsSerializer
        )

    def get_admit_card_details(self, obj):
        return self._get_detail(obj, "admit_card_details", AdmitCardDetailsSerializer)

    def get_result_details(self, obj):
        return self._get_detail(obj, "result_details", ResultDetailsSerializer)

    def get_article_guide_details(self, obj):
        return self._get_detail(
            obj, "article_guide_details", ArticleGuideDetailsSerializer
        )

    def get_video_details(self, obj):
        return self._get_detail(obj, "video_details", VideoDetailsSerializer)

    def get_tool_details(self, obj):
        return self._get_detail(obj, "tool_details", ToolDetailsSerializer)

    def get_faqs(self, obj):
        static_rows = list(PostFAQSerializer(
            obj.faqs.all(),
            many=True,
            context=self.context,
        ).data)

        request = self.context.get("request")
        viewer_auth_id = ""
        if request and getattr(request.user, "is_authenticated", False):
            viewer_auth_id = str(request.user.id)

        question_rows = []
        questions = sorted(
            obj.questions.all(),
            key=lambda item: (item.created_at, item.pk),
        )
        for question in questions:
            answer = (question.answer or "").strip()
            prompt = (question.question or "").strip()
            if not prompt:
                continue

            is_mine = bool(viewer_auth_id and viewer_auth_id == question.user_auth_id)
            if not answer:
                if not is_mine:
                    continue
                question_rows.append({
                    "id": -question.pk,
                    "question_en": prompt,
                    "question_mr": prompt,
                    "question_hi": prompt,
                    "answer_en": "",
                    "answer_mr": "",
                    "answer_hi": "",
                    "sort_order": len(question_rows),
                    "is_active": True,
                    "status": "under_review",
                    "visibility": question.answer_visibility,
                    "author_name": question.author_name or "Member",
                    "is_mine": True,
                    "helpful_count": 0,
                })
                continue

            if question.answer_visibility == "hidden":
                continue
            if question.answer_visibility == "private" and not is_mine:
                continue
            helpful_count = getattr(question, "serialized_helpful_count", None)
            if helpful_count is None:
                helpful_count = question.helpful_votes.count()
            question_rows.append({
                "id": -question.pk,
                "question_en": prompt,
                "question_mr": prompt,
                "question_hi": prompt,
                "answer_en": answer,
                "answer_mr": answer,
                "answer_hi": answer,
                "sort_order": len(question_rows),
                "is_active": True,
                "visibility": question.answer_visibility,
                "author_name": question.author_name or "Member",
                "is_mine": is_mine,
                "helpful_count": helpful_count,
            })

        # Community questions and answers appear before editor-authored FAQs.
        return question_rows + static_rows

    def get_workflow_connections(self, obj):
        # Reverse links are read-only and excluded from writable draft snapshots.
        if not self.context.get("include_unpublished_relations", False):
            return []
        return [{"direction": direction, "post": {
            "id": target.pk, "title_en": target.title_en, "slug": target.slug,
            "category": {"slug": target.category.slug}, "status": target.status,
        }} for target, direction, _ in self._workflow_neighbours(
            obj, public=False, cache=self.context.setdefault("workflow_neighbour_cache", {}),
        )]

    @staticmethod
    def _load_workflow_neighbours(posts, public, cache):
        """Load adjacency for the requested roots, without expanding unrelated nodes."""
        missing = {post.pk: post for post in posts
                   if post.category.slug in WORKFLOW_CATEGORY_RANKS and (post.pk, public) not in cache}
        if not missing:
            return
        grouped = {pk: [] for pk in missing}
        links = PostRelation.objects.filter(
            Q(source_post_id__in=missing) | Q(target_post_id__in=missing),
            relation_type__in=WORKFLOW_RELATION_TYPES,
        ).select_related(
            "source_post", "source_post__category", "source_post__tool_details", "source_post__video_details",
            "target_post", "target_post__category", "target_post__tool_details", "target_post__video_details",
        ).only(
            "id", "source_post", "target_post", "relation_type", "sort_order",
            *_related_post_projection("source_post", "target_post"),
        ).order_by("sort_order", "id")
        for relation in links:
            if relation.source_post_id in grouped:
                grouped[relation.source_post_id].append(relation)
            if relation.target_post_id in grouped:
                grouped[relation.target_post_id].append(relation)
        for pk, post in missing.items():
            category = post.category.slug
            # Preserve outgoing-before-incoming precedence for reciprocal links.
            grouped[pk].sort(key=lambda relation: relation.source_post_id != pk)
            seen = set()
            neighbours = []
            for relation in grouped[pk]:
                target = relation.target_post if relation.source_post_id == pk else relation.source_post
                target_category = target.category.slug
                if public and (
                    not target.is_active or target.status != Post.Status.PUBLISHED
                    or not target.published_at or not target.category.is_active
                ):
                    continue
                if (category, target_category) not in WORKFLOW_CATEGORY_PAIRS and (target_category, category) not in WORKFLOW_CATEGORY_PAIRS:
                    continue
                if target.pk == pk or target.pk in seen:
                    continue
                seen.add(target.pk)
                neighbours.append((target, "parent" if WORKFLOW_CATEGORY_RANKS[target_category] < WORKFLOW_CATEGORY_RANKS[category] else "child", relation.sort_order))
            cache[pk, public] = tuple(neighbours)

    @staticmethod
    def _workflow_neighbours(obj, public=True, cache=None):
        if cache is None:
            cache = {}
        PostSerializer._load_workflow_neighbours([obj], public, cache)
        return list(cache.get((obj.pk, public), ()))

    def load_listing_neighbours(self, posts):
        cache = self.context.setdefault("workflow_neighbour_cache", {})
        public = not self.context.get("include_unpublished_relations", False)
        self._load_workflow_neighbours(posts, public, cache)

    def load_listing_workflow_metadata(self, posts):
        """Batch public related summaries across the page, not once per exam."""
        cache = self.context.setdefault("workflow_neighbour_cache", {})
        outgoing = self.context.get("workflow_outgoing_cache", {})
        related = []
        admit_parents = []
        for post in posts:
            related.extend(relation.target_post for relation in outgoing.get(post.pk, ()))
            neighbours = cache.get((post.pk, True), ())
            related.extend(target for target, _, _ in neighbours)
            if post.category.slug == "results":
                admit_parents.extend(
                    target for target, direction, _ in neighbours
                    if direction == "parent" and target.category.slug == "admit-cards"
                )
        self._load_workflow_neighbours(admit_parents, True, cache)
        for admit in admit_parents:
            related.extend(
                target for target, direction, _ in cache.get((admit.pk, True), ())
                if direction == "parent" and target.category.slug == "exams"
            )

        # Keep all object instances: the same database row can appear through
        # several edges. Django prefetch attaches metadata to each instance.
        exams = [post for post in related if post.category.slug == "exams"
                 and post.status == Post.Status.PUBLISHED and post.published_at
                 and post.is_active and post.category.is_active]
        self._load_workflow_neighbours(exams, True, cache)
        admit_children = [
            child for exam in exams
            for child, direction, _ in cache.get((exam.pk, True), ())
            if direction == "child" and child.category.slug == "admit-cards"
        ]
        # Root exam lists also expose result grandchildren in related_posts.
        admit_children.extend(
            child for post in posts if post.category.slug == "exams"
            for child, direction, _ in cache.get((post.pk, True), ())
            if direction == "child" and child.category.slug == "admit-cards"
        )
        self._load_workflow_neighbours(admit_children, True, cache)
        related.extend(child for exam in exams
                       for child, direction, _ in cache.get((exam.pk, True), ())
                       if direction == "child")
        related.extend(target for admit in admit_children
                       for target, direction, _ in cache.get((admit.pk, True), ())
                       if direction == "child" and target.category.slug == "results")

        if exams:
            prefetch_related_objects(exams, "examination_details")
        updates = [post for post in related if post.category.slug in ("admit-cards", "results")
                   and post.status == Post.Status.PUBLISHED and post.published_at
                   and post.is_active and post.category.is_active]
        RelatedPostSerializer._load_workflow_metadata(exams + updates)

    def _outgoing_relations(self, queryset):
        relations = queryset.select_related(
            "target_post", "target_post__category", "target_post__tool_details", "target_post__video_details"
        ).only(
            "id", "source_post", "target_post", "relation_type", "sort_order",
            *_related_post_projection("target_post"),
        )
        if self.context.get("include_unpublished_relations", False):
            # Keep existing selected exam and tool relationships editable.
            relations = relations.filter(Q(target_post__is_active=True) | Q(relation_type__in=("tool", "job", "examination", "admit_card", "result")) | Q(source_post__category__slug="exams"))
        else:
            relations = relations.filter(
                target_post__is_active=True,
                target_post__status=Post.Status.PUBLISHED,
                target_post__published_at__isnull=False,
            ).filter(~Q(relation_type=PostRelation.RelationType.TOOL) | Q(target_post__category__is_active=True))
        return relations.order_by("sort_order", "id")

    def load_outgoing_relations(self, posts):
        cache = self.context.setdefault("workflow_outgoing_cache", {})
        missing = {post.pk for post in posts if post.pk not in cache}
        if not missing:
            return
        cache.update({pk: [] for pk in missing})
        for relation in self._outgoing_relations(PostRelation.objects.filter(source_post_id__in=missing)):
            cache[relation.source_post_id].append(relation)

    def get_related_posts(self, obj):
        cache = self.context.get("workflow_outgoing_cache", {})
        relations = cache.get(obj.pk)
        if relations is None:
            relations = self._outgoing_relations(obj.outgoing_relations.all())
        rows = [
            {
                "relation_type": relation.relation_type,
                "sort_order": relation.sort_order,
                "post": RelatedPostSerializer(
                    relation.target_post, context=self.context
                ).data,
            }
            for relation in relations
        ]
        if self.context.get("include_unpublished_relations", False):
            return rows
        reverse_types = {"jobs": "job", "exams": "examination", "admit-cards": "admit_card", "results": "result"}
        category = obj.category.slug
        if category not in reverse_types:
            return rows
        rows = [row for row in rows if row["post"]["category"]["slug"] not in reverse_types or row["post"]["category"].get("is_active", True)]
        seen = {row["post"]["id"] for row in rows}
        cache = self.context.setdefault("workflow_neighbour_cache", {})
        neighbours = self._workflow_neighbours(obj, cache=cache)
        # A result may select its admit card as the only parent. Expose it on
        # the examination as a public descendant, without writing another link.
        if category == "exams":
            self._load_workflow_neighbours(
                [child for child, direction, _ in neighbours
                 if direction == "child" and child.category.slug == "admit-cards"],
                True, cache,
            )
            for child, direction, _ in list(neighbours):
                if direction == "child" and child.category.slug == "admit-cards":
                    neighbours.extend((target, child_direction, order)
                                      for target, child_direction, order in self._workflow_neighbours(child, cache=cache)
                                      if child_direction == "child" and target.category.slug == "results")
        # Results linked only to an admit card still need the public parent
        # examination. Resolve it through the existing published-only graph.
        if category == "results":
            admit_parents = [
                target for target, direction, _ in neighbours
                if direction == "parent" and target.category.slug == "admit-cards"
            ]
            self._load_workflow_neighbours(admit_parents, True, cache)
            for admit in admit_parents:
                neighbours.extend(
                    (target, direction, order)
                    for target, direction, order in self._workflow_neighbours(admit, cache=cache)
                    if direction == "parent" and target.category.slug == "exams"
                )
        for target, _, sort_order in neighbours:
            if target.pk in seen:
                continue
            seen.add(target.pk)
            rows.append({"relation_type": reverse_types[target.category.slug], "sort_order": sort_order,
                         "post": RelatedPostSerializer(target, context=self.context).data})
        return rows


class PostWriteSerializer(serializers.ModelSerializer):
    """Admin-facing post writer with optional category-specific detail objects."""

    important_links = PostLinkSerializer(many=True, required=False)
    faqs = PostFAQSerializer(many=True, required=False)
    required_documents = PostRequiredDocumentSerializer(many=True, required=False)
    photo_requirements = PostPhotoRequirementSerializer(many=True, required=False)
    signature_requirements = PostSignatureRequirementSerializer(many=True, required=False)
    important_dates = PostDateSerializer(many=True, required=False)
    resources = PostResourceSerializer(many=True, required=False)
    related_posts = PostRelationSerializer(
        source="outgoing_relations", many=True, required=False
    )

    job_details = JobDetailsSerializer(required=False)
    scheme_details = SchemeDetailsSerializer(required=False)
    examination_details = ExaminationDetailsSerializer(required=False)
    admit_card_details = AdmitCardDetailsSerializer(required=False)
    result_details = ResultDetailsSerializer(required=False)
    article_guide_details = ArticleGuideDetailsSerializer(required=False)
    video_details = VideoDetailsSerializer(required=False)
    tool_details = ToolDetailsSerializer(required=False)

    class Meta:
        model = Post
        fields = (
            "id",
            "status",
            "updated_at",
            "organization_type",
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
            "location",
            "state",
            "country",
            "featured_image_url",
            "start_date",
            "end_date",
            "event_date",
            "default_language",
            "meta_title_en",
            "meta_title_mr",
            "meta_title_hi",
            "meta_description_en",
            "meta_description_mr",
            "meta_description_hi",
            "meta_keywords",
            "comments_enabled",
            "reactions_enabled",
            "is_featured",
            "is_active",
            "important_links",
            "faqs",
            "required_documents",
            "photo_requirements",
            "signature_requirements",
            "important_dates",
            "resources",
            "related_posts",
            "job_details",
            "scheme_details",
            "examination_details",
            "admit_card_details",
            "result_details",
            "article_guide_details",
            "video_details",
            "tool_details",
        )
        read_only_fields = ("id", "status", "updated_at")

    def validate_slug(self, value):
        queryset = Post.objects.filter(slug=value)
        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError("This slug is already in use.")
        return value

    def validate(self, attrs):
        start_date = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end_date = attrs.get("end_date", getattr(self.instance, "end_date", None))
        if start_date and end_date and end_date < start_date:
            raise serializers.ValidationError(
                {"end_date": "End date cannot be earlier than start date."}
            )

        tool_ids = set()
        suggested_count = 0
        seen_relations = set()
        expected_categories = {"job": "jobs", "examination": "exams", "admit_card": "admit-cards", "result": "results"}
        for relation in attrs.get("outgoing_relations", []):
            target = relation["target_post"]
            relation_type = relation.get("relation_type", "related")
            if self.instance and target.pk == self.instance.pk:
                raise serializers.ValidationError({"related_posts": "A post cannot link to itself."})
            if relation_type == "suggested":
                suggested_count += 1
                if suggested_count > 8:
                    raise serializers.ValidationError({"related_posts": "Select at most eight suggested posts."})
                if target.pk not in self.context.get("batch_draft_ids", set()) and (not target.is_active or target.status != Post.Status.PUBLISHED or not target.published_at or not target.category.is_active):
                    raise serializers.ValidationError({"related_posts": "Suggested posts must be active and published."})
            pair = (target.pk, relation_type)
            if pair in seen_relations:
                raise serializers.ValidationError({"related_posts": "Duplicate post relationship."})
            seen_relations.add(pair)
            if relation_type in expected_categories and target.category.slug != expected_categories[relation_type]:
                raise serializers.ValidationError({"related_posts": "Linked post category does not match its relationship type."})
            if relation.get("relation_type") != PostRelation.RelationType.TOOL:
                continue
            target = relation["target_post"]
            if target.category.slug != "tools":
                raise serializers.ValidationError({"related_posts": "Linked tools must belong to the Tools category."})
            if self.instance and target.pk == self.instance.pk:
                raise serializers.ValidationError({"related_posts": "A post cannot link to itself."})
            if target.pk in tool_ids:
                raise serializers.ValidationError({"related_posts": "The same tool cannot be linked twice."})
            tool_ids.add(target.pk)

        if "outgoing_relations" in attrs:
            kind = self.instance.category.slug if self.instance else None
            if not kind:
                view = self.context.get("view")
                kind = getattr(view, "kwargs", {}).get("kind")
                kind = {"examination": "exams", "admit-card": "admit-cards"}.get(kind, kind)
            if not kind:
                kind = next((category for detail, category in (
                    ("examination_details", "exams"), ("admit_card_details", "admit-cards"),
                    ("result_details", "results"), ("job_details", "jobs"),
                ) if detail in attrs), None)
            parent_types = {"exams": {"job"}, "admit-cards": {"examination"},
                            "results": {"admit_card", "examination"}}.get(kind, set())
            if parent_types:
                selected = [row for row in attrs["outgoing_relations"] if row.get("relation_type") in parent_types]
                existing = set(self.instance.outgoing_relations.filter(relation_type__in=parent_types).values_list("target_post_id", "relation_type")) if self.instance else set()
                current = {(row["target_post"].pk, row["relation_type"]) for row in selected}
                if current != existing and len(current) > 1:
                    raise serializers.ValidationError({"related_posts": "Select only one parent post."})
                for row in selected:
                    target = row["target_post"]
                    if (target.pk, row["relation_type"]) not in existing and target.pk not in self.context.get("batch_draft_ids", set()) and (
                        target.status != Post.Status.PUBLISHED or not target.published_at
                        or not target.is_active or not target.category.is_active
                    ):
                        raise serializers.ValidationError({"related_posts": "Select an active published parent post."})

        detail_keys = {
            "job_details",
            "scheme_details",
            "examination_details",
            "admit_card_details",
            "result_details",
            "article_guide_details",
            "video_details",
            "tool_details",
        }
        provided = detail_keys.intersection(attrs)
        if len(provided) > 1:
            raise serializers.ValidationError(
                "Provide detail data for only one content category."
            )
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        nested_data = self._pop_nested_data(validated_data)
        post = Post.objects.create(**validated_data)
        self._save_nested_data(post, nested_data)
        return post

    @transaction.atomic
    def update(self, instance, validated_data):
        nested_data = self._pop_nested_data(validated_data)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        self._save_nested_data(instance, nested_data)
        # Snapshot generation and the write response must not reuse cached reverse relations.
        if nested_data:
            instance.refresh_from_db()
        return instance

    @staticmethod
    def _pop_nested_data(validated_data):
        nested_names = (
            "important_links",
            "faqs",
            "required_documents",
            "photo_requirements",
            "signature_requirements",
            "important_dates",
            "resources",
            "outgoing_relations",
            *DETAIL_SERIALIZERS.keys(),
        )
        return {
            name: validated_data.pop(name)
            for name in nested_names
            if name in validated_data
        }

    @staticmethod
    def _replace_many(manager, rows, parent_field, parent):
        manager.all().delete()
        for row in rows:
            row.pop("id", None)
            row.pop("post", None)
            row.pop("target_post", None)
            manager.create(**{parent_field: parent}, **row)

    @classmethod
    def _save_nested_data(cls, post, nested_data):
        if "important_links" in nested_data:
            cls._replace_many(
                post.important_links,
                nested_data["important_links"],
                "post",
                post,
            )

        if "faqs" in nested_data:
            cls._replace_many(post.faqs, nested_data["faqs"], "post", post)

        if "required_documents" in nested_data:
            cls._replace_many(post.required_documents, nested_data["required_documents"], "post", post)

        if "photo_requirements" in nested_data:
            cls._replace_many(post.photo_requirements, nested_data["photo_requirements"], "post", post)

        if "signature_requirements" in nested_data:
            cls._replace_many(post.signature_requirements, nested_data["signature_requirements"], "post", post)

        if "important_dates" in nested_data:
            cls._replace_many(
                post.important_dates,
                nested_data["important_dates"],
                "post",
                post,
            )

        if "resources" in nested_data:
            cls._replace_many(
                post.resources,
                nested_data["resources"],
                "post",
                post,
            )

        if "outgoing_relations" in nested_data:
            post.outgoing_relations.all().delete()

            for relation_data in nested_data["outgoing_relations"]:
                relation_data.pop("id", None)
                target_post = relation_data.pop("target_post")

                PostRelation.objects.create(
                    source_post=post,
                    target_post=target_post,
                    **relation_data,
                )

        # Save category-specific detail data.
        for related_name, serializer_class in DETAIL_SERIALIZERS.items():
            if related_name not in nested_data:
                continue

            detail_data = nested_data[related_name]
            detail_model = serializer_class.Meta.model

            detail_data.pop("id", None)
            detail_data.pop("post", None)

            groups = detail_data.pop("groups", None) if related_name == "examination_details" else None
            fees = detail_data.pop("fees", None) if related_name == "examination_details" else None

            # Job-specific nested data.
            if related_name == "job_details":
                breakdowns = detail_data.pop("vacancy_breakdowns", None)
                posts = detail_data.pop("posts", None)
            else:
                breakdowns = None
                posts = None

            # A replacement video must not inherit the old video's upload date.
            if related_name == "video_details":
                existing_video = getattr(post, "video_details", None)
                if existing_video and any(
                    key in detail_data and detail_data[key] != getattr(existing_video, key)
                    for key in ("video_url", "embed_url", "provider")
                ):
                    detail_data.setdefault("upload_date", None)
                    detail_data.setdefault("upload_datetime", "")
                if existing_video and "upload_date" in detail_data and detail_data["upload_date"] != existing_video.upload_date:
                    detail_data.setdefault("upload_datetime", "")

            # Create or update the detail record.
            detail, _ = detail_model.objects.update_or_create(
                post=post,
                defaults=detail_data,
            )

            if groups is not None:
                ExaminationDetailsSerializer.replace_groups(detail, groups)
            if fees is not None:
                ExaminationDetailsSerializer.replace_fees(detail, fees)

            # Save vacancy breakdowns.
            if breakdowns is not None:
                JobDetailsSerializer.replace_vacancy_breakdowns(
                    detail,
                    breakdowns,
                )

            # Save individual recruitment posts.
            if posts is not None:
                JobDetailsSerializer.replace_job_posts(
                    detail,
                    posts,
                )


class CommentSerializer(serializers.ModelSerializer):
    replies = serializers.SerializerMethodField()
    likes_count = serializers.SerializerMethodField()
    dislikes_count = serializers.SerializerMethodField()
    user_reaction = serializers.SerializerMethodField()
    report_count = serializers.SerializerMethodField()
    user_has_reported = serializers.SerializerMethodField()
    user_report_count = serializers.SerializerMethodField()
    report_limit_reached = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = (
            "id",
            "post",
            "user_auth_id",
            "author_name",
            "author_avatar",
            "parent",
            "content",
            "language",
            "status",
            "reviewed_at",
            "edited",
            "is_admin_reply",
            "likes_count",
            "dislikes_count",
            "user_reaction",
            "report_count",
            "user_has_reported",
            "user_report_count",
            "report_limit_reached",
            "replies",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "post",
            "user_auth_id",
            "author_name",
            "author_avatar",
            "status",
            "reviewed_at",
            "edited",
            "is_admin_reply",
            "likes_count",
            "dislikes_count",
            "user_reaction",
            "report_count",
            "user_has_reported",
            "report_limit_reached",
            "replies",
            "created_at",
            "updated_at",
        )

    @staticmethod
    def load_public_threads(queryset, user_id=None):
        """Load selected roots and approved replies, with viewer-specific counts."""
        def with_counts(rows):
            rows = rows.annotate(
                thread_likes=Count("reactions", filter=Q(reactions__reaction="like"), distinct=True),
                thread_dislikes=Count("reactions", filter=Q(reactions__reaction="dislike"), distinct=True),
                thread_reports=Count("reports", distinct=True),
            )
            if user_id is not None:
                rows = rows.annotate(
                    thread_user_reaction=Max("reactions__reaction", filter=Q(reactions__user_auth_id=user_id)),
                    thread_user_reports=Count("reports", filter=Q(reports__reporter_auth_id=user_id), distinct=True),
                )
            return rows

        roots = list(with_counts(queryset))
        loaded = {comment.pk: comment for comment in roots}
        expanded = set()
        frontier = roots
        while frontier:
            parents = {comment.pk: comment for comment in frontier if comment.pk not in expanded}
            if not parents:
                break
            expanded.update(parents)
            for parent in parents.values():
                parent.thread_replies = []
            replies = with_counts(Comment.objects.filter(
                parent_id__in=parents, status=Comment.Status.APPROVED,
            ).order_by("created_at"))
            frontier = []
            for reply in replies:
                canonical = loaded.setdefault(reply.pk, reply)
                parents[reply.parent_id].thread_replies.append(canonical)
                if canonical.pk not in expanded:
                    frontier.append(canonical)
        return roots

    def get_replies(self, obj):
        replies = getattr(obj, "thread_replies", None)
        if replies is None:
            replies = obj.replies.filter(status=Comment.Status.APPROVED).order_by("created_at")
        return CommentSerializer(replies, many=True, context=self.context).data

    def get_likes_count(self, obj):
        if hasattr(obj, "thread_likes"):
            return obj.thread_likes
        return obj.reactions.filter(
            reaction="like"
        ).count()

    def get_dislikes_count(self, obj):
        if hasattr(obj, "thread_dislikes"):
            return obj.thread_dislikes
        return obj.reactions.filter(
            reaction="dislike"
        ).count()

    def get_user_reaction(self, obj):
        request = self.context.get("request")
        if not request or not getattr(request.user, "is_authenticated", False):
            return None
        if hasattr(obj, "thread_user_reaction"):
            return obj.thread_user_reaction
        reaction = obj.reactions.filter(
            user_auth_id=str(request.user.id)
        ).values_list("reaction", flat=True).first()
        return reaction

    def get_report_count(self, obj):
        if hasattr(obj, "thread_reports"):
            return obj.thread_reports
        return obj.reports.count()

    def get_user_has_reported(self, obj):
        request = self.context.get("request")
        if not request or not getattr(request.user, "is_authenticated", False):
            return False
        if hasattr(obj, "thread_user_reports"):
            return obj.thread_user_reports > 0
        return obj.reports.filter(reporter_auth_id=str(request.user.id)).exists()

    def get_user_report_count(self, obj):
        request = self.context.get("request")
        if not request or not getattr(request.user, "is_authenticated", False):
            return 0
        if hasattr(obj, "thread_user_reports"):
            return obj.thread_user_reports
        return obj.reports.filter(reporter_auth_id=str(request.user.id)).count()

    def get_report_limit_reached(self, obj):
        return self.get_user_report_count(obj) >= 3

    def validate_content(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Comment cannot be empty.")

        parent_id = self.initial_data.get("parent")
        is_reply = parent_id not in (None, "")
        max_length = 250 if is_reply else 500
        if len(value) > max_length:
            label = "reply" if is_reply else "comment"
            raise serializers.ValidationError(
                f"A {label} can contain a maximum of {max_length} characters."
            )

        moderation_issue = validate_comment_content(value)
        if moderation_issue:
            raise serializers.ValidationError(moderation_issue)
        return value


class PostReactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = PostReaction
        fields = ("id", "post", "user_auth_id", "reaction", "created_at")
        read_only_fields = fields


class SavedPostSerializer(serializers.ModelSerializer):
    post = RelatedPostSerializer(read_only=True)

    class Meta:
        model = SavedPost
        fields = ("id", "post", "created_at")
        read_only_fields = fields
