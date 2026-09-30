export type DomainRatingEstimateStatusV1 =
  | "initial_estimate"
  | "established"
  | null;

export type DomainRatingTrustInputV1 = {
  rating: unknown;
  confidence: unknown;
  evidenceCount: unknown;

  estimateStatus:
    DomainRatingEstimateStatusV1;
};

const MIN_ESTABLISHED_CONFIDENCE =
  0.65;

const MIN_ESTABLISHED_EVIDENCE =
  8;

export function trustedDomainRatingV1({
  rating,
  confidence,
  evidenceCount,
  estimateStatus,
}: DomainRatingTrustInputV1):
  number | null {
  // Number(null) and Number("") are zero, but a missing value is not a KR.
  if (
    (typeof rating !== "number" && typeof rating !== "string") ||
    (typeof rating === "string" && rating.trim() === "")
  ) {
    return null;
  }

  const parsedRating =
    Number(
      rating,
    );

  const parsedConfidence =
    Number(
      confidence,
    );

  const parsedEvidenceCount =
    Number(
      evidenceCount,
    );

  if (
    !Number.isFinite(
      parsedRating,
    ) ||
    !Number.isFinite(
      parsedConfidence,
    ) ||
    !Number.isFinite(
      parsedEvidenceCount,
    )
  ) {
    return null;
  }

  if (
    estimateStatus !==
    "established"
  ) {
    return null;
  }

  if (
    parsedConfidence <
    MIN_ESTABLISHED_CONFIDENCE
  ) {
    return null;
  }

  if (
    parsedEvidenceCount <
    MIN_ESTABLISHED_EVIDENCE
  ) {
    return null;
  }

  return Math.min(
    1000,
    Math.max(
      0,
      parsedRating,
    ),
  );
}
