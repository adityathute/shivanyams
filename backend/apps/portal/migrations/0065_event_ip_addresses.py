from django.db import migrations, models

class Migration(migrations.Migration):
    dependencies = [("portal", "0064_analytics_attribution_outbound_click")]
    operations = [
        migrations.AddField(model_name="postview", name="ip_address", field=models.GenericIPAddressField(blank=True, null=True)),
        migrations.AddField(model_name="outboundlinkclick", name="ip_address", field=models.GenericIPAddressField(blank=True, null=True)),
    ]
