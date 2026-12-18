from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0091_post_seo_correction")]
    operations = [
        migrations.CreateModel(
            name="SeoMeasurement",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("origin", models.CharField(max_length=300)),
                ("service", models.CharField(max_length=32)),
                ("latest", models.JSONField(default=dict)),
                ("previous", models.JSONField(default=dict)),
                ("last_attempt", models.JSONField(default=dict)),
                ("attempted_at", models.DateTimeField(blank=True, null=True)),
            ],
            options={"constraints": [models.UniqueConstraint(fields=("origin", "service"), name="unique_seo_measurement_origin_service")]},
        ),
    ]
