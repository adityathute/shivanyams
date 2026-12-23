import { getStaticPageMetadata, getServerPortalApiBase, SITE_URL } from "../lib/seo";
import { createBoundedPublicCache } from "../lib/portal-refresh";
import type { ImportantLink } from "../components/portal/utils/useImportantLinks";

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

// Seed only anonymous public links; the browser continues live revalidation.
const readHomeLinks = createBoundedPublicCache<ImportantLink[] | null>(30_000, 2, 128 * 1024);

async function getHomeLinks(): Promise<ImportantLink[] | null> {
  const base = getServerPortalApiBase();
  if (!base) return null;
  return readHomeLinks(base, async () => {
    try {
      const response = await fetch(`${base}/important-links/`, {
        credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(1500),
      });
      if (!response.ok) return null;
      const payload = await response.json();
      const rows = Array.isArray(payload) ? payload : payload?.results;
      if (!Array.isArray(rows)) return null;
      // Match the existing browser filtering and ordering contract.
      return rows.filter((link: ImportantLink) => link.is_active ?? link.active ?? false);
    } catch {
      return null;
    }
  }, value => value !== null);
}

export default async function Page() {
  const initialLinks = await getHomeLinks();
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
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <HomePage initialLinks={initialLinks ?? undefined} />
  </>;
}
