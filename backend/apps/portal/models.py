# File Location: shivanyams/backend/apps/portal/models.py
# References:
#   shivanya-sdk v1.0.0 (branch sdk-v2)
#   shivanya-auth v1.0.0 (branch auth-v2)
#
# Repository Commit: 8d53ed349ad3eb51eca4ece303307154f25152cf
# Both repositories are read-only references.
# Cleanup Status: Cleanup Pending
# Website event browser association; additive migration; UI/CSS: 0. Runtime pending.
# Cleanup Info: Add tool relation choice to the existing PostRelation model; migration-chain and runtime checks pending. UI/CSS: 0. Exams: expanded choices, optional metadata, translated text and tentative/unknown dates; migration execution pending. Structured exam groups, subjects, fees, stage, application mode and question type; legacy text preserved. Migration and runtime verification pending. Add optional multilingual admit-card/result names, authorities, credentials and instructions; session/stage and result examination date. Existing fields retained. UI/CSS: 0. Migration execution pending. Additive scheme classification, status, translated text, flexible benefit rows and support fields. Existing data retained. UI/CSS: 0. Guide type choices and additive ordered sections JSON; existing data preserved. UI/CSS: 0; migration/runtime pending. Quick Use post analytics source tracking; runtime checks pending. Import ordering only; application body unchanged. UI/SDK/CSS: 0. Ruff and Django verification pending. D1: 39 reviewed Django Meta list declarations retain exact values with targeted RUF012 annotations; UI/SDK/CSS: 0. Migration check pending.

# Validators can be added to individual fields when business rules require them.
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator
from django.db import models
from django.db.models import F, Q
from django.utils import timezone


class TimestampedModel(models.Model):
    """Abstract base for records that need creation and update timestamps."""

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class LanguageChoices(models.TextChoices):
    ENGLISH = "en", "English"
    MARATHI = "mr", "Marathi"
    HINDI = "hi", "Hindi"


class Category(TimestampedModel):
    """The eight top-level portal categories."""

    name_en = models.CharField(max_length=120)
    name_mr = models.CharField(max_length=120, blank=True)
    name_hi = models.CharField(max_length=120, blank=True)

    # Canonical category slug is English-only.
    slug = models.SlugField(max_length=160, unique=True)

    description_en = models.TextField(blank=True)
    description_mr = models.TextField(blank=True)
    description_hi = models.TextField(blank=True)

    sort_order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("sort_order", "name_en")
        verbose_name_plural = "categories"

    def __str__(self):
        return self.name_en


class ImportantLink(TimestampedModel):
    name_en = models.CharField(max_length=240)
    name_mr = models.CharField(max_length=240)
    name_hi = models.CharField(max_length=240)
    url = models.URLField(max_length=1000)
    sort_order = models.PositiveIntegerField(default=0)
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ["sort_order", "name_en"]  # noqa: RUF012 - Django model Meta declaration

    def __str__(self):
        return self.name_en


class OutboundLinkClick(models.Model):
    """A click on an external HTTP(S) link, not a website page view."""
    useful_link = models.ForeignKey(ImportantLink, null=True, blank=True, on_delete=models.SET_NULL, related_name="click_events")
    target_url = models.CharField(max_length=1000, db_index=True)
    source_path = models.CharField(max_length=1000)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    attribution = models.JSONField(default=dict, blank=True)
    clicked_at = models.DateTimeField(auto_now_add=True)


class PostOrganizationType(models.TextChoices):
    """Simple government organization type choices used directly by posts."""

    CENTRAL = "central", "Central Government"
    STATE = "state", "State Government"
    DISTRICT = "district", "District Administration"
    LOCAL = "local", "Local Government"
    PSU = "psu", "Public Sector Undertaking"
    UNIVERSITY = "university", "Government University"
    BANK = "bank", "Government Bank"
    COURT = "court", "Court"
    OTHER = "other", "Other Government Organization"


class Post(TimestampedModel):
    """
    Shared content record for Jobs, Schemes, Exams, Admit Cards,
    Results, Guides, Videos and Tools.

    Translation policy:
    - title, summary, body and SEO text can be translated.
    - slug is one canonical English slug.
    - organization type, location, media URLs, dates and other structured
      values are shared rather than duplicated by language.
    """

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PENDING_REVIEW = "pending_review", "Pending Review"
        CHANGES_REQUESTED = "changes_requested", "Changes Requested"
        APPROVED = "approved", "Approved"
        PUBLISHED = "published", "Published"
        REJECTED = "rejected", "Rejected"
        ARCHIVED = "archived", "Archived"

    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="posts",
    )
    organization_type = models.CharField(
        max_length=20,
        choices=PostOrganizationType.choices,
        blank=True,
        default="",
    )

    # External identity from the existing SHIVANYAMS Auth system.
    owner_auth_id = models.CharField(max_length=128, db_index=True)
    author_label = models.CharField(max_length=240, blank=True, default="")
    content_major = models.PositiveIntegerField(default=0)
    content_minor = models.PositiveIntegerField(default=1)

    title_en = models.CharField(max_length=240)
    title_mr = models.CharField(max_length=240, blank=True)
    title_hi = models.CharField(max_length=240, blank=True)

    # Canonical English-only URL slug.
    slug = models.SlugField(max_length=280, unique=True)

    summary_en = models.TextField(blank=True)
    summary_mr = models.TextField(blank=True)
    summary_hi = models.TextField(blank=True)

    body_en = models.TextField(blank=True)
    body_mr = models.TextField(blank=True)
    body_hi = models.TextField(blank=True)

    # Shared metadata.
    location = models.CharField(max_length=180, blank=True)
    state = models.CharField(max_length=120, blank=True)
    country = models.CharField(max_length=120, default="India")

    featured_image_url = models.URLField(max_length=1000, blank=True)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    event_date = models.DateField(null=True, blank=True)

    default_language = models.CharField(
        max_length=2,
        choices=LanguageChoices.choices,
        default=LanguageChoices.ENGLISH,
    )

    # Review workflow.
    status = models.CharField(
        max_length=24,
        choices=Status.choices,
        default=Status.DRAFT,
        db_index=True,
    )
    submitted_at = models.DateTimeField(null=True, blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by_auth_id = models.CharField(max_length=128, blank=True)
    approved_at = models.DateTimeField(null=True, blank=True)
    approved_by_auth_id = models.CharField(max_length=128, blank=True)
    review_note = models.TextField(blank=True)

    # Publication workflow.
    scheduled_at = models.DateTimeField(null=True, blank=True)
    published_at = models.DateTimeField(null=True, blank=True)
    published_by_auth_id = models.CharField(max_length=128, blank=True)

    # Multilingual SEO. Slug remains English-only.
    meta_title_en = models.CharField(max_length=240, blank=True)
    meta_title_mr = models.CharField(max_length=240, blank=True)
    meta_title_hi = models.CharField(max_length=240, blank=True)

    meta_description_en = models.CharField(max_length=320, blank=True)
    meta_description_mr = models.CharField(max_length=320, blank=True)
    meta_description_hi = models.CharField(max_length=320, blank=True)

    meta_keywords = models.JSONField(default=list, blank=True)

    # Public interaction controls.
    comments_enabled = models.BooleanField(default=True)
    reactions_enabled = models.BooleanField(default=True)

    # Denormalized counters. Update these transactionally in service methods.
    views_count = models.PositiveBigIntegerField(default=0)
    unique_visitors_count = models.PositiveBigIntegerField(default=0)
    likes_count = models.PositiveIntegerField(default=0)
    dislikes_count = models.PositiveIntegerField(default=0)
    comments_count = models.PositiveIntegerField(default=0)
    saves_count = models.PositiveIntegerField(default=0)
    shares_count = models.PositiveIntegerField(default=0)

    is_featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("-published_at", "-created_at")
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("category", "status", "published_at")),
            models.Index(fields=("status", "created_at"), name="portal_post_status_2815b6_idx"),
            models.Index(fields=("owner_auth_id", "status")),
            models.Index(fields=("is_featured", "status")),
            models.Index(fields=("organization_type", "status")),
        ]
        constraints = [  # noqa: RUF012 - Django model Meta declaration
            models.CheckConstraint(
                condition=(
                    Q(end_date__isnull=True)
                    | Q(start_date__isnull=True)
                    | Q(end_date__gte=F("start_date"))
                ),
                name="post_end_date_gte_start_date",
            ),
        ]

    def __str__(self):
        return self.title_en


class JobDetails(TimestampedModel):
    """Structured details for government recruitment notifications."""

    class RecruitmentType(models.TextChoices):
        REGULAR = "regular", "Regular"
        CONTRACT = "contract", "Contract"
        APPRENTICESHIP = "apprenticeship", "Apprenticeship"
        TEMPORARY = "temporary", "Temporary"
        DEPUTATION = "deputation", "Deputation"
        OTHER = "other", "Other"

    class ApplicationMode(models.TextChoices):
        ONLINE = "online", "Online"
        OFFLINE = "offline", "Offline"
        BOTH = "both", "Online and Offline"
        NOT_APPLICABLE = "not_applicable", "Not Applicable"

    class AgeCriteriaType(models.TextChoices):
        AGE_RANGE = "age_range", "Minimum and Maximum Age"
        MINIMUM_ONLY = "minimum_only", "Minimum Age Only"
        MAXIMUM_ONLY = "maximum_only", "Maximum Age Only"
        DOB_RANGE = "dob_range", "Date of Birth Range"
        TEXT_ONLY = "text_only", "Text-based Age Criteria"

    class DetailMode(models.TextChoices):
        COMMON = "common", "Same for all posts"
        PER_POST = "per_post", "Different for each post"

    post = models.OneToOneField(
        Post,
        on_delete=models.CASCADE,
        related_name="job_details",
    )

    advertisement_no = models.CharField(max_length=120, blank=True)
    recruitment_type = models.CharField(
        max_length=20,
        choices=RecruitmentType.choices,
        default=RecruitmentType.REGULAR,
    )

    total_vacancies = models.PositiveIntegerField(null=True, blank=True)
    department = models.CharField(max_length=240, blank=True)
    designation = models.CharField(max_length=240, blank=True)
    post_details = models.TextField(blank=True)

    # Choose whether these details are shared across all posts or entered per post.
    education_mode = models.CharField(
        max_length=12,
        choices=DetailMode.choices,
        default=DetailMode.COMMON,
    )
    age_mode = models.CharField(
        max_length=12,
        choices=DetailMode.choices,
        default=DetailMode.COMMON,
    )
    fee_mode = models.CharField(
        max_length=12,
        choices=DetailMode.choices,
        default=DetailMode.COMMON,
    )

    educational_qualification = models.TextField(blank=True)
    # Age eligibility configuration
    # Legacy notification-wide age fields. New recruitment data stores age
    # eligibility independently on each JobPost.
    age_criteria_type = models.CharField(
        max_length=20,
        choices=AgeCriteriaType.choices,
        blank=True,
        default="",
    )

    # Standard age limits
    age_min = models.PositiveSmallIntegerField(null=True, blank=True)
    age_max = models.PositiveSmallIntegerField(null=True, blank=True)

    # Date on which the candidate's age is calculated.
    # Example: 17 December 2026
    age_as_on_date = models.DateField(null=True, blank=True)

    # Direct date-of-birth eligibility, when the notification
    # provides DOB limits instead of age in years.
    eligible_dob_from = models.DateField(null=True, blank=True)
    eligible_dob_to = models.DateField(null=True, blank=True)

    # Additional official age instructions in three languages.
    age_limit_note_en = models.TextField(blank=True)
    age_limit_note_mr = models.TextField(blank=True)
    age_limit_note_hi = models.TextField(blank=True)

    application_fee = models.TextField(blank=True)

    application_fee_note_en = models.TextField(blank=True)
    application_fee_note_mr = models.TextField(blank=True)
    application_fee_note_hi = models.TextField(blank=True)

    application_mode = models.CharField(
        max_length=16,
        choices=ApplicationMode.choices,
        default=ApplicationMode.ONLINE,
    )

    apply_url = models.URLField(max_length=1000, blank=True)
    apply_email = models.EmailField(blank=True)
    applications_open = models.BooleanField(default=True)

    selection_process = models.TextField(blank=True)
    exam_pattern = models.TextField(blank=True)
    syllabus = models.TextField(blank=True)
    physical_test_details = models.TextField(blank=True)
    interview_details = models.TextField(blank=True)

    official_notification_url = models.URLField(max_length=1000, blank=True)
    official_website = models.URLField(max_length=1000, blank=True)

    class Meta:
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("recruitment_type", "applications_open")),
        ]
        constraints = [  # noqa: RUF012 - Django model Meta declaration
            models.CheckConstraint(
                condition=(
                    Q(age_min__isnull=True)
                    | Q(age_max__isnull=True)
                    | Q(age_max__gte=F("age_min"))
                ),
                name="job_age_max_gte_age_min",
            ),
            models.CheckConstraint(
                condition=(
                    Q(eligible_dob_from__isnull=True)
                    | Q(eligible_dob_to__isnull=True)
                    | Q(eligible_dob_to__gte=F("eligible_dob_from"))
                ),
                name="job_eligible_dob_range_valid",
            ),
        ]

    def clean(self):
        # Common age fields are retained for backward compatibility only.
        # New recruitment posts must store their own age criteria on JobPost.
        super().clean()

    def __str__(self):
        return self.post.title_en


