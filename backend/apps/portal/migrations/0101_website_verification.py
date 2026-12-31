from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0100_content_incremental_audit")]
    operations = [
        migrations.CreateModel(
            name="WebsiteVerification",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("check_key", models.SlugField(db_index=True, max_length=180)),
                ("group", models.CharField(max_length=120)),
                ("label", models.CharField(max_length=240)),
                ("decision", models.CharField(choices=[("verified", "Verified"), ("correction_required", "Correction required"), ("unable_to_verify", "Unable to verify"), ("not_applicable", "Not applicable")], max_length=24)),
                ("source_url", models.URLField(blank=True, max_length=1000)),
                ("reason", models.TextField()),
                ("reviewer_auth_id", models.CharField(max_length=128)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={"indexes": [models.Index(fields=["check_key", "-id"], name="portal_site_verify_idx")]},
        ),
    ]
