from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0079_notification_collection_control")]
    operations = [
        migrations.CreateModel(
            name="PortalStaff",
            fields=[
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("auth_user_id", models.CharField(max_length=128, primary_key=True, serialize=False)),
                ("display_name", models.CharField(blank=True, max_length=240)),
                ("is_active", models.BooleanField(default=False)),
                ("permissions", models.JSONField(blank=True, default=list)),
                ("categories", models.JSONField(blank=True, default=list)),
            ],
        ),
        migrations.CreateModel(
            name="PortalStaffAudit",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("staff_auth_id", models.CharField(db_index=True, max_length=128)),
                ("actor_auth_id", models.CharField(max_length=128)),
                ("action", models.CharField(max_length=16)),
                ("before", models.JSONField(default=dict)),
                ("after", models.JSONField(default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
        ),
    ]
