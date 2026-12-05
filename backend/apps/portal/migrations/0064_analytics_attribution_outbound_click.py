# File Location: shivanyams/backend/apps/portal/migrations/0064_analytics_attribution_outbound_click.py
# Repository Commit: d9919cdb3f76e72fd57d7be8fe42e5a8681c87a4
# Cleanup Status: Cleanup Pending
# Cleanup Info: Campaign attribution and separate outbound click events. UI/CSS: 0. Runtime pending.
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("portal", "0063_postview_view_type")]
    operations = [
        migrations.AddField(model_name="postview", name="attribution", field=models.JSONField(blank=True, default=dict)),
        migrations.AddField(model_name="websiteview", name="attribution", field=models.JSONField(blank=True, default=dict)),
        migrations.CreateModel(
            name="OutboundLinkClick",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("target_url", models.CharField(db_index=True, max_length=1000)),
                ("source_path", models.CharField(max_length=1000)),
                ("attribution", models.JSONField(blank=True, default=dict)),
                ("clicked_at", models.DateTimeField(auto_now_add=True)),
                ("useful_link", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="click_events", to="portal.importantlink")),
            ],
        ),
    ]
