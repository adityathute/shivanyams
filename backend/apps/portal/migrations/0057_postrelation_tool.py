# File Location: shivanyams/backend/apps/portal/migrations/0057_postrelation_tool.py
# Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2)
# Repository Commit: 55d564bb0ef5a33912fe19f2270ac114767c93ce
# Cleanup Status: Cleanup Pending
# Cleanup Info: Add a relation choice only; no data rewrite. UI/CSS: 0. Migration execution pending.
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("portal", "0056_merge_20261128_1646"),
    ]

    operations = [
        migrations.AlterField(
            model_name="postrelation",
            name="relation_type",
            field=models.CharField(
                choices=[
                    ("related", "Related Post"), ("examination", "Examination"),
                    ("admit_card", "Admit Card"), ("result", "Result"),
                    ("video", "Video"), ("tool", "Tool"), ("guide", "Guide"),
                    ("scheme", "Scheme"),
                ],
                default="related",
                max_length=20,
            ),
        ),
    ]
