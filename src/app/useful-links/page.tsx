/* File Location: shivanyams/src/app/useful-links/page.tsx
 * Reference Repositories: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
 * Repository Commit: 4f8ff95476869332e9a582716ad78776681bc029
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Useful Links directory; runtime verification pending.
 */
import { getStaticPageMetadata } from "../../lib/seo";
import { UsefulLinksPage } from "../../components/portal/utils/UsefulLinksPage";

export const metadata = getStaticPageMetadata(
  "Useful Government and Public Service Links",
  "Explore useful government and public-service websites for recruitment, schemes, examinations, identity documents and other citizen services in one convenient directory.",
  "/useful-links",
);

export default function Page() {
  return <UsefulLinksPage />;
}