class JobPost(TimestampedModel):
    """
    Individual posts within a recruitment notification.
    Each post can have its own vacancies and age eligibility.
    """

    job = models.ForeignKey(
        JobDetails,
        on_delete=models.CASCADE,
        related_name="posts",
    )

    # Post identification
    post_number = models.CharField(max_length=40)
    post_name_en = models.CharField(max_length=240)
    post_name_mr = models.CharField(max_length=240, blank=True)
    post_name_hi = models.CharField(max_length=240, blank=True)

    # Optional department
    department_en = models.CharField(max_length=240, blank=True)
    department_mr = models.CharField(max_length=240, blank=True)
    department_hi = models.CharField(max_length=240, blank=True)

    vacancies = models.PositiveIntegerField(null=True, blank=True)

    # Educational qualification for this individual post
    educational_qualification_en = models.TextField(blank=True)
    educational_qualification_mr = models.TextField(blank=True)
    educational_qualification_hi = models.TextField(blank=True)

    # Each post owns its age criteria. An empty value means no age criteria
    # was supplied for this post; it never inherits JobDetails age fields.
    age_criteria_type = models.CharField(
        max_length=20,
        choices=JobDetails.AgeCriteriaType.choices,
        blank=True,
        default="",
    )

    age_min = models.PositiveSmallIntegerField(null=True, blank=True)
    age_max = models.PositiveSmallIntegerField(null=True, blank=True)

    eligible_dob_from = models.DateField(null=True, blank=True)
    eligible_dob_to = models.DateField(null=True, blank=True)

    # Age calculation date for this individual post.
    age_as_on_date = models.DateField(null=True, blank=True)

    age_limit_note_en = models.TextField(blank=True)
    age_limit_note_mr = models.TextField(blank=True)
    age_limit_note_hi = models.TextField(blank=True)

    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "id")
        constraints = [  # noqa: RUF012 - Django model Meta declaration
            models.UniqueConstraint(
                fields=("job", "post_number"),
                name="unique_job_post_number",
            ),
            models.CheckConstraint(
                condition=(
                    Q(age_min__isnull=True)
                    | Q(age_max__isnull=True)
                    | Q(age_max__gte=F("age_min"))
                ),
                name="job_post_age_max_gte_min",
            ),
            models.CheckConstraint(
                condition=(
                    Q(eligible_dob_from__isnull=True)
                    | Q(eligible_dob_to__isnull=True)
                    | Q(eligible_dob_to__gte=F("eligible_dob_from"))
                ),
                name="job_post_dob_range_valid",
            ),
        ]

    def clean(self):
        super().clean()

        errors = {}

        # Blank means that this individual post has no age criteria entered.
        # It must never fall back to the notification-wide legacy age fields.
        if not self.age_criteria_type:
            if any(
                [
                    self.age_min is not None,
                    self.age_max is not None,
                    self.age_as_on_date is not None,
                    self.eligible_dob_from is not None,
                    self.eligible_dob_to is not None,
                    (self.age_limit_note_en or "").strip(),
                    (self.age_limit_note_mr or "").strip(),
                    (self.age_limit_note_hi or "").strip(),
                ]
            ):
                errors["age_criteria_type"] = (
                    "Select an age criteria type when entering post-specific age details."
                )

        elif self.age_criteria_type == JobDetails.AgeCriteriaType.AGE_RANGE:
            if self.age_min is None:
                errors["age_min"] = "Minimum age is required."

            if self.age_max is None:
                errors["age_max"] = "Maximum age is required."

            if self.eligible_dob_from or self.eligible_dob_to:
                errors["eligible_dob_from"] = (
                    "DOB fields are not allowed for Age Range criteria."
                )

        elif self.age_criteria_type == JobDetails.AgeCriteriaType.MINIMUM_ONLY:
            if self.age_min is None:
                errors["age_min"] = "Minimum age is required."

            if self.age_max is not None:
                errors["age_max"] = (
                    "Maximum age is not allowed for Minimum Only criteria."
                )

            if self.eligible_dob_from is not None or self.eligible_dob_to is not None:
                errors["eligible_dob_from"] = (
                    "DOB fields are not allowed for numeric age criteria."
                )

        elif self.age_criteria_type == JobDetails.AgeCriteriaType.MAXIMUM_ONLY:
            if self.age_max is None:
                errors["age_max"] = "Maximum age is required."

            if self.age_min is not None:
                errors["age_min"] = (
                    "Minimum age is not allowed for Maximum Only criteria."
                )

            if self.eligible_dob_from is not None or self.eligible_dob_to is not None:
                errors["eligible_dob_from"] = (
                    "DOB fields are not allowed for numeric age criteria."
                )

        elif self.age_criteria_type == JobDetails.AgeCriteriaType.DOB_RANGE:
            if self.eligible_dob_from is None:
                errors["eligible_dob_from"] = "Starting DOB is required."

            if self.eligible_dob_to is None:
                errors["eligible_dob_to"] = "Ending DOB is required."

            if self.age_min is not None or self.age_max is not None:
                errors["age_min"] = (
                    "Numeric age fields are not allowed for DOB Range criteria."
                )

        elif self.age_criteria_type == JobDetails.AgeCriteriaType.TEXT_ONLY:
            if not any(
                [
                    (self.age_limit_note_en or "").strip(),
                    (self.age_limit_note_mr or "").strip(),
                    (self.age_limit_note_hi or "").strip(),
                ]
            ):
                errors["age_limit_note_en"] = (
                    "Age criteria description is required in at least one language."
                )

            if (
                self.age_min is not None
                or self.age_max is not None
                or self.eligible_dob_from is not None
                or self.eligible_dob_to is not None
            ):
                errors["age_min"] = (
                    "Numeric age and DOB fields are not allowed for Text Only criteria."
                )

        if errors:
            raise ValidationError(errors)

    def __str__(self):
        return f"{self.post_number} - {self.post_name_en}"


class JobPostEducation(TimestampedModel):
    """
    One educational eligibility condition for an individual recruitment post.
    Multiple rows allow OR/alternative qualifications to be listed separately.
    """

    job_post = models.ForeignKey(
        JobPost,
        on_delete=models.CASCADE,
        related_name="educations",
    )

    qualification_en = models.TextField(blank=True)
    qualification_mr = models.TextField(blank=True)
    qualification_hi = models.TextField(blank=True)

    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "id")

    def __str__(self):
        return f"{self.job_post} - {self.qualification_en[:80]}"


class JobPostFee(TimestampedModel):
    """
    Category-wise application fees for an individual recruitment post.
    """

    job_post = models.ForeignKey(
        JobPost,
        on_delete=models.CASCADE,
        related_name="fees",
    )

    category_name_en = models.CharField(max_length=120)
    category_name_mr = models.CharField(max_length=120, blank=True)
    category_name_hi = models.CharField(max_length=120, blank=True)

    fee_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
    )

    fee_note_en = models.CharField(max_length=300, blank=True)
    fee_note_mr = models.CharField(max_length=300, blank=True)
    fee_note_hi = models.CharField(max_length=300, blank=True)

    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "id")
        constraints = [  # noqa: RUF012 - Django model Meta declaration
            models.UniqueConstraint(
                fields=("job_post", "category_name_en"),
                name="unique_job_post_fee_category",
            ),
        ]

    def __str__(self):
        return f"{self.job_post} - {self.category_name_en}"


class JobVacancyBreakdown(TimestampedModel):
    """Optional category-wise vacancy counts for a government recruitment."""

    job = models.ForeignKey(
        JobDetails,
        on_delete=models.CASCADE,
        related_name="vacancy_breakdowns",
    )

    category_name_en = models.CharField(max_length=100)
    category_name_mr = models.CharField(max_length=100, blank=True)
    category_name_hi = models.CharField(max_length=100, blank=True)

    vacancies = models.PositiveIntegerField(default=0)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "id")
        constraints = [  # noqa: RUF012 - Django model Meta declaration
            models.UniqueConstraint(
                fields=("job", "category_name_en"),
                name="unique_job_vacancy_category",
            ),
        ]

    def __str__(self):
        return f"{self.job.post.title_en} - {self.category_name_en}"


