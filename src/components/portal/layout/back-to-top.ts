/* File Location: shivanyams/src/components/portal/layout/back-to-top.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2)
 * Repository Commit: 0bf2f18fbb6f03a181fa328a772cbaec057fe6e7
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Pure scroll visibility rule. UI/CSS: 0.
 */
// Progress is measured against the scrollable distance, not total document height.
export function shouldShowBackToTop(scrollTop: number, scrollHeight: number, clientHeight: number): boolean {
  const distance = scrollHeight - clientHeight;
  return clientHeight > 0 && distance >= Math.max(480, clientHeight * 0.75)
    && scrollTop >= Math.max(480, distance * 0.75);
}
