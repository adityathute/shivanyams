from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("portal", "0099_content_comparison_invalidation")]
    operations = [
        migrations.CreateModel(
            name="ContentIncrementalAudit",
            fields=[
                ("post", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, primary_key=True, serialize=False, to="portal.post")),
                ("revision", models.DateTimeField()),
                ("checked_at", models.DateTimeField()),
                ("index_version", models.PositiveIntegerField()),
                ("audit_version", models.PositiveIntegerField()),
                ("result", models.JSONField(default=dict)),
            ],
        ),
    ]
