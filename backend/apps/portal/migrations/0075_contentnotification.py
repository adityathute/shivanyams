from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0074_video_upload_date")]

    operations = [
        migrations.CreateModel(
            name="ContentNotification",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("source_key", models.CharField(max_length=80)),
                ("title", models.CharField(max_length=500)),
                ("source_url", models.URLField(max_length=1000)),
                ("fingerprint", models.CharField(max_length=64, unique=True)),
                ("possible_categories", models.JSONField(default=list)),
                ("document_type", models.CharField(max_length=10)),
                ("status", models.CharField(choices=[("pending", "Pending review"), ("reviewed", "Reviewed"), ("dismissed", "Dismissed")], db_index=True, default="pending", max_length=12)),
                ("last_seen_at", models.DateTimeField()),
                ("reviewed_by_auth_id", models.CharField(blank=True, max_length=128)),
                ("reviewed_at", models.DateTimeField(blank=True, null=True)),
            ],
            options={"ordering": ("-created_at", "-pk")},
        ),
    ]
