import "server-only";

import {
  planExpressSessionV1,
  SESSION_ENGINE_VERSION,
  type MissionCandidateV1,
  type PlannedSessionSlotV1,
} from "@/lib/learning/session-planner-v1";

import {
  trustedDomainRatingV1,
} from "@/lib/learning/domain-rating-trust-v1";

import {
  createAdminClient,
} from "@/lib/supabase/admin";

type AdminClient = ReturnType<
  typeof createAdminClient
>;

const RECENT_MISSION_DAYS = 7;

type StoredSessionSlot = {
  id: string;
  position: number;
  intention: string;
  mission_id: string;
  status: string;
  priority_score: number | string | null;
  selection_reason: string;
  candidate_count: number;
  target_difficulty: number | string | null;
};

function unique<T>(
  values: T[],
) {
  return [
    ...new Set(
      values,
    ),
  ];
}

function isoDaysAgo(
  now: Date,
  days: number,
) {
  return new Date(
    now.getTime() -
      days *
        24 *
        60 *
        60 *
        1000,
  ).toISOString();
}

function asNumber(
  value: unknown,
  fallback: number,
) {
  const parsed =
    Number(
      value,
    );

  return Number.isFinite(
    parsed,
  )
    ? parsed
    : fallback;
}

async function loadActiveExpressSession({
  admin,
  userId,
}: {
  admin: AdminClient;
  userId: string;
}) {
  const {
    data: session,
    error: sessionError,
  } =
    await admin
      .from(
        "learning_sessions",
      )
      .select(
        `
          id,
          status,
          engine_version,
          created_at
        `,
      )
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
      .maybeSingle();

  if (
    sessionError
  ) {
    throw sessionError;
  }

  if (
    !session
  ) {
    return null;
  }

  const {
    data: slots,
    error: slotsError,
  } =
    await admin
      .from(
        "session_slots",
      )
      .select(
        `
          id,
          position,
          intention,
          mission_id,
          status,
          priority_score,
          selection_reason,
          candidate_count,
          target_difficulty
        `,
      )
      .eq(
        "learning_session_id",
        session.id,
      )
      .order(
        "position",
        {
          ascending: true,
        },
      );

  if (
    slotsError
  ) {
    throw slotsError;
  }

  return {
    sessionId:
      session.id,

    status:
      session.status,

    engineVersion:
      session.engine_version,

    resumed:
      true,

    slots:
      (
        slots ?? []
      ).map(
        (
          slot:
            StoredSessionSlot,
        ) => ({
          id:
            slot.id,

          position:
            slot.position,

          intention:
            slot.intention,

          missionId:
            slot.mission_id,

          status:
            slot.status,

          priorityScore:
            slot
              .priority_score ===
            null
              ? null
              : Number(
                  slot
                    .priority_score,
                ),

          selectionReason:
            slot
              .selection_reason,

          candidateCount:
            slot
              .candidate_count,

          targetDifficulty:
            slot
              .target_difficulty ===
            null
              ? null
              : Number(
                  slot
                    .target_difficulty,
                ),
        }),
      ),
  };
}

