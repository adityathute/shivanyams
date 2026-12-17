from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0081_staff_submissions")]
    operations = [
        migrations.AddField(
            model_name="staffsubmission",
            name="source",
            field=models.CharField(default="unknown", max_length=16),
        ),
    ]
