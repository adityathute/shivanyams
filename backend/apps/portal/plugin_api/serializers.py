from urllib.parse import urlsplit
from django.utils import timezone


def localized(obj, field, lang):
    return getattr(obj, f"{field}_{lang}", "") or getattr(obj, f"{field}_en", "") or ""


def safe_url(value):
    try:
        parsed = urlsplit(value or "")
        if parsed.scheme in ("http", "https") and parsed.hostname and not parsed.username and not parsed.password:
            return value
    except ValueError:
        pass
    return ""


def serialize_post(post, lang, detail=False):
    data = {
        "category": post.category.slug,
        "slug": post.slug,
        "title": localized(post, "title", lang),
        "summary": localized(post, "summary", lang)[:2000],
        "url": f"https://www.shivanyams.com/{post.category.slug}/{post.slug}",
        "location": post.location,
        "state": post.state,
        "published_at": post.published_at,
        "links": [{"name": localized(link, "name", lang), "url": safe_url(link.url)}
                  for link in post.important_links.all() if safe_url(link.url)][:20],
    }
    job = getattr(post, "job_details", None)
    if job:
        deadline = post.deadline
        status = post.application_status
        data["job"] = {
            "vacancies": job.total_vacancies,
            "qualification": job.educational_qualification[:2000],
            "application_status": status,
            "deadline": deadline,
            "deadline_time": post.deadline_time,
            "application_start": post.application_start,
            "fee": job.application_fee[:1000],
            "fee_note": localized(job, "application_fee_note", lang)[:1000],
            "qualification_mode": job.education_mode,
            "official_notification_url": safe_url(job.official_notification_url),
            "official_website": safe_url(job.official_website),
            "apply_url": safe_url(job.apply_url),
        }
    if detail and job:
        data["job"]["positions"] = [
            {
                "name": localized(position, "post_name", lang),
                "vacancies": position.vacancies,
                "qualification": localized(position, "educational_qualification", lang),
                "educations": [localized(e, "qualification", lang) for e in position.educations.all()],
                "age_min": position.age_min,
                "age_max": position.age_max,
                "age_as_on_date": position.age_as_on_date,
                "eligible_dob_from": position.eligible_dob_from,
                "eligible_dob_to": position.eligible_dob_to,
                "age_note": localized(position, "age_limit_note", lang),
                "fees": [{"category": localized(fee, "category_name", lang),
                          "amount": fee.fee_amount,
                          "note": localized(fee, "fee_note", lang)}
                         for fee in position.fees.all()],
            }
            for position in job.posts.all()
        ]
        data["job"]["fee_note"] = localized(job, "application_fee_note", lang)
        data["job"]["application_mode"] = job.application_mode
    if detail:
        data["body"] = localized(post, "body", lang)
        data["required_documents"] = [
            {"name": localized(d, "name", lang), "description": localized(d, "description", lang),
             "requirement": d.requirement, "original_required": d.original_required,
             "photocopy_required": d.photocopy_required, "number_of_copies": d.number_of_copies,
             "quantity": d.quantity, "instructions": localized(d, "instructions", lang)}
            for d in post.required_documents.all()
        ]
        data["photo_requirements"] = [
            {"type": p.photo_type, "size": p.photo_size, "quantity": p.photo_quantity,
             "background": p.photo_background, "specifications": p.other_specifications,
             "instructions": localized(p, "instructions", lang)}
            for p in post.photo_requirements.all()
        ]
        data["signature_requirements"] = [
            {"type": p.signature_type, "format": p.signature_format, "size": p.signature_size,
             "specifications": p.other_specifications, "instructions": localized(p, "instructions", lang)}
            for p in post.signature_requirements.all()
        ]
        data["dates"] = [{"type": d.date_type, "format": d.date_format,
                          "label": localized(d, "label", lang), "date": d.date,
                          "start_date": d.start_date, "end_date": d.end_date,
                          "new_date": d.new_date, "time": d.time, "new_time": d.new_time,
                          "old_date": d.old_date, "old_time": d.old_time,
                          "description": localized(d, "description", lang)} for d in post.important_dates.all()]
    return data
