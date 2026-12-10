from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0068_excludedtrafficevent")]

    operations = [
        migrations.AddField(
            model_name="excludedtrafficevent",
            name="verification",
            field=models.CharField(default="unverified", max_length=24),
        ),
        migrations.CreateModel(
            name="BotRangeSnapshot",
            fields=[
                ("agent", models.CharField(max_length=64, primary_key=True, serialize=False)),
                ("prefixes", models.JSONField(default=list)),
                ("fetched_at", models.DateTimeField()),
            ],
        ),
    ]
