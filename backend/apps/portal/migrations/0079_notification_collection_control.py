from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0078_notification_pdf_evidence")]
    operations = [
        migrations.CreateModel(
            name="NotificationCollectionControl",
            fields=[
                ("id", models.PositiveSmallIntegerField(default=1, editable=False, primary_key=True, serialize=False)),
                ("automatic_enabled", models.BooleanField(default=False)),
                ("job_status", models.CharField(max_length=16, default="idle")),
                ("requested_at", models.DateTimeField(null=True, blank=True)),
                ("started_at", models.DateTimeField(null=True, blank=True)),
                ("finished_at", models.DateTimeField(null=True, blank=True)),
                ("total_sources", models.PositiveIntegerField(default=0)),
                ("completed_sources", models.PositiveIntegerField(default=0)),
                ("current_source", models.CharField(max_length=200, blank=True)),
                ("reports", models.JSONField(default=list, blank=True)),
                ("last_error", models.CharField(max_length=200, blank=True)),
            ],
        ),
    ]
