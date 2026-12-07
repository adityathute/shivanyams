from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0065_event_ip_addresses")]
    operations = [
        migrations.CreateModel(
            name="AdminIdentity",
            fields=[
                ("auth_user_id", models.CharField(max_length=128, primary_key=True, serialize=False)),
                ("full_name", models.CharField(blank=True, max_length=240)),
                ("email", models.EmailField(blank=True, max_length=254)),
            ],
        ),
    ]
