import { NextResponse } from "next/server";
import { getPendingRewardEventsV1 } from "@/lib/gamification/player-reward-sync-v1";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try { return NextResponse.json({ events: await getPendingRewardEventsV1() }); }
  catch (cause) { console.error("Unable to load pending rewards", cause); return NextResponse.json({ error: "Unable to load rewards" }, { status: 500 }); }
}
