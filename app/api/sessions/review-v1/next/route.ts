import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const form = await request.formData();
  const sessionId = form.get("sessionId");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || typeof sessionId !== "string") return NextResponse.redirect(new URL("/protected/review", request.url));
  const admin = createAdminClient();
  const { data: session } = await admin.from("learning_sessions").select("id,status,session_type").eq("id", sessionId).eq("user_id", user.id).eq("session_type", "review").maybeSingle();
  if (!session) return NextResponse.redirect(new URL("/protected/review", request.url));
  const { data: slots } = await admin.from("session_slots").select("id,position,mission_id,status").eq("learning_session_id", session.id).order("position");
  if (!slots?.length) return NextResponse.redirect(new URL("/protected/review", request.url));
  const next = slots.find(slot => slot.status !== "completed" && slot.status !== "skipped");
  if (!next) return NextResponse.redirect(new URL(`/review/result?sessionId=${encodeURIComponent(session.id)}`, request.url));
  if (slots.some(slot => slot.position < next.position && slot.status !== "completed" && slot.status !== "skipped")) return NextResponse.redirect(new URL("/protected/review", request.url));
  return NextResponse.redirect(new URL(`/missions/${encodeURIComponent(next.mission_id)}?sessionId=${encodeURIComponent(session.id)}`, request.url));
}
