import { WebsiteSeoSkeleton } from "./WebsiteSeoSkeleton";

/** One public-safe layout for cold and returning visits. Saved reports
 * remain inside the existing authorized dashboard. */
export function SeoAccessFallback() {
  return <WebsiteSeoSkeleton/>;
}
