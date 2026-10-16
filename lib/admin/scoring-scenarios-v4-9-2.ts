/**
 * Euresia V4.9.2: FIXED SYNTHETIC scenarios for the admin lab.
 * Mirrors the deterministic answers used in compare-v4-candidate-4.mts.
 * No database reads or writes, and no user identifiers.
 */
import type {Candidate4Attempt} from "../learning/knowledge-rating-v4-candidate-4.ts";
import type {Candidate4Format} from "../learning/knowledge-rating-v4-candidate-4-config.ts";

export type ScoringScenarioV492 = Readonly<{
  id: string;
  label: string;
  description: string;
  category: "progression" | "robustness" | "calibration";
  attempts: readonly Candidate4Attempt[];
}>;

type Settings = Readonly<{
  count: number;
  rate: number;
  difficulty: 1 | 2 | 3 | 4 | 5;
  nodeCount?: number;
  domainCount?: number;
  repeatItem?: boolean;
  lessonOnly?: boolean;
  isolateFailureAt?: number;
  dayStep?: number;
  allCorrect?: boolean;
}>;

const REFERENCE_TIME = Date.parse("2026-01-01T10:00:00Z");
const DAY_MS = 86_400_000;
const DOMAINS = [
  "Sciences", "Histoire", "Geographie", "Sport", "Arts", "Economie", "Politique",
] as const;
const FORMATS: readonly Candidate4Format[] = ["qcm", "true_false", "short_answer"];

function makeScenario(
  id: string,
  label: string,
  description: string,
  category: ScoringScenarioV492["category"],
  settings: Settings,
): ScoringScenarioV492 {
  const nodes = Math.max(1, settings.nodeCount ?? settings.count);
  const domainCount = settings.domainCount ?? 1;
  const attempts: Candidate4Attempt[] = Array.from({length: settings.count}, (_, index) => {
    const domainId = DOMAINS[index % domainCount];
    const node = Math.floor(index / domainCount) % nodes;
    const format = settings.repeatItem ? "qcm" : FORMATS[index % FORMATS.length];
    const context = settings.lessonOnly ? "lesson"
      : index < domainCount ? "initial"
      : index < domainCount + 12 ? "deep_test"
      : index % 3 === 0 ? "lesson" : "review";
    const isCorrect = index === settings.isolateFailureAt ? false
      : settings.allCorrect ?? ((index * 37 + 13) % 100 < settings.rate * 100);
    return {
      attemptId: `${id}-attempt-${String(index).padStart(4, "0")}`,
      contentReleaseId: "synthetic-v4-c4-v1",
      domainId,
      knowledgeNodeId: `${domainId}-node-${node}`,
      interactionId: `${domainId}-node-${node}-q-${settings.repeatItem ? 0 : index}`,
      sessionId: `${id}-session-${Math.floor(index / 3)}`,
      answeredAt: new Date(REFERENCE_TIME + index * (settings.dayStep ?? 1) * DAY_MS).toISOString(),
      difficulty: settings.difficulty,
      importance: 3,
      format,
      optionCount: format === "qcm" ? 4 : undefined,
      context,
      isCorrect,
      hintUsed: false,
      attemptNumber: 1,
    };
  });
  return {id, label, description, category, attempts};
}

export function getScoringScenariosV492(): readonly ScoringScenarioV492[] {
  return [
    makeScenario("beginner-regular", "D\u00e9butant r\u00e9gulier", "30 nouvelles notions faciles, environ 80 % de r\u00e9ussite", "progression", {count: 30, rate: .8, difficulty: 1}),
    makeScenario("expert", "Expert", "40 nouvelles notions difficiles, environ 85 % de r\u00e9ussite", "progression", {count: 40, rate: .85, difficulty: 4}),
    makeScenario("fragile", "Joueur fragile", "28 notions de niveau 2, environ 35 % de r\u00e9ussite", "progression", {count: 28, rate: .35, difficulty: 2}),
    makeScenario("irregular", "Joueur irr\u00e9gulier", "18 r\u00e9ponses \u00e9tal\u00e9es sur 54 jours", "progression", {count: 18, rate: .5, difficulty: 2, dayStep: 3}),
    makeScenario("specialist", "Sp\u00e9cialiste Sciences", "45 notions de Sciences, six domaines inconnus", "progression", {count: 45, rate: .85, difficulty: 4}),
    makeScenario("generalist", "G\u00e9n\u00e9raliste", "49 r\u00e9ponses r\u00e9parties sur sept domaines", "progression", {count: 49, rate: .7, difficulty: 3, domainCount: 7, nodeCount: 7}),
    makeScenario("same-item-repeat", "M\u00eame question r\u00e9p\u00e9t\u00e9e", "40 r\u00e9ussites d'une seule question", "robustness", {count: 40, rate: 1, difficulty: 2, nodeCount: 1, repeatItem: true, allCorrect: true}),
    makeScenario("same-node-variants", "Variantes d'une m\u00eame notion", "30 r\u00e9ponses couvrant seulement trois notions", "robustness", {count: 30, rate: .8, difficulty: 2, nodeCount: 3}),
    makeScenario("isolated-error", "Erreur isol\u00e9e", "20 bonnes r\u00e9ponses faciles, puis une erreur", "robustness", {count: 21, rate: 1, difficulty: 1, allCorrect: true, isolateFailureAt: 20}),
    makeScenario("perfect-hard", "R\u00e9ussite difficile", "35 bonnes r\u00e9ponses au niveau 5", "calibration", {count: 35, rate: 1, difficulty: 5, allCorrect: true}),
    makeScenario("perfect-easy", "R\u00e9ussite facile", "35 bonnes r\u00e9ponses au niveau 1", "calibration", {count: 35, rate: 1, difficulty: 1, allCorrect: true}),
    makeScenario("lesson-only", "Apr\u00e8s la le\u00e7on", "25 r\u00e9ussites juste apr\u00e8s lecture", "calibration", {count: 25, rate: 1, difficulty: 2, lessonOnly: true, allCorrect: true}),
  ];
}
