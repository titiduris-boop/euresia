import Image from "next/image";
import { brainRatingIntensity, type BrainRatingV3 } from "@/lib/brand/brain-intensity-v3";
import { brainAssetV1 } from "@/lib/brand/brain-assets-v1";

const DOMAIN_SLUGS = ["history", "geography", "economics", "science", "arts-culture", "politics-institutions", "sport"] as const;
const LAYER_FILES: Record<(typeof DOMAIN_SLUGS)[number], string> = {
  history: "history", geography: "geography", economics: "economics", science: "science",
  "arts-culture": "arts-culture", "politics-institutions": "politics-institutions", sport: "sport",
};
const DIM_FACTOR = 0.11;

/** Brain layers visualize public domain ratings; text scores remain the accessible source of truth. */
export function BrainVisualV2({ activeSlug, ratings, priority = false, sizes = "(min-width: 768px) 480px, (min-width: 488px) 440px, calc(100vw - 32px)" }: {
  activeSlug: string | null; ratings?: readonly BrainRatingV3[]; priority?: boolean; sizes?: string;
}) {
  if (!ratings) return <div className="brain-visual-v2" aria-hidden="true">
    <Image src={brainAssetV1(activeSlug)} alt="" width={1254} height={1254} sizes={sizes}
      priority={priority && activeSlug === null} className="brain-image-v2" />
  </div>;
  const ratingsBySlug = new Map(ratings.map(({ slug, rating }) => [slug, rating]));
  return <div className="brain-visual-v2 brain-visual-v3" aria-hidden="true">
    <Image src="/brand/brain/layers/brain-base.webp" alt="" width={1254} height={1254} sizes={sizes}
      priority={priority && activeSlug === null} className="brain-image-v2 brain-layer-v3 brain-base-v3" />
    {DOMAIN_SLUGS.map(slug => {
      const value = ratingsBySlug.get(slug) ?? null;
      const intensity = brainRatingIntensity(value);
      const opacity = activeSlug && activeSlug !== slug ? intensity * DIM_FACTOR : intensity;
      return <Image key={slug} src={`/brand/brain/layers/brain-layer-${LAYER_FILES[slug]}.webp`} alt="" width={1254} height={1254} sizes={sizes}
        className="brain-image-v2 brain-layer-v3" data-domain={slug}
        style={{ "--brain-intensity": intensity, "--brain-opacity": opacity, "--brain-dim-factor": DIM_FACTOR,
          "--brain-saturation": 0.55 + intensity * 0.65, "--brain-brightness": 0.75 + intensity * 0.3,
          "--brain-glow-blur": `${intensity * 10}px`, "--brain-glow-alpha": intensity * 0.24 } as React.CSSProperties} />;
    })}
  </div>;
}
