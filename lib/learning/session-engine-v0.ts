import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

type AdminClient = ReturnType<
  typeof createAdminClient
>;

export type SessionIntention =
  | "consolidation"
  | "progression"
  | "discovery"
  | "surprise";

type KnowledgeState = {
  knowledge_node_id: string;
  mastery: number;
  confidence: number;
  current_state:
    | "learning"
    | "fragile"
    | "mastered";
  next_review_at: string | null;
};

type MissionCandidate = {
  missionId: string;
  missionTitle: string;

  intention: SessionIntention;

  priorityScore: number;

  selectionReason: string;

  candidateCount: number;

  targetDifficulty:
    number | null;
};

type ExistingExpressSession = {
  learningSessionId: string;
  sessionSlotId: string;

  missionId: string;
  missionTitle: string;

  intention: SessionIntention;

  priorityScore:
    number | null;

  selectionReason: string;

  targetDifficulty:
    number | null;

  resumed: true;
};

export type ExpressSessionPlan =
  | ExistingExpressSession
  | {
      learningSessionId: string;
      sessionSlotId: string;

      missionId: string;
      missionTitle: string;

      intention: SessionIntention;

      priorityScore: number;

      selectionReason: string;

      targetDifficulty:
        number | null;

      resumed: false;
    };

const ONE_DAY_MS =
  24 * 60 * 60 * 1000;

function average(
  values: number[],
) {
  if (values.length === 0) {
    return 0;
  }

  return (
    values.reduce(
      (total, value) =>
        total + value,
      0,
    ) / values.length
  );
}

function round2(
  value: number,
) {
  return Math.round(
    value * 100,
  ) / 100;
}

async function loadExistingExpressSession(
  admin: AdminClient,
  userId: string,
): Promise<ExistingExpressSession | null> {
  const {
    data: session,
    error: sessionError,
  } = await admin
    .from("learning_sessions")
    .select(`
      id,
      status
    `)
    .eq(
      "user_id",
      userId,
    )
    .eq(
      "session_type",
      "express",
    )
    .in(
      "status",
      [
        "planned",
        "in_progress",
      ],
    )
    .order(
      "created_at",
      {
        ascending: false,
      },
    )
    .limit(1)
    .maybeSingle();

  if (sessionError) {
    throw sessionError;
  }

  if (!session) {
    return null;
  }

  const {
    data: slot,
    error: slotError,
  } = await admin
    .from("session_slots")
    .select(`
      id,
      mission_id,
      intention,
      priority_score,
      selection_reason,
      target_difficulty
    `)
    .eq(
      "learning_session_id",
      session.id,
    )
    .order(
      "position",
      {
        ascending: true,
      },
    )
    .limit(1)
    .maybeSingle();

  if (slotError) {
    throw slotError;
  }

  if (!slot) {
    return null;
  }

  const {
    data: mission,
    error: missionError,
  } = await admin
    .from("missions")
    .select(`
      id,
      title
    `)
    .eq(
      "id",
      slot.mission_id,
    )
    .single();

  if (
    missionError ||
    !mission
  ) {
    throw (
      missionError ??
      new Error(
        "Existing session Mission not found",
      )
    );
  }

  return {
    learningSessionId:
      session.id,

    sessionSlotId:
      slot.id,

    missionId:
      mission.id,

    missionTitle:
      mission.title,

    intention:
      slot.intention as SessionIntention,

    priorityScore:
      slot.priority_score === null
        ? null
        : Number(
            slot.priority_score,
          ),

    selectionReason:
      slot.selection_reason,

    targetDifficulty:
      slot.target_difficulty === null
        ? null
        : Number(
            slot.target_difficulty,
          ),

    resumed:
      true,
  };
}

