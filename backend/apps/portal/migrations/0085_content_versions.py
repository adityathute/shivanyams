from django.db import migrations, models


def backfill(apps, schema_editor):
    Post = apps.get_model("portal", "Post")
    Version = apps.get_model("portal", "PostVersion")
    Submission = apps.get_model("portal", "StaffSubmission")
    Event = apps.get_model("portal", "StaffSubmissionEvent")
    db = schema_editor.connection.alias
    for post in Post.objects.using(db).only("id", "status", "published_at").iterator():
        major, minor = 0, 0
        current = None
        for version in Version.objects.using(db).filter(post_id=post.pk).order_by("version_number").iterator():
            if version.is_published or version.published_at is not None:
                major, minor = major + 1, 0
            else:
                minor += 1
            Version.objects.using(db).filter(pk=version.pk).update(content_major=major, content_minor=minor)
            if version.is_published:
                current = (major, 0)
        if post.status == "published":
            # Some legacy publications predate snapshot history. Preserve a single baseline.
            pair = current or (max(major, 1), 0)
        else:
            pair = (major, minor) if major or minor else (0, 1)
        Post.objects.using(db).filter(pk=post.pk).update(content_major=pair[0], content_minor=pair[1])
    for item in Submission.objects.using(db).all().iterator():
        major = 0
        if item.target_post_id:
            previous = Version.objects.using(db).filter(post_id=item.target_post_id, published_at__lte=item.created_at).order_by("-version_number").first()
            if previous:
                major = previous.content_major
            elif Post.objects.using(db).filter(pk=item.target_post_id, published_at__lte=item.created_at).exists():
                major = 1
        minor = 1
        previous_document = None
        for event in Event.objects.using(db).filter(submission_id=item.pk).order_by("revision", "pk").iterator():
            if previous_document is not None and event.document != previous_document and event.action == "save":
                minor += 1
            previous_document = event.document
            if event.action == "publish":
                published = Version.objects.using(db).filter(post_id=item.published_post_id, published_at__lte=event.created_at, published_at__gte=item.created_at).order_by("-version_number").first()
                major, minor = (published.content_major, 0) if published else (major + 1, 0)
            Event.objects.using(db).filter(pk=event.pk).update(content_major=major, content_minor=minor)
        Submission.objects.using(db).filter(pk=item.pk).update(content_major=major, content_minor=minor)


class Migration(migrations.Migration):
    dependencies = [("portal", "0084_post_author_attribution")]
    operations = [
        migrations.AddField(model_name=model, name=name, field=models.PositiveIntegerField(default=default))
        for model in ("post", "postversion", "staffsubmission", "staffsubmissionevent")
        for name, default in (("content_major", 0), ("content_minor", 1))
    ] + [migrations.RunPython(backfill, migrations.RunPython.noop)]
