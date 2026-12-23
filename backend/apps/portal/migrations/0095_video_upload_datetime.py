from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0094_staff_feature_audit")]
    operations = [
        migrations.AddField(
            model_name="videodetails",
            name="upload_datetime",
            field=models.CharField(blank=True, default="", max_length=40,
                help_text="Verified original provider timestamp in ISO 8601 with timezone; leave blank if unknown."),
        ),
    ]
