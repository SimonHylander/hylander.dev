/** Build-time image widths. vite.config.ts makes every image import under src/content return these, smallest first. */
type ImageWidths = { src: string; width: number; height: number }[];

/**
 * A screenshot in MDX prose. Import the image in the MDX file and pass it as `src`. The 16 px
 * variant, scaled up behind the image, stands in for Next's blur placeholder while it loads.
 */
export function Figure({ src, alt, caption }: { src: ImageWidths; alt: string; caption?: string }) {
  const [placeholder, ...sizes] = src;
  // Widths above the source size all come out at the source size. Keep one of each.
  const widths = sizes.filter((size, index) => sizes.findIndex(({ width }) => width === size.width) === index);
  const largest = widths.at(-1) ?? placeholder;
  if (!placeholder || !largest) return null;

  return (
    <figure>
      <img
        src={largest.src}
        srcSet={widths.map(({ src, width }) => `${src} ${width}w`).join(", ")}
        sizes="(min-width: 44rem) 44rem, 100vw"
        alt={alt}
        width={largest.width}
        height={largest.height}
        loading="lazy"
        decoding="async"
        style={{ backgroundImage: `url(${placeholder.src})`, backgroundSize: "cover" }}
        className="h-auto w-full rounded-md border border-line"
      />
      {caption && <figcaption className="mt-2 text-meta text-muted">{caption}</figcaption>}
    </figure>
  );
}
