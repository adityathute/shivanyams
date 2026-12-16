from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0077_notification_source_state")]

    operations = [
        migrations.AddField("contentnotification", "pdf_sha256",
                            models.CharField(max_length=64, blank=True, db_index=True)),
        migrations.AddField("contentnotification", "pdf_previous_sha256",
                            models.CharField(max_length=64, blank=True)),
        migrations.AddField("contentnotification", "pdf_checked_at",
                            models.DateTimeField(null=True, blank=True)),
        migrations.AddField("contentnotification", "pdf_changed_at",
                            models.DateTimeField(null=True, blank=True)),
        migrations.AddField("contentnotification", "pdf_error",
                            models.CharField(max_length=200, blank=True)),
        migrations.AddField("contentnotification", "pdf_evidence",
                            models.JSONField(default=dict, blank=True)),
    ]
