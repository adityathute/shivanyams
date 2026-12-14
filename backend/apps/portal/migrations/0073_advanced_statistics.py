from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0072_suggested_post_relation")]

    operations = [
        migrations.AddField(
            model_name="websiteview",
            name="operating_system",
            field=models.CharField(default="Unknown", max_length=24),
        ),
        migrations.CreateModel(
            name="PortalActivity",
            fields=[
                ("id", models.UUIDField(editable=False, primary_key=True, serialize=False)),
                ("kind", models.CharField(max_length=16)),
                ("browser_key", models.CharField(max_length=76)),
                ("identity_key", models.CharField(max_length=76)),
                ("path", models.CharField(blank=True, max_length=300)),
                ("tool_key", models.CharField(blank=True, max_length=120)),
                ("started_at", models.DateTimeField(auto_now_add=True)),
                ("elapsed_seconds", models.PositiveIntegerField(default=0)),
                ("active_seconds", models.PositiveIntegerField(default=0)),
                ("scroll_percent", models.PositiveSmallIntegerField(blank=True, null=True)),
                ("video_percent", models.PositiveSmallIntegerField(blank=True, null=True)),
                ("ended", models.BooleanField(default=False)),
            ],
            options={
                "indexes": [models.Index(fields=["kind", "started_at"], name="portal_activity_kind_time")],
            },
        ),
    ]
