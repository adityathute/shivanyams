# File Location: shivanyams/backend/apps/portal/migrations/0058_exam_workflow.py
# Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2)
# Repository Commit: af4308d1d922b460488ea1456b1af883848b2fa2
# Both repositories are read-only references.
# Cleanup Status: Cleanup Pending
# Cleanup Info: Add optional exam metadata and choices. UI/CSS: 0. Migration execution pending.
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0057_postrelation_tool")]
    operations = [
        migrations.AddField(model_name="examinationdetails", name="academic_year", field=models.CharField(blank=True, max_length=80)),
        migrations.AddField(model_name="examinationdetails", name="exam_languages", field=models.CharField(blank=True, max_length=240)),
        migrations.AddField(model_name="examinationdetails", name="exam_status", field=models.CharField(choices=[("normal", "Normal"), ("postponed", "Postponed"), ("cancelled", "Cancelled"), ("admit_card_released", "Admit Card Released"), ("result_declared", "Result Declared")], default="normal", max_length=24)),
        migrations.AddField(model_name="examinationdetails", name="eligibility", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="application_fees", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="application_process", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="examination_centres", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="eligibility_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="eligibility_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="application_fees_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="application_fees_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="application_process_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="application_process_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="examination_centres_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="examination_centres_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="exam_pattern_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="exam_pattern_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="syllabus_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="syllabus_hi", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="instructions_mr", field=models.TextField(blank=True)),
        migrations.AddField(model_name="examinationdetails", name="instructions_hi", field=models.TextField(blank=True)),
        migrations.AlterField(model_name="examinationdetails", name="exam_type", field=models.CharField(choices=[("recruitment", "Recruitment Examination"), ("entrance", "Entrance Examination"), ("departmental", "Departmental Examination"), ("competitive", "Competitive Examination"), ("board", "Board Examination"), ("university", "University Examination"), ("eligibility", "Eligibility Examination"), ("scholarship", "Scholarship Examination"), ("professional", "Professional Examination"), ("other", "Other")], default="recruitment", max_length=20)),
        migrations.AlterField(model_name="postdate", name="date_type", field=models.CharField(choices=[("application_start", "Application Start Date"), ("application_end", "Application Last Date"), ("fee_last_date", "Fee Payment Last Date"), ("correction_window", "Application Correction"), ("application_reopening", "Application Reopening"), ("preliminary_exam", "Preliminary Examination"), ("main_exam", "Main Examination"), ("other_exam", "Other Examination"), ("exam_date", "Examination Date (Legacy)"), ("admit_card", "Admit Card Release"), ("answer_key", "Answer Key Release"), ("objection_window", "Objection Window"), ("result", "Result Date"), ("interview", "Interview Date"), ("physical_test", "Physical Test Date"), ("document_verification", "Document Verification"), ("notification", "Notification Date"), ("exam_city", "Exam City Intimation"), ("skill_test", "Skill Test"), ("counselling", "Counselling"), ("other", "Other Important Date")], db_index=True, default="other", max_length=30)),
        migrations.AlterField(model_name="postdate", name="date_format", field=models.CharField(choices=[("single", "Single Date"), ("range", "Date Range"), ("month_year", "Month and Year"), ("revised", "Revised Date"), ("revised_with_time", "Revised Date with Time"), ("tentative", "Tentative Date"), ("announced_later", "To Be Announced")], default="single", max_length=30)),
        migrations.AlterField(model_name="postrelation", name="relation_type", field=models.CharField(choices=[("related", "Related Post"), ("job", "Job"), ("examination", "Examination"), ("admit_card", "Admit Card"), ("result", "Result"), ("video", "Video"), ("tool", "Tool"), ("guide", "Guide"), ("scheme", "Scheme")], default="related", max_length=20)),
    ]
