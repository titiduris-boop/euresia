import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { canonicalMissionRunV1, missionResumeCandidatesV1, missionResumeAnswersV1 } from "@/lib/learning/mission-run-resume-v1";
import { mutationIdV1 } from "@/lib/learning/mutation-id-v1";
import { contentVersioningEnabledV2 } from "@/lib/learning/content-version-v2";
import {loadSessionSelectionCatalogV3} from '@/lib/learning/public-session-catalog-v1';

async function clientCanResumeVersion(admin: ReturnType<typeof createAdminClient>, userId: string, runId: string, protocol: unknown) {
  if (!contentVersioningEnabledV2() || protocol === 2) return true;
  const { data, error } = await admin.from("mission_runs").select("content_release_id")
    .eq("id", runId).eq("user_id", userId).single();
  if (error || !data) throw new Error("Mission version unavailable");
  return data.content_release_id === "legacy-v1";
}
const refreshRequired = () => NextResponse.json({ error: "Cette mission a été actualisée. Recharge la page pour recevoir ses questions.", code: "CONTENT_CLIENT_REFRESH_REQUIRED" }, { status: 409 });

function isValidTimezone(
  timezone: string,
) {
  try {
    new Intl.DateTimeFormat(
      "en-US",
      {
        timeZone: timezone,
      },
    ).format();

    return true;
  } catch {
    return false;
  }
}


function withServerTiming(response: NextResponse, startedAt: number) {
  const ms = (performance.now() - startedAt).toFixed(1);
  response.headers.set("Server-Timing", `mission-start;dur=${ms}`);
  if (process.env.EURESIA_PERF_DIAGNOSTICS === "1") {
    console.info("[EuresiaPerf] mission-start;dur=" + ms + ";status=" + response.status);
  }
  return response;
}

