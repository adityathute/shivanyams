from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("portal", "0069_bot_range_verification")]

    operations = [
        migrations.AddField(
            model_name="excludedtrafficevent", name="identity_key",
            field=models.CharField(blank=True, default="", max_length=76),
        ),
        migrations.AddField(
            model_name="excludedtrafficevent", name="path",
            field=models.CharField(blank=True, default="", max_length=1000),
        ),
        migrations.AddField(
            model_name="excludedtrafficevent", name="post",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL,
                                    to="portal.post"),
        ),
    ]
