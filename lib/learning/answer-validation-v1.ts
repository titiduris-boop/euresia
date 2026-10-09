/** One deterministic engine; callers supply private, server-loaded solutions. */
export const SHORT_ANSWER_GRADING_VERSION = "short-answer-v1.6";
const unitSymbol = /^(?:[fpnumkMGTµμ]?(?:m|s|g|A|K|mol|cd|Hz|N|Pa|J|W|C|V|F|S|T|H|Bq|Gy|Sv|kat)|kg|L|l|eV)$/;
const unitWord = /^(?:(?:kilo|centi|milli|micro)?metres?|secondes?|minutes?|heures?|grammes?|litres?|hertz|newtons?|pascals?|joules?|watts?|volts?|amperes?|kelvins?|moles?|celsius|fahrenheit)$/;

function typography(value: string) {
  // Unrestricted NFKC would conflate x² with x2.
  return value.normalize("NFC")
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[ﬀﬁﬂﬃﬄ]/g, c => ({ "ﬀ": "ff", "ﬁ": "fi", "ﬂ": "fl", "ﬃ": "ffi", "ﬄ": "ffl" })[c]!)
    .replace(/[’‘ʼ]/g, "'").replace(/[“”«»]/g, '"')
    .normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/\s+/g, " ").trim();
}
function structured(value: string) {
  return /[\d+=*/\\^_%°²³⁰¹⁴-⁹₀-₉<>|∑∫√−×÷]/u.test(value)
    || unitSymbol.test(value.replace(/^["']+|["']+$/g, ""));
}
export function normalizeAnswer(value: string): string {
  const text = typography(value);
  // Preserve numeric separators, signs, formula punctuation and unit case.
  if (structured(text)) return text;
  return text.toLowerCase().replace(/["']/g, " ")
    .replace(/\.(?=[^\p{L}]|$)|(?<=^)\./gu, " ")
    .replace(/[,;:!?…()[\]{}]/g, " ").replace(/\s+/g, " ").trim();
}
export type ShortAnswerVerdict = {
  version: typeof SHORT_ANSWER_GRADING_VERSION;
  isCorrect: boolean;
  match: "exact" | "normalized" | "typo" | "none";
  /** Private until validation; never include in an unanswered question. */
  canonicalAnswer: string | null;
  distance: number | null;
};
function editDistance(left: string, right: string, limit: number): number {
  if (Math.abs(left.length - right.length) > limit) return limit + 1;
  let previous = Array.from({ length: right.length + 1 }, (_, i) => i);
  for (let i = 1; i <= left.length; i++) {
    const next = [i];
    let minimum = i;
    for (let j = 1; j <= right.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, previous[j] + 1,
        previous[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1));
      minimum = Math.min(minimum, next[j]);
    }
    if (minimum > limit) return limit + 1;
    previous = next;
  }
  return previous[right.length];
}
function typoDistance(answer: string, accepted: string, original: string): number | null {
  if (answer.length > 256 || accepted.length > 256 || structured(typography(original))) return null;
  // Acronyms and units stay exact even if incorrectly added to the opt-in list.
  if (/\b[A-Z]{2,}\b/.test(original) || unitWord.test(accepted)) return null;
  if (!/^[a-z]+(?: [a-z]+)*$/.test(answer) || !/^[a-z]+(?: [a-z]+)*$/.test(accepted)) return null;
  const inputWords = answer.split(" "), expectedWords = accepted.split(" ");
  if (inputWords.length !== expectedWords.length) return null;
  let total = 0;
  for (let i = 0; i < expectedWords.length; i++) {
    if (inputWords[i] === expectedWords[i]) continue;
    // Short tokens cannot change, even inside a long phrase.
    if (Math.min(inputWords[i].length, expectedWords[i].length) < 8) return null;
    total += editDistance(inputWords[i], expectedWords[i], 2);
  }
  const limit = accepted.replaceAll(" ", "").length >= 16 ? 2 : 1;
  return total > 0 && total <= limit && total / accepted.length <= 0.12 ? total : null;
}
export function gradeShortAnswer(answer: unknown, solution: Record<string, unknown>): ShortAnswerVerdict {
  const none: ShortAnswerVerdict = {
    version: SHORT_ANSWER_GRADING_VERSION, isCorrect: false, match: "none", canonicalAnswer: null, distance: null,
  };
  if (typeof answer !== "string" || answer.length > 4096 || !Array.isArray(solution.accepted_answers)) return none;
  const protectedKind = ["identifier", "formula", "unit", "number", "date"].includes(String(solution.answer_kind));
  const normalize = protectedKind
    ? (value: string) => value.normalize("NFC").replace(/\s+/g, " ").trim()
    : normalizeAnswer;
  const normalized = normalize(answer);
  if (!normalized) return none;
  const accepted = solution.accepted_answers.filter((value): value is string =>
    typeof value === "string" && !!normalize(value));
  const exact = accepted.find(value => value === answer);
  if (exact !== undefined) return { ...none, isCorrect: true, match: "exact", canonicalAnswer: exact, distance: 0 };
  const equivalent = accepted.find(value => normalize(value) === normalized);
  if (equivalent !== undefined) return { ...none, isCorrect: true, match: "normalized", canonicalAnswer: equivalent, distance: 0 };
  if (solution.answer_kind !== undefined && solution.answer_kind !== "term") return none;

  // A lowercase name/identifier cannot reliably be distinguished from a noun.
  // Only reviewed common terms opt in; every entry must already occur verbatim
  // in accepted_answers. This list never creates a new semantic equivalence.
  const eligible = Array.isArray(solution.typo_tolerant_answers) ? solution.typo_tolerant_answers : [];
  const matches = accepted.filter(value => eligible.includes(value)).flatMap(value => {
    const distance = typoDistance(normalized, normalizeAnswer(value), value);
    return distance === null ? [] : [{ value, distance }];
  }).sort((a, b) => a.distance - b.distance);
  if (!matches.length) return none;
  const best = matches[0];
  if (matches.some(candidate => candidate.distance === best.distance
    && normalizeAnswer(candidate.value) !== normalizeAnswer(best.value))) return none;
  return { ...none, isCorrect: true, match: "typo", canonicalAnswer: best.value, distance: best.distance };
}
export function validateAnswer(interactionType: string, answerPayload: Record<string, unknown>, solutionPayload: Record<string, unknown>): boolean {
  switch (interactionType) {
    case "qcm":
      return typeof answerPayload.selected_option === "string"
        && typeof solutionPayload.correct_option_id === "string"
        && answerPayload.selected_option === solutionPayload.correct_option_id;
    case "true_false":
      return typeof answerPayload.value === "boolean" && typeof solutionPayload.value === "boolean"
        && answerPayload.value === solutionPayload.value;
    case "short_answer": return gradeShortAnswer(answerPayload.value, solutionPayload).isCorrect;
    default: return false;
  }
}
