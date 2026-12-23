// These illustrations already have checked-in 480, 640 and 960px WebP
// variants. Serve them directly instead of resizing them on a cold server.
// The parent of each illustration is hidden at the same mobile breakpoint.
const hiddenMobileSource = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export function ResponsiveCategoryHeroImage({ src, alt, className, sizes }: {
  src: string;
  alt: string;
  className: string;
  sizes: string;
}) {
  const variants = src.endsWith("-960.webp")
    ? [480, 640, 960].map(width => `${src.replace(/-960\.webp$/, `-${width}.webp`)} ${width}w`).join(", ")
    : undefined;
  return (
    <picture style={{ display: "contents" }}>
      <source media="(max-width: 760px)" srcSet={hiddenMobileSource} />
      {/* eslint-disable-next-line @next/next/no-img-element -- checked-in WebP variants require no runtime resize. */}
      <img src={src} srcSet={variants} sizes={variants ? sizes : undefined}
        alt={alt} className={className} width={960} height={480}
        loading="eager" fetchPriority="high" decoding="async" />
    </picture>
  );
}
