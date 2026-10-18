import Image from "next/image";
import { brainRatingIntensity, type BrainRatingV3 } from "@/lib/brand/brain-intensity-v3";
import { brainAssetV1 } from "@/lib/brand/brain-assets-v1";

const DOMAIN_SLUGS = ["history", "geography", "economics", "science", "arts-culture", "politics-institutions", "sport"] as const;
const LAYER_FILES: Record<(typeof DOMAIN_SLUGS)[number], string> = {
  history: "history", geography: "geography", economics: "economics", science: "science",
  "arts-culture": "arts-culture", "politics-institutions": "politics-institutions", sport: "sport",
};
const DIM_FACTOR = 0.72;
const ACTIVE_DIM_FACTOR = 0.08;
const ACTIVE_BOOST = 1.35;
// Hover/focus is a temporary visual spotlight, NOT a change to the rating.
// Keep unobserved/low-score domains visibly discoverable while focused.
const FOCUSED_PREVIEW_MIN_OPACITY = 0.42;
const FOCUSED_PREVIEW_MIN_GLOW = 0.3;
const BASE_OPACITY = 0.85;
const ACTIVE_BASE_OPACITY = 0.58;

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
      priority={priority && activeSlug === null} className="brain-image-v2 brain-layer-v3 brain-base-v3"
      loading={priority ? "eager" : "lazy"}
      style={{ opacity: activeSlug === null ? BASE_OPACITY : ACTIVE_BASE_OPACITY }} />
    {DOMAIN_SLUGS.map(slug => {
      const value = ratingsBySlug.get(slug) ?? null;
      const intensity = brainRatingIntensity(value);
      const isActive = activeSlug === slug;
      const isFocused = activeSlug !== null;
      const opacity = isFocused
        ? (isActive ? Math.max(FOCUSED_PREVIEW_MIN_OPACITY, intensity * ACTIVE_BOOST) : intensity * ACTIVE_DIM_FACTOR)
        : intensity;
      const glowStrength = isActive ? Math.max(FOCUSED_PREVIEW_MIN_GLOW, intensity) : intensity;
      return <Image key={slug} src={`/brand/brain/layers/brain-layer-${LAYER_FILES[slug]}.webp`} alt="" width={1254} height={1254} sizes={sizes}
        loading={priority ? "eager" : "lazy"} className="brain-image-v2 brain-layer-v3" data-domain={slug}
        style={{ "--brain-intensity": intensity, "--brain-opacity": opacity,
          "--brain-dim-factor": isFocused && !isActive ? ACTIVE_DIM_FACTOR : DIM_FACTOR,
          "--brain-saturation": 1 + intensity * (isActive ? 0.65 : 0.45),
          "--brain-brightness": 1 + intensity * (isActive ? 0.4 : 0.25),
          "--brain-glow-blur": `${glowStrength * (isActive ? 14 : 10)}px`,
          "--brain-glow-alpha": glowStrength * (isActive ? 0.28 : 0.18) } as React.CSSProperties} />;
    })}
  </div>;
}
