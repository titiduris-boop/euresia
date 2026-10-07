import { NextResponse } from "next/server";
import { ensureReviewSessionV1 } from "@/lib/learning/session-service-v1";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json(await ensureReviewSessionV1({ userId: user.id }));
  } catch (error) {
    console.error("Unable to ensure Review session", error);
    return NextResponse.json({ error: "Unable to prepare review" }, { status: 500 });
  }
}
