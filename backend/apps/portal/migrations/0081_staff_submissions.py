from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("portal", "0080_portal_staff")]
    operations = [
        migrations.CreateModel(
            name="StaffSubmission",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("author_auth_id", models.CharField(db_index=True, max_length=128)),
                ("target_post_id", models.PositiveBigIntegerField(blank=True, null=True)),
                ("published_post_id", models.PositiveBigIntegerField(blank=True, null=True)),
                ("category_slug", models.CharField(max_length=160)),
                ("title", models.CharField(max_length=240)),
                ("slug", models.CharField(max_length=280)),
                ("document", models.JSONField(default=dict)),
                ("base_token", models.CharField(blank=True, max_length=64)),
                ("status", models.CharField(db_index=True, default="draft", max_length=24)),
                ("revision", models.PositiveIntegerField(default=1)),
                ("review_note", models.TextField(blank=True)),
                ("reviewed_by_auth_id", models.CharField(blank=True, max_length=128)),
            ],
        ),
        migrations.CreateModel(
            name="StaffSubmissionEvent",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("actor_auth_id", models.CharField(max_length=128)),
                ("action", models.CharField(max_length=24)),
                ("revision", models.PositiveIntegerField()),
                ("note", models.TextField(blank=True)),
                ("document", models.JSONField(default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("submission", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="events", to="portal.staffsubmission")),
            ],
        ),
    ]