async function loadEditorialMissionCandidates({
  admin,
  userId,
  now,
}: {
  admin: AdminClient;
  userId: string;
  now: Date;
}) {
  // ==========================================================
  // 1. Validated Missions
  // ==========================================================

  const {
    data: missions,
    error: missionsError,
  } =
    await admin
      .from(
        "missions",
      )
      .select(
        `
          id,
          slug,
          chapter_id,
          estimated_duration_seconds
        `,
      )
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
    return [];
  }

  const missionIds =
    missions.map(
      (mission) =>
        mission.id,
    );

  // ==========================================================
  // 2. Interactive Mission steps
  // ==========================================================

  const {
    data: steps,
    error: stepsError,
  } =
    await admin
      .from(
        "mission_steps",
      )
      .select(
        `
          mission_id,
          position,
          role,
          interaction_id
        `,
      )
      .in(
        "mission_id",
        missionIds,
      )
      .not(
        "interaction_id",
        "is",
        null,
      )
      .order(
        "position",
        {
          ascending: true,
        },
      );

  if (
    stepsError ||
    !steps
  ) {
    throw (
      stepsError ??
      new Error(
        "Unable to load Mission steps",
      )
    );
  }

  const interactionIds =
    unique(
      steps
        .map(
          (step) =>
            step
              .interaction_id,
        )
        .filter(
          (
            value,
          ): value is string =>
            typeof value ===
            "string",
        ),
    );

  if (
    interactionIds.length ===
    0
  ) {
    return [];
  }

  // ==========================================================
  // 3. Validated interactions
  // ==========================================================

  const {
    data: interactions,
    error:
      interactionsError,
  } =
    await admin
      .from(
        "interactions",
      )
      .select(
        `
          id,
          knowledge_node_id,
          validation_status
        `,
      )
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

  const nodeIds =
    unique(
      interactions.map(
        (interaction) =>
          interaction
            .knowledge_node_id,
      ),
    );

  // ==========================================================
  // 4. Validated Knowledge Nodes
  // ==========================================================

  const {
    data: nodes,
    error: nodesError,
  } =
    await admin
      .from(
        "knowledge_nodes",
      )
      .select(
        `
          id,
          slug,
          chapter_id,
          base_difficulty,
          importance,
          validation_status
        `,
      )
      .in(
        "id",
        nodeIds,
      )
      .eq(
        "validation_status",
        "validated",
      );

  if (
    nodesError ||
    !nodes
  ) {
    throw (
      nodesError ??
      new Error(
        "Unable to load Knowledge Nodes",
      )
    );
  }

  const nodeMap =
    new Map(
      nodes.map(
        (node) => [
          node.id,
          node,
        ],
      ),
    );

  // ==========================================================
  // 5. Keep only canonical editorial Missions
  //
  // Mission Factory V1 creates:
  //
  // mission.slug === knowledge_node.slug
  //
  // The old technical Édit-de-Nantes Mission therefore drops
  // out automatically.
  // ==========================================================

  const editorial = [];

  for (
    const mission of missions
  ) {
    const missionSteps =
      steps.filter(
        (step) =>
          step.mission_id ===
          mission.id,
      );

    if (
      missionSteps.length !==
      3
    ) {
      continue;
    }

    const linkedNodeIds =
      unique(
        missionSteps
          .map(
            (step) => {
              if (
                !step
                  .interaction_id
              ) {
                return null;
              }

              return (
                interactionMap.get(
                  step
                    .interaction_id,
                )
                  ?.knowledge_node_id ??
                null
              );
            },
          )
          .filter(
            (
              value,
            ): value is string =>
              typeof value ===
              "string",
          ),
      );

    if (
      linkedNodeIds.length !==
      1
    ) {
      continue;
    }

    const node =
      nodeMap.get(
        linkedNodeIds[0],
      );

    if (
      !node
    ) {
      continue;
    }

    if (
      mission.slug !==
      node.slug
    ) {
      continue;
    }

    editorial.push({
      mission,
      node,
    });
  }

  if (
    editorial.length ===
    0
  ) {
    return [];
  }

  // ==========================================================
  // 6. Taxonomy -> Domain
  // ==========================================================

  const chapterIds =
    unique(
      editorial.map(
        ({ node }) =>
          node.chapter_id,
      ),
    );

  const editorialNodeIds =
    editorial.map(
      ({ node }) =>
        node.id,
    );

  const [
    { data: chapters, error: chaptersError },
    { data: states, error: statesError },
    { data: preferences, error: preferencesError },
    { data: domainRatings, error: domainRatingsError },
    recentHistory,
  ] = await Promise.all([
    admin
      .from(
        "chapters",
      )
      .select(
        `
          id,
          theme_id
        `,
      )
      .in(
        "id",
        chapterIds,
      ),
    admin
      .from(
        "user_knowledge_states",
      )
      .select(
        `
          knowledge_node_id,
          mastery,
          confidence,
          current_state,
          next_review_at,
          last_seen_at,
          successful_reviews,
          failed_reviews
        `,
      )
      .eq(
        "user_id",
        userId,
      )
      .in(
        "knowledge_node_id",
        editorialNodeIds,
      ),
    admin
      .from(
        "user_domain_preferences",
      )
      .select(
        `
          domain_id,
          position
        `,
      )
      .eq(
        "user_id",
        userId,
      ),
    admin
      .from(
        "user_domain_ratings",
      )
      .select(
        `
          domain_id,
          rating,
          confidence,
          evidence_count,
          estimate_status
        `,
      )
      .eq(
        "user_id",
        userId,
      ),
    (async () => {
      const recentThreshold =
        isoDaysAgo(
          now,
          RECENT_MISSION_DAYS,
        );

      // Paginate: Supabase's default row limit must not hide repeated runs.
      const historyByMission = new Map<string, { lastCompletedAt: string; count: number }>();
      const pageSize = 1000;
      for (let offset = 0; ; offset += pageSize) {
        const { data: runs, error } = await admin
          .from("mission_runs")
          .select("id, mission_id, completed_at")
          .eq("user_id", userId)
          .eq("status", "completed")
          .gte("completed_at", recentThreshold)
          .lte("completed_at", now.toISOString())
          .order("completed_at", { ascending: false })
          .order("id", { ascending: false })
          .range(offset, offset + pageSize - 1);
        if (error) throw error;
        for (const run of runs ?? []) {
          if (!run.completed_at) continue;
          const previous = historyByMission.get(run.mission_id);
          historyByMission.set(run.mission_id, {
            lastCompletedAt: previous?.lastCompletedAt ?? run.completed_at,
            count: Math.min(4, (previous?.count ?? 0) + 1),
          });
        }
        if (!runs || runs.length < pageSize) break;
      }

      return historyByMission;
    })(),
  ]);

  if (
    chaptersError ||
    !chapters
  ) {
    throw (
      chaptersError ??
      new Error(
        "Unable to load Chapters",
      )
    );
  }

  const chapterMap =
    new Map(
      chapters.map(
        (chapter) => [
          chapter.id,
          chapter,
        ],
      ),
    );

  const themeIds =
    unique(
      chapters.map(
        (chapter) =>
          chapter.theme_id,
      ),
    );

  const {
    data: themes,
    error: themesError,
  } =
    await admin
      .from(
        "themes",
      )
      .select(
        `
          id,
          domain_id
        `,
      )
      .in(
        "id",
        themeIds,
      );

  if (
    themesError ||
    !themes
  ) {
    throw (
      themesError ??
      new Error(
        "Unable to load Themes",
      )
    );
  }

  const themeMap =
    new Map(
      themes.map(
        (theme) => [
          theme.id,
          theme,
        ],
      ),
    );

  // ==========================================================
  // 7. Player Knowledge States
  // ==========================================================

  if (
    statesError
  ) {
    throw statesError;
  }

  const stateMap =
    new Map(
      (
        states ?? []
      ).map(
        (state) => [
          state
            .knowledge_node_id,
          state,
        ],
      ),
    );

  // ==========================================================
  // 8. Domain preferences
  // ==========================================================

  if (
    preferencesError
  ) {
    throw preferencesError;
  }

  const preferenceMap =
    new Map(
      (
        preferences ?? []
      ).map(
        (preference) => [
          preference.domain_id,
          Number(
            preference.position,
          ),
        ],
      ),
    );

  // ==========================================================
  // 9. Domain ratings
  // ==========================================================

  if (
    domainRatingsError
  ) {
    throw domainRatingsError;
  }

  const domainRatingMap =
  new Map(
    (
      domainRatings ?? []
    ).map(
      (rating) => [
        rating.domain_id,

        trustedDomainRatingV1({
          rating:
            rating.rating,

          confidence:
            rating.confidence,

          evidenceCount:
            rating.evidence_count,

          estimateStatus:
            rating.estimate_status ===
              "established"
              ? "established"
              : rating.estimate_status ===
                  "initial_estimate"
                ? "initial_estimate"
                : null,
        }),
      ],
    ),
  );

  // ==========================================================
  // 10. Recent Missions
  // ==========================================================

  const historyByMission = recentHistory;

  // Exposure includes completed editorial missions in partial/standalone sessions.
  // Count completions, not merely the number of domains present in a session.
  const historyByDomain = new Map<string, number>();
  for (const { mission, node } of editorial) {
    const chapter = chapterMap.get(node.chapter_id);
    const theme = chapter ? themeMap.get(chapter.theme_id) : null;
    if (!theme) continue;
    historyByDomain.set(theme.domain_id, Math.min(4,
      (historyByDomain.get(theme.domain_id) ?? 0) + (historyByMission.get(mission.id)?.count ?? 0),
    ));
  }

  // ==========================================================
  // 11. Build planner candidates
  // ==========================================================

  const candidates:
    MissionCandidateV1[] =
    [];

  for (
    const {
      mission,
      node,
    } of editorial
  ) {
    const chapter =
      chapterMap.get(
        node.chapter_id,
      );

    if (
      !chapter
    ) {
      continue;
    }

    const theme =
      themeMap.get(
        chapter.theme_id,
      );

    if (
      !theme
    ) {
      continue;
    }

    const state =
      stateMap.get(
        node.id,
      );

    const rawPreference =
      preferenceMap.get(
        theme.domain_id,
      );

    const preferencePosition:
      1 | 2 | 3 | null =
      rawPreference === 1 ||
      rawPreference === 2 ||
      rawPreference === 3
        ? rawPreference
        : null;

    const rawState =
      state
        ?.current_state ??
      null;

    const currentState:
      "learning" |
      "fragile" |
      "mastered" |
      null =
      rawState ===
        "learning" ||
      rawState ===
        "fragile" ||
      rawState ===
        "mastered"
        ? rawState
        : null;

    candidates.push({
      missionId:
        mission.id,

      missionSlug:
        mission.slug,

      knowledgeNodeId:
        node.id,

      domainId:
        theme.domain_id,

      baseDifficulty:
        Number(
          node.base_difficulty,
        ),

      importance:
        Number(
          node.importance,
        ),

      mastery:
        state
          ? Number(
              state.mastery,
            )
          : null,

      confidence:
        state
          ? Number(
              state.confidence,
            )
          : null,

      currentState,

      nextReviewAt:
        state
          ?.next_review_at ??
        null,

      lastSeenAt:
        state
          ?.last_seen_at ??
        null,

      successfulReviews:
        state
          ? Number(
              state
                .successful_reviews,
            )
          : 0,

      failedReviews:
        state
          ? Number(
              state
                .failed_reviews,
            )
          : 0,

      domainPreferencePosition:
        preferencePosition,

      domainRating:
        domainRatingMap.has(
          theme.domain_id,
        )
          ? (
              domainRatingMap.get(
                theme.domain_id,
              ) ??
              null
            )
          : null,

      completedRecently: historyByMission.has(mission.id),
      lastCompletedAt: historyByMission.get(mission.id)?.lastCompletedAt ?? null,
      recentCompletionCount: historyByMission.get(mission.id)?.count ?? 0,
      recentDomainCompletionCount: historyByDomain.get(theme.domain_id) ?? 0,
    });
  }

  return candidates;
}