export async function POST(
  request: Request,
) {
  const startedAt = performance.now();
  try {
    // ------------------------------------------------------
    // 1. Authentication
    // ------------------------------------------------------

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

    // ------------------------------------------------------
    // 2. Payload
    // ------------------------------------------------------

    const body =
      await request.json();

    const {
      missionId,
      sessionId = null,
      timezone = null,
    } = body;

    if (
      typeof missionId !==
      "string"
    ) {
      return withServerTiming(NextResponse.json(
        {
          error:
            "Invalid mission id",
        },
        {
          status: 400,
        },
      ), startedAt);
    }

    if (sessionId !== null && typeof sessionId !== "string") {
      return withServerTiming(NextResponse.json({ error: "Invalid session id" }, { status: 400 }), startedAt);
    }

    if (
      timezone !== null &&
      typeof timezone !==
        "string"
    ) {
      return withServerTiming(NextResponse.json(
        {
          error:
            "Invalid timezone",
        },
        {
          status: 400,
        },
      ), startedAt);
    }

    const admin =
      createAdminClient();
    let timezoneUpdate: Promise<{ error: { message: string } | null }> = Promise.resolve({ error: null });

    // ------------------------------------------------------
    // 3. Sync timezone
    // ------------------------------------------------------

    if (
      typeof timezone ===
      "string"
    ) {
      const cleanTimezone =
        timezone.trim();

      if (
        !isValidTimezone(
          cleanTimezone,
        )
      ) {
        return withServerTiming(NextResponse.json(
          {
            error:
              "Invalid timezone",
          },
          {
            status: 400,
          },
        ), startedAt);
      }

      timezoneUpdate = (async () => await admin
        .from("profiles")
        .update({ timezone: cleanTimezone })
        .eq("id", user.id))();
    }

    // ------------------------------------------------------
    // 4. Validate Mission
    // ------------------------------------------------------

    const [{ data: mission, error: missionError }, activeSessionResult, timezoneResult] = await Promise.all([
      admin
      .from("missions")
      .select("id")
      .eq(
        "id",
        missionId,
      )
      .eq(
        "validation_status",
        "validated",
      )
      .single(),
      (async () => {
        let query = admin.from("learning_sessions").select("id,status,session_type")
          .eq("user_id", user.id).in("status", ["planned", "in_progress"]);
        if (typeof sessionId === "string") query = query.eq("id", sessionId);
        else query = query.eq("session_type", "express").order("created_at", { ascending: false }).limit(1);
        return query.maybeSingle();
      })(),
      timezoneUpdate,
    ]);
    const { data: activeSession, error: activeSessionError } = activeSessionResult;
    if (timezoneResult.error) {
      console.error("Unable to update timezone", timezoneResult.error);
      return withServerTiming(NextResponse.json({ error: "Unable to update timezone" }, { status: 500 }), startedAt);
    }
    if (missionError || !mission) {
      return withServerTiming(NextResponse.json({ error: "Mission not found" }, { status: 404 }), startedAt);
    }

    if (activeSessionError) {
      console.error(
        "Unable to load active Express Session",
        activeSessionError,
      );

      return withServerTiming(NextResponse.json(
        {
          error:
            "Unable to start mission",
        },
        {
          status: 500,
        },
      ), startedAt);
    }

    if (typeof sessionId === "string" && !activeSession) {
      return withServerTiming(NextResponse.json({ error: "Learning session not found" }, { status: 404 }), startedAt);
    }

    let learningSessionId:
      string | null = null;

    let sessionSlotId:
      string | null = null;

    // ------------------------------------------------------
    // 6. Find matching Session slot
    // ------------------------------------------------------

    if (activeSession) {
      if (activeSession.session_type !== "express" && activeSession.session_type !== "review") {
        return withServerTiming(NextResponse.json({ error: "Unsupported session type" }, { status: 409 }), startedAt);
      }
      const {
        data: activeSlot,
        error: slotError,
      } = await admin
        .from("session_slots")
        .select(`
          id,
          position,
          mission_id,
          status
        `)
        .eq(
          "learning_session_id",
          activeSession.id,
        )
        .eq(
          "mission_id",
          mission.id,
        )
        .in(
          "status",
          [
            "pending",
            "in_progress",
          ],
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
        console.error(
          "Unable to load Express Session slot",
          slotError,
        );

        return withServerTiming(NextResponse.json(
          {
            error:
              "Unable to start mission",
          },
          {
            status: 500,
          },
        ), startedAt);
      }

      if (activeSlot) {
        // Direct starts must obey the same order as /express-v1/next.
        // Mission runs are authoritative; a stale slot cache cannot unlock
        // a later mission before the previous one is actually completed.
        const { data: earlierSlots, error: earlierSlotsError } = await admin
          .from("session_slots")
          .select("id, mission_id")
          .eq("learning_session_id", activeSession.id)
          .lt("position", activeSlot.position);

        if (earlierSlotsError || !earlierSlots) {
          throw earlierSlotsError ?? new Error("Unable to validate Express order");
        }

        if (earlierSlots.length > 0) {
          const { data: completedRuns, error: completedRunsError } = await admin
            .from("mission_runs")
            .select("session_slot_id, mission_id")
            .eq("user_id", user.id)
            .eq("learning_session_id", activeSession.id)
            .eq("status", "completed")
            .in("session_slot_id", earlierSlots.map((slot) => slot.id));

          if (completedRunsError || !completedRuns) {
            throw completedRunsError ?? new Error("Unable to validate earlier Mission runs");
          }

          if (earlierSlots.some((slot) => !completedRuns.some((run) =>
            run.session_slot_id === slot.id && run.mission_id === slot.mission_id
          ))) {
            return withServerTiming(NextResponse.json(
              { error: "Earlier Express missions must be completed first" },
              { status: 409 },
            ), startedAt);
          }
        }

        learningSessionId =
          activeSession.id;

        sessionSlotId =
          activeSlot.id;
      }
      if (typeof sessionId === "string" && !activeSlot) {
        return withServerTiming(NextResponse.json({ error: "Mission is not the next authorized session slot" }, { status: 409 }), startedAt);
      }
    }

    // ======================================================
    // 7. Look for existing Mission run
    // ======================================================

    const candidates = await missionResumeCandidatesV1(admin, user.id, mission.id, {
      sessionId: learningSessionId, slotId: sessionSlotId,
    });
    let existingRun = candidates[0] ?? null;
    // The usual single-run path needs no additional read. Only historical
    // duplicates require progress evidence; never mutate or combine their answers.
    if (candidates.length > 1) {
      const [{ data: steps, error: stepsError }, attempts] = await Promise.all([
        admin.from("mission_steps").select("id,position,role,interaction_id")
          .eq("mission_id", mission.id).order("position"),
        missionResumeAnswersV1(admin, candidates, user.id),
      ]);
      if (stepsError || !steps) throw stepsError ?? new Error("Unable to load Mission steps");
      existingRun = canonicalMissionRunV1(candidates, steps, attempts, user.id, mission.id).selected?.run ?? null;
    }

    if (existingRun) {
      if (!await clientCanResumeVersion(admin,user.id,existingRun.id,body.contentProtocolVersion)) return refreshRequired();
      return withServerTiming(NextResponse.json({
        missionRunId:
          existingRun.id,

        status:
          existingRun.status,

        startedAt:
          existingRun.started_at,

        learningSessionId:
          existingRun.learning_session_id,

        sessionSlotId:
          existingRun.session_slot_id,

        resumed:
          true,
      }), startedAt);
    }

    // ======================================================
    // 8. Try to create Mission run
    // ======================================================

    // Express already has a unique slot. Standalone starts share a primary
    // key derived from their predecessor, so concurrent tabs cannot fork a run.
    // A finished/abandoned run creates a new scope for the next normal replay.
    let selectionReleaseId: string | undefined;
    if (process.env.CONTENT_CATALOG_V3 === "1") {
      if (!contentVersioningEnabledV2()) throw new Error("V3 requires version-aware writes");
      const unavailable = () => NextResponse.json({
        error: "Cette mission est indisponible dans le parcours actuel. Reviens au choix des missions.",
      }, { status: 409 });

      const { data: steps, error: stepsError } = await admin.from("mission_steps")
        .select("interaction_id").eq("mission_id", mission.id).not("interaction_id", "is", null);
      if (stepsError || !steps) throw new Error("Mission selection unavailable");
      const ids = steps.map(step => step.interaction_id)
        .filter((id): id is string => typeof id === "string" && id.length > 0);
      if (ids.length !== 3 || new Set(ids).size !== 3) return unavailable();

      if (learningSessionId) {
        // An Express/Review session is created only after validating the full
        // 900-question immutable catalogue and pins its content release.
        // Recheck only THIS Mission's three immutable question memberships.
        // The DB has a unique (release_id, interaction_id) index.
        const { data: parent, error: parentError } = await admin.from("learning_sessions")
          .select("content_release_id").eq("id", learningSessionId).eq("user_id", user.id).single();
        if (parentError || typeof parent?.content_release_id !== "string" || !parent.content_release_id) {
          throw new Error("Session version unavailable");
        }
        selectionReleaseId = parent.content_release_id;
        const { data: versions, error: versionError } = await admin.from("interaction_versions_v2")
          .select("interaction_id").eq("release_id", selectionReleaseId).in("interaction_id", ids);
        if (versionError || !versions) throw new Error("Session question versions unavailable");
        if (versions.length !== ids.length || versions.some(v => !ids.includes(v.interaction_id))) {
          return unavailable();
        }
      } else {
        // Standalone Missions do not have a previously validated pinned plan.
        // Preserve the existing exhaustive release/candidate safety check.
        const catalog = await loadSessionSelectionCatalogV3(admin);
        if (!catalog || ids.some(id => !catalog.interactions.has(id))) return unavailable();
        selectionReleaseId = catalog.releaseId;
      }
    }
    let standaloneRunId: string | undefined;
    if (!sessionSlotId) {
      const { data: previousRun, error: previousRunError } = await admin
        .from("mission_runs")
        .select("id, status")
        .eq("user_id", user.id)
        .eq("mission_id", mission.id)
        .is("learning_session_id", null)
        .order("started_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (previousRunError) throw previousRunError;
      standaloneRunId = previousRun?.status === "in_progress" ? previousRun.id
        : mutationIdV1("standalone-mission", user.id, mission.id, previousRun?.id ?? "initial");
    }

    const {
      data: missionRun,
      error: missionRunError,
    } = await admin
      .from("mission_runs")
      .insert({
        ...(selectionReleaseId?{selection_release_expected_v3:selectionReleaseId}:{}),
        ...(contentVersioningEnabledV2() ? { content_client_protocol: body.contentProtocolVersion === 2 ? 2 : 1 } : {}),
        ...(standaloneRunId ? { id: standaloneRunId } : {}),
        user_id:
          user.id,

        mission_id:
          mission.id,

        status:
          "in_progress",

        learning_session_id:
          learningSessionId,

        session_slot_id:
          sessionSlotId,
      })
      .select(`
        id,
        status,
        started_at,
        learning_session_id,
        session_slot_id
      `)
      .single();

    // ======================================================
    // 9. Race-condition recovery
    // ======================================================
    //
    // In Next.js / React development, the client may issue
    // two start requests almost simultaneously.
    //
    // Request A creates the run.
    // Request B hits the UNIQUE session_slot constraint.
    //
    // Instead of returning an error, fetch and return
    // the run that Request A just created.
    // ======================================================

    if (
      missionRunError?.code ===
        "23505"
    ) {
      let racedRunQuery = admin.from("mission_runs")
        .select("id, status, started_at, learning_session_id, session_slot_id")
        .eq("user_id", user.id).eq("mission_id", mission.id)
        .eq("status", "in_progress");
      racedRunQuery = sessionSlotId ? racedRunQuery.eq("session_slot_id", sessionSlotId)
        : racedRunQuery.eq("id", standaloneRunId!).is("learning_session_id", null);
      const {
        data: racedRun,
        error: racedRunError,
      } = await racedRunQuery.maybeSingle();

      if (
        racedRunError ||
        !racedRun
      ) {
        console.error(
          "Unable to recover raced Mission run",
          racedRunError,
        );

        return withServerTiming(NextResponse.json(
          {
            error:
              "Unable to start mission",
          },
          {
            status: 500,
          },
        ), startedAt);
      }

      if (!await clientCanResumeVersion(admin,user.id,racedRun.id,body.contentProtocolVersion)) return refreshRequired();
      return withServerTiming(NextResponse.json({
        missionRunId:
          racedRun.id,

        status:
          racedRun.status,

        startedAt:
          racedRun.started_at,

        learningSessionId:
          racedRun.learning_session_id,

        sessionSlotId:
          racedRun.session_slot_id,

        resumed:
          true,
      }), startedAt);
    }

    if (
      missionRunError ||
      !missionRun
    ) {
      if (missionRunError?.message.includes("Reload mission client")) return refreshRequired();
      console.error(
        "Unable to create Mission run",
        missionRunError,
      );

      return withServerTiming(NextResponse.json(
        {
          error:
            "Unable to start mission",
        },
        {
          status: 500,
        },
      ), startedAt);
    }

    // ======================================================
    // 10. Response
    // ======================================================

    return withServerTiming(NextResponse.json({
      missionRunId:
        missionRun.id,

      status:
        missionRun.status,

      startedAt:
        missionRun.started_at,

      learningSessionId:
        missionRun.learning_session_id,

      sessionSlotId:
        missionRun.session_slot_id,

      resumed:
        false,
    }), startedAt);
  } catch (error) {
    console.error(
      "Mission start API error",
      error,
    );

    return withServerTiming(NextResponse.json(
      {
        error:
          "Internal server error",
      },
      {
        status: 500,
      },
    ), startedAt);
  }
}
