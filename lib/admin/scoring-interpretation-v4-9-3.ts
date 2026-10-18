/**
 * Eurésia V4.9.3 — conservative interpretation of synthetic V4.9.2 snapshots.
 * Pure/read-only; never creates, updates or calibrates a player's score.
 * All qualitative labels are EXPLORATORY heuristics, not validated confidence.
 */
import type {ScenarioResultV492, StageV492} from "./scoring-comparison-v4-9-2.ts";

export const EXPECTED_DOMAINS_V493 = 7;
export type EvidenceStatusV493 =
  | "non_observe" | "repetitif" | "domaine_unique" | "echantillon_limite"
  | "couverture_partielle" | "observation_diversifiee";
export type EvidenceSummaryV493 = Readonly<{
  observedDomains: number;
  expectedDomains: number;
  coverageRatio: number;
  observedDomainNames: readonly string[];
  distinctKnowledge: number;
  totalAnswers: number;
  repeatedAnswers: number;
  distinctRatio: number;
  missionNewKnowledge: number;
  missionRepeatedKnowledge: number;
  status: EvidenceStatusV493;
  headline: string;
  description: string;
  nextStep: string;
  scope: "global" | "domaine_observe" | "domaine_non_observe";
  selectedDomain: string | null;
  comparisonAllowed: false;
  figuresStatisticallyCalibrated: false;
}>;

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function interpretScoringStageV493(
  scenario: Pick<ScenarioResultV492, "domains">,
  stage: StageV492,
  selectedScope = "global",
  expectedDomains = EXPECTED_DOMAINS_V493,
): EvidenceSummaryV493 {
  if (!Number.isInteger(expectedDomains) || expectedDomains < 1) {
    throw new Error("Invalid expected domain count");
  }
  const observedDomainNames = Object.keys(stage.models.c3.domains).sort((a, b) => a.localeCompare(b));
  const observedDomains = observedDomainNames.length;
  const totalAnswers = stage.totalAnswers;
  const distinctKnowledge = stage.distinctKnowledge;
  if (!Number.isInteger(totalAnswers) || !Number.isInteger(distinctKnowledge)
      || distinctKnowledge < 0 || totalAnswers < distinctKnowledge
      || observedDomains > expectedDomains) {
    throw new Error("Inconsistent synthetic scoring evidence");
  }
  for (const model of [stage.models.v01, stage.models.c4, stage.models.v491]) {
    if (model.coveredDomains !== observedDomains) {
      throw new Error("Mismatched model domain coverage");
    }
  }
  if (selectedScope !== "global" && !scenario.domains.includes(selectedScope)) {
    throw new Error("Unknown selected synthetic domain");
  }
  const scope = selectedScope === "global" ? "global"
    : observedDomainNames.includes(selectedScope) ? "domaine_observe" : "domaine_non_observe";
  const repeatedAnswers = totalAnswers - distinctKnowledge;
  const distinctRatio = totalAnswers === 0 ? 0 : distinctKnowledge / totalAnswers;
  const missionNewKnowledge = stage.mission?.newNodes ?? 0;
  const missionRepeatedKnowledge = stage.mission?.repeatedNodes ?? 0;
  let status: EvidenceStatusV493;
  let headline: string;
  let description: string;
  let nextStep: string;

  if (totalAnswers === 0) {
    status = "non_observe";
    headline = "Aucune connaissance encore observée";
    description = "Il n'existe pas de preuve synthétique pour estimer cette progression.";
    nextStep = "Commencer le parcours pour observer les premières réponses.";
  } else if (scope === "domaine_non_observe") {
    status = "non_observe";
    headline = "Domaine non encore exploré";
    description = "Ce domaine n'a produit aucune réponse à cette étape. Aucun niveau ne doit lui être attribué.";
    nextStep = "Explorer ce domaine plutôt que lui affecter un score par défaut.";
  } else if (distinctRatio < 0.25 && totalAnswers >= 5) {
    status = "repetitif";
    headline = "Beaucoup de répétitions, peu de nouvelles preuves";
    description = "Rejouer des questions connues ne démontre pas autant de connaissances nouvelles que varier les notions.";
    nextStep = "Diversifier les notions, puis programmer des révisions espacées.";
  } else if (scope === "global" && observedDomains === 1) {
    status = "domaine_unique";
    headline = "Un domaine observé : niveau global partiel";
    description = "Le score global reflète uniquement les domaines explorés ; il ne représente pas un niveau généraliste.";
    nextStep = "Explorer d'autres domaines pour élargir la couverture du score global.";
  } else if (distinctKnowledge < 8) {
    status = "echantillon_limite";
    headline = "Échantillon de connaissances encore limité";
    description = "L'estimation repose sur peu de notions distinctes, même si plusieurs réponses ont été données.";
    nextStep = "Observer davantage de notions distinctes avant de tirer des conclusions.";
  } else if (scope === "global" && observedDomains < expectedDomains) {
    status = "couverture_partielle";
    headline = "Couverture incomplète des domaines";
    description = "Les domaines non explorés restent inconnus ; aucun niveau de départ ne leur est inventé.";
    nextStep = "Compléter progressivement les domaines non explorés.";
  } else {
    status = "observation_diversifiee";
    headline = "Observations plus diversifiées, calibration nécessaire";
    description = "La variété des observations augmente, sans garantir l'exactitude statistique du niveau estimé.";
    nextStep = "Comparer à un échantillon indépendant avant toute utilisation réelle.";
  }
  return {
    observedDomains,
    expectedDomains,
    coverageRatio: clamp(observedDomains / expectedDomains),
    observedDomainNames,
    distinctKnowledge,
    totalAnswers,
    repeatedAnswers,
    distinctRatio: clamp(distinctRatio),
    missionNewKnowledge,
    missionRepeatedKnowledge,
    status,
    headline,
    description,
    nextStep,
    scope,
    selectedDomain: selectedScope === "global" ? null : selectedScope,
    comparisonAllowed: false,
    figuresStatisticallyCalibrated: false,
  };
}
