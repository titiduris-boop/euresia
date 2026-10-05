/** Canonical four-step order shared by presentation and historical resume. */
export function validMissionStepOrderV1(steps: readonly { position: number; role: string }[]): boolean {
  const roles = ["discovery", "comprehension", "reactivation", "challenge"];
  return steps.length === roles.length && steps.every((step, index) =>
    step.position === index + 1 && step.role === roles[index]);
}

/** Presentation guard only; scoring and content contracts remain unchanged. */
export function validMissionJourneyStepsV1(steps: readonly {
  position: number;
  role: string;
  interaction: { interactionType: string; publicPayload: { options?: readonly { id: string; label: string }[] } } | null;
}[]): boolean {
  return validMissionStepOrderV1(steps) && steps.every((step) => {
    if (step.role === "discovery") return true;
    const interaction = step.interaction;
    if (!interaction || !["qcm", "true_false", "short_answer"].includes(interaction.interactionType)) return false;
    if (interaction.interactionType !== "qcm") return true;
    const options = interaction.publicPayload.options;
    return Boolean(options && options.length >= 2 && options.every(option => option.id && option.label)
      && new Set(options.map(option => option.id)).size === options.length);
  });
}

/** Restart discovery until an answer exists, then resume the first unanswered interaction. */
export function missionResumeIndexV1(steps: readonly { id: string; role: string }[], answeredStepIds: readonly string[]): number {
  const answered = new Set(answeredStepIds);
  if (!steps.some(step => step.role !== "discovery" && answered.has(step.id))) return 0;
  const index = steps.findIndex(step => step.role !== "discovery" && !answered.has(step.id));
  return index < 0 ? steps.length : index;
}
