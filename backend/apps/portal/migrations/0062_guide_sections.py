# File Location: shivanyams/backend/apps/portal/migrations/0062_guide_sections.py
# Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2)
# Repository Commit: 3261ed5416135b0783e66f8c6887970f8c837aaf
# Cleanup Status: Cleanup Pending
# Cleanup Info: Add ordered guide sections with empty-list default; extend guide choices. UI/CSS: 0. Migration execution pending.
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0061_scheme_details")]
    operations = [
        migrations.AddField(model_name="articleguidedetails", name="sections", field=models.JSONField(blank=True, default=list)),
        migrations.AlterField(model_name="articleguidedetails", name="article_type", field=models.CharField(max_length=20, default="article", choices=[["article","Article"],["how_to","How-to Guide"],["career","Career Guidance"],["preparation","Exam Preparation"],["information","Informational Guide"],["document","Document Guide"],["application","Application Guide"],["problem_solution","Problem & Solution"],["comparison","Comparison Guide"],["other","Other"]])),
    ]
