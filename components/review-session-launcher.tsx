"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ReviewSessionLauncher({ eligibleCount, resume = false }: { eligibleCount: number; resume?: boolean }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function start() {
    setLoading(true); setError(null);
    try {
      const response = await fetch("/api/sessions/review-v1", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const session = await response.json();
      if (!response.ok) throw new Error();
      if (!session.sessionId) throw new Error();
      window.location.assign(`/review/continue?sessionId=${encodeURIComponent(session.sessionId)}`);
    } catch { setError("Impossible de préparer ta révision. Réessaie."); setLoading(false); }
  }
  return <div className="space-y-2"><Button onClick={start} disabled={loading} className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">{loading ? "Préparation…" : resume ? "Reprendre" : "Commencer ma révision"}</Button>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}{eligibleCount > 0 && <p className="text-sm text-muted-foreground">Jusqu’à 3 notions · environ {Math.max(2, Math.ceil(Math.min(3, eligibleCount) * 2))} min</p>}</div>;
}
