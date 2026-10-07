import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let eventId: unknown;
  try { eventId = (await request.json()).eventId; } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  if (typeof eventId !== "string" || !/^[0-9a-f-]{36}$/i.test(eventId)) return NextResponse.json({ error: "Invalid event id" }, { status: 400 });
  const { error: updateError } = await createAdminClient().from("player_reward_events_v1").update({ seen_at: new Date().toISOString() }).eq("id", eventId).eq("user_id", user.id).is("seen_at", null);
  if (updateError) { console.error("Unable to acknowledge reward", updateError); return NextResponse.json({ error: "Unable to acknowledge reward" }, { status: 500 }); }
  // A retry after a committed ack, unknown ID, or foreign ID is intentionally idempotent.
  return new NextResponse(null, { status: 204 });
}
