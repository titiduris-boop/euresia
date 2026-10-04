import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/** Validated by Supabase once per React server request, never persisted across players.
 * Keep the full result so each caller retains its own error/anonymous behavior.
 * The proxy is a separate security boundary and still validates independently.
 */
export const getRequestUserV1 = cache(async () => {
  const client = await createClient();
  return client.auth.getUser();
});