export async function startExpressSessionV0({
  admin,
  userId,
}: {
  admin: AdminClient;
  userId: string;
}): Promise<ExpressSessionPlan> {
  // ------------------------------------------------------
  // 1. Resume an existing active Express Session
  // ------------------------------------------------------

  const existing =
    await loadExistingExpressSession(
      admin,
      userId,
    );

  if (existing) {
    return existing;
  }

  // ------------------------------------------------------
  // 2. Validated Missions
  // ------------------------------------------------------

  const {
    data: missions,
    error: missionsError,
  } = await admin
    .from("missions")
    .select(`
      id,
      title
    `)
    .eq(
      "validation_status",
      "validated",
    );

  if (
    missionsError ||
    !missions
  ) {
    throw (
      missionsError ??
      new Error(
        "Unable to load Missions",
      )
    );
  }

  if (
    missions.length === 0
  ) {
    throw new Error(
      "No validated Mission available",
    );
  }

  const missionIds =
    missions.map(
      (mission) =>
        mission.id,
    );

  // ------------------------------------------------------
  // 3. Interactive Mission steps
  // ------------------------------------------------------

  const {
    data: missionSteps,
    error: missionStepsError,
  } = await admin
    .from("mission_steps")
    .select(`
      id,
      mission_id,
      interaction_id
    `)
    .in(
      "mission_id",
      missionIds,
    )
    .not(
      "interaction_id",
      "is",
      null,
    );

  if (
    missionStepsError ||
    !missionSteps
  ) {
    throw (
      missionStepsError ??
      new Error(
        "Unable to load Mission steps",
      )
    );
  }

  const interactionIds =
    missionSteps
      .map(
        (step) =>
          step.interaction_id,
      )
      .filter(
        (
          id,
        ): id is string =>
          typeof id ===
          "string",
      );

  if (
    interactionIds.length === 0
  ) {
    throw new Error(
      "No playable Mission available",
    );
  }

  // ------------------------------------------------------
  // 4. Interactions -> Knowledge Nodes
  // ------------------------------------------------------

  const {
    data: interactions,
    error: interactionsError,
  } = await admin
    .from("interactions")
    .select(`
      id,
      knowledge_node_id,
      base_difficulty
    `)
    .in(
      "id",
      interactionIds,
    )
    .eq(
      "validation_status",
      "validated",
    );

  if (
    interactionsError ||
    !interactions
  ) {
    throw (
      interactionsError ??
      new Error(
        "Unable to load interactions",
      )
    );
  }

  const interactionMap =
    new Map(
      interactions.map(
        (interaction) => [
          interaction.id,
          interaction,
        ],
      ),
    );

  const knowledgeNodeIds =
    [
      ...new Set(
        interactions.map(
          (interaction) =>
            interaction.knowledge_node_id,
        ),
      ),
    ];

  // ------------------------------------------------------
  // 5. Knowledge metadata
  // ------------------------------------------------------

  const {
    data: knowledgeNodes,
    error: knowledgeNodesError,
  } = await admin
    .from("knowledge_nodes")
    .select(`
      id,
      importance,
      base_difficulty
    `)
    .in(
      "id",
      knowledgeNodeIds,
    )
    .eq(
      "validation_status",
      "validated",
    );

  if (
    knowledgeNodesError ||
    !knowledgeNodes
  ) {
    throw (
      knowledgeNodesError ??
      new Error(
        "Unable to load Knowledge Nodes",
      )
    );
  }

  const knowledgeMap =
    new Map(
      knowledgeNodes.map(
        (node) => [
          node.id,
          node,
        ],
      ),
    );

  // ------------------------------------------------------
  // 6. Player Knowledge States
  // ------------------------------------------------------

  const {
    data: knowledgeStates,
    error: statesError,
  } = await admin
    .from(
      "user_knowledge_states",
    )
    .select(`
      knowledge_node_id,
      mastery,
      confidence,
      current_state,
      next_review_at
    `)
    .eq(
      "user_id",
      userId,
    )
    .in(
      "knowledge_node_id",
      knowledgeNodeIds,
    );

  if (
    statesError ||
    !knowledgeStates
  ) {
    throw (
      statesError ??
      new Error(
        "Unable to load player Knowledge States",
      )
    );
  }

  const stateMap =
    new Map<
      string,
      KnowledgeState
    >(
      knowledgeStates.map(
        (state) => [
          state.knowledge_node_id,
          {
            knowledge_node_id:
              state.knowledge_node_id,

            mastery:
              Number(
                state.mastery,
              ),

            confidence:
              Number(
                state.confidence,
              ),

            current_state:
              state.current_state as KnowledgeState["current_state"],

            next_review_at:
              state.next_review_at,
          },
        ],
      ),
    );

  // ------------------------------------------------------
  // 7. Recently played Missions
  // ------------------------------------------------------

  const oneDayAgo =
    new Date(
      Date.now() -
        ONE_DAY_MS,
    ).toISOString();

  const {
    data: recentRuns,
    error: recentRunsError,
  } = await admin
    .from("mission_runs")
    .select("mission_id")
    .eq(
      "user_id",
      userId,
    )
    .eq(
      "status",
      "completed",
    )
    .gte(
      "completed_at",
      oneDayAgo,
    );

  if (
    recentRunsError ||
    !recentRuns
  ) {
    throw (
      recentRunsError ??
      new Error(
        "Unable to load recent Mission history",
      )
    );
  }

  const recentlyPlayed =
    new Set(
      recentRuns.map(
        (run) =>
          run.mission_id,
      ),
    );

  // ------------------------------------------------------
  // 8. Build candidates
  // ------------------------------------------------------

  const now =
    Date.now();

  const candidates:
    MissionCandidate[] = [];

  for (
    const mission of missions
  ) {
    const steps =
      missionSteps.filter(
        (step) =>
          step.mission_id ===
          mission.id,
      );

    const missionInteractions =
      steps
        .map(
          (step) =>
            step.interaction_id
              ? interactionMap.get(
                  step.interaction_id,
                )
              : null,
        )
        .filter(
          (
            interaction,
          ): interaction is NonNullable<
            typeof interaction
          > =>
            Boolean(
              interaction,
            ),
        );

    const nodeIds =
      [
        ...new Set(
          missionInteractions.map(
            (interaction) =>
              interaction.knowledge_node_id,
          ),
        ),
      ];

    if (
      nodeIds.length === 0
    ) {
      continue;
    }

    const states =
      nodeIds
        .map(
          (nodeId) =>
            stateMap.get(
              nodeId,
            ),
        )
        .filter(
          (
            state,
          ): state is KnowledgeState =>
            Boolean(state),
        );

    const dueCount =
      states.filter(
        (state) =>
          state.next_review_at !==
            null &&
          new Date(
            state.next_review_at,
          ).getTime() <= now,
      ).length;

    const weakCount =
      states.filter(
        (state) =>
          state.current_state !==
            "mastered" ||
          state.mastery <
            0.75,
      ).length;

    const undiscoveredCount =
      nodeIds.filter(
        (nodeId) =>
          !stateMap.has(
            nodeId,
          ),
      ).length;

    let intention:
      SessionIntention;

    if (
      dueCount > 0
    ) {
      intention =
        "consolidation";
    } else if (
      weakCount > 0
    ) {
      intention =
        "progression";
    } else if (
      undiscoveredCount > 0
    ) {
      intention =
        "discovery";
    } else {
      intention =
        "surprise";
    }

    const intentionBase =
      intention ===
      "consolidation"
        ? 100
        : intention ===
            "progression"
          ? 75
          : intention ===
              "discovery"
            ? 50
            : 25;

    const avgConfidence =
      states.length > 0
        ? average(
            states.map(
              (state) =>
                state.confidence,
            ),
          )
        : 0;

    const avgImportance =
      average(
        nodeIds
          .map(
            (nodeId) =>
              knowledgeMap.get(
                nodeId,
              )?.importance ??
              1,
          )
          .map(Number),
      );

    const difficultyValues =
      missionInteractions.map(
        (interaction) =>
          Number(
            interaction.base_difficulty,
          ),
      );

    const targetDifficulty =
      difficultyValues.length > 0
        ? round2(
            average(
              difficultyValues,
            ),
          )
        : null;

    let priorityScore =
      intentionBase;

    priorityScore +=
      dueCount * 20;

    priorityScore +=
      weakCount * 10;

    priorityScore +=
      undiscoveredCount * 5;

    priorityScore +=
      avgImportance * 2;

    if (
      states.length > 0
    ) {
      priorityScore +=
        (1 -
          avgConfidence) *
        10;
    }

    if (
      recentlyPlayed.has(
        mission.id,
      )
    ) {
      priorityScore -= 30;
    }

    const reasonParts: string[] =
      [];

    if (
      dueCount > 0
    ) {
      reasonParts.push(
        `${dueCount} connaissance(s) à réviser`,
      );
    }

    if (
      weakCount > 0
    ) {
      reasonParts.push(
        `${weakCount} connaissance(s) fragile(s)`,
      );
    }

    if (
      undiscoveredCount > 0
    ) {
      reasonParts.push(
        `${undiscoveredCount} connaissance(s) à découvrir`,
      );
    }

    if (
      recentlyPlayed.has(
        mission.id,
      )
    ) {
      reasonParts.push(
        "mission jouée récemment",
      );
    }

    if (
      reasonParts.length === 0
    ) {
      reasonParts.push(
        "mission disponible pour varier la session",
      );
    }

    candidates.push({
      missionId:
        mission.id,

      missionTitle:
        mission.title,

      intention,

      priorityScore:
        round2(
          priorityScore,
        ),

      selectionReason:
        reasonParts.join(
          " · ",
        ),

      candidateCount:
        0,

      targetDifficulty,
    });
  }

  if (
    candidates.length === 0
  ) {
    throw new Error(
      "No playable Mission candidate",
    );
  }

  // ------------------------------------------------------
  // 9. Rank candidates
  // ------------------------------------------------------

  candidates.sort(
    (a, b) => {
      if (
        b.priorityScore !==
        a.priorityScore
      ) {
        return (
          b.priorityScore -
          a.priorityScore
        );
      }

      // Deterministic tie-breaker.
      return a.missionId.localeCompare(
        b.missionId,
      );
    },
  );

  const selected =
    candidates[0];

  selected.candidateCount =
    candidates.length;

  // ------------------------------------------------------
  // 10. Create Learning Session
  // ------------------------------------------------------

  const {
    data: session,
    error: sessionError,
  } = await admin
    .from("learning_sessions")
    .insert({
      user_id:
        userId,

      session_type:
        "express",

      status:
        "in_progress",

      engine_version:
        "v0",

      started_at:
        new Date().toISOString(),
    })
    .select("id")
    .single();

  if (
    sessionError ||
    !session
  ) {
    // Two simultaneous requests may race
    // against the unique active-session index.
    if (
      sessionError?.code ===
      "23505"
    ) {
      const racedSession =
        await loadExistingExpressSession(
          admin,
          userId,
        );

      if (
        racedSession
      ) {
        return racedSession;
      }
    }

    throw (
      sessionError ??
      new Error(
        "Unable to create Express Session",
      )
    );
  }

  // ------------------------------------------------------
  // 11. Save engine decision
  // ------------------------------------------------------

  const {
    data: slot,
    error: slotError,
  } = await admin
    .from("session_slots")
    .insert({
      learning_session_id:
        session.id,

      position:
        1,

      intention:
        selected.intention,

      mission_id:
        selected.missionId,

      status:
        "pending",

      priority_score:
        selected.priorityScore,

      selection_reason:
        selected.selectionReason,

      candidate_count:
        selected.candidateCount,

      target_difficulty:
        selected.targetDifficulty,
    })
    .select("id")
    .single();

  if (
    slotError ||
    !slot
  ) {
    // Don't leave a broken active Session.
    await admin
      .from(
        "learning_sessions",
      )
      .update({
        status:
          "abandoned",
      })
      .eq(
        "id",
        session.id,
      );

    throw (
      slotError ??
      new Error(
        "Unable to create Session slot",
      )
    );
  }

  return {
    learningSessionId:
      session.id,

    sessionSlotId:
      slot.id,

    missionId:
      selected.missionId,

    missionTitle:
      selected.missionTitle,

    intention:
      selected.intention,

    priorityScore:
      selected.priorityScore,

    selectionReason:
      selected.selectionReason,

    targetDifficulty:
      selected.targetDifficulty,

    resumed:
      false,
  };
}