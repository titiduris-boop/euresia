"use client";

import { createClient } from "@/lib/supabase/client";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useRef, useState } from "react";

export function LogoutButton({ variant = "default", menuItem = false }: Pick<ButtonProps, "variant"> & { menuItem?: boolean }) {
  const router = useRouter();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function logout() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const { error } = await createClient().auth.signOut();
      if (error) throw error;
      try { await fetch("/auth/logout", { method: "POST" }); } catch { /* Session is already closed; continue to login. */ }
      router.replace("/auth/login");
      router.refresh();
    } catch {
      setMessage("Impossible de te déconnecter. Réessaie dans un instant.");
      pending.current = false;
      setBusy(false);
    }
  }

  const label = busy ? "Déconnexion…" : "Se déconnecter";
  const feedback = message && <p role="alert" className="max-w-xs px-2 text-sm">{message}</p>;
  if (menuItem) return <><DropdownMenuItem className="min-h-11 cursor-pointer" disabled={busy} onSelect={event => { event.preventDefault(); void logout(); }}>{label}</DropdownMenuItem>{feedback}</>;
  return <><Button variant={variant} className="min-h-11" disabled={busy} aria-busy={busy} onClick={() => { void logout(); }}>{label}</Button>{feedback}</>;
}
