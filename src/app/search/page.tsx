import { Suspense } from "react";
import { SearchPage } from "../../components/portal/search/SearchPage";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SearchPage />
    </Suspense>
  );
}

import { getStaticPageMetadata } from "../../lib/seo";
export const metadata = { ...getStaticPageMetadata("Search", "Search public portal content.", "/search"), robots: { index: false, follow: true, googleBot: { index: false, follow: true } } };
