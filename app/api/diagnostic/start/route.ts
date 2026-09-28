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

export async function POST() {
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
      return NextResponse.json(
        {
          error:
            "Unauthorized",
        },
        {
          status: 401,
        },
      );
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

      if (
        createRunError ||
        !createdRun
      ) {
        throw (
          createRunError ??
          new Error(
            "Unable to create Diagnostic",
          )
        );
      }

      diagnosticRun =
        createdRun;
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

    const pendingItem =
      existingItems.find(
        (item) =>
          item.status ===
          "pending",
      );

    if (pendingItem) {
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

      return NextResponse.json({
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
      });
    }

    // =====================================================
    // 5. Diagnostic answers already recorded
    // =====================================================

    const {
      data: diagnosticAttempts,
      error: diagnosticAttemptsError,
    } = await admin
      .from("attempts")
      .select(`
        interaction_id,
        knowledge_node_id,
        interaction_difficulty,
        is_correct
      `)
      .eq(
        "user_id",
        user.id,
      )
      .eq(
        "diagnostic_run_id",
        diagnosticRun.id,
      )
      .order(
        "created_at",
        {
          ascending: true,
        },
      );

    if (
      diagnosticAttemptsError ||
      !diagnosticAttempts
    ) {
      throw (
        diagnosticAttemptsError ??
        new Error(
          "Unable to load Diagnostic attempts",
        )
      );
    }

    // =====================================================
    // 6. Load Domain preferences
    // =====================================================

    const {
      data: preferences,
      error: preferencesError,
    } = await admin
      .from(
        "user_domain_preferences",
      )
      .select(`
        domain_id,
        position
      `)
      .eq(
        "user_id",
        user.id,
      );

    if (
      preferencesError ||
      !preferences
    ) {
      throw (
        preferencesError ??
        new Error(
          "Unable to load Domain preferences",
        )
      );
    }

    const preferenceMap =
      new Map(
        preferences.map(
          (preference) => [
            preference.domain_id,
            preference.position,
          ],
        ),
      );

    // =====================================================
    // 7. Load Domains
    // =====================================================

    const {
      data: domains,
      error: domainsError,
    } = await admin
      .from("domains")
      .select(`
        id,
        sort_order
      `)
      .eq(
        "is_active",
        true,
      );

    if (
      domainsError ||
      !domains
    ) {
      throw (
        domainsError ??
        new Error(
          "Unable to load Domains",
        )
      );
    }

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
    // 8. Load validated Interactions
    // =====================================================

    const {
      data: interactions,
      error: interactionsError,
    } = await admin
      .from("interactions")
      .select(`
        id,
        knowledge_node_id,
        interaction_type,
        prompt,
        public_payload,
        base_difficulty
      `)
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
          "Unable to load Diagnostic interactions",
        )
      );
    }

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
    // 13. Build answer evidence
    // =====================================================

    const interactionDomainMap =
      new Map(
        candidates.map(
          (candidate) => [
            candidate.interactionId,
            candidate.domainId,
          ],
        ),
      );

    const answerEvidence =
      diagnosticAttempts
        .map(
          (attempt) => {
            const domainId =
              interactionDomainMap.get(
                attempt.interaction_id,
              );

            if (!domainId) {
              return null;
            }

            return {
              interactionId:
                attempt.interaction_id,

              knowledgeNodeId:
                attempt.knowledge_node_id,

              domainId,

              interactionDifficulty:
                Number(
                  attempt.interaction_difficulty,
                ),

              isCorrect:
                attempt.is_correct,
            };
          },
        )
        .filter(
          (
            item,
          ): item is NonNullable<
            typeof item
          > =>
            item !== null,
        );

    // =====================================================
    // 14. Select next adaptive question
    // =====================================================

    const selection =
      selectNextDiagnosticInteractionV0({
        candidates,
        answers:
          answerEvidence,
      });

    if (!selection) {
      return NextResponse.json(
        {
          error:
            "No Diagnostic candidate available",
        },
        {
          status: 409,
        },
      );
    }

    const selectedInteraction =
      interactions.find(
        (interaction) =>
          interaction.id ===
          selection.interactionId,
      );

    if (!selectedInteraction) {
      throw new Error(
        "Selected interaction not found",
      );
    }

    // =====================================================
    // 15. Persist selected item
    // =====================================================

    const nextPosition =
      existingItems.length +
      1;

    const {
      data: diagnosticItem,
      error: diagnosticItemError,
    } = await admin
      .from("diagnostic_items")
      .insert({
        diagnostic_run_id:
          diagnosticRun.id,

        position:
          nextPosition,

        interaction_id:
          selection.interactionId,

        domain_id:
          selection.domainId,

        target_difficulty:
          selection.targetDifficulty,

        selection_reason:
          selection.selectionReason,

        status:
          "pending",
      })
      .select(`
        id,
        position,
        domain_id,
        target_difficulty,
        selection_reason
      `)
      .single();

    if (
      diagnosticItemError ||
      !diagnosticItem
    ) {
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

    return NextResponse.json({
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
    });
  } catch (error) {
    console.error(
      "Diagnostic start API error",
      error,
    );

    return NextResponse.json(
      {
        error:
          "Unable to start Diagnostic",
      },
      {
        status: 500,
      },
    );
  }
}