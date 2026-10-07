import {
  NextResponse,
} from "next/server";

import {
  DEFAULT_DIAGNOSTIC_QUESTION_COUNT,
  DIAGNOSTIC_ENGINE_VERSION,
  selectNextDiagnosticInteractionV0,
  type DiagnosticCandidate,
} from "@/lib/learning/diagnostic-engine-v0";

import {
  createAdminClient,
} from "@/lib/supabase/admin";

import {
  createClient,
} from "@/lib/supabase/server";


function withServerTiming(response: NextResponse, startedAt: number) {
  response.headers.set("Server-Timing", `total;dur=${(performance.now() - startedAt).toFixed(1)}`);
  return response;
}

export async function POST() {
  const startedAt = performance.now();
  try {
    // =====================================================
    // 1. Authenticate
    // =====================================================

    const supabase =
      await createClient();

    const {
      data: { user },
      error: userError,
    } =
      await supabase.auth.getUser();

    if (
      userError ||
      !user
    ) {
      return withServerTiming(NextResponse.json(
        {
          error:
            "Unauthorized",
        },
        {
          status: 401,
        },
      ), startedAt);
    }

    const admin =
      createAdminClient();

    // =====================================================
    // 2. Resume active Diagnostic if it exists
    // =====================================================

    const {
      data: activeRun,
      error: activeRunError,
    } = await admin
      .from("diagnostic_runs")
      .select(`
        id,
        status,
        target_question_count,
        engine_version,
        started_at
      `)
      .eq(
        "user_id",
        user.id,
      )
      .eq(
        "status",
        "in_progress",
      )
      .maybeSingle();

    if (activeRunError) {
      throw activeRunError;
    }

    let diagnosticRun =
      activeRun;

    // =====================================================
    // 3. Create Diagnostic if needed
    // =====================================================

    if (!diagnosticRun) {
      const {
        data: createdRun,
        error: createRunError,
      } = await admin
        .from("diagnostic_runs")
        .insert({
          user_id:
            user.id,

          status:
            "in_progress",

          target_question_count:
            DEFAULT_DIAGNOSTIC_QUESTION_COUNT,

          engine_version:
            DIAGNOSTIC_ENGINE_VERSION,
        })
        .select(`
          id,
          status,
          target_question_count,
          engine_version,
          started_at
        `)
        .single();

      if (createRunError?.code === "23505") {
        // Another request created the user's unique active run first.
        const { data: racedRun, error: racedRunError } = await admin
          .from("diagnostic_runs")
          .select("id, status, target_question_count, engine_version, started_at")
          .eq("user_id", user.id)
          .eq("status", "in_progress")
          .single();
        if (racedRunError || !racedRun) throw racedRunError ?? createRunError;
        diagnosticRun = racedRun;
      } else {
        if (createRunError || !createdRun) {
          throw createRunError ?? new Error("Unable to create Diagnostic");
        }
        diagnosticRun = createdRun;
      }
    }

    // =====================================================
    // 4. Check existing Diagnostic items
    // =====================================================

    const {
      data: existingItems,
      error: existingItemsError,
    } = await admin
      .from("diagnostic_items")
      .select(`
        id,
        position,
        interaction_id,
        domain_id,
        target_difficulty,
        selection_reason,
        status,
        answered_at
      `)
      .eq(
        "diagnostic_run_id",
        diagnosticRun.id,
      )
      .order(
        "position",
        {
          ascending: true,
        },
      );

    if (
      existingItemsError ||
      !existingItems
    ) {
      throw (
        existingItemsError ??
        new Error(
          "Unable to load Diagnostic items",
        )
      );
    }

    // -----------------------------------------------------
    // If there is already a pending question,
    // simply return it.
    // -----------------------------------------------------

    const responseForPendingItem = async (items: typeof existingItems) => {
      const pendingItem = items.find((item) => item.status === "pending");
      if (!pendingItem) return null;
      const {
        data: interaction,
        error: interactionError,
      } = await admin
        .from("interactions")
        .select(`
          id,
          interaction_type,
          prompt,
          public_payload,
          base_difficulty
        `)
        .eq(
          "id",
          pendingItem.interaction_id,
        )
        .eq(
          "validation_status",
          "validated",
        )
        .single();

      if (
        interactionError ||
        !interaction
      ) {
        throw (
          interactionError ??
          new Error(
            "Unable to load pending Diagnostic question",
          )
        );
      }

      return withServerTiming(NextResponse.json({
        diagnosticRunId:
          diagnosticRun.id,

        targetQuestionCount:
          diagnosticRun.target_question_count,

          answeredCount:
            items.filter(
            (item) =>
              item.status ===
              "answered",
          ).length,

        resumed:
          true,

        item: {
          id:
            pendingItem.id,

          position:
            pendingItem.position,

          domainId:
            pendingItem.domain_id,

          targetDifficulty:
            pendingItem.target_difficulty,

          selectionReason:
            pendingItem.selection_reason,

          interaction,
        },
      }), startedAt);
    };
    const pendingResponse = await responseForPendingItem(existingItems);
    if (pendingResponse) return pendingResponse;

    // These catalog reads are independent; only the hierarchy lookups below
    // need the IDs returned by interactions.
    const [preferencesResult, domainsResult, interactionsResult] = await Promise.all([
      admin.from("user_domain_preferences").select("domain_id, position").eq("user_id", user.id),
      admin.from("domains").select("id, sort_order").eq("is_active", true),
      admin.from("interactions").select("id, knowledge_node_id, interaction_type, prompt, public_payload, base_difficulty").eq("validation_status", "validated"),
    ]);
    const { data: preferences, error: preferencesError } = preferencesResult;
    const { data: domains, error: domainsError } = domainsResult;
    const { data: interactions, error: interactionsError } = interactionsResult;
    if (preferencesError || !preferences) throw preferencesError ?? new Error("Unable to load Domain preferences");
    if (domainsError || !domains) throw domainsError ?? new Error("Unable to load Domains");
    if (interactionsError || !interactions) throw interactionsError ?? new Error("Unable to load Diagnostic interactions");

    const preferenceMap =
      new Map(
        preferences.map(
          (preference) => [
            preference.domain_id,
            preference.position,
          ],
        ),
      );

    const domainSortMap =
      new Map(
        domains.map(
          (domain) => [
            domain.id,
            domain.sort_order,
          ],
        ),
      );

    // =====================================================
    // 9. Knowledge Node -> Chapter
    // =====================================================

    const knowledgeNodeIds =
      [
        ...new Set(
          interactions.map(
            (interaction) =>
              interaction.knowledge_node_id,
          ),
        ),
      ];

    const {
      data: knowledgeNodes,
      error: knowledgeNodesError,
    } = await admin
      .from("knowledge_nodes")
      .select(`
        id,
        chapter_id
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

    const knowledgeNodeMap =
      new Map(
        knowledgeNodes.map(
          (node) => [
            node.id,
            node,
          ],
        ),
      );

    // =====================================================
    // 10. Chapter -> Theme
    // =====================================================

    const chapterIds =
      [
        ...new Set(
          knowledgeNodes.map(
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

    const chapterMap =
      new Map(
        chapters.map(
          (chapter) => [
            chapter.id,
            chapter,
          ],
        ),
      );

    // =====================================================
    // 11. Theme -> Domain
    // =====================================================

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

    const themeMap =
      new Map(
        themes.map(
          (theme) => [
            theme.id,
            theme,
          ],
        ),
      );

    // =====================================================
    // 12. Build candidates
    // =====================================================

    const candidates:
      DiagnosticCandidate[] =
      [];

    for (
      const interaction of interactions
    ) {
      const knowledgeNode =
        knowledgeNodeMap.get(
          interaction.knowledge_node_id,
        );

      if (!knowledgeNode) {
        continue;
      }

      const chapter =
        chapterMap.get(
          knowledgeNode.chapter_id,
        );

      if (!chapter) {
        continue;
      }

      const theme =
        themeMap.get(
          chapter.theme_id,
        );

      if (!theme) {
        continue;
      }

      const domainId =
        theme.domain_id;

      candidates.push({
        interactionId:
          interaction.id,

        knowledgeNodeId:
          interaction.knowledge_node_id,

        domainId,

        interactionDifficulty:
          Number(
            interaction.base_difficulty,
          ),

        domainSortOrder:
          Number(
            domainSortMap.get(
              domainId,
            ) ?? 999,
          ),

        preferencePosition:
          preferenceMap.get(
            domainId,
          ) ?? null,
      });
    }

    // =====================================================
    // 14. Select next adaptive question
    // =====================================================

    const usedDomains = new Set(existingItems.map((item) => item.domain_id));
    const usedInteractions = new Set(existingItems.map((item) => item.interaction_id));
    const domainsByPriority = [...new Map(candidates.map((candidate) => [candidate.domainId, candidate])).values()]
      .filter((candidate) => !usedDomains.has(candidate.domainId))
      .sort((a, b) => {
        const aPreference = a.preferencePosition === null ? 0 : Math.max(0, 4 - a.preferencePosition);
        const bPreference = b.preferencePosition === null ? 0 : Math.max(0, 4 - b.preferencePosition);
        return bPreference - aPreference || a.domainSortOrder - b.domainSortOrder;
      });
    const planned: Array<{ row: Record<string, unknown>; interaction: typeof interactions[number] }> = [];
    for (const domain of domainsByPriority) {
      if (planned.length + existingItems.length >= DEFAULT_DIAGNOSTIC_QUESTION_COUNT) break;
      const selection = selectNextDiagnosticInteractionV0({
        candidates: candidates.filter((candidate) => candidate.domainId === domain.domainId && !usedInteractions.has(candidate.interactionId)),
        answers: [],
      });
      if (!selection) continue;
      const selectedInteraction = interactions.find((interaction) => interaction.id === selection.interactionId);
      if (!selectedInteraction) continue;
      planned.push({
        row: {
          diagnostic_run_id: diagnosticRun.id,
          position: existingItems.length + planned.length + 1,
          interaction_id: selection.interactionId,
          domain_id: selection.domainId,
          target_difficulty: 3,
          selection_reason: selection.selectionReason,
          status: "pending",
        },
        interaction: selectedInteraction,
      });
      usedInteractions.add(selection.interactionId);
    }

    if (!planned.length) {
      return withServerTiming(NextResponse.json(
        {
          error:
            "No Diagnostic candidate available",
        },
        {
          status: 409,
        },
      ), startedAt);
    }

    // Persist the whole plan once; subsequent requests return its pending item.
    const { data: insertedItems, error: diagnosticItemError } = await admin
      .from("diagnostic_items")
      .insert(planned.map(({ row }) => row))
      .select(`
        id,
        position,
        domain_id,
        target_difficulty,
        selection_reason
      `);

    if (diagnosticItemError?.code === "23505") {
      // A concurrent request won the run-position/interaction unique keys;
      // its atomic batch is now the canonical plan to resume.
      const { data: racedItems, error: racedItemsError } = await admin
        .from("diagnostic_items")
        .select("id, position, interaction_id, domain_id, target_difficulty, selection_reason, status, answered_at")
        .eq("diagnostic_run_id", diagnosticRun.id)
        .order("position", { ascending: true });
      if (racedItemsError || !racedItems) throw racedItemsError ?? diagnosticItemError;
      const racedPendingResponse = await responseForPendingItem(racedItems);
      if (racedPendingResponse) return racedPendingResponse;
    }

    if (diagnosticItemError || !insertedItems || !insertedItems.length) {
      throw (
        diagnosticItemError ??
        new Error(
          "Unable to create Diagnostic item",
        )
      );
    }

    // =====================================================
    // 16. Response
    // =====================================================

    const diagnosticItem = insertedItems[0];
    const selectedInteraction = planned[0].interaction;
    return withServerTiming(NextResponse.json({
      diagnosticRunId:
        diagnosticRun.id,

      targetQuestionCount:
        diagnosticRun.target_question_count,

      answeredCount:
        existingItems.filter(
          (item) =>
            item.status ===
            "answered",
        ).length,

      resumed:
        Boolean(
          activeRun,
        ),

      item: {
        id:
          diagnosticItem.id,

        position:
          diagnosticItem.position,

        domainId:
          diagnosticItem.domain_id,

        targetDifficulty:
          diagnosticItem.target_difficulty,

        selectionReason:
          diagnosticItem.selection_reason,

        interaction: {
          id:
            selectedInteraction.id,

          interactionType:
            selectedInteraction.interaction_type,

          prompt:
            selectedInteraction.prompt,

          publicPayload:
            selectedInteraction.public_payload,

          baseDifficulty:
            selectedInteraction.base_difficulty,
        },
      },
    }), startedAt);
  } catch (error) {
    console.error(
      "Diagnostic start API error",
      error,
    );

    return withServerTiming(NextResponse.json(
      {
        error:
          "Unable to start Diagnostic",
      },
      {
        status: 500,
      },
    ), startedAt);
  }
}
