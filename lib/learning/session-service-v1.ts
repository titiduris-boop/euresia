import "server-only";

import {
  planExpressSessionV1,
  SESSION_ENGINE_VERSION,
  type PlannedSessionSlotV1,
} from "@/lib/learning/session-planner-v1";


import {
  createAdminClient,
} from "@/lib/supabase/admin";
import { loadEditorialMissionCandidates } from "@/lib/learning/session-candidates-v1";
import {loadSessionSelectionCatalogV3} from './public-session-catalog-v1';

type AdminClient = ReturnType<
  typeof createAdminClient
>;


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

async function loadActiveReviewSession({ admin, userId }: { admin: AdminClient; userId: string }) {
  const { data: session, error } = await admin.from("learning_sessions").select("id,status,engine_version")
    .eq("user_id", userId).eq("session_type", "review").in("status", ["planned", "in_progress"]).maybeSingle();
  if (error) throw error;
  if (!session) return null;
  let slots: StoredSessionSlot[] | null = null;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const result = await admin.from("session_slots")
      .select("id,position,intention,mission_id,status,priority_score,selection_reason,candidate_count,target_difficulty")
      .eq("learning_session_id", session.id).order("position", { ascending: true });
    if (result.error) throw result.error;
    slots = result.data as StoredSessionSlot[] | null;
    if (slots?.length) break;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  if (!slots?.length) return null;
  return { sessionId: session.id, status: session.status, engineVersion: session.engine_version, resumed: true,
    slots: (slots ?? []).map((slot: StoredSessionSlot) => ({ id: slot.id, position: slot.position, intention: slot.intention,
      missionId: slot.mission_id, status: slot.status, priorityScore: slot.priority_score === null ? null : Number(slot.priority_score),
      selectionReason: slot.selection_reason, candidateCount: slot.candidate_count,
      targetDifficulty: slot.target_difficulty === null ? null : Number(slot.target_difficulty) })) };
}

/** Ensure one canonical review session, using exactly the shared editorial candidate loader. */
export async function ensureReviewSessionV1({ userId }: { userId: string }) {
  const admin = createAdminClient();
  const existing = await loadActiveReviewSession({ admin, userId });
  if (existing) return existing;
  const now = new Date();
  const selectionCatalog=await loadSessionSelectionCatalogV3(admin);
  const [candidates, globalRating] = await Promise.all([
    loadEditorialMissionCandidates({ admin, userId, now,forReview:true,selectionReleaseId:selectionCatalog?.releaseId,selectionCatalog }), loadGlobalRating({ admin, userId }),
  ]);
  const { planReviewSessionV1 } = await import("@/lib/learning/review-session-planner-v1");
  const plan = planReviewSessionV1({ candidates, now: now.toISOString(), globalRating, maxSlots: 3 });
  if (!plan.slots.length) return { sessionId: null, status: "empty" as const, engineVersion: SESSION_ENGINE_VERSION,
    resumed: false, eligibleCount: plan.eligibleCount, slots: [] };
  const { data: session, error: sessionError } = await admin.from("learning_sessions").insert({
    ...(selectionCatalog?{selection_release_expected_v3:selectionCatalog.releaseId}:{}),
    user_id: userId, session_type: "review", status: "planned", engine_version: SESSION_ENGINE_VERSION,
  }).select("id,status,engine_version").single();
  if (sessionError || !session) {
    if (sessionError?.code === "23505") {
      const recovered = await loadActiveReviewSession({ admin, userId });
      if (recovered) return recovered;
    }
    throw sessionError ?? new Error("Unable to create Review session");
  }
  const { data: slots, error: slotsError } = await admin.from("session_slots").insert(plan.slots.map(slot => ({
    learning_session_id: session.id, position: slot.position, intention: "consolidation", mission_id: slot.missionId,
    status: "pending", priority_score: slot.priorityScore, selection_reason: slot.selectionReason,
    candidate_count: slot.candidateCount, target_difficulty: slot.targetDifficulty,
  }))).select("id,position,intention,mission_id,status,priority_score,selection_reason,candidate_count,target_difficulty")
    .order("position", { ascending: true });
  if (slotsError || !slots) {
    await admin.from("learning_sessions").update({ status: "abandoned" }).eq("id", session.id).eq("user_id", userId);
    throw slotsError ?? new Error("Unable to persist Review session slots");
  }
  return { sessionId: session.id, status: session.status, engineVersion: session.engine_version, resumed: false,
    eligibleCount: plan.eligibleCount, slots: slots.map((slot: StoredSessionSlot) => ({ id: slot.id, position: slot.position,
      intention: slot.intention, missionId: slot.mission_id, status: slot.status,
      priorityScore: slot.priority_score === null ? null : Number(slot.priority_score), selectionReason: slot.selection_reason,
      candidateCount: slot.candidate_count, targetDifficulty: slot.target_difficulty === null ? null : Number(slot.target_difficulty) })) };
}

// ============================================================
// Public service
// ============================================================

export async function ensureExpressSessionV1({
  userId,
  onTiming,
}: {
  userId: string;
  onTiming?: (phase: "lookup" | "catalog" | "candidates" | "persist", elapsedMs: number) => void;
}) {
  const admin =
    createAdminClient();

  // ----------------------------------------------------------
  // Existing active session wins.
  // ----------------------------------------------------------

  const lookupStartedAt = performance.now();
  const existing =
    await loadActiveExpressSession({
      admin,
      userId,
    });
  onTiming?.("lookup", performance.now() - lookupStartedAt);

  if (
    existing
  ) {
    return existing;
  }

  // ----------------------------------------------------------
  // Build player context.
  // ----------------------------------------------------------

  const now = new Date();
  // Launch independent player facts while the public catalogue is looked up.
  // These facts remain strictly request-owned; only editorial data is cached.
  const catalogAndCandidates = (async () => {
    const catalogStartedAt = performance.now();
    const selectionCatalog = await loadSessionSelectionCatalogV3(admin);
    onTiming?.("catalog", performance.now() - catalogStartedAt);
    const candidatesStartedAt = performance.now();
    const candidates = await loadEditorialMissionCandidates({
        admin,
        userId,
        now,
        selectionReleaseId: selectionCatalog?.releaseId,
        selectionCatalog,
      });
    onTiming?.("candidates", performance.now() - candidatesStartedAt);
    return { selectionCatalog, candidates };
  })();
  const [
    { selectionCatalog, candidates },
    globalRating,
    completedExpressSessionCount,
  ] = await Promise.all([
    catalogAndCandidates,
    loadGlobalRating({ admin, userId }),
    countCompletedExpressSessions({ admin, userId }),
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

  const persistStartedAt = performance.now();
  const {
    data: session,
    error: sessionError,
  } =
    await admin
      .from(
        "learning_sessions",
      )
      .insert({
        ...(selectionCatalog?{selection_release_expected_v3:selectionCatalog.releaseId}:{}),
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

  onTiming?.("persist", performance.now() - persistStartedAt);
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
