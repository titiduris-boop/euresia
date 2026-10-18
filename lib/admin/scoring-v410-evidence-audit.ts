/**
 * V4.10: aggregate-only inspection of evidence actually recorded in the game.
 * Does not compute/enable rating V4 and does not attest historical deltas.
 */
export type ScoringEvidenceCountsV410 = Readonly<{
  totalAttempts: number;
  missionAttempts: number;
  versionedAttempts: number;
  versionedMissionAttempts: number;
  persistedPresentations: number;
  qcmAttempts: number;
  trueFalseAttempts: number;
  shortAnswerAttempts: number;
  completedMissions: number;
}>;

export type ScoringEvidenceSummaryV410 = Readonly<{
  counts: ScoringEvidenceCountsV410;
  versionCoveragePercent: number | null;
  missionVersionCoveragePercent: number | null;
  persistedPresentationPercent: number | null;
  formatCountsComplete: boolean;
  usableForHistoricalV4Delta: false;
  readyForPlayerActivation: false;
  limitations: readonly string[];
}>;

const percent = (part: number, total: number) => total === 0 ? null : Math.round(part / total * 1000) / 10;

export function summarizeScoringEvidenceV410(counts: ScoringEvidenceCountsV410): ScoringEvidenceSummaryV410 {
  for (const [key, value] of Object.entries(counts)) {
    if (!Number.isSafeInteger(value) || value < 0) throw new Error("Invalid aggregate " + key);
  }
  const { totalAttempts, missionAttempts, versionedAttempts, versionedMissionAttempts,
    persistedPresentations, qcmAttempts, trueFalseAttempts, shortAnswerAttempts } = counts;
  if (missionAttempts > totalAttempts || versionedAttempts > totalAttempts ||
    versionedMissionAttempts > missionAttempts || versionedMissionAttempts > versionedAttempts ||
    persistedPresentations > totalAttempts ||
    qcmAttempts + trueFalseAttempts + shortAnswerAttempts > totalAttempts) {
    throw new Error("Inconsistent aggregate evidence; display is blocked");
  }
  const limitations: string[] = [];
  if (totalAttempts === 0) limitations.push("Aucune réponse enregistrée ; aucune mesure de calibration possible.");
  if (versionedAttempts < totalAttempts) limitations.push("Certaines réponses ne possèdent pas de version de contenu enregistrée.");
  if (versionedMissionAttempts < missionAttempts) limitations.push("Certaines réponses de mission ne possèdent pas de version de contenu enregistrée.");
  if (persistedPresentations < totalAttempts) limitations.push("Les présentations immuables ne sont pas conservées pour toutes les réponses.");
  if (qcmAttempts > 0) limitations.push("Le nombre de choix QCM et les distracteurs ne sont pas attestés par ces seuls agrégats.");
  if (qcmAttempts + trueFalseAttempts + shortAnswerAttempts !== totalAttempts) limitations.push("Certains formats d'interaction ne sont pas identifiés dans les trois catégories analysées.");
  limitations.push("Ces volumes n'attestent ni l'indépendance des observations ni la calibration prédictive du modèle.");
  limitations.push("Les états avant/après historiques V4 restent non reconstituables.");
  return {
    counts,
    versionCoveragePercent: percent(versionedAttempts, totalAttempts),
    missionVersionCoveragePercent: percent(versionedMissionAttempts, missionAttempts),
    persistedPresentationPercent: percent(persistedPresentations, totalAttempts),
    formatCountsComplete: qcmAttempts + trueFalseAttempts + shortAnswerAttempts === totalAttempts,
    usableForHistoricalV4Delta: false,
    readyForPlayerActivation: false,
    limitations,
  };
}
