/* File Location: shivanyams/src/app/manifest.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 7545afde98230f0202b0d3e4d6e41a98e3f74bd9
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: PWA manifest points to real versioned 192px and 512px transparent PNG icons; all other manifest settings retained. UI/CSS: 0; installed-app/browser verification pending.
 */
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SHIVANYAMS",
    short_name: "SHIVANYAMS",
    description:
      "Government jobs, schemes, exam notifications, results and useful public-service updates.",
    start_url: "/",
    display: "standalone",
    background_color: "#10233f",
    theme_color: "#2563eb",
    icons: [
      {
        src: "/favicons/v2/favicon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/favicons/v2/favicon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
