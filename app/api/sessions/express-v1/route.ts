import {
  NextResponse,
} from "next/server";

import {
  ensureExpressSessionV1,
} from "@/lib/learning/session-service-v1";

import {
  createClient,
} from "@/lib/supabase/server";

export async function POST() {
  const startedAt = performance.now();
  try {
    const supabase =
      await createClient();

    const {
      data: {
        user,
      },
      error:
        userError,
    } =
      await supabase
        .auth
        .getUser();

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

    const phases: string[] = [];
    const session = await ensureExpressSessionV1({
      userId: user.id,
      onTiming: (phase, elapsedMs) => phases.push(`${phase};dur=${elapsedMs.toFixed(1)}`),
    });
    // Timings contain no player identifiers, responses, or question content.
    const timing = [
      `express;dur=${(performance.now() - startedAt).toFixed(1)}`,
      ...phases,
    ].join(", ");
    if (process.env.EURESIA_PERF_DIAGNOSTICS === "1") {
      console.info("[EuresiaPerf] " + timing);
    }
    return NextResponse.json(session, {
      headers: { "Server-Timing": timing, "Cache-Control": "no-store" },
    });
  } catch (
    error
  ) {
    console.error(
      "Unable to create Express V1 session",
      error,
    );

    return NextResponse.json(
      {
        error:
          "Unable to create Express session",
      },
      {
        status: 500,
      },
    );
  }
}