class SchemeDetails(TimestampedModel):
    """Structured information for government welfare and public schemes."""

    class SchemeType(models.TextChoices):
        CENTRAL = "central", "Central Government Scheme"
        STATE = "state", "State Government Scheme"
        DISTRICT = "district", "District Scheme"
        EDUCATION = "education", "Education"
        FARMER = "farmer", "Farmer"
        EMPLOYMENT = "employment", "Employment"
        HEALTH = "health", "Health"
        FINANCIAL = "financial", "Financial Assistance"
        OTHER = "other", "Other"

    class ApplicationMode(models.TextChoices):
        ONLINE = "online", "Online"
        OFFLINE = "offline", "Offline"
        BOTH = "both", "Online and Offline"
        NOT_REQUIRED = "not_required", "No Application Required"

    post = models.OneToOneField(
        Post,
        on_delete=models.CASCADE,
        related_name="scheme_details",
    )

    scheme_type = models.CharField(
        max_length=20,
        choices=SchemeType.choices,
        default=SchemeType.OTHER,
    )
    beneficiaries = models.TextField(blank=True)
    eligibility = models.TextField(blank=True)
    benefits = models.TextField(blank=True)
    required_documents = models.TextField(blank=True)

    application_mode = models.CharField(
        max_length=20,
        choices=ApplicationMode.choices,
        default=ApplicationMode.ONLINE,
    )
    application_url = models.URLField(max_length=1000, blank=True)
    official_website = models.URLField(max_length=1000, blank=True)
    helpline_number = models.CharField(max_length=40, blank=True)
    government_level = models.CharField(max_length=20, choices=[("central", "Central Government"), ("state", "State Government"), ("district", "District Level"), ("local", "Local Government")], blank=True, default="")
    scheme_category = models.CharField(max_length=20, choices=[("farmer", "Agriculture & Farmers"), ("education", "Education & Scholarships"), ("women", "Women & Children"), ("health", "Health & Medical"), ("employment", "Employment & Skills"), ("housing", "Housing"), ("pension", "Pension & Social Welfare"), ("business", "Business & Self-Employment"), ("financial", "Financial Assistance"), ("other", "Other")], blank=True, default="")
    scheme_status = models.CharField(max_length=20, choices=[("open", "Applications Open"), ("closed", "Applications Closed"), ("upcoming", "Upcoming"), ("ongoing", "Ongoing"), ("suspended", "Suspended")], blank=True, default="")
    scheme_name = models.TextField(blank=True)
    scheme_name_mr = models.TextField(blank=True)
    scheme_name_hi = models.TextField(blank=True)
    department = models.TextField(blank=True)
    department_mr = models.TextField(blank=True)
    department_hi = models.TextField(blank=True)
    applicable_area = models.TextField(blank=True)
    applicable_area_mr = models.TextField(blank=True)
    applicable_area_hi = models.TextField(blank=True)
    beneficiaries_mr = models.TextField(blank=True)
    beneficiaries_hi = models.TextField(blank=True)
    benefit_type = models.TextField(blank=True)
    benefit_type_mr = models.TextField(blank=True)
    benefit_type_hi = models.TextField(blank=True)
    benefits_mr = models.TextField(blank=True)
    benefits_hi = models.TextField(blank=True)
    eligibility_mr = models.TextField(blank=True)
    eligibility_hi = models.TextField(blank=True)
    age_limit = models.TextField(blank=True)
    age_limit_mr = models.TextField(blank=True)
    age_limit_hi = models.TextField(blank=True)
    gender = models.TextField(blank=True)
    gender_mr = models.TextField(blank=True)
    gender_hi = models.TextField(blank=True)
    income_limit = models.TextField(blank=True)
    income_limit_mr = models.TextField(blank=True)
    income_limit_hi = models.TextField(blank=True)
    residence_requirements = models.TextField(blank=True)
    residence_requirements_mr = models.TextField(blank=True)
    residence_requirements_hi = models.TextField(blank=True)
    exclusions = models.TextField(blank=True)
    exclusions_mr = models.TextField(blank=True)
    exclusions_hi = models.TextField(blank=True)
    application_fees = models.TextField(blank=True)
    application_fees_mr = models.TextField(blank=True)
    application_fees_hi = models.TextField(blank=True)
    required_documents_mr = models.TextField(blank=True)
    required_documents_hi = models.TextField(blank=True)
    application_process = models.TextField(blank=True)
    application_process_mr = models.TextField(blank=True)
    application_process_hi = models.TextField(blank=True)
    selection_process = models.TextField(blank=True)
    selection_process_mr = models.TextField(blank=True)
    selection_process_hi = models.TextField(blank=True)
    disbursement = models.TextField(blank=True)
    disbursement_mr = models.TextField(blank=True)
    disbursement_hi = models.TextField(blank=True)
    renewal_process = models.TextField(blank=True)
    renewal_process_mr = models.TextField(blank=True)
    renewal_process_hi = models.TextField(blank=True)
    instructions = models.TextField(blank=True)
    instructions_mr = models.TextField(blank=True)
    instructions_hi = models.TextField(blank=True)
    office_details = models.TextField(blank=True)
    office_details_mr = models.TextField(blank=True)
    office_details_hi = models.TextField(blank=True)
    benefit_rows = models.JSONField(default=list, blank=True)
    support_email = models.EmailField(blank=True)
    guidelines_url = models.URLField(max_length=1000, blank=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return self.post.title_en


class ExaminationDetails(TimestampedModel):
    """Structured information about recruitment and other examinations."""

    class ExamMode(models.TextChoices):
        ONLINE = "online", "Online"
        OFFLINE = "offline", "Offline"
        BOTH = "both", "Online and Offline"
        OTHER = "other", "Other"

    class ExamType(models.TextChoices):
        RECRUITMENT = "recruitment", "Recruitment Examination"
        ENTRANCE = "entrance", "Entrance Examination"
        DEPARTMENTAL = "departmental", "Departmental Examination"
        COMPETITIVE = "competitive", "Competitive Examination"
        BOARD = "board", "Board Examination"
        UNIVERSITY = "university", "University Examination"
        ELIGIBILITY = "eligibility", "Eligibility Examination"
        SCHOLARSHIP = "scholarship", "Scholarship Examination"
        PROFESSIONAL = "professional", "Professional Examination"
        OTHER = "other", "Other"

    post = models.OneToOneField(
        Post,
        on_delete=models.CASCADE,
        related_name="examination_details",
    )

    exam_type = models.CharField(
        max_length=20,
        choices=ExamType.choices,
        default=ExamType.RECRUITMENT,
    )
    exam_mode = models.CharField(
        max_length=12,
        choices=ExamMode.choices,
        default=ExamMode.OTHER,
    )

    exam_name = models.CharField(max_length=240, blank=True)
    conducting_authority = models.CharField(max_length=240, blank=True)
    academic_year = models.CharField(max_length=80, blank=True)
    exam_languages = models.CharField(max_length=240, blank=True)
    exam_status = models.CharField(max_length=24, choices=[("normal", "Normal"), ("scheduled", "Scheduled"), ("postponed", "Postponed"), ("rescheduled", "Rescheduled"), ("cancelled", "Cancelled"), ("admit_card_released", "Admit Card Released"), ("completed", "Completed"), ("result_declared", "Result Declared")], default="normal")
    application_mode = models.CharField(max_length=20, choices=[("online", "Online"), ("offline", "Offline"), ("both", "Online and Offline"), ("not_required", "Not Required")], blank=True, default="")
    question_type = models.CharField(max_length=20, choices=[("mcq", "Multiple Choice"), ("descriptive", "Descriptive"), ("mixed", "Mixed"), ("practical", "Practical"), ("other", "Other")], blank=True, default="")
    exam_stage = models.CharField(max_length=20, choices=[("single", "Single Stage"), ("preliminary", "Preliminary"), ("main", "Main"), ("practical", "Practical"), ("other", "Other")], blank=True, default="")
    exam_name_mr = models.CharField(max_length=240, blank=True)
    exam_name_hi = models.CharField(max_length=240, blank=True)
    conducting_authority_mr = models.CharField(max_length=240, blank=True)
    conducting_authority_hi = models.CharField(max_length=240, blank=True)
    exam_languages_mr = models.CharField(max_length=240, blank=True)
    exam_languages_hi = models.CharField(max_length=240, blank=True)
    passing_marks_mr = models.CharField(max_length=120, blank=True)
    passing_marks_hi = models.CharField(max_length=120, blank=True)
    negative_marking_mr = models.CharField(max_length=120, blank=True)
    negative_marking_hi = models.CharField(max_length=120, blank=True)
    eligibility = models.TextField(blank=True)
    application_fees = models.TextField(blank=True)
    application_process = models.TextField(blank=True)
    examination_centres = models.TextField(blank=True)
    eligibility_mr = models.TextField(blank=True)
    eligibility_hi = models.TextField(blank=True)
    application_fees_mr = models.TextField(blank=True)
    application_fees_hi = models.TextField(blank=True)
    application_process_mr = models.TextField(blank=True)
    application_process_hi = models.TextField(blank=True)
    examination_centres_mr = models.TextField(blank=True)
    examination_centres_hi = models.TextField(blank=True)
    exam_pattern_mr = models.TextField(blank=True)
    exam_pattern_hi = models.TextField(blank=True)
    syllabus_mr = models.TextField(blank=True)
    syllabus_hi = models.TextField(blank=True)
    instructions_mr = models.TextField(blank=True)
    instructions_hi = models.TextField(blank=True)
    exam_duration_minutes = models.PositiveSmallIntegerField(null=True, blank=True)
    total_marks = models.PositiveIntegerField(null=True, blank=True)
    passing_marks = models.CharField(max_length=120, blank=True)
    negative_marking = models.CharField(max_length=120, blank=True)

    exam_pattern = models.TextField(blank=True)
    syllabus = models.TextField(blank=True)
    instructions = models.TextField(blank=True)
    official_website = models.URLField(max_length=1000, blank=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return self.post.title_en


class ExaminationGroup(TimestampedModel):
    examination = models.ForeignKey(ExaminationDetails, on_delete=models.CASCADE, related_name="groups")
    name_en = models.CharField(max_length=180, blank=True)
    name_mr = models.CharField(max_length=180, blank=True)
    name_hi = models.CharField(max_length=180, blank=True)
    qualification_en = models.TextField(blank=True)
    qualification_mr = models.TextField(blank=True)
    qualification_hi = models.TextField(blank=True)
    duration_minutes = models.PositiveSmallIntegerField(null=True, blank=True)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "id")

    def __str__(self):
        return self.name_en or self.name_mr or self.name_hi


class ExaminationSubject(TimestampedModel):
    group = models.ForeignKey(ExaminationGroup, on_delete=models.CASCADE, related_name="subjects")
    name_en = models.CharField(max_length=180, blank=True)
    name_mr = models.CharField(max_length=180, blank=True)
    name_hi = models.CharField(max_length=180, blank=True)
    questions = models.PositiveIntegerField(null=True, blank=True)
    marks = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "id")

    def __str__(self):
        return self.name_en or self.name_mr or self.name_hi


class ExaminationFee(TimestampedModel):
    examination = models.ForeignKey(ExaminationDetails, on_delete=models.CASCADE, related_name="fees")
    name_en = models.CharField(max_length=180, blank=True)
    name_mr = models.CharField(max_length=180, blank=True)
    name_hi = models.CharField(max_length=180, blank=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    description_en = models.TextField(blank=True)
    description_mr = models.TextField(blank=True)
    description_hi = models.TextField(blank=True)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "id")

    def __str__(self):
        return self.name_en or self.name_mr or self.name_hi


