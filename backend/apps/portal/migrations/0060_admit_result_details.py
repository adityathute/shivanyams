# File Location: shivanyams/backend/apps/portal/migrations/0060_admit_result_details.py
# Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2)
# Repository Commit: 917b15d8dd11bd9531b80abe39998c2a575a6073
# Both repositories are read-only references.
# Cleanup Status: Cleanup Pending
# Cleanup Info: Additive fields for Admit Card and Result. UI/CSS: 0. Runtime pending.
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0059_structured_examination_details")]
    operations = [
        migrations.AddField(model_name="admitcarddetails", name="academic_year", field=models.CharField(max_length=80, blank=True)),
        migrations.AddField(model_name="admitcarddetails", name="exam_stage", field=models.CharField(max_length=20, choices=[("single", "Single Stage"), ("preliminary", "Preliminary"), ("main", "Main"), ("practical", "Practical"), ("other", "Other")], blank=True, default="")),
        migrations.AddField(model_name="admitcarddetails", name="issuing_authority_mr", field=models.CharField(max_length=240, blank=True)),
        migrations.AddField(model_name="admitcarddetails", name="issuing_authority_hi", field=models.CharField(max_length=240, blank=True)),
        migrations.AddField(model_name="admitcarddetails", name="exam_name_mr", field=models.CharField(max_length=240, blank=True)),
        migrations.AddField(model_name="admitcarddetails", name="exam_name_hi", field=models.CharField(max_length=240, blank=True)),
        migrations.AddField(model_name="admitcarddetails", name="required_credentials_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="admitcarddetails", name="required_credentials_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="admitcarddetails", name="download_instructions_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="admitcarddetails", name="download_instructions_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="admitcarddetails", name="important_instructions_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="admitcarddetails", name="important_instructions_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="resultdetails", name="academic_year", field=models.CharField(max_length=80, blank=True)),
        migrations.AddField(model_name="resultdetails", name="exam_stage", field=models.CharField(max_length=20, choices=[("single", "Single Stage"), ("preliminary", "Preliminary"), ("main", "Main"), ("practical", "Practical"), ("other", "Other")], blank=True, default="")),
        migrations.AddField(model_name="resultdetails", name="issuing_authority", field=models.CharField(max_length=240, blank=True)),
        migrations.AddField(model_name="resultdetails", name="examination_date", field=models.DateField(null=True, blank=True)),
        migrations.AddField(model_name="resultdetails", name="required_credentials", field=models.TextField(blank=True)),
        migrations.AddField(model_name="resultdetails", name="download_instructions", field=models.TextField(blank=True)),
        migrations.AddField(model_name="resultdetails", name="examination_name_mr", field=models.CharField(max_length=240, blank=True)),
        migrations.AddField(model_name="resultdetails", name="examination_name_hi", field=models.CharField(max_length=240, blank=True)),
        migrations.AddField(model_name="resultdetails", name="issuing_authority_mr", field=models.CharField(max_length=240, blank=True)),
        migrations.AddField(model_name="resultdetails", name="issuing_authority_hi", field=models.CharField(max_length=240, blank=True)),
        migrations.AddField(model_name="resultdetails", name="required_credentials_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="resultdetails", name="required_credentials_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="resultdetails", name="download_instructions_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="resultdetails", name="download_instructions_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="resultdetails", name="instructions_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="resultdetails", name="instructions_hi", field=models.TextField(blank=True)),
    ]
