import assert from "node:assert/strict";
import { projectDailyChallengeResultV1 } from "../lib/daily-challenge/daily-challenge-result-model-v1.ts";

const fixtures = [
  { interactionType: "qcm", publicPayload: { options: [{ id: "a", label: "La réserve de valeur" }, { id: "b", label: "L’unité de compte" }, { id: "c", label: "Le moyen d’échange" }] }, correctAnswer: { correct_option_id: "b" }, userAnswer: { selected_option: "a" }, expected: ["La réserve de valeur", "L’unité de compte"] },
  { interactionType: "true_false", publicPayload: {}, correctAnswer: { value: true }, userAnswer: { value: false }, expected: ["Faux", "Vrai"] },
  { interactionType: "short_answer", publicPayload: {}, correctAnswer: { accepted_answers: ["faibles", "faible"] }, userAnswer: { value: "faibles" }, expected: ["faibles", "faibles"] },
];
for (const [index, fixture] of fixtures.entries()) {
  const make = (userAnswer: unknown, isCorrect: boolean) => ({ questions: Array.from({ length: 7 }, (_, i) => ({ position: i + 1, interactionType: "true_false", publicPayload: {}, correctAnswer: { value: true }, userAnswer: { value: true }, isCorrect: true })).map((q, i) => i === index ? { ...q, ...fixture, userAnswer, isCorrect } : q) });
  const correct = projectDailyChallengeResultV1(make(fixture.userAnswer, false)) as { questions: Record<string, unknown>[] };
  assert.equal(correct.questions[index].correctAnswer, fixture.expected[1]);
  assert.equal(correct.questions[index].userAnswer, fixture.expected[0]);
  assert.equal(correct.questions[index].isCorrect, false);
  const matching = fixture.interactionType === "qcm" ? { selected_option: "b" } : fixture.interactionType === "true_false" ? { value: true } : { value: "faibles" };
  const right = projectDailyChallengeResultV1(make(matching, true)) as { questions: Record<string, unknown>[] };
  assert.equal(right.questions[index].isCorrect, true);
  assert.equal(right.questions[index].userAnswer, fixture.expected[1]);
}
assert.throws(() => projectDailyChallengeResultV1({ questions: [{ position: 1, interactionType: "qcm", publicPayload: { options: [] }, correctAnswer: { correct_option_id: "missing" }, userAnswer: { selected_option: "missing" }, isCorrect: false }] }));
console.log("Daily Challenge result model fixtures passed");
