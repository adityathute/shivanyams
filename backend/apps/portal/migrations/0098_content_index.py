from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("portal", "0097_content_verification")]
    operations = [
        migrations.CreateModel(
            name="ContentIndexRevision",
            fields=[
                ("post", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, primary_key=True, serialize=False, to="portal.post")),
                ("revision", models.DateTimeField()),
                ("audit_version", models.PositiveIntegerField()),
            ],
        ),
        migrations.CreateModel(
            name="ContentIndexKey",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("key", models.CharField(max_length=64)),
                ("post", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to="portal.post")),
            ],
            options={"constraints": [models.UniqueConstraint(fields=("key", "post"), name="portal_content_key_unique")]},
        ),
    ]
