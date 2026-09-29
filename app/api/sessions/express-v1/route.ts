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

    return NextResponse.json(
      session,
    );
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