/* File Location: shivanyams/src/app/robots.ts
 * Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2)
 * Repository Commit: 2ba117b036d7b4adfc1e74accb8c80624eadf98a
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Explicit public search crawler access; optional GPTBot training opt-out; noindex routes remain crawlable for robots metadata. Runtime pending.
 */
import type { MetadataRoute } from "next";
import { SITE_URL } from "../lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: ["Googlebot", "Bingbot", "OAI-SearchBot", "PerplexityBot"], allow: "/" },
      process.env.AI_TRAINING_CRAWL === "deny"
        ? { userAgent: "GPTBot", disallow: "/" }
        : { userAgent: "GPTBot", allow: "/" },
      { userAgent: "*", allow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
