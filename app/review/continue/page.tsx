import { redirect } from "next/navigation";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";
import { createAdminClient } from "@/lib/supabase/admin";
import { Suspense } from "react";
async function ReviewContinueContent({ searchParams }: { searchParams: Promise<{ sessionId?: string }> }): Promise<import("react").ReactNode> {
  await requirePlayerEntryV1();
  const { sessionId } = await searchParams;
  if (!sessionId) redirect("/protected/review");
  const { data: { user } } = await getRequestUserV1();
  if (!user) redirect("/auth/login");
  const admin = createAdminClient();
  const { data: session } = await admin.from("learning_sessions").select("id,status").eq("id", sessionId).eq("user_id", user.id).eq("session_type", "review").maybeSingle();
  if (!session || session.status === "abandoned") redirect("/protected/review");
  const { data: slots } = await admin.from("session_slots").select("position,mission_id,status").eq("learning_session_id", session.id).order("position");
  if (!slots?.length) redirect("/protected/review");
  const next = slots.find(slot => slot.status !== "completed" && slot.status !== "skipped");
  if (!next) redirect(`/review/result?sessionId=${encodeURIComponent(session.id)}`);
  if (slots.some(slot => slot.position < next.position && slot.status !== "completed" && slot.status !== "skipped")) redirect("/protected/review");
  redirect(`/missions/${encodeURIComponent(next.mission_id)}?sessionId=${encodeURIComponent(session.id)}`);
}
export default function ReviewContinuePage(props: { searchParams: Promise<{ sessionId?: string }> }) {
  return <Suspense fallback={<main className="mx-auto max-w-xl px-4 py-10 text-center" role="status">Préparation de ta révision…</main>}><ReviewContinueContent {...props} /></Suspense>;
}
