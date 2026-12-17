from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("portal", "0088_achievement_reads")]
    operations = [
        migrations.CreateModel(name="AchievementCorrection", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("actor", models.CharField(max_length=128)),
            ("reason", models.CharField(max_length=500)),
            ("action", models.CharField(max_length=12)),
            ("created_at", models.DateTimeField(auto_now_add=True)),
            ("record", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="corrections", to="portal.achievementrecord")),
        ], options={"indexes": [models.Index(fields=("record", "-id"), name="portal_achievement_corr_idx")]}),
    ]
