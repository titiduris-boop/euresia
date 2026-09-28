import {
  NextResponse,
} from "next/server";

import {
  ONBOARDING_MOTIVATIONS,
} from "@/lib/onboarding/options";

import {
  createAdminClient,
} from "@/lib/supabase/admin";

import {
  createClient,
} from "@/lib/supabase/server";

export async function POST(
  request: Request,
) {
  try {
    // -----------------------------------------------------
    // Authenticate
    // -----------------------------------------------------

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

    // -----------------------------------------------------
    // Payload
    // -----------------------------------------------------

    const body =
      await request.json();

    const motivation =
      body.motivation;

    const favoriteDomainIds =
      body.favoriteDomainIds;

    if (
      typeof motivation !==
      "string"
    ) {
      return NextResponse.json(
        {
          error:
            "Invalid motivation",
        },
        {
          status: 400,
        },
      );
    }

    const allowedMotivations =
      new Set(
        ONBOARDING_MOTIVATIONS.map(
          (item) =>
            item.value,
        ),
      );

    if (
      !allowedMotivations.has(
        motivation as
          (typeof ONBOARDING_MOTIVATIONS)[number]["value"],
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Unknown motivation",
        },
        {
          status: 400,
        },
      );
    }

    if (
      !Array.isArray(
        favoriteDomainIds,
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Invalid favorite Domains",
        },
        {
          status: 400,
        },
      );
    }

    if (
      favoriteDomainIds.some(
        (domainId) =>
          typeof domainId !==
          "string",
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Invalid Domain id",
        },
        {
          status: 400,
        },
      );
    }

    // Remove duplicates.

    const uniqueDomainIds =
      [
        ...new Set(
          favoriteDomainIds as string[],
        ),
      ];

    if (
      uniqueDomainIds.length >
      3
    ) {
      return NextResponse.json(
        {
          error:
            "Maximum 3 favorite Domains",
        },
        {
          status: 400,
        },
      );
    }

    const admin =
      createAdminClient();

    // -----------------------------------------------------
    // Validate Domains
    // -----------------------------------------------------

    if (
      uniqueDomainIds.length >
      0
    ) {
      const {
        data: validDomains,
        error: domainsError,
      } = await admin
        .from("domains")
        .select("id")
        .in(
          "id",
          uniqueDomainIds,
        )
        .eq(
          "is_active",
          true,
        );

      if (
        domainsError ||
        !validDomains
      ) {
        console.error(
          "Unable to validate onboarding Domains",
          domainsError,
        );

        return NextResponse.json(
          {
            error:
              "Unable to validate Domains",
          },
          {
            status: 500,
          },
        );
      }

      if (
        validDomains.length !==
        uniqueDomainIds.length
      ) {
        return NextResponse.json(
          {
            error:
              "One or more Domains are invalid",
          },
          {
            status: 400,
          },
        );
      }
    }

    // -----------------------------------------------------
    // Save onboarding profile
    // -----------------------------------------------------

    const {
      error: profileError,
    } = await admin
      .from(
        "user_onboarding_profiles",
      )
      .upsert(
        {
          user_id:
            user.id,

          motivation,

          completed_at:
            new Date().toISOString(),
        },
        {
          onConflict:
            "user_id",
        },
      );

    if (profileError) {
      console.error(
        "Unable to save onboarding profile",
        profileError,
      );

      return NextResponse.json(
        {
          error:
            "Unable to save onboarding",
        },
        {
          status: 500,
        },
      );
    }

    // -----------------------------------------------------
    // Replace Domain preferences
    // -----------------------------------------------------

    const {
      error: deleteError,
    } = await admin
      .from(
        "user_domain_preferences",
      )
      .delete()
      .eq(
        "user_id",
        user.id,
      );

    if (deleteError) {
      console.error(
        "Unable to clear Domain preferences",
        deleteError,
      );

      return NextResponse.json(
        {
          error:
            "Unable to save Domain preferences",
        },
        {
          status: 500,
        },
      );
    }

    if (
      uniqueDomainIds.length >
      0
    ) {
      const preferenceRows =
        uniqueDomainIds.map(
          (
            domainId,
            index,
          ) => ({
            user_id:
              user.id,

            domain_id:
              domainId,

            position:
              index + 1,
          }),
        );

      const {
        error: preferencesError,
      } = await admin
        .from(
          "user_domain_preferences",
        )
        .insert(
          preferenceRows,
        );

      if (
        preferencesError
      ) {
        console.error(
          "Unable to save Domain preferences",
          preferencesError,
        );

        return NextResponse.json(
          {
            error:
              "Unable to save Domain preferences",
          },
          {
            status: 500,
          },
        );
      }
    }

    // -----------------------------------------------------
    // Response
    // -----------------------------------------------------

    return NextResponse.json({
      completed:
        true,

      motivation,

      favoriteDomainIds:
        uniqueDomainIds,
    });
  } catch (error) {
    console.error(
      "Onboarding complete API error",
      error,
    );

    return NextResponse.json(
      {
        error:
          "Internal server error",
      },
      {
        status: 500,
      },
    );
  }
}