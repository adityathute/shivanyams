from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0089_achievement_corrections")]
    operations = [
        migrations.CreateModel(name="AchievementRuleSetting", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("scope", models.CharField(max_length=12)),
            ("metric", models.CharField(max_length=80)),
            ("enabled", models.BooleanField(default=True)),
            ("first", models.PositiveBigIntegerField()),
            ("updated_at", models.DateTimeField(auto_now=True)),
        ], options={"constraints": [models.UniqueConstraint(fields=("scope", "metric"), name="portal_achievement_setting_unique")]}),
        migrations.CreateModel(name="AchievementRuleAudit", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("scope", models.CharField(max_length=12)),
            ("metric", models.CharField(max_length=80)),
            ("actor", models.CharField(max_length=128)),
            ("before", models.JSONField(default=dict)),
            ("after", models.JSONField(default=dict)),
            ("reason", models.CharField(max_length=500)),
            ("created_at", models.DateTimeField(auto_now_add=True)),
        ]),
    ]
