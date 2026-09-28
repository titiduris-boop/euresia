import "server-only";

import {
  calculateKnowledgeRatingV0,
  KNOWLEDGE_RATING_MODEL_VERSION,
  type KnowledgeRatingEvidence,
} from "@/lib/learning/knowledge-rating-v0";

import {
  createAdminClient,
} from "@/lib/supabase/admin";

type AdminClient = ReturnType<
  typeof createAdminClient
>;

type RatingSource = {
  sourceMissionRunId?:
    string | null;

  sourceDiagnosticRunId?:
    string | null;
};

export async function rebuildKnowledgeRatingV0({
  admin,
  userId,
  sourceMissionRunId = null,
  sourceDiagnosticRunId = null,
}: {
  admin: AdminClient;
  userId: string;
} & RatingSource) {
  // ======================================================
  // 0. Validate source
  // ======================================================
  //
  // A Rating snapshot must originate from exactly one:
  //
  // - Mission
  // OR
  // - Diagnostic
  //
  // Never both.
  // ======================================================

  const hasMissionSource =
    typeof sourceMissionRunId ===
    "string";

  const hasDiagnosticSource =
    typeof sourceDiagnosticRunId ===
    "string";

  if (
    hasMissionSource ===
    hasDiagnosticSource
  ) {
    throw new Error(
      "Knowledge Rating requires exactly one source",
    );
  }

  // ------------------------------------------------------
  // 1. Current Knowledge States
  // ------------------------------------------------------

  const {
    data: states,
    error: statesError,
  } = await admin
    .from(
      "user_knowledge_states",
    )
    .select(`
      knowledge_node_id,
      mastery,
      confidence
    `)
    .eq(
      "user_id",
      userId,
    );

  if (
    statesError ||
    !states
  ) {
    throw (
      statesError ??
      new Error(
        "Unable to load Knowledge States",
      )
    );
  }

  if (
    states.length === 0
  ) {
    return calculateKnowledgeRatingV0({
      evidence: [],
    });
  }

  // ------------------------------------------------------
  // 2. Knowledge Nodes
  // ------------------------------------------------------

  const knowledgeNodeIds =
    states.map(
      (state) =>
        state.knowledge_node_id,
    );

  const {
    data: nodes,
    error: nodesError,
  } = await admin
    .from(
      "knowledge_nodes",
    )
    .select(`
      id,
      chapter_id,
      base_difficulty,
      importance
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

  // ------------------------------------------------------
  // 3. Chapters
  // ------------------------------------------------------

  const chapterIds =
    [
      ...new Set(
        nodes.map(
          (node) =>
            node.chapter_id,
        ),
      ),
    ];

  const {
    data: chapters,
    error: chaptersError,
  } = await admin
    .from("chapters")
    .select(`
      id,
      theme_id
    `)
    .in(
      "id",
      chapterIds,
    );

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

  // ------------------------------------------------------
  // 4. Themes -> Domains
  // ------------------------------------------------------

  const themeIds =
    [
      ...new Set(
        chapters.map(
          (chapter) =>
            chapter.theme_id,
        ),
      ),
    ];

  const {
    data: themes,
    error: themesError,
  } = await admin
    .from("themes")
    .select(`
      id,
      domain_id
    `)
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

  // ------------------------------------------------------
  // 5. Maps
  // ------------------------------------------------------

  const stateMap =
    new Map(
      states.map(
        (state) => [
          state.knowledge_node_id,
          state,
        ],
      ),
    );

  const chapterMap =
    new Map(
      chapters.map(
        (chapter) => [
          chapter.id,
          chapter,
        ],
      ),
    );

  const themeMap =
    new Map(
      themes.map(
        (theme) => [
          theme.id,
          theme,
        ],
      ),
    );

  // ------------------------------------------------------
  // 6. Build independent Knowledge evidence
  // ------------------------------------------------------

  const evidence:
    KnowledgeRatingEvidence[] =
    [];

  for (
    const node of nodes
  ) {
    const state =
      stateMap.get(
        node.id,
      );

    const chapter =
      chapterMap.get(
        node.chapter_id,
      );

    if (
      !state ||
      !chapter
    ) {
      continue;
    }

    const theme =
      themeMap.get(
        chapter.theme_id,
      );

    if (!theme) {
      continue;
    }

    evidence.push({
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
        Number(
          state.mastery,
        ),

      confidence:
        Number(
          state.confidence,
        ),
    });
  }

  // ------------------------------------------------------
  // 7. Rating Engine
  // ------------------------------------------------------

  const result =
    calculateKnowledgeRatingV0({
      evidence,
    });

  // ------------------------------------------------------
  // 8. Persist current Domain Ratings
  // ------------------------------------------------------

  for (
    const domain of result.domains
  ) {
    const {
      error,
    } = await admin
      .from(
        "user_domain_ratings",
      )
      .upsert(
        {
          user_id:
            userId,

          domain_id:
            domain.domainId,

          rating:
            domain.rating,

          confidence:
            domain.confidence,

          evidence_count:
            domain.evidenceCount,

          estimate_status:
            domain.estimateStatus,

          model_version:
            KNOWLEDGE_RATING_MODEL_VERSION,
        },
        {
          onConflict:
            "user_id,domain_id",
        },
      );

    if (error) {
      throw error;
    }
  }

  // ------------------------------------------------------
  // 9. Persist current Global Rating
  // ------------------------------------------------------

  if (result.global) {
    const {
      error,
    } = await admin
      .from(
        "user_global_ratings",
      )
      .upsert(
        {
          user_id:
            userId,

          rating:
            result.global.rating,

          confidence:
            result.global.confidence,

          evidence_count:
            result.global.evidenceCount,

          estimate_status:
            result.global.estimateStatus,

          model_version:
            KNOWLEDGE_RATING_MODEL_VERSION,
        },
        {
          onConflict:
            "user_id",
        },
      );

    if (error) {
      throw error;
    }
  }

  // ======================================================
  // 10. Existing snapshots for this source
  // ======================================================

  let historyQuery =
    admin
      .from(
        "user_rating_history",
      )
      .select(`
        rating_scope,
        domain_id
      `)
      .eq(
        "user_id",
        userId,
      );

  if (
    sourceMissionRunId
  ) {
    historyQuery =
      historyQuery.eq(
        "source_mission_run_id",
        sourceMissionRunId,
      );
  } else if (
    sourceDiagnosticRunId
  ) {
    historyQuery =
      historyQuery.eq(
        "source_diagnostic_run_id",
        sourceDiagnosticRunId,
      );
  }

  const {
    data: existingHistory,
    error: historyCheckError,
  } =
    await historyQuery;

  if (
    historyCheckError ||
    !existingHistory
  ) {
    throw (
      historyCheckError ??
      new Error(
        "Unable to inspect Rating history",
      )
    );
  }

  const existingKeys =
    new Set(
      existingHistory.map(
        (item) =>
          item.rating_scope ===
          "global"
            ? "global"
            : `domain:${item.domain_id}`,
      ),
    );

  // ======================================================
  // 11. Prepare immutable history
  // ======================================================

  const historyRows: Array<{
    user_id: string;

    rating_scope:
      | "global"
      | "domain";

    domain_id:
      string | null;

    rating:
      number;

    confidence:
      number;

    evidence_count:
      number;

    estimate_status:
      | "initial_estimate"
      | "established";

    source_mission_run_id:
      string | null;

    source_diagnostic_run_id:
      string | null;

    model_version:
      string;
  }> = [];

  // ------------------------------------------------------
  // Domain snapshots
  // ------------------------------------------------------

  for (
    const domain of result.domains
  ) {
    const key =
      `domain:${domain.domainId}`;

    if (
      existingKeys.has(
        key,
      )
    ) {
      continue;
    }

    historyRows.push({
      user_id:
        userId,

      rating_scope:
        "domain",

      domain_id:
        domain.domainId,

      rating:
        domain.rating,

      confidence:
        domain.confidence,

      evidence_count:
        domain.evidenceCount,

      estimate_status:
        domain.estimateStatus,

      source_mission_run_id:
        sourceMissionRunId,

      source_diagnostic_run_id:
        sourceDiagnosticRunId,

      model_version:
        KNOWLEDGE_RATING_MODEL_VERSION,
    });
  }

  // ------------------------------------------------------
  // Global snapshot
  // ------------------------------------------------------

  if (
    result.global &&
    !existingKeys.has(
      "global",
    )
  ) {
    historyRows.push({
      user_id:
        userId,

      rating_scope:
        "global",

      domain_id:
        null,

      rating:
        result.global.rating,

      confidence:
        result.global.confidence,

      evidence_count:
        result.global.evidenceCount,

      estimate_status:
        result.global.estimateStatus,

      source_mission_run_id:
        sourceMissionRunId,

      source_diagnostic_run_id:
        sourceDiagnosticRunId,

      model_version:
        KNOWLEDGE_RATING_MODEL_VERSION,
    });
  }

  // ------------------------------------------------------
  // 12. Immutable history
  // ------------------------------------------------------

  if (
    historyRows.length > 0
  ) {
    const {
      error: historyError,
    } = await admin
      .from(
        "user_rating_history",
      )
      .insert(
        historyRows,
      );

    // Unique violation means another
    // concurrent/retry request already
    // persisted the same snapshots.

    if (
      historyError &&
      historyError.code !==
        "23505"
    ) {
      throw historyError;
    }
  }

  return result;
}