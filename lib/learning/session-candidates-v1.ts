import "server-only";
import { trustedDomainRatingV1 } from "@/lib/learning/domain-rating-trust-v1";
import type { MissionCandidateV1 } from "@/lib/learning/session-planner-v1";
import { createAdminClient } from "@/lib/supabase/admin";
import { selectInBatchesV1 } from "./supabase-batched-ids-v1";

type AdminClient = ReturnType<typeof createAdminClient>;
const RECENT_MISSION_DAYS = 7;

function unique<T>(values: T[]) { return [...new Set(values)]; }
function isoDaysAgo(now: Date, days: number) {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
}

export async function loadEditorialMissionCandidates({
  admin,
  userId,
  now,
}: {
  admin: AdminClient;
  userId: string;
  now: Date;
}) {
  // ==========================================================
  // 1–4. Validated catalog (bounded PostgREST URLs + explicit pagination)
  // ==========================================================

  // PostgREST exposes at most 1,000 rows per request by default.
  // Pagination is independent of the number of approved missions.
  const missions: Array<{ id: string; slug: string; chapter_id: string; estimated_duration_seconds: number | null }> = [];
  const missionPageSize = 500;
  for (let from = 0; ; from += missionPageSize) {
    const { data, error } = await admin.from("missions")
      .select("id,slug,chapter_id,estimated_duration_seconds")
      .eq("validation_status", "validated")
      .order("id", { ascending: true })
      .range(from, from + missionPageSize - 1);
    if (error || !data) throw error ?? new Error("Unable to load Missions");
    missions.push(...data);
    if (data.length < missionPageSize) break;
  }
  if (!missions.length) return [];

  const missionIds = missions.map(mission => mission.id);
  // 301 validated missions currently require 903 interaction lookups.
  // A single .in() for all 903 identifiers produces >35 KB URLs and HTTP 400.
  // Each batch is independently bounded and fails closed on any error.
  const steps = await selectInBatchesV1(missionIds, batch => admin
    .from("mission_steps")
    .select("mission_id,position,role,interaction_id")
    .in("mission_id", batch)
    .not("interaction_id", "is", null)
    .order("position", { ascending: true }));

  const interactionIds = unique(steps.map(step => step.interaction_id)
    .filter((value): value is string => typeof value === "string"));
  if (!interactionIds.length) return [];

  const interactions = await selectInBatchesV1(interactionIds, batch => admin
    .from("interactions")
    .select("id,knowledge_node_id,validation_status")
    .in("id", batch)
    .eq("validation_status", "validated"));
  const interactionMap = new Map(interactions.map(interaction => [interaction.id, interaction]));

  const nodeIds = unique(interactions.map(interaction => interaction.knowledge_node_id));
  const nodes = await selectInBatchesV1(nodeIds, batch => admin
    .from("knowledge_nodes")
    .select("id,slug,chapter_id,base_difficulty,importance,validation_status")
    .in("id", batch)
    .eq("validation_status", "validated"));
  const nodeMap = new Map(nodes.map(node => [node.id, node]));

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
    chapters,
    states,
    { data: preferences, error: preferencesError },
    { data: domainRatings, error: domainRatingsError },
    recentHistory,
  ] = await Promise.all([
    selectInBatchesV1(chapterIds, batch => admin
      .from("chapters")
      .select("id,theme_id")
      .in("id", batch)),
    selectInBatchesV1(editorialNodeIds, batch => admin
      .from("user_knowledge_states")
      .select("knowledge_node_id,mastery,confidence,current_state,next_review_at,last_seen_at,successful_reviews,failed_reviews")
      .eq("user_id", userId)
      .in("knowledge_node_id", batch)),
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

  const themes = await selectInBatchesV1(themeIds, batch => admin
    .from("themes")
    .select("id,domain_id")
    .in("id", batch));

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
