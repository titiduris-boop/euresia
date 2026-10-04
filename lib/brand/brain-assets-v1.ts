/** Canonical visual mapping; business slugs and progression remain unchanged. */
export const BRAIN_ASSETS_V1 = {
  global: "/brand/brain/brain-global.webp",
  history: "/brand/brain/brain-history.webp",
  geography: "/brand/brain/brain-geography.webp",
  science: "/brand/brain/brain-science.webp",
  "arts-culture": "/brand/brain/brain-arts-culture.webp",
  economics: "/brand/brain/brain-economy.webp",
  "politics-institutions": "/brand/brain/brain-politics-institutions.webp",
  sport: "/brand/brain/brain-sport.webp",
} as const;

export function brainAssetV1(activeSlug: string | null) {
  return activeSlug && Object.hasOwn(BRAIN_ASSETS_V1, activeSlug)
    ? BRAIN_ASSETS_V1[activeSlug as keyof typeof BRAIN_ASSETS_V1]
    : BRAIN_ASSETS_V1.global;
}
