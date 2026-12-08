from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0066_admin_identity")]
    operations = [
        migrations.AddField(
            model_name="websiteview",
            name="browser_key",
            field=models.CharField(blank=True, db_index=True, default="", max_length=76),
        ),
    ]
