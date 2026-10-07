export type MissionGameplayResultV2 = {
  score: number;
  correctAnswers: number;
  totalAnswers: number;
  accuracy: number;
  bestCombo: number;
  finalCombo: number;
};

export type ExpressGameplaySummaryV2 = {
  score: number;
  accuracy: number;
  bestCombo: number;
  medal: "gold" | "silver" | "bronze" | null;
  perfect: boolean;
};

export function calculateMissionGameplayV2(answers: readonly boolean[]): MissionGameplayResultV2 {
  let score = 0;
  let combo = 0;
  let bestCombo = 0;
  let correctAnswers = 0;
  for (const correct of answers) {
    if (!correct) { combo = 0; continue; }
    correctAnswers += 1;
    combo += 1;
    bestCombo = Math.max(bestCombo, combo);
    score += 100 + 25 * Math.min(combo - 1, 4);
  }
  return {
    score,
    correctAnswers,
    totalAnswers: answers.length,
    accuracy: answers.length ? Math.round(correctAnswers / answers.length * 100) : 0,
    bestCombo,
    finalCombo: combo,
  };
}

export function summarizeExpressGameplayV2(answers: readonly boolean[]): ExpressGameplaySummaryV2 {
  const result = calculateMissionGameplayV2(answers);
  const percentage = result.totalAnswers ? result.correctAnswers * 100 / result.totalAnswers : 0;
  return {
    score: result.score,
    accuracy: result.accuracy,
    bestCombo: result.bestCombo,
    medal: percentage >= 90 ? "gold" : percentage >= 75 ? "silver" : percentage >= 50 ? "bronze" : null,
    perfect: result.totalAnswers > 0 && result.correctAnswers === result.totalAnswers,
  };
}

export type AuthoritativeMissionAttemptV1 = { id: string; mission_step_id: string | null; created_at: string; is_correct: boolean | null };

/** Matches Mission completion: latest created_at row wins per expected step; ID breaks timestamp ties deterministically. */
export function latestAuthoritativeAttemptByStepV1<T extends AuthoritativeMissionAttemptV1>(attempts: readonly T[], expectedStepIds: ReadonlySet<string>) {
  const latest = new Map<string, T>();
  for (const attempt of [...attempts].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))) {
    if (attempt.mission_step_id && expectedStepIds.has(attempt.mission_step_id)) latest.set(attempt.mission_step_id, attempt);
  }
  return latest;
}

export function orderedExpressGameplayAnswersV2<TAttempt extends AuthoritativeMissionAttemptV1>(input: {
  userId: string;
  sessionId: string;
  slots: readonly { id: string; position: number; mission_id: string }[];
  runs: readonly { id: string; user_id: string; learning_session_id: string | null; session_slot_id: string | null; mission_id: string; status: string }[];
  steps: readonly { id: string; mission_id: string; position: number; role: string }[];
  attempts: readonly (TAttempt & { user_id: string; mission_run_id: string | null })[];
}) {
  const runBySlot = new Map(input.runs.filter(run => run.user_id === input.userId && run.learning_session_id === input.sessionId && run.status === "completed").map(run => [run.session_slot_id, run]));
  const answers: boolean[] = [];
  for (const slot of [...input.slots].sort((a, b) => a.position - b.position)) {
    const run = runBySlot.get(slot.id);
    if (!run || run.mission_id !== slot.mission_id) continue;
    const missionSteps = input.steps.filter(step => step.mission_id === slot.mission_id && step.role !== "discovery").sort((a, b) => a.position - b.position);
    const latest = latestAuthoritativeAttemptByStepV1(input.attempts.filter(attempt => attempt.user_id === input.userId && attempt.mission_run_id === run.id), new Set(missionSteps.map(step => step.id)));
    for (const step of missionSteps) {
      const attempt = latest.get(step.id);
      if (typeof attempt?.is_correct === "boolean") answers.push(attempt.is_correct);
    }
  }
  return answers;
}
