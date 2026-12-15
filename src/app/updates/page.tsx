import { getStaticPageMetadata } from "../../lib/seo";

export const metadata = getStaticPageMetadata(
  "Latest Jobs, Exams and Public Service Updates",
  "Browse the latest published jobs, government schemes, examination notices, admit cards, results, guides, videos and useful digital tools on ShivanyaMS.",
  "/updates",
);

import { UpdatesPage } from "../../components/portal/home/UpdatesPage";

export default function Page() {
  return <UpdatesPage />;
}
