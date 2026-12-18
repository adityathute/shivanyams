from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("portal", "0092_seo_measurement")]
    operations = [
        migrations.AddField(
            model_name="portalstaff",
            name="role",
            field=models.CharField(max_length=24, default="custom", choices=[["administrator","Administrator"],["manager","Manager"],["post_editor","Post Editor"],["seo_manager","SEO Manager"],["statistics","Statistics"],["viewer","Viewer"],["family_member","Family Member"],["custom","Custom"]]),
        ),
    ]
