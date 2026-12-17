from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("portal", "0087_achievements")]
    operations = [
        migrations.CreateModel(name="AchievementRead", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("account", models.CharField(max_length=128)),
            ("record", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to="portal.achievementrecord")),
            ("read_at", models.DateTimeField(auto_now_add=True)),
        ], options={"constraints": [models.UniqueConstraint(fields=("account", "record"), name="portal_achievement_read_unique")]}),
    ]
