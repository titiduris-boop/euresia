import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { hasActiveExpressSessionV1 } from "@/lib/learning/express-entry-v1";
import Link from "next/link";
import {
  Suspense,
} from "react";

import {
  redirect,
} from "next/navigation";

import {
  ExpressSessionLauncher,
} from "@/components/express-session-launcher";

import {
  createClient,
} from "@/lib/supabase/server";

function ExpressLoading() {
  return (
    <div className="rounded-xl border p-6">
      <p className="text-sm text-muted-foreground">
        Chargement...
      </p>
    </div>
  );
}

async function ExpressContent() {
  await requirePlayerEntryV1();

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

  return (
    <ExpressSessionLauncher hasActiveSession={await hasActiveExpressSessionV1()} />
  );
}

export default function ExpressPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center px-5 py-10">
      <div className="w-full space-y-4">
        <Link href="/protected" className="progression-link">Retour à l’accueil</Link>
        <Suspense
          fallback={
            <ExpressLoading />
          }
        >
          <ExpressContent />
        </Suspense>
      </div>
    </main>
  );
}