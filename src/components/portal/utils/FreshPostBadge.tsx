import type { Item } from "../data/portal-data";
import { isNewlyPublished } from "./latest-updates-sort";

const labels = {
  en: "New",
  mr: "नवीन",
  hi: "नया",
} as const;

export function FreshPostBadge({ item, language, now = Date.now() }: { item: Item; language: string; now?: number }) {
  if (!isNewlyPublished(item, now)) return null;
  const key = language === "mr" || language === "hi" ? language : "en";
  return <span className="updates-fresh-badge" aria-label={labels[key]}>{labels[key]}</span>;
}
