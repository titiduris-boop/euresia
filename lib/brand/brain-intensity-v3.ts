export type BrainRatingV3 = { slug: string; rating: number | null };

/** Maps the absolute 0–1000 Knowledge Rating scale to decorative light intensity. */
export function brainRatingIntensity(score: number | null): number {
  if (score === null || !Number.isFinite(score)) return 0.04;
  const normalized = Math.max(0, Math.min(1000, score)) / 1000;
  return 0.04 + 0.96 * Math.pow(normalized, 1.45);
}
