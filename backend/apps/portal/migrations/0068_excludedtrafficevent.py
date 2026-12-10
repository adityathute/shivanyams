from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0067_websiteview_browser_key")]

    operations = [
        migrations.CreateModel(
            name="ExcludedTrafficEvent",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("kind", models.CharField(max_length=24)),
                ("agent", models.CharField(blank=True, max_length=64)),
                ("source", models.CharField(max_length=16)),
                ("viewed_at", models.DateTimeField(auto_now_add=True, db_index=True)),
            ],
        ),
    ]
