/*
 * File Location: shivanyams/src/components/portal/post/PortalContentNotFound.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: a3e802f7ba90b45a1d57fd180d9672e768de93fd
 * Both repositories are read-only references.
 * Cleanup Status: Clean
 * Cleanup Info: Batch 13 audit. UI Audit: Next.js Image and Link; no shivanya-ui component needed for this simple 404 panel. CSS mapping: PortalContentNotFound.css; component/asset usage reviewed.
 */
"use client";

import Image from "next/image";
import Link from "next/link";

import "./../../../styles/legacy/components/portal/post/PortalContentNotFound.css";

interface PortalContentNotFoundProps {
  categoryLabel: string;
  categoryHref: string;
}

export function PortalContentNotFound({
  categoryLabel,
  categoryHref,
}: PortalContentNotFoundProps) {
  return (
    <section className="portal-not-found">
      <div className="portal-not-found-content">
        <span className="portal-not-found-eyebrow">
          ERROR 404
        </span>

        <h1>
          Oops! Page
          <br />
          <span>Not Found</span>
        </h1>

        <p>
          Sorry, we couldn&apos;t find the content you&apos;re looking for.
          It may have been removed, renamed, or the link might be incorrect.
        </p>

        <div className="portal-not-found-actions">
          <Link
            href={categoryHref}
            className="portal-not-found-button"
          >
            Back to {categoryLabel}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>

      <div className="portal-not-found-visual" aria-hidden="true">
        <Image
          src="/images/404/404-960.webp"
          alt=""
          width={960}
          height={480}
          sizes="(max-width: 600px) 480px, (max-width: 900px) 640px, 960px"
          priority
          className="portal-not-found-image"
        />
      </div>
    </section>
  );
}
