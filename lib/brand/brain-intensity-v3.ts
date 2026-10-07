export type BrainRatingV3 = { slug: string; rating: number | null };

/** Maps the absolute 0–1000 Knowledge Rating scale to enhancement-layer opacity. */
export function brainRatingIntensity(score: number | null): number {
  if (score === null || !Number.isFinite(score)) return 0.05;
  const value = Math.max(0, Math.min(1000, score));
  const stops = [[0, 0.05], [200, 0.08], [300, 0.12], [500, 0.225], [700, 0.325], [900, 0.45], [1000, 0.5]] as const;
  for (let index = 1; index < stops.length; index += 1) {
    const [upperScore, upperIntensity] = stops[index];
    if (value <= upperScore) {
      const [lowerScore, lowerIntensity] = stops[index - 1];
      const progress = (value - lowerScore) / (upperScore - lowerScore);
      return lowerIntensity + (upperIntensity - lowerIntensity) * progress;
    }
  }
  return 0.5;
}
