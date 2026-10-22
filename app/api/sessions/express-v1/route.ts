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
  const phases: string[] = [];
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

    const authenticatedAt = performance.now();
    const session =
      await ensureExpressSessionV1({
        userId: user.id,
        onTiming: (phase, ms) => phases.push(`${phase};dur=${ms.toFixed(1)}`),
      });

    // Browser DevTools exposes server duration without any player data.
    return NextResponse.json(session, {
      headers: {
        "Server-Timing": [`auth;dur=${(authenticatedAt - startedAt).toFixed(1)}`, ...phases, `express;dur=${(performance.now() - startedAt).toFixed(1)}`].join(", "),
        "Cache-Control": "no-store",
      },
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