class AdmitCardDetails(TimestampedModel):
    """Structured information for hall tickets and admit cards."""

    post = models.OneToOneField(
        Post,
        on_delete=models.CASCADE,
        related_name="admit_card_details",
    )

    issuing_authority = models.CharField(max_length=240, blank=True)
    exam_name = models.CharField(max_length=240, blank=True)
    release_date = models.DateField(null=True, blank=True)
    examination_date = models.DateField(null=True, blank=True)

    download_url = models.URLField(max_length=1000, blank=True)
    login_url = models.URLField(max_length=1000, blank=True)
    official_website = models.URLField(max_length=1000, blank=True)

    required_credentials = models.TextField(blank=True)
    download_instructions = models.TextField(blank=True)
    important_instructions = models.TextField(blank=True)

    academic_year = models.CharField(max_length=80, blank=True)
    exam_stage = models.CharField(max_length=20, choices=[("single", "Single Stage"), ("preliminary", "Preliminary"), ("main", "Main"), ("practical", "Practical"), ("other", "Other")], blank=True, default="")
    issuing_authority_mr = models.CharField(max_length=240, blank=True)
    issuing_authority_hi = models.CharField(max_length=240, blank=True)
    exam_name_mr = models.CharField(max_length=240, blank=True)
    exam_name_hi = models.CharField(max_length=240, blank=True)
    required_credentials_mr = models.TextField(blank=True)
    required_credentials_hi = models.TextField(blank=True)
    download_instructions_mr = models.TextField(blank=True)
    download_instructions_hi = models.TextField(blank=True)
    important_instructions_mr = models.TextField(blank=True)
    important_instructions_hi = models.TextField(blank=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return self.post.title_en


class ResultDetails(TimestampedModel):
    """Structured information for examination and recruitment results."""

    class ResultType(models.TextChoices):
        WRITTEN = "written", "Written Examination"
        FINAL = "final", "Final Result"
        MERIT_LIST = "merit_list", "Merit List"
        CUT_OFF = "cut_off", "Cut-off"
        ANSWER_KEY = "answer_key", "Answer Key"
        SCORECARD = "scorecard", "Scorecard"
        OTHER = "other", "Other"

    post = models.OneToOneField(
        Post,
        on_delete=models.CASCADE,
        related_name="result_details",
    )

    result_type = models.CharField(
        max_length=20,
        choices=ResultType.choices,
        default=ResultType.OTHER,
    )

    examination_name = models.CharField(max_length=240, blank=True)
    result_date = models.DateField(null=True, blank=True)

    result_url = models.URLField(max_length=1000, blank=True)
    merit_list_url = models.URLField(max_length=1000, blank=True)
    cut_off_url = models.URLField(max_length=1000, blank=True)
    scorecard_url = models.URLField(max_length=1000, blank=True)
    official_website = models.URLField(max_length=1000, blank=True)

    instructions = models.TextField(blank=True)

    academic_year = models.CharField(max_length=80, blank=True)
    exam_stage = models.CharField(max_length=20, choices=[("single", "Single Stage"), ("preliminary", "Preliminary"), ("main", "Main"), ("practical", "Practical"), ("other", "Other")], blank=True, default="")
    issuing_authority = models.CharField(max_length=240, blank=True)
    examination_date = models.DateField(null=True, blank=True)
    required_credentials = models.TextField(blank=True)
    download_instructions = models.TextField(blank=True)
    examination_name_mr = models.CharField(max_length=240, blank=True)
    examination_name_hi = models.CharField(max_length=240, blank=True)
    issuing_authority_mr = models.CharField(max_length=240, blank=True)
    issuing_authority_hi = models.CharField(max_length=240, blank=True)
    required_credentials_mr = models.TextField(blank=True)
    required_credentials_hi = models.TextField(blank=True)
    download_instructions_mr = models.TextField(blank=True)
    download_instructions_hi = models.TextField(blank=True)
    instructions_mr = models.TextField(blank=True)
    instructions_hi = models.TextField(blank=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return self.post.title_en


class ArticleGuideDetails(TimestampedModel):
    """Additional metadata for articles, explainers and guides."""

    class ArticleType(models.TextChoices):
        ARTICLE = "article", "Article"
        HOW_TO = "how_to", "How-to Guide"
        CAREER = "career", "Career Guidance"
        PREPARATION = "preparation", "Exam Preparation"
        INFORMATION = "information", "Informational Guide"
        DOCUMENT = "document", "Document Guide"
        APPLICATION = "application", "Application Guide"
        PROBLEM_SOLUTION = "problem_solution", "Problem & Solution"
        COMPARISON = "comparison", "Comparison Guide"
        OTHER = "other", "Other"

    post = models.OneToOneField(
        Post,
        on_delete=models.CASCADE,
        related_name="article_guide_details",
    )

    article_type = models.CharField(
        max_length=20,
        choices=ArticleType.choices,
        default=ArticleType.ARTICLE,
    )
    reading_time_minutes = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
    )
    source_name = models.CharField(max_length=240, blank=True)
    source_url = models.URLField(max_length=1000, blank=True)
    sections = models.JSONField(default=list, blank=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return self.post.title_en


class VideoDetails(TimestampedModel):
    """Video metadata; the actual media may be hosted externally or in storage."""

    class Provider(models.TextChoices):
        YOUTUBE = "youtube", "YouTube"
        VIMEO = "vimeo", "Vimeo"
        SELF_HOSTED = "self_hosted", "Self Hosted"
        OTHER = "other", "Other"

    post = models.OneToOneField(
        Post,
        on_delete=models.CASCADE,
        related_name="video_details",
    )

    provider = models.CharField(
        max_length=20,
        choices=Provider.choices,
        default=Provider.YOUTUBE,
    )
    video_url = models.URLField(max_length=1000)
    embed_url = models.URLField(max_length=1000, blank=True)
    thumbnail_url = models.URLField(max_length=1000, blank=True)
    duration_seconds = models.PositiveIntegerField(null=True, blank=True)
    upload_date = models.DateField(
        null=True, blank=True, validators=[MaxValueValidator(timezone.localdate)],
        help_text="Verified original video publication date; leave blank if unknown.",
    )

    upload_datetime = models.CharField(max_length=40, blank=True, default="",
        help_text="Verified original provider timestamp in ISO 8601 with timezone; leave blank if unknown.")

    # Language codes for available audio/subtitle versions.
    available_languages = models.JSONField(default=list, blank=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return self.post.title_en


class ToolDetails(TimestampedModel):
    """Configuration and metadata for tools built into SHIVANYAMS."""

    class ToolType(models.TextChoices):
        CALCULATOR = "calculator", "Calculator"
        CHECKER = "checker", "Eligibility Checker"
        CONVERTER = "converter", "Converter"
        GENERATOR = "generator", "Generator"
        OTHER = "other", "Other"

    post = models.OneToOneField(
        Post,
        on_delete=models.CASCADE,
        related_name="tool_details",
    )

    tool_key = models.SlugField(max_length=120, unique=True, null=True, blank=True)
    tool_type = models.CharField(
        max_length=20,
        choices=ToolType.choices,
        default=ToolType.OTHER,
    )

    instructions_en = models.TextField(blank=True)
    instructions_mr = models.TextField(blank=True)
    instructions_hi = models.TextField(blank=True)

    configuration = models.JSONField(default=dict, blank=True)
    is_interactive = models.BooleanField(default=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return self.post.title_en


class PostLink(TimestampedModel):
    """Important links displayed with a post, with translated labels."""

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="important_links",
    )

    name_en = models.CharField(max_length=240)
    name_mr = models.CharField(max_length=240, blank=True)
    name_hi = models.CharField(max_length=240, blank=True)

    action_text_en = models.CharField(max_length=120, blank=True, default="Click Here")
    action_text_mr = models.CharField(max_length=120, blank=True, default="")
    action_text_hi = models.CharField(max_length=120, blank=True, default="")
    group_key = models.CharField(max_length=64, blank=True, default="", db_index=True)

    url = models.URLField(max_length=1000)
    sort_order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("sort_order", "id")
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("post", "is_active", "sort_order"), name="portal_faq_post_act_idx"),
        ]

    def __str__(self):
        return self.name_en


class PostFAQ(TimestampedModel):
    """Multilingual frequently asked questions displayed with a post."""
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="faqs")
    question_en = models.CharField(max_length=500)
    question_mr = models.CharField(max_length=500, blank=True)
    question_hi = models.CharField(max_length=500, blank=True)
    answer_en = models.TextField()
    answer_mr = models.TextField(blank=True)
    answer_hi = models.TextField(blank=True)
    sort_order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("sort_order", "id")
        indexes = [models.Index(fields=("post", "is_active", "sort_order"))]  # noqa: RUF012 - Django model Meta declaration

    def __str__(self):
        return self.question_en


class PostRequiredDocument(TimestampedModel):
    """Optional, multilingual document requirements attached to a post."""

    class Category(models.TextChoices):
        IDENTITY_PROOF = "identity_proof", "Identity Proof"
        ADDRESS_PROOF = "address_proof", "Address Proof"
        DOB_PROOF = "dob_proof", "Date of Birth Proof"
        EDUCATIONAL_CERTIFICATE = "educational_certificate", "Educational Certificate"
        SCHOOL_LEAVING = "school_leaving", "School Leaving Certificate"
        MARKSHEET = "marksheet", "Marksheet"
        DEGREE_CERTIFICATE = "degree_certificate", "Degree Certificate"
        CASTE_CERTIFICATE = "caste_certificate", "Caste Certificate"
        CASTE_VALIDITY = "caste_validity", "Caste Validity Certificate"
        NON_CREAMY_LAYER = "non_creamy_layer", "Non-Creamy Layer Certificate"
        EWS_CERTIFICATE = "ews_certificate", "EWS Certificate"
        INCOME_CERTIFICATE = "income_certificate", "Income Certificate"
        DOMICILE_CERTIFICATE = "domicile_certificate", "Domicile Certificate"
        NATIONALITY_CERTIFICATE = "nationality_certificate", "Nationality Certificate"
        RESIDENCE_CERTIFICATE = "residence_certificate", "Residence Certificate"
        EXPERIENCE_CERTIFICATE = "experience_certificate", "Experience Certificate"
        EMPLOYMENT_REGISTRATION = "employment_registration", "Employment Registration"
        DISABILITY_CERTIFICATE = "disability_certificate", "Disability Certificate"
        MEDICAL_FITNESS = "medical_fitness", "Medical Fitness Certificate"
        EX_SERVICEMAN = "ex_serviceman", "Ex-Serviceman Certificate"
        SPORTS_CERTIFICATE = "sports_certificate", "Sports Certificate"
        ORPHAN_CERTIFICATE = "orphan_certificate", "Orphan Certificate"
        AADHAAR_DOCUMENT = "aadhaar_document", "Aadhaar Related Document"
        BANK_PROOF = "bank_proof", "Bank Account Proof"
        PASSPORT = "passport", "Passport"
        PHOTOGRAPH = "photograph", "Photograph"
        SIGNATURE = "signature", "Signature"
        AFFIDAVIT = "affidavit", "Affidavit / Declaration"
        NOC = "noc", "NOC (No Objection Certificate)"
        OTHER = "other", "Other Supporting Document"

    class Requirement(models.TextChoices):
        COMPULSORY = "compulsory", "Compulsory"
        OPTIONAL = "optional", "Optional"

    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="required_documents")
    name_en = models.CharField(max_length=240, blank=True, null=True)
    name_mr = models.CharField(max_length=240, blank=True, null=True)
    name_hi = models.CharField(max_length=240, blank=True, null=True)
    description_en = models.TextField(blank=True, null=True)
    description_mr = models.TextField(blank=True, null=True)
    description_hi = models.TextField(blank=True, null=True)
    category = models.CharField(max_length=32, choices=Category.choices, blank=True, null=True)
    requirement = models.CharField(max_length=16, choices=Requirement.choices, blank=True, null=True)
    original_required = models.BooleanField(blank=True, null=True)
    photocopy_required = models.BooleanField(blank=True, null=True)
    number_of_copies = models.PositiveSmallIntegerField(blank=True, null=True)
    quantity = models.PositiveSmallIntegerField(blank=True, null=True)
    instructions_en = models.TextField(blank=True, null=True)
    instructions_mr = models.TextField(blank=True, null=True)
    instructions_hi = models.TextField(blank=True, null=True)
    sort_order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("sort_order", "id")
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("post", "is_active", "sort_order"), name="portal_reqdoc_post_act_idx"),
        ]

    def __str__(self):
        return self.name_en or f"Required document for {self.post.title_en}"


