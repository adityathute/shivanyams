from django.contrib.postgres.operations import AddIndexConcurrently
from django.db import migrations, models


class Migration(migrations.Migration):
    atomic = False
    dependencies = [("portal", "0070_classified_traffic_details")]

    operations = [
        AddIndexConcurrently(
            model_name="postview",
            index=models.Index(fields=("viewed_at",), name="portal_post_time_idx"),
        ),
        AddIndexConcurrently(
            model_name="websiteview",
            index=models.Index(fields=("viewed_at",), name="portal_website_time_idx"),
        ),
        AddIndexConcurrently(
            model_name="excludedtrafficevent",
            index=models.Index(
                fields=("source", "kind", "-viewed_at", "-id"), name="portal_traffic_detail_idx",
            ),
        ),
    ]
