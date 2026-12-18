from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0093_portal_staff_role")]
    operations = [
        migrations.CreateModel(
            name="StaffFeatureAudit",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("actor_auth_id", models.CharField(max_length=128, db_index=True)),
                ("feature", models.CharField(max_length=32)),
                ("target", models.CharField(max_length=128)),
                ("before", models.JSONField(default=dict)),
                ("after", models.JSONField(default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
        ),
    ]