class PostPhotoRequirement(TimestampedModel):
    """Photo specifications kept separate from document requirements."""

    class PhotoType(models.TextChoices):
        PASSPORT_SIZE = "passport_size", "Passport Size"
        LIVE_PHOTO = "live_photo", "Live Photo"
        OTHER = "other", "Other"
        NOT_APPLICABLE = "not_applicable", "Not Applicable"

    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="photo_requirements")
    photo_type = models.CharField(max_length=20, choices=PhotoType.choices, blank=True, null=True)
    photo_size = models.CharField(max_length=120, blank=True, null=True)
    photo_quantity = models.PositiveSmallIntegerField(blank=True, null=True)
    photo_background = models.CharField(max_length=120, blank=True, null=True)
    other_specifications = models.TextField(blank=True, null=True)
    instructions_en = models.TextField(blank=True, null=True)
    instructions_mr = models.TextField(blank=True, null=True)
    instructions_hi = models.TextField(blank=True, null=True)
    sort_order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("sort_order", "id")

    def __str__(self):
        return self.photo_type or f"Photo requirement for {self.post.title_en}"


class PostSignatureRequirement(TimestampedModel):
    """Signature specifications kept separate from document requirements."""

    class SignatureType(models.TextChoices):
        SCANNED = "scanned", "Scanned"
        PHYSICAL = "physical", "Physical"
        OTHER = "other", "Other"
        NOT_APPLICABLE = "not_applicable", "Not Applicable"

    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="signature_requirements")
    signature_type = models.CharField(max_length=20, choices=SignatureType.choices, blank=True, null=True)
    signature_format = models.CharField(max_length=120, blank=True, null=True)
    signature_size = models.CharField(max_length=120, blank=True, null=True)
    other_specifications = models.TextField(blank=True, null=True)
    instructions_en = models.TextField(blank=True, null=True)
    instructions_mr = models.TextField(blank=True, null=True)
    instructions_hi = models.TextField(blank=True, null=True)
    sort_order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("sort_order", "id")

    def __str__(self):
        return self.signature_type or f"Signature requirement for {self.post.title_en}"


class PostQuestion(TimestampedModel):
    """A visitor's question about a post and the official answer from an admin."""

    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        DELETED = "deleted", "Deleted"

    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="questions")
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.ACTIVE, db_index=True)
    user_auth_id = models.CharField(max_length=128, blank=True, db_index=True)
    author_name = models.CharField(max_length=255, blank=True)
    question = models.TextField()
    language = models.CharField(
        max_length=2,
        choices=LanguageChoices.choices,
        default=LanguageChoices.ENGLISH,
    )
    answer = models.TextField(blank=True)
    class AnswerVisibility(models.TextChoices):
        PUBLIC = "public", "Public"
        PRIVATE = "private", "Private"
        HIDDEN = "hidden", "Don't show anyone"

    answer_visibility = models.CharField(
        max_length=10,
        choices=AnswerVisibility.choices,
        default=AnswerVisibility.PUBLIC,
        db_index=True,
    )
    answered_by_auth_id = models.CharField(max_length=128, blank=True)
    answered_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("post", "answered_at", "created_at"), name="portal_ques_post_ans_idx"),
            models.Index(fields=("answered_at", "created_at"), name="portal_ques_ans_created_idx"),
        ]

    def __str__(self):
        return f"Question on {self.post.title_en}"


class PostQuestionHelpfulVote(models.Model):
    """One helpful vote per browser visitor for each answered post question."""

    question = models.ForeignKey(
        PostQuestion,
        on_delete=models.CASCADE,
        related_name="helpful_votes",
    )
    visitor_hash = models.CharField(max_length=64)
    user_auth_id = models.CharField(max_length=128, blank=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [  # noqa: RUF012 - Django model Meta declaration
            models.UniqueConstraint(
                fields=("question", "visitor_hash"),
                name="unique_post_question_helpful_visitor",
            ),
            models.UniqueConstraint(
                fields=("question", "user_auth_id"),
                condition=Q(user_auth_id__gt=""),
                name="unique_post_question_helpful_user",
            ),
        ]
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("question", "created_at"), name="portal_pqvote_q_created_idx"),
        ]

    def __str__(self):
        return f"Helpful vote for question {self.question_id}"


class PostDate(TimestampedModel):
    """Structured important dates for jobs, schemes, exams, admit cards and results."""

    class DateType(models.TextChoices):
        APPLICATION_START = "application_start", "Application Start Date"
        APPLICATION_END = "application_end", "Application Last Date"
        FEE_LAST_DATE = "fee_last_date", "Fee Payment Last Date"
        CORRECTION_WINDOW = "correction_window", "Application Correction"
        APPLICATION_REOPENING = "application_reopening", "Application Reopening"

        PRELIMINARY_EXAM = "preliminary_exam", "Preliminary Examination"
        MAIN_EXAM = "main_exam", "Main Examination"
        OTHER_EXAM = "other_exam", "Other Examination"

        # Retained for compatibility with existing records.
        EXAM_DATE = "exam_date", "Examination Date (Legacy)"

        ADMIT_CARD = "admit_card", "Admit Card Release"
        ANSWER_KEY = "answer_key", "Answer Key Release"
        OBJECTION_WINDOW = "objection_window", "Objection Window"

        RESULT = "result", "Result Date"
        INTERVIEW = "interview", "Interview Date"
        PHYSICAL_TEST = "physical_test", "Physical Test Date"
        DOCUMENT_VERIFICATION = "document_verification", "Document Verification"

        NOTIFICATION = "notification", "Notification Date"
        EXAM_CITY = "exam_city", "Exam City Intimation"
        SKILL_TEST = "skill_test", "Skill Test"
        COUNSELLING = "counselling", "Counselling"
        OTHER = "other", "Other Important Date"

    class DateFormat(models.TextChoices):
        SINGLE = "single", "Single Date"
        RANGE = "range", "Date Range"
        MONTH_YEAR = "month_year", "Month and Year"
        REVISED = "revised", "Revised Date"
        REVISED_WITH_TIME = "revised_with_time", "Revised Date with Time"
        TENTATIVE = "tentative", "Tentative Date"
        ANNOUNCED_LATER = "announced_later", "To Be Announced"

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="important_dates",
    )

    # Date category and display format
    date_type = models.CharField(
        max_length=30,
        choices=DateType.choices,
        default=DateType.OTHER,
        db_index=True,
    )

    date_format = models.CharField(
        max_length=30,
        choices=DateFormat.choices,
        default=DateFormat.SINGLE,
    )

    # Multilingual labels
    label_en = models.CharField(max_length=180)
    label_mr = models.CharField(max_length=180, blank=True)
    label_hi = models.CharField(max_length=180, blank=True)

    # Format 1: Single date
    date = models.DateField(null=True, blank=True)
    time = models.TimeField(null=True, blank=True)

    # Format 2: Date range
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)

    # Format 3: Month and year
    month = models.PositiveSmallIntegerField(null=True, blank=True)
    year = models.PositiveSmallIntegerField(null=True, blank=True)
    month_years = models.JSONField(default=list, blank=True)

    # Formats 4 and 5: Revised dates
    old_date = models.DateField(null=True, blank=True)
    new_date = models.DateField(null=True, blank=True)

    # Format 5: Revised date with time
    old_time = models.TimeField(null=True, blank=True)
    new_time = models.TimeField(null=True, blank=True)

    # Multilingual descriptions
    description_en = models.CharField(max_length=500, blank=True)
    description_mr = models.CharField(max_length=500, blank=True)
    description_hi = models.CharField(max_length=500, blank=True)

    # Display ordering
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "id")
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("post", "date_type")),
            models.Index(fields=("date",)),
            models.Index(fields=("start_date",)),
            models.Index(fields=("end_date",)),
            models.Index(fields=("year", "month")),
        ]

    def clean(self):
        super().clean()

        errors = {}

        if self.month is not None and not 1 <= self.month <= 12:
            errors["month"] = "Month must be between 1 and 12."

        if self.year is not None and not 1 <= self.year <= 9999:
            errors["year"] = "Enter a valid year."

        if self.date_format == self.DateFormat.ANNOUNCED_LATER:
            if any((self.date, self.time, self.start_date, self.end_date, self.month,
                    self.year, self.month_years, self.old_date, self.new_date,
                    self.old_time, self.new_time)):
                errors["date_format"] = "Unknown dates must not contain date or time values."

        elif self.date_format in (self.DateFormat.SINGLE, self.DateFormat.TENTATIVE):
            if self.month_years or self.old_time or self.new_time:
                errors["date_format"] = "Only a single date and optional time are allowed."
            if not self.date:
                errors["date"] = "A date is required for Single Date format."

            if self.start_date or self.end_date:
                errors["start_date"] = (
                    "Date range fields are not allowed for Single Date format."
                )
                errors["end_date"] = (
                    "Date range fields are not allowed for Single Date format."
                )

            if self.old_date or self.new_date:
                errors["old_date"] = (
                    "Revised date fields are not allowed for Single Date format."
                )

            if self.month or self.year:
                errors["month"] = (
                    "Month and year fields are not allowed for Single Date format."
                )

        elif self.date_format == self.DateFormat.RANGE:
            if not self.start_date:
                errors["start_date"] = "Start date is required."

            if not self.end_date:
                errors["end_date"] = "End date is required."

            if self.start_date and self.end_date and self.end_date < self.start_date:
                errors["end_date"] = "End date cannot be earlier than start date."

            if self.date or self.old_date or self.new_date:
                errors["date"] = (
                    "Single and revised date fields are not allowed for Date Range format."
                )

            if self.month or self.year:
                errors["month"] = (
                    "Month and year fields are not allowed for Date Range format."
                )

        elif self.date_format == self.DateFormat.MONTH_YEAR:
            # Support both old single month/year and new multiple month/year entries.
            month_years = self.month_years or []

            if not month_years and self.month and self.year:
                month_years = [{"month": self.month, "year": self.year}]

            if not month_years:
                errors["month_years"] = "At least one month and year is required."

            elif not isinstance(month_years, list):
                errors["month_years"] = "Month and year entries must be a list."

            else:
                for index, item in enumerate(month_years):
                    if not isinstance(item, dict):
                        errors["month_years"] = (
                            "Each entry must contain a month and year."
                        )
                        break

                    month = item.get("month")
                    year = item.get("year")

                    if (
                        not isinstance(month, int)
                        or isinstance(month, bool)
                        or not 1 <= month <= 12
                    ):
                        errors["month_years"] = (
                            f"Entry {index + 1}: Month must be between 1 and 12."
                        )
                        break

                    if (
                        not isinstance(year, int)
                        or isinstance(year, bool)
                        or not 1 <= year <= 9999
                    ):
                        errors["month_years"] = (
                            f"Entry {index + 1}: Enter a valid year."
                        )
                        break

            if self.date or self.start_date or self.end_date:
                errors["date"] = (
                    "Date fields are not allowed for Month and Year format."
                )

            if self.old_date or self.new_date:
                errors["old_date"] = (
                    "Revised date fields are not allowed for Month and Year format."
                )

        elif self.date_format in (
            self.DateFormat.REVISED,
            self.DateFormat.REVISED_WITH_TIME,
        ):
            if not self.old_date:
                errors["old_date"] = "Original date is required."

            if not self.new_date:
                errors["new_date"] = "Revised date is required."

            if self.date or self.start_date or self.end_date:
                errors["date"] = (
                    "Single and range date fields are not allowed for Revised Date format."
                )

            if self.month or self.year:
                errors["month"] = (
                    "Month and year fields are not allowed for Revised Date format."
                )

            if self.date_format == self.DateFormat.REVISED and (
                self.old_time or self.new_time
            ):
                errors["old_time"] = (
                    "Time fields are only allowed for Revised Date with Time format."
                )

        if errors:
            raise ValidationError(errors)

    def __str__(self):
        return self.label_en


