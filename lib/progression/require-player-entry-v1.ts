import "server-only";
import { requireEntryStageV1 } from "@/lib/auth/player-entry-v1";
/** Shared product prerequisites, including public identity. */
export async function requirePlayerEntryV1(next = "/protected") { await requireEntryStageV1("complete", next); }
