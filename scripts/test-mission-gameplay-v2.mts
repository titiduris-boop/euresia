import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { calculateMissionGameplayV2, latestAuthoritativeAttemptByStepV1, orderedExpressGameplayAnswersV2, summarizeExpressGameplayV2 } from "../lib/gamification/mission-gameplay-v2.ts";
import { MISSION_COMPLETED_XP } from "../lib/gamification/xp-v0.ts";

const cases: Array<[boolean[], number, number, number]> = [
  [[], 0, 0, 0], [[false], 0, 0, 0], [[true], 100, 1, 1],
  [[true, true], 225, 2, 2], [[true, true, true], 375, 3, 3],
  [[true, true, true, true], 550, 4, 4], [[true, true, true, true, true], 750, 5, 5],
  [[true, true, false, true], 325, 3, 2], [[false, true, true], 225, 2, 2],
  [[true, false, true], 200, 2, 1], [[true, true, false, true], 325, 3, 2],
  [[false, true, true, true], 375, 3, 3], [[true, true, true, true, true, false, true], 850, 6, 5],
];
for (const [answers, score, correctAnswers, bestCombo] of cases) {
  const result = calculateMissionGameplayV2(answers);
  assert.equal(result.score, score);
  assert.equal(result.correctAnswers, correctAnswers);
  assert.equal(result.totalAnswers, answers.length);
  assert.equal(result.bestCombo, bestCombo);
  assert.equal(result.accuracy, answers.length ? Math.round(correctAnswers / answers.length * 100) : 0);
}
assert.equal(summarizeExpressGameplayV2([]).medal, null);
assert.equal(summarizeExpressGameplayV2([false, true]).medal, "bronze");
assert.equal(summarizeExpressGameplayV2([true, true, false, true]).medal, "silver");
assert.equal(summarizeExpressGameplayV2(Array(10).fill(true)).medal, "gold");
assert.equal(summarizeExpressGameplayV2(Array(10).fill(true)).perfect, true);
assert.equal(summarizeExpressGameplayV2([false]).perfect, false);
for (const [correct, total, medal] of [[4999, 10000, null], [1, 2, "bronze"], [7499, 10000, "bronze"], [3, 4, "silver"], [8999, 10000, "silver"], [9, 10, "gold"], [100, 100, "gold"]] as const) {
  assert.equal(summarizeExpressGameplayV2([...Array(correct).fill(true), ...Array(total - correct).fill(false)]).medal, medal);
}
assert.deepEqual([...latestAuthoritativeAttemptByStepV1([
  { id: "a2", mission_step_id: "s2", created_at: "2026-01-02", is_correct: false },
  { id: "b1", mission_step_id: "s1", created_at: "2026-01-01", is_correct: true },
  { id: "a1", mission_step_id: "s2", created_at: "2026-01-01", is_correct: true },
], new Set(["s1", "s2"])).values()].map(row => [row.mission_step_id, row.id]), [["s2", "a2"], ["s1", "b1"]]);
assert.equal(calculateMissionGameplayV2([true, true, false]).score, 225); // gameplay never changes XP policy (15 XP per eligible Mission)
assert.equal(MISSION_COMPLETED_XP, 15);
assert.equal(summarizeExpressGameplayV2([false, false, false]).score, 0);
assert.equal(summarizeExpressGameplayV2([false, false, false]).accuracy, 0);
assert.equal(summarizeExpressGameplayV2([false, false, false]).bestCombo, 0);
assert.equal(summarizeExpressGameplayV2([false, false, false]).medal, null);
assert.equal(summarizeExpressGameplayV2([false, false, false]).perfect, false);
const ordered = orderedExpressGameplayAnswersV2({ userId: "u", sessionId: "s", slots: [
  { id: "slot-2", position: 2, mission_id: "m2" }, { id: "slot-1", position: 1, mission_id: "m1" },
], runs: [
  { id: "r2", user_id: "u", learning_session_id: "s", session_slot_id: "slot-2", mission_id: "m2", status: "completed" },
  { id: "r1", user_id: "u", learning_session_id: "s", session_slot_id: "slot-1", mission_id: "m1", status: "completed" },
  { id: "other", user_id: "u", learning_session_id: "other-session", session_slot_id: "slot-1", mission_id: "m1", status: "completed" },
], steps: [
  { id: "m2b", mission_id: "m2", position: 2, role: "challenge" }, { id: "m1a", mission_id: "m1", position: 1, role: "comprehension" },
  { id: "m2a", mission_id: "m2", position: 1, role: "comprehension" },
], attempts: [
  { id: "a4", user_id: "u", mission_run_id: "r2", mission_step_id: "m2b", created_at: "4", is_correct: false },
  { id: "a3", user_id: "u", mission_run_id: "r2", mission_step_id: "m2a", created_at: "3", is_correct: true },
  { id: "a2", user_id: "u", mission_run_id: "r1", mission_step_id: "m1a", created_at: "2", is_correct: true },
  { id: "a1", user_id: "u", mission_run_id: "other", mission_step_id: "m1a", created_at: "1", is_correct: false },
], });
assert.deepEqual(ordered, [true, true, false]);
const inheritedCorrect = calculateMissionGameplayV2([...Array(3).fill(true), true]);
assert.equal(inheritedCorrect.finalCombo, 4);
assert.equal(inheritedCorrect.score - calculateMissionGameplayV2(Array(3).fill(true)).score, 175);
const inheritedReset = calculateMissionGameplayV2([...Array(3).fill(true), false]);
assert.equal(inheritedReset.finalCombo, 0);
assert.equal(inheritedReset.score - calculateMissionGameplayV2(Array(3).fill(true)).score, 0);
const correctAfterReset = calculateMissionGameplayV2([...Array(3).fill(true), false, true]);
assert.equal(correctAfterReset.finalCombo, 1);
assert.equal(correctAfterReset.score - inheritedReset.score, 100);
const missionTwoCorrectAnswers = [true];
const missionTwoSessionAfterCorrect = calculateMissionGameplayV2([...Array(3).fill(true), ...missionTwoCorrectAnswers]);
const missionTwoScoreAfterCorrect = calculateMissionGameplayV2(missionTwoCorrectAnswers);
assert.equal(missionTwoScoreAfterCorrect.score, 100);
assert.equal(missionTwoSessionAfterCorrect.finalCombo, 4);
assert.equal(100 + 25 * Math.min(missionTwoSessionAfterCorrect.finalCombo - 1, 4), 175);
const missionTwoAnswersAfterReset = [false, true];
const missionTwoSessionAfterFalse = calculateMissionGameplayV2([...Array(3).fill(true), ...missionTwoAnswersAfterReset.slice(0, 1)]);
const missionTwoScoreAfterFalse = calculateMissionGameplayV2(missionTwoAnswersAfterReset.slice(0, 1));
const missionTwoSessionAfterRecovery = calculateMissionGameplayV2([...Array(3).fill(true), ...missionTwoAnswersAfterReset]);
const missionTwoScoreAfterRecovery = calculateMissionGameplayV2(missionTwoAnswersAfterReset);
assert.equal(missionTwoScoreAfterFalse.score, 0);
assert.equal(missionTwoSessionAfterFalse.finalCombo, 0);
assert.equal(missionTwoScoreAfterRecovery.score, 100);
assert.equal(missionTwoSessionAfterRecovery.finalCombo, 1);
assert.equal(100 + 25 * Math.min(missionTwoSessionAfterRecovery.finalCombo - 1, 4), 100);
const runner = readFileSync("components/mission-runner.tsx", "utf8").replace(/\r\n/g, "\n");
const finalScreen = readFileSync("components/express-session-continue.tsx", "utf8");
assert.match(runner, /const missionGameplay = calculateMissionGameplayV2\(gameplayAnswers\)/);
assert.match(runner, /const sessionGameplay = calculateMissionGameplayV2\(sessionGameplayAnswers\)/);
assert.match(runner, /Score mission \{missionGameplay\.score\} pts/);
assert.match(runner, /Combo x\{sessionGameplay\.finalCombo\}/);
assert.match(runner, /SessionMissionTransition/);
assert.match(runner, /data-testid="session-mission-transition"/);
assert.match(runner, /sessionType === "review" \? \(completedSession \? "Révision terminée" : `NOTION \$\{position\} \/ \$\{totalSlots\} RÉVISÉE`\)/);
assert.match(runner, /missions terminées/); assert.match(runner, /notions révisées/);
const sessionTransitionBranch = runner.slice(runner.indexOf("if (sessionId) {", runner.indexOf("// Mission completed")), runner.indexOf("if (\n    isFinished", runner.indexOf("// Mission completed") + 1));
assert.doesNotMatch(sessionTransitionBranch, /<Card/);
assert.doesNotMatch(runner, /Mission suivante<\/Button>/);
assert.match(runner, /fetch\("\/api\/sessions\/express-v1\/next"/);
assert.match(runner, /window\.location\.replace\(/);
assert.match(runner, /if \(sessionId\) \{[\s\S]*setMissionCompletion\(completion\);[\s\S]*setIsFinished\(true\)/);
assert.match(runner, /motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2/);
assert.match(runner, /if \(attempt\.isCorrect\) \{[\s\S]*?window\.setTimeout\(continueFromFeedback, 650\)/, "Only a validated correct answer may auto-advance");
assert.match(runner, /feedbackTimer\.current = window\.setTimeout/);
assert.match(runner, /function continueFromFeedback\(\)/);
assert.doesNotMatch(runner, /function pauseFeedback\(\)|Prendre le temps de lire la correction/);
assert.match(runner, /function clearFeedbackTimer\(\)/);
assert.match(runner, /!result\.isCorrect && \([\s\S]*?onClick=\{continueFromFeedback\}/);
assert.match(runner, /"Suivant"/);
assert.doesNotMatch(runner, /attempt\.isCorrect \? 650 : 1600|Passage automatique dans un instant/);
assert.doesNotMatch(runner, /3000|await new Promise<void>\(\s*\(resolve\)/);
assert.match(finalScreen, /Score de session/); assert.match(finalScreen, /Meilleur combo/); assert.match(finalScreen, /précision/);
assert.match(finalScreen, /"Or"/); assert.match(finalScreen, /"Argent"/); assert.match(finalScreen, /"Bronze"/); assert.match(finalScreen, /Sans-faute/);
assert.match(finalScreen, /Nouvelle session/); assert.match(finalScreen, /Retour à l&apos;accueil/); assert.match(finalScreen, /Récompenses/);
console.log("PASS Mission Gameplay V2 scoring, combos, medals, perfect run and authoritative latest-attempt selection");