class PostResource(TimestampedModel):
    """PDFs, notification files, images and other downloadable resources."""

    class ResourceType(models.TextChoices):
        PDF = "pdf", "PDF"
        DOCUMENT = "document", "Document"
        IMAGE = "image", "Image"
        DOWNLOAD = "download", "Download"
        OFFICIAL_LINK = "official_link", "Official Link"
        OTHER = "other", "Other"

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="resources",
    )

    resource_type = models.CharField(
        max_length=20,
        choices=ResourceType.choices,
        default=ResourceType.OTHER,
    )

    title_en = models.CharField(max_length=240)
    title_mr = models.CharField(max_length=240, blank=True)
    title_hi = models.CharField(max_length=240, blank=True)

    file_url = models.URLField(max_length=1000, blank=True)
    external_url = models.URLField(max_length=1000, blank=True)

    file_size_bytes = models.PositiveBigIntegerField(null=True, blank=True)
    sort_order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("sort_order", "id")
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("post", "resource_type", "is_active")),
        ]

    def __str__(self):
        return self.title_en


class PostRelation(TimestampedModel):
    """Connect a post to related content, including reusable tools."""

    class RelationType(models.TextChoices):
        RELATED = "related", "Related Post"
        SUGGESTED = "suggested", "Suggested Post"
        JOB = "job", "Job"
        EXAMINATION = "examination", "Examination"
        ADMIT_CARD = "admit_card", "Admit Card"
        RESULT = "result", "Result"
        VIDEO = "video", "Video"
        TOOL = "tool", "Tool"
        GUIDE = "guide", "Guide"
        SCHEME = "scheme", "Scheme"

    source_post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="outgoing_relations",
    )
    target_post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="incoming_relations",
    )

    relation_type = models.CharField(
        max_length=20,
        choices=RelationType.choices,
        default=RelationType.RELATED,
    )
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "id")
        constraints = [  # noqa: RUF012 - Django model Meta declaration
            models.UniqueConstraint(
                fields=("source_post", "target_post", "relation_type"),
                name="unique_post_relation",
            ),
            models.CheckConstraint(
                condition=~Q(source_post=F("target_post")),
                name="prevent_self_post_relation",
            ),
        ]
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("source_post", "relation_type")),
            models.Index(fields=("target_post", "relation_type")),
        ]

    def __str__(self):
        return f"{self.source_post} -> {self.target_post}"


class PostReaction(TimestampedModel):
    """One like or dislike per authenticated user per post."""

    class ReactionType(models.TextChoices):
        LIKE = "like", "Like"
        DISLIKE = "dislike", "Dislike"

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="reactions",
    )
    user_auth_id = models.CharField(max_length=128, db_index=True)
    reaction = models.CharField(max_length=10, choices=ReactionType.choices)

    class Meta:
        constraints = [  # noqa: RUF012 - Django model Meta declaration
            models.UniqueConstraint(
                fields=("post", "user_auth_id"),
                name="unique_user_post_reaction",
            ),
        ]
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("post", "reaction")),
            models.Index(fields=("user_auth_id", "created_at")),
        ]

    def __str__(self):
        return f"{self.user_auth_id} - {self.reaction}"


class SavedPost(TimestampedModel):
    """One saved-post record per authenticated user and post."""

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="saved_posts",
    )
    user_auth_id = models.CharField(max_length=128, db_index=True)

    class Meta:
        constraints = [  # noqa: RUF012 - Django model Meta declaration
            models.UniqueConstraint(
                fields=("post", "user_auth_id"),
                name="unique_user_saved_post",
            ),
        ]
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("user_auth_id", "created_at")),
        ]

    def __str__(self):
        return f"{self.user_auth_id} - {self.post.title_en}"


class Comment(TimestampedModel):
    """Moderated comments and threaded replies on any published post."""

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"
        HIDDEN = "hidden", "Hidden"

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="comments",
    )
    user_auth_id = models.CharField(max_length=128, db_index=True)
    author_name = models.CharField(max_length=255, blank=True)
    author_avatar = models.CharField(max_length=1000, blank=True)

    parent = models.ForeignKey(
        "self",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="replies",
    )

    content = models.TextField()
    language = models.CharField(
        max_length=2,
        choices=LanguageChoices.choices,
        default=LanguageChoices.ENGLISH,
    )

    status = models.CharField(
        max_length=12,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )

    reviewed_by_auth_id = models.CharField(max_length=128, blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    edited = models.BooleanField(default=False)
    is_admin_reply = models.BooleanField(default=False)

    class Meta:
        ordering = ("created_at",)
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("post", "status", "created_at")),
            models.Index(fields=("user_auth_id", "created_at")),
            models.Index(fields=("parent", "status")),
        ]

    def __str__(self):
        return f"Comment by {self.user_auth_id}"


class CommentReaction(TimestampedModel):
    """One like or dislike per authenticated user per comment."""

    class ReactionType(models.TextChoices):
        LIKE = "like", "Like"
        DISLIKE = "dislike", "Dislike"

    comment = models.ForeignKey(
        Comment,
        on_delete=models.CASCADE,
        related_name="reactions",
    )
    user_auth_id = models.CharField(max_length=128, db_index=True)
    reaction = models.CharField(max_length=10, choices=ReactionType.choices)

    class Meta:
        constraints = [  # noqa: RUF012 - Django model Meta declaration
            models.UniqueConstraint(
                fields=("comment", "user_auth_id"),
                name="unique_user_comment_reaction",
            ),
        ]
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("comment", "reaction"), name="portal_com_comment_1c9f2a_idx"),
            models.Index(fields=("user_auth_id", "created_at"), name="portal_com_user_id_4d2b3a_idx"),
        ]


class CommentReport(TimestampedModel):
    """Up to three reports per authenticated user and comment."""

    class Status(models.TextChoices):
        OPEN = "open", "Open"
        REVIEWED = "reviewed", "Reviewed"
        DISMISSED = "dismissed", "Dismissed"

    comment = models.ForeignKey(
        Comment,
        on_delete=models.CASCADE,
        related_name="reports",
    )
    reporter_auth_id = models.CharField(max_length=128, db_index=True)
    reason = models.CharField(max_length=40)
    details = models.TextField(blank=True)
    status = models.CharField(
        max_length=12,
        choices=Status.choices,
        default=Status.OPEN,
        db_index=True,
    )

    class Meta:
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("comment", "reporter_auth_id", "created_at"), name="portal_comment_reporter_idx"),
            models.Index(fields=("status", "created_at"), name="portal_report_status_idx"),
            models.Index(fields=("comment", "status"), name="portal_com_comment_2c3b8a_idx"),
        ]


class PostShare(TimestampedModel):
    """A recorded share action for a post."""

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="share_events",
    )
    user_auth_id = models.CharField(max_length=128, blank=True, db_index=True)
    visitor_id = models.CharField(max_length=128, blank=True, db_index=True)
    channel = models.CharField(max_length=32, default="other")

    class Meta:
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("post", "created_at"), name="portal_pos_post_id_b2cd4e_idx"),
            models.Index(fields=("post", "channel"), name="portal_pos_post_id_c3de5f_idx"),
        ]


class PostVisitor(TimestampedModel):
    """
    One visitor identity per post.

    visitor_id is a random first-party identifier generated by the client.
    auth_user_id is optional and comes from the verified Auth session.
    """

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="visitors",
    )
    visitor_id = models.CharField(max_length=128)
    auth_user_id = models.CharField(max_length=128, blank=True, db_index=True)

    first_seen_at = models.DateTimeField(auto_now_add=True)
    last_seen_at = models.DateTimeField(auto_now=True)
    visit_count = models.PositiveIntegerField(default=1)

    class Meta:
        constraints = [  # noqa: RUF012 - Django model Meta declaration
            models.UniqueConstraint(
                fields=("post", "visitor_id"),
                name="unique_post_visitor",
            ),
        ]
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("post", "last_seen_at")),
            models.Index(fields=("auth_user_id", "last_seen_at")),
        ]

    def __str__(self):
        return f"{self.post.title_en} - {self.visitor_id}"


