/**
 * Euresia V4.9.5: pure, fail-closed protocol validation for FUTURE snapshots.
 * This module DOES NOT capture a live database transaction, certify origins,
 * mutate V0.1/XP, or calculate an attested historical delta.
 */
export type CaptureBoundaryV495 = "before_first_authoritative_answer" | "after_last_authoritative_answer";
export type SnapshotModelV495 = Readonly<{
  domainId: string;
  rating: number;
  confidenceIndex: number;
}>;
export type DraftSnapshotV495 = Readonly<{
  contractVersion: "v4.9.5-draft-1";
  boundary: CaptureBoundaryV495;
  userId: string;
  missionRunId: string;
  modelVersion: string;
  configHash: string;
  evidenceHash: string;
  contentReleaseId: string;
  boundaryAttemptId: string;
  revision: number;
  capturedAt: string;
  globalRating: number | null;
  confidenceIndex: number | null;
  observedDomains: readonly SnapshotModelV495[];
}>;
export type AuthoritativeAttemptV495 = Readonly<{
  id: string;
  userId: string;
  missionRunId: string;
  stepId: string;
  revision: number;
  recordedAt: string;
  contentReleaseId: string | null;
  presentationHash: string | null;
  isCorrect: boolean;
}>;
export type LearningLedgerEventV495 = Readonly<{
  id: string;
  userId: string;
  missionRunId: string | null;
  revision: number;
  kind: "mission_answer" | "diagnostic_answer" | "other_learning";
}>;
export type CaptureTraceV495 = Readonly<{
  provenance: "synthetic_fixture" | "unverified_external_payload";
  userId: string;
  missionRunId: string;
  contentReleaseId: string;
  missionStatus: "completed" | "in_progress" | "abandoned";
  startedAt: string;
  completedAt: string | null;
  expectedStepIds: readonly string[];
  before: DraftSnapshotV495 | null;
  after: DraftSnapshotV495 | null;
  attempts: readonly AuthoritativeAttemptV495[];
  /** The complete, serialized learning-event stream for the user in the range. */
  ledger: readonly LearningLedgerEventV495[];
}>;
export type CaptureAssessmentV495 = Readonly<{
  status: "candidate_for_atomic_verification" | "incomplete" | "blocked";
  issues: readonly string[];
  warnings: readonly string[];
  distinctAnswers: number;
  /** Only for wholly synthetic fixtures. NEVER an attested historical delta. */
  syntheticExampleDelta: number | null;
  historicalDelta: null;
  historicallyAttested: false;
}>;
const validTime = (s: string | null) => s !== null && s.trim().length > 0 && Number.isFinite(Date.parse(s));
const digest = (s: string) => /^sha256:[a-f0-9]{64}$/.test(s);
const score = (n: number | null) => n === null || (Number.isFinite(n) && n >= 0 && n <= 1000);
const confidence = (n: number | null) => n === null || (Number.isFinite(n) && n >= 0 && n <= 1);
const posint = (n: number) => Number.isSafeInteger(n) && n >= 0;
const round2 = (n: number) => Math.round(n * 100) / 100;
const sameAttempt = (a: AuthoritativeAttemptV495, b: AuthoritativeAttemptV495) =>
  a.id === b.id && a.userId === b.userId && a.missionRunId === b.missionRunId &&
  a.stepId === b.stepId && a.revision === b.revision && a.recordedAt === b.recordedAt &&
  a.contentReleaseId === b.contentReleaseId && a.presentationHash === b.presentationHash &&
  a.isCorrect === b.isCorrect;

/** Proposal for SQL UNIQUE(mission_run_id, model_version, config_hash, boundary). */
export function captureKeyV495(snapshot: DraftSnapshotV495): string {
  return JSON.stringify([snapshot.missionRunId, snapshot.modelVersion, snapshot.configHash, snapshot.boundary]);
}

/**
 * Structural and replay checks ONLY. A purported DB receipt in user-supplied
 * JSON is never sufficient proof of persistence or transactional ordering.
 */
