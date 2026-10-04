import "server-only";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";
import { createClient } from "@/lib/supabase/server";

/** Read only. POST remains authoritative if another tab changes the session. */
export async function hasActiveExpressSessionV1(): Promise<boolean> {
  const client = await createClient();
  const { data: { user } } = await getRequestUserV1();
  if (!user) return false;
  const { data, error } = await client.from("learning_sessions").select("id")
    .eq("user_id", user.id).eq("session_type", "express").eq("engine_version", "v1")
    .in("status", ["planned", "in_progress"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) { console.error("Unable to read active Express session", error); return false; }
  return Boolean(data);
}
