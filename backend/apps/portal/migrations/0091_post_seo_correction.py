from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("portal", "0090_achievement_settings")]
    operations = [
        migrations.CreateModel(
            name="PostSeoCorrection",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("author_auth_id", models.CharField(db_index=True, max_length=128)),
                ("reviewer_auth_id", models.CharField(blank=True, max_length=128)),
                ("status", models.CharField(db_index=True, default="pending_review", max_length=16)),
                ("base_token", models.CharField(max_length=64)),
                ("content_version", models.CharField(max_length=24)),
                ("before", models.JSONField(default=dict)),
                ("changes", models.JSONField(default=dict)),
                ("language", models.CharField(default="en", max_length=2)),
                ("reviewed_at", models.DateTimeField(blank=True, null=True)),
                ("post", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="seo_corrections", to="portal.post")),
            ],
        ),
    ]
