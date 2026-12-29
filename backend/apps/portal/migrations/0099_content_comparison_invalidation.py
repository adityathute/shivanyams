from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("portal", "0098_content_index")]
    operations = [
        migrations.CreateModel(
            name="ContentComparisonInvalidation",
            fields=[
                ("post", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, primary_key=True, serialize=False, to="portal.post")),
                ("changed_at", models.DateTimeField(db_index=True)),
            ],
        ),
    ]
