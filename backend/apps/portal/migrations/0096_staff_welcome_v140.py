from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0095_video_upload_datetime")]
    operations = [
        migrations.AddField(
            model_name="portalstaff",
            name="welcome_v140_completed_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