class PostView(models.Model):
    """Individual post-view events for post-level analytics."""

    class ViewType(models.TextChoices):
        PAGE = "page", "Page View"
        QUICK_USE = "quick_use", "Quick Use"

    view_type = models.CharField(max_length=12, choices=ViewType.choices, default=ViewType.PAGE)

    class DeviceType(models.TextChoices):
        DESKTOP = "desktop", "Desktop"
        MOBILE = "mobile", "Mobile"
        TABLET = "tablet", "Tablet"
        UNKNOWN = "unknown", "Unknown"

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="view_events",
    )
    visitor = models.ForeignKey(
        PostVisitor,
        on_delete=models.CASCADE,
        related_name="view_events",
    )

    # Snapshot of verified identity at view time, if authenticated.
    auth_user_id = models.CharField(max_length=128, blank=True, db_index=True)

    language = models.CharField(
        max_length=2,
        choices=LanguageChoices.choices,
        default=LanguageChoices.ENGLISH,
    )
    device = models.CharField(
        max_length=12,
        choices=DeviceType.choices,
        default=DeviceType.UNKNOWN,
    )

    referrer_url = models.URLField(max_length=1000, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    attribution = models.JSONField(default=dict, blank=True)
    viewed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-viewed_at",)
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("post", "viewed_at")),
            models.Index(fields=("language", "viewed_at")),
            models.Index(fields=("device", "viewed_at")),
            models.Index(fields=("visitor", "viewed_at"), name="portal_web_visit_view_idx"),
            models.Index(fields=("viewed_at",), name="portal_post_time_idx"),
        ]

    def __str__(self):
        return f"{self.post.title_en} - {self.viewed_at}"


class ExcludedTrafficEvent(models.Model):
    """Non-public tracking events; only authenticated admin identities are retained."""

    kind = models.CharField(max_length=24)
    agent = models.CharField(max_length=64, blank=True)
    source = models.CharField(max_length=16)
    verification = models.CharField(max_length=24, default="unverified")
    identity_key = models.CharField(max_length=76, blank=True, default="")
    path = models.CharField(max_length=1000, blank=True, default="")
    post = models.ForeignKey(Post, null=True, blank=True, on_delete=models.SET_NULL)
    viewed_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("source", "kind", "-viewed_at", "-id"), name="portal_traffic_detail_idx"),
        ]


class BotRangeSnapshot(models.Model):
    """Last successfully validated official crawler network list."""

    agent = models.CharField(max_length=64, primary_key=True)
    prefixes = models.JSONField(default=list)
    fetched_at = models.DateTimeField()


class AdminIdentity(models.Model):
    """Verified Auth profile snapshot for administrator-only identity display."""

    auth_user_id = models.CharField(max_length=128, primary_key=True)
    full_name = models.CharField(max_length=240, blank=True)
    email = models.EmailField(max_length=254, blank=True)


class WebsiteVisitor(models.Model):
    """One first-party visitor identity across the entire public website."""

    visitor_id = models.CharField(max_length=128, unique=True)
    auth_user_id = models.CharField(max_length=128, blank=True, db_index=True)
    full_name = models.CharField(max_length=240, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    browser = models.CharField(max_length=40, default="Unknown")
    first_seen_at = models.DateTimeField(auto_now_add=True)
    last_seen_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.visitor_id


class WebsiteView(models.Model):
    """One page-view event for any public website route."""

    visitor = models.ForeignKey(
        WebsiteVisitor,
        on_delete=models.CASCADE,
        related_name="views",
    )
    browser_key = models.CharField(max_length=76, blank=True, default="", db_index=True)
    path = models.CharField(max_length=1000, db_index=True)
    referrer_url = models.CharField(max_length=1000, blank=True)
    auth_user_id = models.CharField(max_length=128, blank=True, db_index=True)
    full_name = models.CharField(max_length=240, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    browser = models.CharField(max_length=40, default="Unknown")
    operating_system = models.CharField(max_length=24, default="Unknown")
    language = models.CharField(
        max_length=2,
        choices=LanguageChoices.choices,
        default=LanguageChoices.ENGLISH,
    )
    device = models.CharField(max_length=12, default="unknown")
    attribution = models.JSONField(default=dict, blank=True)
    viewed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-viewed_at",)
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("path", "viewed_at"), name="portal_web_path_view_idx"),
            models.Index(fields=("visitor", "viewed_at"), name="portal_site_visit_view_idx"),
            models.Index(fields=("viewed_at",), name="portal_website_time_idx"),
        ]

    def __str__(self):
        return f"{self.path} - {self.viewed_at}"


class PostStatusHistory(models.Model):
    """Immutable audit trail for post review and publishing transitions."""

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="status_history",
    )

    previous_status = models.CharField(max_length=24, blank=True)
    new_status = models.CharField(max_length=24)

    changed_by_auth_id = models.CharField(max_length=128, db_index=True)
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("post", "created_at")),
            models.Index(fields=("changed_by_auth_id", "created_at")),
        ]

    def __str__(self):
        return f"{self.post.title_en}: {self.previous_status} -> {self.new_status}"


class PostVersion(models.Model):
    """Immutable content snapshot; only one version is the live publication."""
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="versions")
    version_number = models.PositiveIntegerField()
    content_major = models.PositiveIntegerField(default=0)
    content_minor = models.PositiveIntegerField(default=1)
    payload = models.JSONField(default=dict)
    base_version_number = models.PositiveIntegerField(null=True, blank=True)
    is_published = models.BooleanField(default=False, db_index=True)
    created_by_auth_id = models.CharField(max_length=128, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    published_at = models.DateTimeField(null=True, blank=True)
    published_by_auth_id = models.CharField(max_length=128, blank=True)

    class Meta:
        ordering = ("-version_number",)
        constraints = [models.UniqueConstraint(fields=("post", "version_number"), name="portal_post_version_unique")]  # noqa: RUF012 - Django model Meta declaration

    def __str__(self):
        return f"{self.post.title_en} - v{self.version_number}"



class NewsletterSubscription(TimestampedModel):
    """Global email subscriber for all newly published SHIVANYAMS posts and updates."""
    email = models.EmailField(max_length=254, unique=True)
    user_auth_id = models.CharField(max_length=128, blank=True, db_index=True)
    language = models.CharField(max_length=2, choices=LanguageChoices.choices, default=LanguageChoices.ENGLISH)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        indexes = [models.Index(fields=("is_active", "created_at"), name="portal_news_active_created_idx")]  # noqa: RUF012 - Django model Meta declaration

    def __str__(self):
        return self.email


class NewsletterSubscriptionEvent(models.Model):
    """Immutable audit event for a global newsletter subscription."""

    class EventType(models.TextChoices):
        SUBSCRIBED = "subscribed", "Subscribed"
        UNSUBSCRIBED = "unsubscribed", "Unsubscribed"

    subscription = models.ForeignKey(
        NewsletterSubscription,
        on_delete=models.CASCADE,
        related_name="events",
    )
    event_type = models.CharField(max_length=16, choices=EventType.choices, db_index=True)
    user_auth_id = models.CharField(max_length=128, blank=True, db_index=True)
    created_at = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("event_type", "created_at"), name="portal_news_evt_date_idx"),
        ]

    def __str__(self):
        return f"{self.subscription.email}: {self.event_type}"


class PostReport(TimestampedModel):
    """Authenticated user report about an inaccurate or inappropriate post."""
    class Status(models.TextChoices):
        OPEN = "open", "Open"
        REVIEWED = "reviewed", "Reviewed"
        DISMISSED = "dismissed", "Dismissed"

    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="reports")
    reporter_auth_id = models.CharField(max_length=128, db_index=True)
    reason = models.CharField(max_length=60)
    details = models.TextField(blank=True)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.OPEN, db_index=True)

    class Meta:
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("post", "reporter_auth_id", "created_at"), name="portal_post_reporter_idx"),
            models.Index(fields=("post", "status"), name="portal_post_report_status_idx"),
        ]

    def __str__(self):
        return f"{self.post.title_en}: {self.reason}"


class SearchHistory(models.Model):
    """Recent searches owned by one authenticated Shivanya identity."""

    user_auth_id = models.CharField(max_length=128, db_index=True)
    query = models.CharField(max_length=200)
    normalized_query = models.CharField(max_length=200)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-updated_at", "-id")
        constraints = [  # noqa: RUF012 - Django model Meta declaration
            models.UniqueConstraint(
                fields=("user_auth_id", "normalized_query"),
                name="portal_unique_user_search_history",
            ),
        ]
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(
                fields=("user_auth_id", "-updated_at"),
                name="portal_search_user_recent_idx",
            ),
        ]

    def __str__(self):
        return f"{self.user_auth_id}: {self.query}"

class ContactMessage(TimestampedModel):
    """Contact form and website feedback submissions managed by portal admins."""

    class SubmissionType(models.TextChoices):
        CONTACT = "contact", "Contact"
        FEEDBACK = "feedback", "Feedback"

    class Status(models.TextChoices):
        NEW = "new", "New"
        READ = "read", "Read"
        REPLIED = "replied", "Replied"

    submission_type = models.CharField(max_length=12, choices=SubmissionType.choices, db_index=True)
    name = models.CharField(max_length=160, blank=True)
    email = models.EmailField(max_length=254, blank=True)
    user_auth_id = models.CharField(max_length=128, blank=True, db_index=True)
    user_full_name = models.CharField(max_length=200, blank=True)
    category = models.CharField(max_length=120)
    rating = models.CharField(max_length=40, blank=True)
    subject = models.CharField(max_length=240)
    message = models.TextField()
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.NEW, db_index=True)
    admin_reply = models.TextField(blank=True)
    replied_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("submission_type", "status", "-created_at"), name="portal_contact_type_status_idx"),
        ]

    def __str__(self):
        return f"{self.get_submission_type_display()}: {self.subject}"



class PortalActivity(models.Model):
    """Optional, bounded first-party usage measurements; no tool inputs or file contents."""

    id = models.UUIDField(primary_key=True, editable=False)
    kind = models.CharField(max_length=16)
    browser_key = models.CharField(max_length=76)
    identity_key = models.CharField(max_length=76)
    path = models.CharField(max_length=300, blank=True)
    tool_key = models.CharField(max_length=120, blank=True)
    started_at = models.DateTimeField(auto_now_add=True)
    elapsed_seconds = models.PositiveIntegerField(default=0)
    active_seconds = models.PositiveIntegerField(default=0)
    scroll_percent = models.PositiveSmallIntegerField(null=True, blank=True)
    video_percent = models.PositiveSmallIntegerField(null=True, blank=True)
    ended = models.BooleanField(default=False)

    class Meta:
        indexes = [  # noqa: RUF012 - Django model Meta declaration
            models.Index(fields=("kind", "started_at"), name="portal_activity_kind_time"),
        ]


