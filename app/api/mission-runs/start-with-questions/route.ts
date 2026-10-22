import { NextResponse } from "next/server";

import { POST as startMissionRun } from "@/app/api/mission-runs/start/route";
import { POST as loadMissionQuestions } from "@/app/api/mission-runs/questions/route";

/**
 * Preview-only transport optimization. Existing handlers remain authoritative:
 * 1. /start validates identity, active session/slot order, pinned release, and
 *    creates or resumes the canonical mission run.
 * 2. /questions independently revalidates ownership and issues the exact V4.11
 *    immutable presentation receipts for the pinned V4.15 question versions.
 *
 * Combining these server-side calls eliminates one browser HTTP waterfall.
 * Do not initiate this on GET, from speculative prefetch, or before a click.
 * No writes/permissions/scoring/content contracts are changed.
 */
export async function POST(request: Request) {
  if (
    process.env.VERCEL_ENV !== "preview" ||
    process.env.EURESIA_COMBINED_LAUNCH_V1 !== "1"
  ) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const totalStartedAt = performance.now();

  try {
    const payload: unknown = await request.json();
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const body = payload as Record<string, unknown>;
    if (
      typeof body.missionId !== "string" ||
      (body.sessionId !== undefined && body.sessionId !== null && typeof body.sessionId !== "string") ||
      (body.timezone !== undefined && body.timezone !== null && typeof body.timezone !== "string") ||
      body.contentProtocolVersion !== 2 ||
      Object.keys(body).some(key => !["missionId", "sessionId", "timezone", "contentProtocolVersion"].includes(key))
    ) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    // The request is still authenticated by BOTH original route handlers.
    const headers = new Headers({ "Content-Type": "application/json" });
    const cookie = request.headers.get("cookie");
    if (cookie) headers.set("Cookie", cookie);

    const startRequest = new Request(request.url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        missionId: body.missionId,
        sessionId: body.sessionId ?? null,
        timezone: body.timezone ?? null,
        contentProtocolVersion: 2,
      }),
    });

    const startBeganAt = performance.now();
    const started = await startMissionRun(startRequest);
    const startMs = performance.now() - startBeganAt;
    if (!started.ok) {
      // Keep the 401/409/500 and stale-content protocol from the original route.
      started.headers.set("Cache-Control", "no-store");
      return started;
    }
    const run: unknown = await started.json();
    if (!run || typeof run !== "object" ||
      typeof (run as { missionRunId?: unknown }).missionRunId !== "string") {
      return NextResponse.json({ error: "Invalid mission run" }, { status: 502, headers: { "Cache-Control": "no-store" } });
    }
    const missionRunId = (run as { missionRunId: string }).missionRunId;

    const questionsRequest = new Request(request.url, {
      method: "POST",
      headers,
      body: JSON.stringify({ missionRunId }),
    });

    const questionsBeganAt = performance.now();
    const questionsResponse = await loadMissionQuestions(questionsRequest);
    const questionsMs = performance.now() - questionsBeganAt;
    if (!questionsResponse.ok) {
      // Nothing is fabricated: retry uses the same canonical run as the
      // existing two-POST pipeline, with the original fail-closed policies.
      questionsResponse.headers.set("Cache-Control", "no-store");
      return questionsResponse;
    }

    const presentation: unknown = await questionsResponse.json();
    if (!presentation || typeof presentation !== "object" ||
      (presentation as { versioned?: unknown }).versioned !== true ||
      !Array.isArray((presentation as { questions?: unknown }).questions)) {
      return NextResponse.json({ error: "Incomplete question presentation" },
        { status: 503, headers: { "Cache-Control": "no-store" } });
    }

    return NextResponse.json({ run, presentation }, {
      headers: {
        "Cache-Control": "no-store",
        "Server-Timing": [
          `start;dur=${startMs.toFixed(1)}`,
          `questions;dur=${questionsMs.toFixed(1)}`,
          `combined;dur=${(performance.now() - totalStartedAt).toFixed(1)}`,
        ].join(", "),
      },
    });
  } catch (error) {
    // No request content, user, IDs or sensitive answer data in logs.
    console.error("Combined mission launch failed", error instanceof Error ? error.name : "Unknown");
    return NextResponse.json({ error: "Unable to prepare mission" },
      { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
