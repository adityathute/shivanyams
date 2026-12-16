from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0075_contentnotification")]

    operations = [
        migrations.AddField(model_name="contentnotification", name="amendment_signals", field=models.JSONField(default=list)),
        migrations.AddField(model_name="contentnotification", name="previous_title", field=models.CharField(blank=True, max_length=500)),
        migrations.AddField(model_name="contentnotification", name="title_changed_at", field=models.DateTimeField(blank=True, null=True)),
    ]
