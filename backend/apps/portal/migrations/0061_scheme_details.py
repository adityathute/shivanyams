# File Location: shivanyams/backend/apps/portal/migrations/0061_scheme_details.py
# Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2)
# Repository Commit: 1fd4d5eb6a766ba9383139a0d9b764b8926c1711
# Cleanup Status: Cleanup Pending
# Cleanup Info: Additive scheme fields and reversible-no-op legacy classification backfill; old scheme_type and text preserved. UI/CSS: 0. Migration execution pending.
from django.db import migrations, models


def classify_existing_schemes(apps, schema_editor):
    Scheme = apps.get_model("portal", "SchemeDetails")
    for value in ("central", "state", "district"):
        Scheme.objects.filter(scheme_type=value, government_level="").update(government_level=value)
    for value in ("education", "farmer", "employment", "health", "financial", "other"):
        Scheme.objects.filter(scheme_type=value, scheme_category="").update(scheme_category=value)


class Migration(migrations.Migration):
    dependencies = [("portal", "0060_admit_result_details")]
    operations = [
        migrations.AddField(model_name="schemedetails", name="government_level", field=models.CharField(max_length=20, choices=[("central", "Central Government"), ("state", "State Government"), ("district", "District Level"), ("local", "Local Government")], blank=True, default="")),
        migrations.AddField(model_name="schemedetails", name="scheme_category", field=models.CharField(max_length=20, choices=[("farmer", "Agriculture & Farmers"), ("education", "Education & Scholarships"), ("women", "Women & Children"), ("health", "Health & Medical"), ("employment", "Employment & Skills"), ("housing", "Housing"), ("pension", "Pension & Social Welfare"), ("business", "Business & Self-Employment"), ("financial", "Financial Assistance"), ("other", "Other")], blank=True, default="")),
        migrations.AddField(model_name="schemedetails", name="scheme_status", field=models.CharField(max_length=20, choices=[("open", "Applications Open"), ("closed", "Applications Closed"), ("upcoming", "Upcoming"), ("ongoing", "Ongoing"), ("suspended", "Suspended")], blank=True, default="")),
        migrations.AddField(model_name="schemedetails", name="scheme_name", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="scheme_name_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="scheme_name_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="department", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="department_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="department_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="applicable_area", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="applicable_area_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="applicable_area_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="beneficiaries_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="beneficiaries_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="benefit_type", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="benefit_type_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="benefit_type_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="benefits_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="benefits_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="eligibility_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="eligibility_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="age_limit", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="age_limit_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="age_limit_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="gender", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="gender_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="gender_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="income_limit", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="income_limit_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="income_limit_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="residence_requirements", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="residence_requirements_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="residence_requirements_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="exclusions", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="exclusions_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="exclusions_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="application_fees", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="application_fees_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="application_fees_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="required_documents_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="required_documents_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="application_process", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="application_process_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="application_process_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="selection_process", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="selection_process_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="selection_process_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="disbursement", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="disbursement_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="disbursement_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="renewal_process", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="renewal_process_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="renewal_process_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="instructions", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="instructions_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="instructions_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="office_details", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="office_details_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="office_details_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="schemedetails", name="benefit_rows", field=models.JSONField(default=list, blank=True)),
        migrations.AddField(model_name="schemedetails", name="support_email", field=models.EmailField(max_length=254, blank=True)),
        migrations.AddField(model_name="schemedetails", name="guidelines_url", field=models.URLField(max_length=1000, blank=True)),
        migrations.RunPython(classify_existing_schemes, migrations.RunPython.noop),
    ]
