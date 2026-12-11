from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0071_analytics_indexes")]

    operations = [
        migrations.AlterField(
            model_name="postrelation",
            name="relation_type",
            field=models.CharField(
                choices=[
                    ("related", "Related Post"),
                    ("suggested", "Suggested Post"),
                    ("job", "Job"),
                    ("examination", "Examination"),
                    ("admit_card", "Admit Card"),
                    ("result", "Result"),
                    ("video", "Video"),
                    ("tool", "Tool"),
                    ("guide", "Guide"),
                    ("scheme", "Scheme"),
                ],
                default="related",
                max_length=20,
            ),
        ),
    ]
