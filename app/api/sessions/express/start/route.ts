import { NextResponse } from "next/server";

import {
  startExpressSessionV0,
} from "@/lib/learning/session-engine-v0";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  try {
    // ------------------------------------------------------
    // Authenticate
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

    // ------------------------------------------------------
    // Session Engine
    // ------------------------------------------------------

    const admin =
      createAdminClient();

    const plan =
      await startExpressSessionV0({
        admin,
        userId:
          user.id,
      });

    return NextResponse.json(
      plan,
    );
  } catch (error) {
    console.error(
      "Express Session start error",
      error,
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to start Express Session",
      },
      {
        status: 500,
      },
    );
  }
}