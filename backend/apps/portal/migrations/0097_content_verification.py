from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("portal", "0096_staff_welcome_v140")]
    operations = [
        migrations.CreateModel(
            name="ContentVerification",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("finding", models.TextField()),
                ("decision", models.CharField(max_length=24)),
                ("source_url", models.URLField(blank=True, max_length=1000)),
                ("reason", models.TextField()),
                ("reviewer_auth_id", models.CharField(max_length=128)),
                ("post_revision", models.DateTimeField()),
                ("audit_version", models.PositiveIntegerField()),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("post", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="content_verifications", to="portal.post")),
            ],
            options={"indexes": [models.Index(fields=["post", "-id"], name="portal_content_verify_idx")]},
        ),
    ]
