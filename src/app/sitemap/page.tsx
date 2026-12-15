import { getStaticPageMetadata } from "../../lib/seo";
import { SitemapPage } from "../../components/static-pages/Sitemap/SitemapPage";

export const metadata = getStaticPageMetadata(
  "Website Sitemap – Explore All Public Sections",
  "Find your way around ShivanyaMS with links to jobs, schemes, examinations, admit cards, results, guides, videos, free tools and other public information pages.",
  "/sitemap",
);

export default function SitemapPageRoute() {
  return <SitemapPage />;
}
