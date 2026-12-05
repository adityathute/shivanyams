# File Location: shivanyams/backend/apps/portal/migrations/0063_postview_view_type.py
# Repository Commit: 4b978cc575b2f11ccd9a874490b9e1dcf77a6d2a
# Cleanup Status: Cleanup Pending
# Cleanup Info: Preserve existing page events; add Quick Use source. UI/CSS: 0. Migration execution pending.
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0062_guide_sections")]
    operations = [
        migrations.AddField(
            model_name="postview", name="view_type",
            field=models.CharField(max_length=12, choices=[("page", "Page View"), ("quick_use", "Quick Use")], default="page"),
        ),
    ]