export function assessCaptureTraceV495(input: CaptureTraceV495): CaptureAssessmentV495 {
  const issues: string[] = [];
  const warnings: string[] = [];
  const add = (msg: string) => { if (!issues.includes(msg)) issues.push(msg); };
  const incomplete = !input.before || !input.after;
  if (!input.userId || !input.missionRunId || !input.contentReleaseId) add("Identite du parcours ou version du catalogue absente.");
  if (input.missionStatus !== "completed" || !validTime(input.startedAt) || !validTime(input.completedAt) ||
      validTime(input.completedAt) && Date.parse(input.completedAt as string) < Date.parse(input.startedAt)) {
    add("Mission non terminee ou chronologie de mission invalide.");
  }
  if (input.expectedStepIds.length === 0 || new Set(input.expectedStepIds).size !== input.expectedStepIds.length ||
    input.expectedStepIds.some(id => !id)) add("Etapes attendues invalides.");

  const byId = new Map<string, AuthoritativeAttemptV495>();
  for (const attempt of input.attempts) {
    if (!attempt.id || !attempt.stepId || attempt.userId !== input.userId || attempt.missionRunId !== input.missionRunId) {
      add("Reponse sans identite ou proprietaire de mission incorrect.");
    }
    if (!posint(attempt.revision) || attempt.revision === 0 || !validTime(attempt.recordedAt)) add("Revision/horodatage de reponse invalide.");
    if (!attempt.contentReleaseId || attempt.contentReleaseId !== input.contentReleaseId || !digest(attempt.presentationHash ?? "")) {
      add("Version ou presentation immuable de question non attestee.");
    }
    const old = byId.get(attempt.id);
    if (old && !sameAttempt(old, attempt)) add("Meme id de reponse rejoue avec donnees contradictoires.");
    else byId.set(attempt.id, attempt);
  }
  const canonical = [...byId.values()].sort((a,b) => a.revision - b.revision || a.id.localeCompare(b.id));
  const steps = new Set<string>();
  const revisions = new Set<number>();
  for (const attempt of canonical) {
    if (!input.expectedStepIds.includes(attempt.stepId) || steps.has(attempt.stepId)) add("Etape inattendue ou double reponse canonique.");
    steps.add(attempt.stepId);
    if (revisions.has(attempt.revision)) add("Revision dupliquee dans les reponses du parcours.");
    revisions.add(attempt.revision);
  }
  if (canonical.length !== input.expectedStepIds.length) add("Le nombre de reponses canoniques ne couvre pas la mission.");

  if (incomplete) warnings.push("Etat avant ou apres absent : aucun delta calculable.");
  const first = canonical[0], last = canonical[canonical.length - 1];
  const before = input.before, after = input.after;
  const validateSnapshot = (snapshot: DraftSnapshotV495, boundary: CaptureBoundaryV495) => {
    if (snapshot.contractVersion !== "v4.9.5-draft-1" || snapshot.boundary !== boundary) add("Contrat ou frontiere de snapshot incompatible.");
    if (snapshot.userId !== input.userId || snapshot.missionRunId !== input.missionRunId) add("Snapshot relie a un autre joueur ou une autre mission.");
    if (snapshot.contentReleaseId !== input.contentReleaseId || !snapshot.modelVersion || !digest(snapshot.configHash) || !digest(snapshot.evidenceHash)) {
      add("Modele, catalogue ou empreintes de preuve invalides.");
    }
    if (!validTime(snapshot.capturedAt) || !posint(snapshot.revision) || !score(snapshot.globalRating) || !confidence(snapshot.confidenceIndex)) {
      add("Date, revision ou valeurs du snapshot invalides.");
    }
    const domains = new Set<string>();
    for (const row of snapshot.observedDomains) {
      if (!row.domainId || !score(row.rating) || !confidence(row.confidenceIndex) || domains.has(row.domainId)) add("Domaine de snapshot invalide ou en double.");
      domains.add(row.domainId);
    }
  };
  if (before) validateSnapshot(before, "before_first_authoritative_answer");
  if (after) validateSnapshot(after, "after_last_authoritative_answer");
  if (before && after) {
    if (before.modelVersion !== after.modelVersion || before.configHash !== after.configHash ||
        before.contentReleaseId !== after.contentReleaseId) add("Comparaison entre modeles ou configurations differentes.");
    if (before.globalRating === null || after.globalRating === null) add("Score global non mesure pour les deux frontieres.");
    if (Date.parse(before.capturedAt) > Date.parse(after.capturedAt)) add("Captures temporelles inversees.");
    if (before.revision >= after.revision) add("Revisions de capture non croissantes.");
    const beforeDomains = before.observedDomains.map(x => x.domainId).sort().join("|");
    const afterDomains = after.observedDomains.map(x => x.domainId).sort().join("|");
    if (beforeDomains !== afterDomains) add("Couverture des domaines differente : delta global non comparable.");
  }
  if (first && before && (before.boundaryAttemptId !== first.id || before.revision !== first.revision - 1 ||
    Date.parse(before.capturedAt) > Date.parse(first.recordedAt))) add("Photo AVANT trop tardive ou non alignee sur la premiere reponse.");
  if (last && after && (after.boundaryAttemptId !== last.id || after.revision !== last.revision ||
    Date.parse(after.capturedAt) < Date.parse(last.recordedAt))) add("Photo APRES non alignee sur la derniere reponse.");
  if (first && last && validTime(input.completedAt) && Date.parse(last.recordedAt) > Date.parse(input.completedAt as string)) {
    add("Une reponse est posterieure a la cloture de mission.");
  }
  const ledgerIds = new Set<string>();
  const ledgerRevisions = new Set<number>();
  for (const item of input.ledger) {
    if (!item.id || item.userId !== input.userId || !posint(item.revision) || item.revision === 0 ||
      ledgerIds.has(item.id) || ledgerRevisions.has(item.revision)) add("Journal des revisions incomplet ou contradictoire.");
    ledgerIds.add(item.id);
    ledgerRevisions.add(item.revision);
  }
  for (const attempt of canonical) {
    const event = input.ledger.find(item => item.id === attempt.id);
    if (!event || event.kind !== "mission_answer" || event.missionRunId !== input.missionRunId || event.revision !== attempt.revision) {
      add("Reponse non reliee a un evenement de revision autoritaire.");
    }
  }
  if (first && last) {
    for (const event of input.ledger) {
      if (event.revision >= first.revision && event.revision <= (after?.revision ?? last.revision) &&
          (event.kind !== "mission_answer" || event.missionRunId !== input.missionRunId)) {
        add("Evenement d'apprentissage concurrent : progression non attribuable uniquement a la mission.");
      }
    }
    // This is only a local structural check; the DB must prove a complete ledger.
    if (before && after && after.revision !== last.revision) add("Une revision externe apparait avant la photo APRES.");
  }
  if (!before || !after) return {status: issues.length ? "blocked" : "incomplete", issues, warnings, distinctAnswers: canonical.length,
    syntheticExampleDelta: null, historicalDelta: null, historicallyAttested: false};
  const candidate = issues.length === 0;
  return {status: candidate ? "candidate_for_atomic_verification" : "blocked", issues, warnings,
    distinctAnswers: canonical.length,
    syntheticExampleDelta: candidate && input.provenance === "synthetic_fixture" && before.globalRating !== null && after.globalRating !== null
      ? round2(after.globalRating - before.globalRating) : null,
    historicalDelta: null, historicallyAttested: false};
}