async function loadGlobalRating({
  admin,
  userId,
}: {
  admin: AdminClient;
  userId: string;
}) {
  const {
    data,
    error,
  } =
    await admin
      .from(
        "user_global_ratings",
      )
      .select(
        "rating",
      )
      .eq(
        "user_id",
        userId,
      )
      .maybeSingle();

  if (
    error
  ) {
    throw error;
  }

  return asNumber(
    data?.rating,
    300,
  );
}

async function countCompletedExpressSessions({
  admin,
  userId,
}: {
  admin: AdminClient;
  userId: string;
}) {
  const {
    count,
    error,
  } =
    await admin
      .from(
        "learning_sessions",
      )
      .select(
        "id",
        {
          count:
            "exact",
          head:
            true,
        },
      )
      .eq(
        "user_id",
        userId,
      )
      .eq(
        "session_type",
        "express",
      )
      .eq(
        "status",
        "completed",
      );

  if (
    error
  ) {
    throw error;
  }

  return count ?? 0;
}

async function recoverConcurrentActiveSession({
  admin,
  userId,
}: {
  admin: AdminClient;
  userId: string;
}) {
  const active =
    await loadActiveExpressSession({
      admin,
      userId,
    });

  if (
    !active
  ) {
    throw new Error(
      "Concurrent Express session creation detected but active session could not be recovered.",
    );
  }

  return active;
}

