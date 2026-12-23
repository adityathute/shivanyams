"""Read-only reconciliation of the statistics response, without additional queries."""


def quality_report(payload):
    """Compare independent aggregates with the same event cutoff.

    This is a consistency check, not a historical traffic audit or a proof of
    record-level completeness. Concurrent writes can cause temporary differences.
    """
    data = payload["dashboard_v2"]
    metrics = {key: row["value"] for key, row in payload["metrics"].items()}
    traffic = payload["traffic"]
    web = metrics["website_views"]
    post = metrics["post_views"]
    visitors = data["visitors"]
    interactions = data["content_engagement"]["interactions"]
    inventory = data["content_engagement"]["inventory"]
    advanced = data["advanced"]
    activity = advanced["activity"]
    networks = advanced["anonymous_networks"]
    geography = advanced["geography"]
    checks = []

    def equal(code, label, expected, actual):
        checks.append({"code": code, "label": label, "expected": expected,
                       "actual": actual, "status": "match" if expected == actual else "review"})

    def total(rows, field="views"):
        return sum(row[field] for row in rows)

    for source, count in (("website", web), ("post", post)):
        row = traffic[source]
        equal(source + "_public", source.title() + " public events", count, row["public_views"])
        equal(source + "_classified", source.title() + " classified event totals",
              row["total_views"], sum(row["views_by_kind"].values()))
        equal(source + "_identities", source.title() + " identity split", row["public_unique_visitors"],
              row["registered_unique_visitors"] + row["anonymous_unique_visitors"])
    equal("website_growth", "Website views and growth report", web, data["growth"]["current_views"])
    equal("website_identity", "Unique website visitors", metrics["website_visitors"], visitors["unique_visitors"])
    equal("registered", "Registered website visitors", metrics["users"], visitors["registered_visitors"])
    equal("visitor_type", "Registered and anonymous visitor split", metrics["website_visitors"],
          visitors["registered_visitors"] + visitors["anonymous_visitors"])
    equal("visitor_cohort", "New and returning visitor split", metrics["website_visitors"],
          visitors["new_visitors"] + visitors["returning_visitors"])
    equal("post_identity", "Unique post visitors", metrics["post_visitors"], traffic["post"]["public_unique_visitors"])
    for key in ("daily", "weekly", "monthly", "yearly", "hours", "weekdays", "devices", "browsers", "languages"):
        equal("web_" + key, "Website " + key + " breakdown", web, total(data[key]))
    equal("os", "Operating system breakdown", web, total(advanced["operating_systems"]))
    equal("referrers", "Website referrer breakdown", web,
          sum(data["reports"]["referrals"]["website_views_by_referrer_type"].values()))
    equal("post_categories", "Post views by category", post, total(data["category_views"]))
    for key in ("view_types", "devices", "languages"):
        equal("post_" + key, "Post " + key.replace("_", " ") + " breakdown", post,
              total(data["reports"]["post_traffic"][key], "total"))
    for key in ("comments", "replies", "shares", "saved_posts"):
        equal(key, key.replace("_", " ").capitalize(), metrics["saved" if key == "saved_posts" else key],
              interactions[key])
    equal("questions", "Question records", metrics["questions"], interactions["questions"]["total"])
    equal("question_split", "Answered and unanswered questions", metrics["questions"],
          interactions["questions"]["answered"] + interactions["questions"]["unanswered"])
    for reaction, metric in (("like", "likes"), ("dislike", "dislikes")):
        equal(metric, metric.capitalize() + " on posts and comments", metrics[metric],
              sum(row["total"] for key in ("post_reactions", "comment_reactions")
                  for row in interactions[key] if row["reaction"] == reaction))
    equal("reports", "Post and comment reports", metrics["reports"],
          total(interactions["post_reports"], "total") + total(interactions["comment_reports"], "total"))
    equal("subscribers", "Active subscriber snapshot", metrics["subscribers"],
          data["content_engagement"]["newsletter"]["active_subscribers"])
    equal("inventory_status", "Post inventory by status", inventory["total_posts"], total(inventory["posts_by_status"], "total"))
    equal("inventory_category", "Post inventory by category", inventory["total_posts"], total(inventory["posts_by_category"], "total"))
    equal("geography", "Located and unknown website views", web, geography["located_views"] + geography["unknown_views"])
    for field in ("countries", "regions", "cities"):
        equal("geo_" + field, "Geographic " + field + " breakdown", web, total(geography[field]))
    equal("network", "Checked and unclassified website views", web, networks["checked_views"] + networks["unclassified_views"])
    equal("sample_duration", "Activity samples with and without duration", activity["page_samples_received"],
          activity["measured_page_visits"] + activity["page_samples_without_duration"])
    excluded = data["non_public"]["excluded_by_source_and_kind"]
    for source in ("website", "post"):
        equal(source + "_excluded", source.title() + " excluded events",
              traffic[source]["total_views"] - traffic[source]["public_views"],
              sum(row["views"] for row in excluded if row["source"] == source))
    feeds = data["non_public"]["crawler_feeds"]
    unknown_os = sum(row["views"] for row in advanced["operating_systems"]
                     if not str(row["operating_system"] or "").strip() or str(row["operating_system"]).lower() == "unknown")
    return {
        "checks": checks,
        "matched_checks": sum(row["status"] == "match" for row in checks),
        "review_checks": sum(row["status"] == "review" for row in checks),
        "coverage": {
            "public_website_views": web, "public_post_views": post,
            "excluded_website_events": sum(row["views"] for row in excluded if row["source"] == "website"),
            "excluded_post_events": sum(row["views"] for row in excluded if row["source"] == "post"),
            "known_os_views": web - unknown_os,
            "unknown_os_views": unknown_os,
            "excluded_staff_events": sum(row["views"] for row in excluded if row["kind"] == "staff"),
            "excluded_admin_events": sum(row["views"] for row in excluded if row["kind"] == "admin"),
            "excluded_bot_events": sum(row["views"] for row in excluded if row["kind"] in ("search_bot", "ai_bot", "other_bot")),
            "excluded_unknown_events": sum(row["views"] for row in excluded if row["kind"] == "unknown"),
            "missing_browser_views": data["visitor_behaviour"]["missing_browser_views"],
            "fresh_bot_feeds": sum(row["status"] == "fresh" for row in feeds),
            "stale_bot_feeds": sum(row["status"] == "stale" for row in feeds),
            "missing_bot_feeds": sum(row["status"] == "missing" for row in feeds),
        },
        "definition": "Read-only comparison of report aggregates in this response. Matching totals do not verify historical classification or every individual record. Concurrent writes and current snapshots can temporarily differ; refresh before investigating.",
    }
