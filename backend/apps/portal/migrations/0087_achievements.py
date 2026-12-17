from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0086_revision_bases")]
    operations = [
        migrations.CreateModel(name="AchievementState", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("scope", models.CharField(max_length=12)),
            ("owner", models.CharField(blank=True, default="", max_length=128)),
            ("measurements", models.JSONField(default=dict)),
            ("checked_at", models.DateTimeField()),
        ], options={"constraints": [models.UniqueConstraint(fields=("scope", "owner"), name="portal_achievement_state_unique")]}),
        migrations.CreateModel(name="AchievementRecord", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("scope", models.CharField(max_length=12)),
            ("owner", models.CharField(blank=True, default="", max_length=128)),
            ("metric", models.CharField(max_length=80)),
            ("threshold", models.PositiveBigIntegerField()),
            ("measured_value", models.PositiveBigIntegerField()),
            ("rule_version", models.PositiveIntegerField(default=1)),
            ("observed_at", models.DateTimeField()),
            ("achieved_date", models.DateField(blank=True, null=True)),
            ("tracking_start", models.DateField(blank=True, null=True)),
            ("evidence", models.CharField(max_length=240)),
            ("historical", models.BooleanField(default=False)),
        ], options={
            "constraints": [models.UniqueConstraint(fields=("scope", "owner", "metric", "threshold", "rule_version"), name="portal_achievement_record_unique")],
            "indexes": [models.Index(fields=("scope", "owner", "-observed_at"), name="portal_achievement_scope_idx")],
        }),
    ]
