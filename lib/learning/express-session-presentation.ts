// Presentation only: intentions come from the persisted plan, including fallbacks.
export const EXPRESS_INTENTIONS = {
  consolidation: {
    label: "Consolidation",
    description: "Réactive tes connaissances pour mieux les retenir.",
  },
  progression: {
    label: "Progression",
    description: "Approfondis une connaissance en cours d’apprentissage.",
  },
  discovery: {
    label: "Découverte",
    description: "Explore une nouvelle connaissance.",
  },
  surprise: {
    label: "Surprise",
    description: "Élargis tes horizons avec un sujet inattendu.",
  },
} as const;

export type ExpressMissionContext = {
  position: number;
  totalSlots: number;
  intention: string;
};

export function getExpressIntention(intention: string) {
  return Object.hasOwn(EXPRESS_INTENTIONS, intention)
    ? EXPRESS_INTENTIONS[intention as keyof typeof EXPRESS_INTENTIONS]
    : { label: "Mission", description: "Travaille une connaissance à ton rythme." };
}

export type ExpressMissionSummary = {
  position: number;
  intention: string;
  title: string;
  correctAnswers: number;
  totalAnswers: number;
};

export function buildExpressMissionSummaries(
  slots: Array<{ id: string; position: number; intention: string; mission_id: string }>,
  missions: Array<{ id: string; title: string }>,
  runs: Array<{
    session_slot_id: string | null;
    mission_id: string;
    status: string;
    correct_answers: number | null;
    total_answers: number | null;
  }>,
): ExpressMissionSummary[] {
  return [...slots].sort((a, b) => a.position - b.position).map((slot) => {
    const mission = missions.find((item) => item.id === slot.mission_id);
    const run = runs.find((item) =>
      item.session_slot_id === slot.id &&
      item.mission_id === slot.mission_id &&
      item.status === "completed",
    );

    return {
      position: slot.position,
      intention: slot.intention,
      title: mission?.title ?? "Connaissance travaillée",
      correctAnswers: Number(run?.correct_answers ?? 0),
      totalAnswers: Number(run?.total_answers ?? 0),
    };
  });
}
