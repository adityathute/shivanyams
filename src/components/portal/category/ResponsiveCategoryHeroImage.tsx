import { getImageProps } from "next/image";

// All three category illustrations are hidden by their parent on narrow screens.
// A media-specific source prevents downloading the desktop illustration there,
// while keeping the original responsive optimizer and eager desktop discovery.
const hiddenMobileSource = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export function ResponsiveCategoryHeroImage({ src, alt, className, sizes }: {
  src: string;
  alt: string;
  className: string;
  sizes: string;
}) {
  const { props } = getImageProps({
    src, alt, className, width: 960, height: 480, sizes,
    loading: "eager", fetchPriority: "high",
  });
  return (
    <picture style={{ display: "contents" }}>
      <source media="(max-width: 760px)" srcSet={hiddenMobileSource} />
      {/* eslint-disable-next-line @next/next/no-img-element -- getImageProps supplies the optimized responsive image. */}
      <img {...props} />
    </picture>
  );
}
