from django.db import migrations, models


def backfill(apps, schema_editor):
    Post = apps.get_model("portal", "Post")
    Submission = apps.get_model("portal", "StaffSubmission")
    Staff = apps.get_model("portal", "PortalStaff")
    profiles = dict(Staff.objects.values_list("auth_user_id", "display_name"))
    # Historical new-post publications are evidence of staff authorship.
    # Prior supported post creation paths were administrator-only.
    for post_id, identity in Submission.objects.filter(target_post_id__isnull=True, status="published", published_post_id__isnull=False).values_list("published_post_id", "author_auth_id"):
        Post.objects.filter(pk=post_id, owner_auth_id=identity, author_label="").update(author_label=profiles.get(identity, "") or "Unknown staff")
    Post.objects.filter(author_label="").exclude(owner_auth_id="").update(author_label="Admin")
    Post.objects.filter(author_label="").update(author_label="Unknown")
    for identity, name in profiles.items():
        Submission.objects.filter(author_auth_id=identity, author_label="").update(author_label=name or "Unknown staff")
    Submission.objects.filter(author_label="").update(author_label="Unknown staff")


class Migration(migrations.Migration):
    dependencies = [("portal", "0083_staff_welcome")]
    operations = [
        migrations.AddField(model_name="post", name="author_label", field=models.CharField(blank=True, default="", max_length=240)),
        migrations.AddField(model_name="staffsubmission", name="author_label", field=models.CharField(blank=True, default="", max_length=240)),
        migrations.RunPython(backfill, migrations.RunPython.noop),
    ]
