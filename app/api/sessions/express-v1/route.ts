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

    const session =
      await ensureExpressSessionV1({
        userId:
          user.id,
      });

    // Browser DevTools exposes server duration without any player data.
    return NextResponse.json(session, {
      headers: {
        "Server-Timing": `express;dur=${(performance.now() - startedAt).toFixed(1)}`,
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