import { getStaticPageMetadata, SITE_URL } from "../lib/seo";

export const metadata = getStaticPageMetadata(
  "Government Jobs, Schemes & Public Updates",
  "Latest government job notifications, schemes, examination updates, results, admit cards and useful public-service guides.",
  "/",
);

/* File Location: shivanyams/src/app/page.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 73e6818f3dbf916f0b5ecd3301c6df771fa88a6d
 * Both repositories are read-only references.
 */
// Cleanup Status: Clean
// Cleanup Info: Clean. Thin Next.js route wrapper delegates to components/portal/home/HomePage.tsx; no duplicate route logic or local CSS. UI component audit is recorded on the implementation component; shared legacy CSS and shivanya-ui primitives are used there. Home adds Organization and WebSite JSON-LD using the dedicated 512px organization logo and canonical host.

import { HomePage } from "../components/portal/home/HomePage";

export default function Page() {
  const organization = {
    "@type": "Organization",
    "@id": SITE_URL + "/#organization",
    name: "ShivanyaMS",
    url: SITE_URL,
    logo: SITE_URL + "/images/logo/logo-512.png",
  };
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      organization,
      { "@type": "WebSite", "@id": SITE_URL + "/#website", name: "ShivanyaMS", url: SITE_URL, publisher: { "@id": organization["@id"] } },
    ],
  };
  return <>
    {/* Match HeroSection.css exactly; preload only the selected viewport artwork. */}
    <link rel="preload" as="image" href="/images/hero/hero-960.webp" media="(width <= 640px)" fetchPriority="high" />
    <link rel="preload" as="image" href="/images/hero/hero-1440.webp" media="(640px < width <= 1440px)" fetchPriority="high" />
    <link rel="preload" as="image" href="/images/hero/hero-2048.webp" media="(width > 1440px)" fetchPriority="high" />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <HomePage />
  </>;
}
