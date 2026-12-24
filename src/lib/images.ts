import variants from "../../scripts/data/image-variants.json";

// Only advertise thumbnails produced by the image build. SVGs and new logos
// without a variant keep their original URL, as do full-size profile images.
export function getLogoSources(logo: { src: string; width: number }, displayWidth: number) {
  const thumbnail = logo.src.replace(/\.(?:jpe?g|png|webp)$/i, "-144.webp");
  if (logo.width <= 144 || !Object.hasOwn(variants, thumbnail.replace(/^\/assets\//, ""))) {
    return { src: logo.src };
  }

  return {
    src: logo.src,
    srcset: `${thumbnail} 144w, ${logo.src} ${logo.width}w`,
    sizes: `${displayWidth}px`,
  };
}
