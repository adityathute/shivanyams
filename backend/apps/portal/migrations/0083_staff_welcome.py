from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0082_staff_submission_source")]
    operations = [
        migrations.AddField(
            model_name="portalstaff",
            name="welcome_completed_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