class ContentNotification(TimestampedModel):
    """Private candidate inbox; discovery is not proof of a verified notice."""

    class Status(models.TextChoices):
        PENDING = "pending", "Pending review"
        REVIEWED = "reviewed", "Reviewed"
        DISMISSED = "dismissed", "Dismissed"

    source_key = models.CharField(max_length=80)
    title = models.CharField(max_length=500)
    source_url = models.URLField(max_length=1000)
    fingerprint = models.CharField(max_length=64, unique=True)
    possible_categories = models.JSONField(default=list)
    document_type = models.CharField(max_length=10)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.PENDING, db_index=True)
    last_seen_at = models.DateTimeField()
    amendment_signals = models.JSONField(default=list)
    previous_title = models.CharField(max_length=500, blank=True)
    title_changed_at = models.DateTimeField(null=True, blank=True)
    pdf_sha256 = models.CharField(max_length=64, blank=True, db_index=True)
    pdf_previous_sha256 = models.CharField(max_length=64, blank=True)
    pdf_checked_at = models.DateTimeField(null=True, blank=True)
    pdf_changed_at = models.DateTimeField(null=True, blank=True)
    pdf_error = models.CharField(max_length=200, blank=True)
    pdf_evidence = models.JSONField(default=dict, blank=True)
    reviewed_by_auth_id = models.CharField(max_length=128, blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at", "-pk")

class NotificationSourceState(models.Model):
    """Last collection outcome for one configured official source."""

    source_key = models.CharField(max_length=80, primary_key=True)
    last_attempt_at = models.DateTimeField(null=True, blank=True)
    last_success_at = models.DateTimeField(null=True, blank=True)
    next_due_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=32, default="never_checked")
    consecutive_failures = models.PositiveIntegerField(default=0)
    candidate_count = models.PositiveIntegerField(default=0)
    last_error = models.CharField(max_length=100, blank=True)


class NotificationCollectionControl(models.Model):
    """Durable single-slot collection queue and automatic collection setting."""

    id = models.PositiveSmallIntegerField(default=1, editable=False, primary_key=True)
    automatic_enabled = models.BooleanField(default=False)
    job_status = models.CharField(max_length=16, default="idle")
    requested_at = models.DateTimeField(null=True, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    total_sources = models.PositiveIntegerField(default=0)
    completed_sources = models.PositiveIntegerField(default=0)
    current_source = models.CharField(max_length=200, blank=True)
    reports = models.JSONField(default=list, blank=True)
    last_error = models.CharField(max_length=200, blank=True)


class PortalStaff(TimestampedModel):
    """Local access configuration, independent of Auth account and post lifetimes."""

    auth_user_id = models.CharField(max_length=128, primary_key=True)
    display_name = models.CharField(max_length=240, blank=True)
    is_active = models.BooleanField(default=False)
    permissions = models.JSONField(default=list, blank=True)
    categories = models.JSONField(default=list, blank=True)
    welcome_completed_at = models.DateTimeField(null=True, blank=True)
    welcome_v140_completed_at = models.DateTimeField(null=True, blank=True)
    role = models.CharField(max_length=24, default="custom", choices=[["administrator","Administrator"],["manager","Manager"],["post_editor","Post Editor"],["seo_manager","SEO Manager"],["statistics","Statistics"],["viewer","Viewer"],["family_member","Family Member"],["custom","Custom"]])


class PortalStaffAudit(models.Model):
    """Historical configuration changes; identifiers intentionally are not foreign keys."""

    staff_auth_id = models.CharField(max_length=128, db_index=True)
    actor_auth_id = models.CharField(max_length=128)
    action = models.CharField(max_length=16)
    before = models.JSONField(default=dict)
    after = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)


class StaffSubmission(TimestampedModel):
    """Private proposal; external identity and target IDs never cascade."""

    author_auth_id = models.CharField(max_length=128, db_index=True)
    author_label = models.CharField(max_length=240, blank=True, default="")
    target_post_id = models.PositiveBigIntegerField(null=True, blank=True)
    published_post_id = models.PositiveBigIntegerField(null=True, blank=True)
    category_slug = models.CharField(max_length=160)
    title = models.CharField(max_length=240)
    slug = models.CharField(max_length=280)
    document = models.JSONField(default=dict)
    base_token = models.CharField(max_length=64, blank=True)
    base_document = models.JSONField(null=True, blank=True)
    source = models.CharField(max_length=16, default="unknown")
    status = models.CharField(max_length=24, default="draft", db_index=True)
    revision = models.PositiveIntegerField(default=1)
    content_major = models.PositiveIntegerField(default=0)
    content_minor = models.PositiveIntegerField(default=1)
    review_note = models.TextField(blank=True)
    reviewed_by_auth_id = models.CharField(max_length=128, blank=True)


class StaffSubmissionEvent(models.Model):
    """Append-only transition record with the exact submitted document."""

    submission = models.ForeignKey(StaffSubmission, on_delete=models.PROTECT, related_name="events")
    actor_auth_id = models.CharField(max_length=128)
    action = models.CharField(max_length=24)
    revision = models.PositiveIntegerField()
    content_major = models.PositiveIntegerField(default=0)
    content_minor = models.PositiveIntegerField(default=1)
    note = models.TextField(blank=True)
    document = models.JSONField(default=dict)
    base_document = models.JSONField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class AchievementState(models.Model):
    """Latest aggregate evidence, separate from immutable unlocked milestones."""
    scope = models.CharField(max_length=12)
    owner = models.CharField(max_length=128, blank=True, default="")
    measurements = models.JSONField(default=dict)
    checked_at = models.DateTimeField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=("scope", "owner"), name="portal_achievement_state_unique")]  # noqa: RUF012


class AchievementRecord(models.Model):
    """First verified observation; historical crossing time only with retained evidence."""
    scope = models.CharField(max_length=12)
    owner = models.CharField(max_length=128, blank=True, default="")
    metric = models.CharField(max_length=80)
    threshold = models.PositiveBigIntegerField()
    measured_value = models.PositiveBigIntegerField()
    rule_version = models.PositiveIntegerField(default=1)
    observed_at = models.DateTimeField()
    achieved_date = models.DateField(null=True, blank=True)
    tracking_start = models.DateField(null=True, blank=True)
    evidence = models.CharField(max_length=240)
    historical = models.BooleanField(default=False)

    class Meta:
        constraints = [models.UniqueConstraint(fields=("scope", "owner", "metric", "threshold", "rule_version"), name="portal_achievement_record_unique")]  # noqa: RUF012
        indexes = [models.Index(fields=("scope", "owner", "-observed_at"), name="portal_achievement_scope_idx")]  # noqa: RUF012

class AchievementRead(models.Model):
    """Per-account acknowledgement, never a shared global read flag."""
    account = models.CharField(max_length=128)
    record = models.ForeignKey(AchievementRecord, on_delete=models.CASCADE)
    read_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=("account", "record"), name="portal_achievement_read_unique")]  # noqa: RUF012

class AchievementCorrection(models.Model):
    """Append-only administrative correction; original evidence stays intact."""
    record = models.ForeignKey(AchievementRecord, on_delete=models.PROTECT, related_name="corrections")
    actor = models.CharField(max_length=128)
    reason = models.CharField(max_length=500)
    action = models.CharField(max_length=12)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(fields=("record", "-id"), name="portal_achievement_corr_idx")]  # noqa: RUF012

class AchievementRuleSetting(models.Model):
    """Current rule controls. Existing records are not rewritten."""
    scope = models.CharField(max_length=12)
    metric = models.CharField(max_length=80)
    enabled = models.BooleanField(default=True)
    first = models.PositiveBigIntegerField()
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=("scope", "metric"), name="portal_achievement_setting_unique")]  # noqa: RUF012


class AchievementRuleAudit(models.Model):
    scope = models.CharField(max_length=12)
    metric = models.CharField(max_length=80)
    actor = models.CharField(max_length=128)
    before = models.JSONField(default=dict)
    after = models.JSONField(default=dict)
    reason = models.CharField(max_length=500)
    created_at = models.DateTimeField(auto_now_add=True)


class PostSeoCorrection(TimestampedModel):
    """Separate SEO-only review history; never changes the content version."""

    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="seo_corrections")
    author_auth_id = models.CharField(max_length=128, db_index=True)
    reviewer_auth_id = models.CharField(max_length=128, blank=True)
    status = models.CharField(max_length=16, default="pending_review", db_index=True)
    base_token = models.CharField(max_length=64)
    content_version = models.CharField(max_length=24)
    before = models.JSONField(default=dict)
    changes = models.JSONField(default=dict)
    language = models.CharField(max_length=2, default="en")
    reviewed_at = models.DateTimeField(null=True, blank=True)


class SeoMeasurement(TimestampedModel):
    """Bounded, persistent measurement state for each configured origin and service."""

    origin = models.CharField(max_length=300)
    service = models.CharField(max_length=32)
    latest = models.JSONField(default=dict)
    previous = models.JSONField(default=dict)
    last_attempt = models.JSONField(default=dict)
    attempted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [  # noqa: RUF012 - Django Meta configuration
            models.UniqueConstraint(fields=["origin", "service"], name="unique_seo_measurement_origin_service"),
        ]


class StaffFeatureAudit(models.Model):
    """Append-only delegated feature operation history."""
    actor_auth_id = models.CharField(max_length=128, db_index=True)
    feature = models.CharField(max_length=32)
    target = models.CharField(max_length=128)
    before = models.JSONField(default=dict)
    after = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)


class ContentVerification(models.Model):
    """Append-only administrator disposition of a published audit finding."""
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="content_verifications")
    finding = models.TextField()
    decision = models.CharField(max_length=24)
    source_url = models.URLField(max_length=1000, blank=True)
    reason = models.TextField()
    reviewer_auth_id = models.CharField(max_length=128)
    post_revision = models.DateTimeField()
    audit_version = models.PositiveIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = (models.Index(fields=("post", "-id"), name="portal_content_verify_idx"),)


class ContentIndexRevision(models.Model):
    """Published revision represented by the incremental exact-match index."""
    post = models.OneToOneField(Post, on_delete=models.CASCADE, primary_key=True)
    revision = models.DateTimeField()
    audit_version = models.PositiveIntegerField()


class ContentIndexKey(models.Model):
    """Indexed digest of a substantive passage, narrative or metadata value."""
    post = models.ForeignKey(Post, on_delete=models.CASCADE)
    key = models.CharField(max_length=64)

    class Meta:
        constraints = (models.UniqueConstraint(fields=("key", "post"), name="portal_content_key_unique"),)


class ContentComparisonInvalidation(models.Model):
    """A post whose saved cross-post evidence may have changed."""
    post = models.OneToOneField(Post, on_delete=models.CASCADE, primary_key=True)
    changed_at = models.DateTimeField(db_index=True)


class ContentIncrementalAudit(models.Model):
    """Bounded indexed evidence, distinct from the full catalogue snapshot."""
    post = models.OneToOneField(Post, on_delete=models.CASCADE, primary_key=True)
    revision = models.DateTimeField()
    checked_at = models.DateTimeField()
    index_version = models.PositiveIntegerField()
    audit_version = models.PositiveIntegerField()
    result = models.JSONField(default=dict)

class WebsiteVerification(models.Model):
    """Append-only evidence record for a site-wide publisher readiness check."""
    check_key = models.SlugField(max_length=180, db_index=True)
    group = models.CharField(max_length=120)
    label = models.CharField(max_length=240)
    decision = models.CharField(max_length=24, choices=[
        ("verified", "Verified"),
        ("correction_required", "Correction required"),
        ("unable_to_verify", "Unable to verify"),
        ("not_applicable", "Not applicable"),
    ])
    source_url = models.URLField(max_length=1000, blank=True)
    reason = models.TextField()
    reviewer_auth_id = models.CharField(max_length=128)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = (models.Index(fields=("check_key", "-id"), name="portal_site_verify_idx"),)
