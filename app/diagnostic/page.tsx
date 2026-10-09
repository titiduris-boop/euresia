import {
  Suspense,
} from "react";

import {
  redirect,
} from "next/navigation";

import {
  DiagnosticRunner,
} from "@/components/diagnostic-runner";

import {
  createClient,
} from "@/lib/supabase/server";

function DiagnosticLoading() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl items-center px-5 py-10">
      <p className="text-sm text-muted-foreground">
        Préparation de l’analyse succincte…
      </p>
    </main>
  );
}

async function DiagnosticContent() {
  const supabase =
    await createClient();

  const {
    data: { user },
  } =
    await supabase.auth.getUser();

  if (!user) {
    redirect(
      "/auth/login",
    );
  }
  const {
  data: completedDiagnostic,
  error: completedDiagnosticError,
} = await supabase
  .from(
    "diagnostic_runs",
  )
  .select(`
    id
  `)
  .eq(
    "user_id",
    user.id,
  )
  .eq(
    "status",
    "completed",
  )
  .limit(1)
  .maybeSingle();

if (
  completedDiagnosticError
) {
  throw new Error(
    "Unable to inspect Diagnostic state",
  );
}

if (
  completedDiagnostic
) {
  redirect(
    "/diagnostic/result",
  );
}

  const {
    data: domains,
    error: domainsError,
  } = await supabase
    .from("domains")
    .select(`
      id,
      name,
      sort_order
    `)
    .eq(
      "is_active",
      true,
    )
    .order(
      "sort_order",
      {
        ascending:
          true,
      },
    );

  if (
    domainsError
  ) {
    console.error(
      "Unable to load Diagnostic Domains",
      domainsError,
    );

    throw new Error(
      "Unable to load Diagnostic Domains",
    );
  }

  return (
    <DiagnosticRunner
      domains={
        (
          domains ??
          []
        ).map(
          (domain) => ({
            id:
              domain.id,

            name:
              domain.name,
          }),
        )
      }
    />
  );
}

export default function DiagnosticPage() {
  return (
    <Suspense
      fallback={
        <DiagnosticLoading />
      }
    >
      <DiagnosticContent />
    </Suspense>
  );
}