// ============================================================
// Public service
// ============================================================

export async function ensureExpressSessionV1({
  userId,
}: {
  userId: string;
}) {
  const admin =
    createAdminClient();

  // ----------------------------------------------------------
  // Existing active session wins.
  // ----------------------------------------------------------

  const existing =
    await loadActiveExpressSession({
      admin,
      userId,
    });

  if (
    existing
  ) {
    return existing;
  }

  // ----------------------------------------------------------
  // Build player context.
  // ----------------------------------------------------------

  const now =
    new Date();

  const [
    candidates,
    globalRating,
    completedExpressSessionCount,
  ] =
    await Promise.all([
      loadEditorialMissionCandidates({
        admin,
        userId,
        now,
      }),

      loadGlobalRating({
        admin,
        userId,
      }),

      countCompletedExpressSessions({
        admin,
        userId,
      }),
    ]);

  if (
    candidates.length ===
    0
  ) {
    throw new Error(
      "No editorial Mission candidates available.",
    );
  }

  // ----------------------------------------------------------
  // Pure planner.
  // ----------------------------------------------------------

  const plan =
    planExpressSessionV1({
      candidates,

      context: {
        globalRating,
        completedExpressSessionCount,
        now:
          now.toISOString(),
        maxSlots:
          3,
      },
    });

  if (
    plan.slots.length ===
    0
  ) {
    throw new Error(
      "Session Planner V1 returned no slots.",
    );
  }

  // ----------------------------------------------------------
  // Persist Learning Session.
  // ----------------------------------------------------------

  const {
    data: session,
    error: sessionError,
  } =
    await admin
      .from(
        "learning_sessions",
      )
      .insert({
        user_id:
          userId,

        session_type:
          "express",

        status:
          "planned",

        engine_version:
          SESSION_ENGINE_VERSION,
      })
      .select(
        `
          id,
          status,
          engine_version
        `,
      )
      .single();

  if (
    sessionError ||
    !session
  ) {
    // Unique active-session protection:
    // another concurrent request may have won.
    if (
      sessionError?.code ===
      "23505"
    ) {
      return recoverConcurrentActiveSession({
        admin,
        userId,
      });
    }

    throw (
      sessionError ??
      new Error(
        "Unable to create Express session.",
      )
    );
  }

  // ----------------------------------------------------------
  // Persist all slots in ONE INSERT.
  // PostgreSQL makes this INSERT atomic.
  // ----------------------------------------------------------

  const slotRows =
    plan.slots.map(
      (
        slot:
          PlannedSessionSlotV1,
      ) => ({
        learning_session_id:
          session.id,

        position:
          slot.position,

        intention:
          slot.intention,

        mission_id:
          slot.missionId,

        status:
          "pending",

        priority_score:
          slot.priorityScore,

        selection_reason:
          slot.selectionReason,

        candidate_count:
          slot.candidateCount,

        target_difficulty:
          slot.targetDifficulty,
      }),
    );

  const {
    data: createdSlots,
    error: slotsError,
  } =
    await admin
      .from(
        "session_slots",
      )
      .insert(
        slotRows,
      )
      .select(
        `
          id,
          position,
          intention,
          mission_id,
          status,
          priority_score,
          selection_reason,
          candidate_count,
          target_difficulty
        `,
      )
      .order(
        "position",
        {
          ascending: true,
        },
      );

  if (
    slotsError ||
    !createdSlots
  ) {
    // Do not leave an active empty/partial session blocking
    // the user's next Express request.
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
      )
      .eq(
        "user_id",
        userId,
      );

    throw (
      slotsError ??
      new Error(
        "Unable to persist Express session slots.",
      )
    );
  }

  return {
    sessionId:
      session.id,

    status:
      session.status,

    engineVersion:
      session.engine_version,

    resumed:
      false,

    targetDifficulty:
      plan.targetDifficulty,

    globalRating,

    candidateCount:
      candidates.length,

    slots:
      createdSlots.map(
        (
          slot:
            StoredSessionSlot,
        ) => ({
          id:
            slot.id,

          position:
            slot.position,

          intention:
            slot.intention,

          missionId:
            slot.mission_id,

          status:
            slot.status,

          priorityScore:
            slot
              .priority_score ===
            null
              ? null
              : Number(
                  slot
                    .priority_score,
                ),

          selectionReason:
            slot
              .selection_reason,

          candidateCount:
            slot
              .candidate_count,

          targetDifficulty:
            slot
              .target_difficulty ===
            null
              ? null
              : Number(
                  slot
                    .target_difficulty,
                ),
        }),
      ),
  };
}
