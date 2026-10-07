import Link from "next/link";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { ReviewSessionLauncher } from "@/components/review-session-launcher";
import { createAdminClient } from "@/lib/supabase/admin";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";
import { loadEditorialMissionCandidates } from "@/lib/learning/session-candidates-v1";
import { planReviewSessionV1 } from "@/lib/learning/review-session-planner-v1";
import { Suspense } from "react";

async function ReviewContent() {
  await requirePlayerEntryV1("/protected/review");
  const { data: { user } } = await getRequestUserV1();
  if (!user) return null;
  const admin = createAdminClient();
  const { data: active } = await admin.from("learning_sessions").select("id").eq("user_id", user.id).eq("session_type", "review").in("status", ["planned", "in_progress"]).maybeSingle();
  const { count: remainingSlots } = active ? await admin.from("session_slots").select("id", { count: "exact", head: true }).eq("learning_session_id", active.id).in("status", ["pending", "in_progress"]) : { count: 0 };
  const candidates = await loadEditorialMissionCandidates({ admin: createAdminClient(), userId: user.id, now: new Date() });
  const eligibleCount = planReviewSessionV1({ candidates, now: new Date().toISOString(), globalRating: 300 }).eligibleCount;
  return <main className="mx-auto w-full max-w-2xl space-y-5 px-4 py-8 sm:px-6"><p className="euresia-eyebrow">RÉVISION CIBLÉE</p><h1 className="foundation-h1">{active ? "Révision en cours" : eligibleCount ? "Révision ciblée" : "Tu es à jour"}</h1>
    {active ? <><p className="text-muted-foreground">Reprends ta session là où tu t’es arrêté.</p><p className="font-medium">{remainingSlots ?? 0} notions à terminer</p><ReviewSessionLauncher eligibleCount={remainingSlots ?? 0} resume /></> : eligibleCount ? <><p className="text-muted-foreground">On va renforcer en priorité les notions qui en ont le plus besoin.</p><p className="font-medium">{eligibleCount} notions prioritaires</p><ReviewSessionLauncher eligibleCount={eligibleCount} /></> : <><p className="text-muted-foreground">Tu n’as aucune notion prioritaire à réviser pour le moment.</p><Link className="progression-link" href="/protected">Retour à l’accueil</Link><span> · </span><Link className="progression-link" href="/protected/knowledge">Voir mes connaissances</Link></>}
  </main>;
}

export default function ReviewPage() {
  return <Suspense fallback={<main className="mx-auto max-w-2xl px-4 py-8" role="status">Préparation de ta révision…</main>}><ReviewContent /></Suspense>;
}
