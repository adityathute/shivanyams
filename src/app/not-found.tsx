import type { Metadata } from "next";
import { GlobalNotFoundPage } from "../components/portal/post/GlobalNotFoundPage";

export const metadata: Metadata = {
  title: "Page Not Found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return <GlobalNotFoundPage />;
}
