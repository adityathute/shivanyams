import django.core.validators
import django.utils.timezone
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0073_advanced_statistics")]

    operations = [
        migrations.AddField(
            model_name="videodetails",
            name="upload_date",
            field=models.DateField(
                blank=True, null=True,
                validators=[django.core.validators.MaxValueValidator(django.utils.timezone.localdate)],
                help_text="Verified original video publication date; leave blank if unknown.",
            ),
        ),
    ]
