/* File Location: shivanyams/src/components/portal/layout/back-to-top.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2)
 * Repository Commit: 0bf2f18fbb6f03a181fa328a772cbaec057fe6e7
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Pure post category eligibility, scroll visibility and footer clearance rules. UI/CSS: 0.
 */
// Progress is measured against the scrollable distance, not total document height.
export function shouldShowBackToTop(scrollTop: number, scrollHeight: number, clientHeight: number): boolean {
  const distance = scrollHeight - clientHeight;
  return clientHeight > 0 && distance >= Math.max(480, clientHeight * 0.75)
    && scrollTop >= Math.max(480, distance * 0.75);
}

/** Reserve a gap above the visible policy/copyright footer, including wrapped mobile rows. */
export function getBackToTopFooterOffset(viewportHeight: number, footerTop: number, footerBottom: number): number {
  if (viewportHeight <= 0 || footerBottom <= 0 || footerTop >= viewportHeight) return 0;
  return Math.max(0, Math.min(Math.ceil(viewportHeight - footerTop + 12), viewportHeight - 56));
}

export function isBackToTopPostCategory(category: string): boolean {
  return ["jobs", "schemes", "exams", "admit-cards", "results", "guides"].includes(category);
}
