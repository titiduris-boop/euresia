type Json = Record<string, unknown>;
const invalid = () => new Error("Correction du défi du jour invalide.");
function object(value: unknown): Json { if (!value || typeof value !== "object" || Array.isArray(value)) throw invalid(); return value as Json; }
function string(value: unknown): string { if (typeof value !== "string" || !value.trim()) throw invalid(); return value; }
function publicOptions(value: unknown) {
  const payload = object(value);
  if (!Array.isArray(payload.options)) throw invalid();
  return payload.options.map(item => { const option = object(item); return { id: string(option.id), label: string(option.label) }; });
}
function projectAnswer(type: string, value: unknown, payload: unknown, solution: boolean) {
  const answer = object(value);
  if (type === "qcm") {
    const options = publicOptions(payload);
    const id = string(solution ? answer.correct_option_id : answer.selected_option);
    const option = options.find(item => item.id === id);
    if (!option) throw invalid();
    return option.label;
  }
  if (type === "true_false") {
    if (typeof answer.value !== "boolean") throw invalid();
    return answer.value ? "Vrai" : "Faux";
  }
  if (type === "short_answer") {
    if (solution) {
      if (!Array.isArray(answer.accepted_answers)) throw invalid();
      const accepted = answer.accepted_answers.map(string);
      if (!accepted.length) throw invalid();
      return accepted[0];
    }
    return string(answer.value);
  }
  throw invalid();
}
/** Projects private completion-only solution snapshots into explicit display strings. */
export function projectDailyChallengeResultV1(value: unknown) {
  const result = object(value);
  if (!Array.isArray(result.questions) || result.questions.length !== 7) throw invalid();
  return { ...result, questions: result.questions.map((item, index) => {
    const q = object(item), type = string(q.interactionType);
    if (q.position !== index + 1 || typeof q.isCorrect !== "boolean") throw invalid();
    const payload = q.publicPayload;
    return { ...q, userAnswer: projectAnswer(type, q.userAnswer, payload, false), correctAnswer: projectAnswer(type, q.correctAnswer, payload, true) };
  }) };
}
