import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Staff Dashboard",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function StaffLayout({ children }: { children: ReactNode }) {
  return children;
}
