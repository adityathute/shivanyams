from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0085_content_versions")]
    operations = [
        migrations.AddField(model_name="postversion", name="base_version_number", field=models.PositiveIntegerField(blank=True, null=True)),
        migrations.AddField(model_name="staffsubmission", name="base_document", field=models.JSONField(blank=True, null=True)),
        migrations.AddField(model_name="staffsubmissionevent", name="base_document", field=models.JSONField(blank=True, null=True)),
    ]
