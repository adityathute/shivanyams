import { getStaticPageMetadata } from "../../lib/seo";
import { SitemapPage } from "../../components/static-pages/Sitemap/SitemapPage";

export const metadata = getStaticPageMetadata("Sitemap", "Explore all public sections of SHIVANYAMS.", "/sitemap");

export default function SitemapPageRoute() {
  return <SitemapPage />;
}
