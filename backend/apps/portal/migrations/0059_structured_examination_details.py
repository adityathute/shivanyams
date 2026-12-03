# File Location: shivanyams/backend/apps/portal/migrations/0059_structured_examination_details.py
# Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2)
# Repository Commit: 361f2f5f46fe7f2398d8660e5f45ef5b472ae170
# Both repositories are read-only references.
# Cleanup Status: Cleanup Pending
# Cleanup Info: Additive exam fields and child tables. UI/CSS: 0. Migration execution pending.
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("portal", "0058_exam_workflow")]
    operations = [
        migrations.AddField(model_name="examinationdetails", name="application_mode", field=models.CharField(max_length=20, choices=[("online", "Online"), ("offline", "Offline"), ("both", "Online and Offline"), ("not_required", "Not Required")], blank=True, default="")),
        migrations.AddField(model_name="examinationdetails", name="question_type", field=models.CharField(max_length=20, choices=[("mcq", "Multiple Choice"), ("descriptive", "Descriptive"), ("mixed", "Mixed"), ("practical", "Practical"), ("other", "Other")], blank=True, default="")),
        migrations.AddField(model_name="examinationdetails", name="exam_stage", field=models.CharField(max_length=20, choices=[("single", "Single Stage"), ("preliminary", "Preliminary"), ("main", "Main"), ("practical", "Practical"), ("other", "Other")], blank=True, default="")),
        migrations.AddField(model_name="examinationdetails", name="exam_name_mr", field=models.CharField(max_length=240, blank=True)),
        migrations.AddField(model_name="examinationdetails", name="exam_name_hi", field=models.CharField(max_length=240, blank=True)),
        migrations.AddField(model_name="examinationdetails", name="conducting_authority_mr", field=models.CharField(max_length=240, blank=True)),
        migrations.AddField(model_name="examinationdetails", name="conducting_authority_hi", field=models.CharField(max_length=240, blank=True)),
        migrations.AddField(model_name="examinationdetails", name="exam_languages_mr", field=models.CharField(max_length=240, blank=True)),
        migrations.AddField(model_name="examinationdetails", name="exam_languages_hi", field=models.CharField(max_length=240, blank=True)),
        migrations.AddField(model_name="examinationdetails", name="passing_marks_mr", field=models.CharField(max_length=120, blank=True)),
        migrations.AddField(model_name="examinationdetails", name="passing_marks_hi", field=models.CharField(max_length=120, blank=True)),
        migrations.AddField(model_name="examinationdetails", name="negative_marking_mr", field=models.CharField(max_length=120, blank=True)),
        migrations.AddField(model_name="examinationdetails", name="negative_marking_hi", field=models.CharField(max_length=120, blank=True)),
        migrations.AlterField(model_name="examinationdetails", name="exam_status", field=models.CharField(max_length=24, choices=[("normal", "Normal"), ("scheduled", "Scheduled"), ("postponed", "Postponed"), ("rescheduled", "Rescheduled"), ("cancelled", "Cancelled"), ("admit_card_released", "Admit Card Released"), ("completed", "Completed"), ("result_declared", "Result Declared")], default="normal")),
        migrations.CreateModel(
            name="ExaminationGroup",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("name_en", models.CharField(max_length=180, blank=True)),
                ("name_mr", models.CharField(max_length=180, blank=True)),
                ("name_hi", models.CharField(max_length=180, blank=True)),
                ("qualification_en", models.TextField(blank=True)),
                ("qualification_mr", models.TextField(blank=True)),
                ("qualification_hi", models.TextField(blank=True)),
                ("duration_minutes", models.PositiveSmallIntegerField(null=True, blank=True)),
                ("sort_order", models.PositiveSmallIntegerField(default=0)),
                ("examination", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="groups", to="portal.examinationdetails")),
            ],
            options={"ordering": ("sort_order", "id")},
        ),
        migrations.CreateModel(
            name="ExaminationSubject",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("name_en", models.CharField(max_length=180, blank=True)),
                ("name_mr", models.CharField(max_length=180, blank=True)),
                ("name_hi", models.CharField(max_length=180, blank=True)),
                ("questions", models.PositiveIntegerField(null=True, blank=True)),
                ("marks", models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)),
                ("sort_order", models.PositiveSmallIntegerField(default=0)),
                ("group", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="subjects", to="portal.examinationgroup")),
            ],
            options={"ordering": ("sort_order", "id")},
        ),
        migrations.CreateModel(
            name="ExaminationFee",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("name_en", models.CharField(max_length=180, blank=True)),
                ("name_mr", models.CharField(max_length=180, blank=True)),
                ("name_hi", models.CharField(max_length=180, blank=True)),
                ("amount", models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)),
                ("description_en", models.TextField(blank=True)),
                ("description_mr", models.TextField(blank=True)),
                ("description_hi", models.TextField(blank=True)),
                ("sort_order", models.PositiveSmallIntegerField(default=0)),
                ("examination", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="fees", to="portal.examinationdetails")),
            ],
            options={"ordering": ("sort_order", "id")},
        ),
    ]
