import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import {
  Suspense,
} from "react";

import {
  redirect,
} from "next/navigation";

import {
  ExpressSessionContinue,
} from "@/components/express-session-continue";

import {
  createClient,
} from "@/lib/supabase/server";

type PageProps = {
  searchParams: Promise<{
    sessionId?:
      | string
      | string[];
  }>;
};

function ContinueLoading() {
  return (
    <div className="rounded-xl border p-6">
      <p className="text-sm text-muted-foreground">
        Préparation de la suite...
      </p>
    </div>
  );
}

async function ContinueContent({
  searchParams,
}: PageProps) {
  await requirePlayerEntryV1();

  const supabase =
    await createClient();

  const {
    data: {
      user,
    },
  } =
    await supabase
      .auth
      .getUser();

  if (!user) {
    redirect(
      "/auth/login",
    );
  }

  const params =
    await searchParams;

  const rawSessionId =
    params.sessionId;

  const sessionId =
    typeof rawSessionId ===
    "string"
      ? rawSessionId
      : null;

  if (!sessionId) {
    redirect(
      "/express",
    );
  }

  return (
    <ExpressSessionContinue
      sessionId={sessionId}
    />
  );
}

export default function ExpressContinuePage(
  props: PageProps,
) {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center px-5 py-10">
      <div className="w-full">
        <Suspense
          fallback={
            <ContinueLoading />
          }
        >
          <ContinueContent
            {...props}
          />
        </Suspense>
      </div>
    </main>
  );
}