from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0076_notification_amendments")]

    operations = [
        migrations.CreateModel(
            name="NotificationSourceState",
            fields=[
                ("source_key", models.CharField(max_length=80, primary_key=True, serialize=False)),
                ("last_attempt_at", models.DateTimeField(blank=True, null=True)),
                ("last_success_at", models.DateTimeField(blank=True, null=True)),
                ("next_due_at", models.DateTimeField(blank=True, null=True)),
                ("status", models.CharField(default="never_checked", max_length=32)),
                ("consecutive_failures", models.PositiveIntegerField(default=0)),
                ("candidate_count", models.PositiveIntegerField(default=0)),
                ("last_error", models.CharField(blank=True, max_length=100)),
            ],
        ),
    ]
