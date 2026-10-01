import { Suspense } from "react";
import { requireEntryStageV1 } from "@/lib/auth/player-entry-v1";
async function Guard({ children }: { children: React.ReactNode }) { await requireEntryStageV1("diagnostic"); return children; }
export default function Layout({ children }: { children: React.ReactNode }) { return <Suspense fallback={<p role="status">Chargement…</p>}><Guard>{children}</Guard></Suspense>; }
