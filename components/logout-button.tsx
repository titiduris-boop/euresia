"use client";

import { createClient } from "@/lib/supabase/client";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

export function LogoutButton({ variant = "default", menuItem = false }: Pick<ButtonProps, "variant"> & { menuItem?: boolean }) {
  const router = useRouter();

  const logout = async () => {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) return;
    try { await fetch("/auth/logout", { method: "POST" }); } catch { /* Session is already closed; continue to login. */ }
    router.replace("/auth/login");
    router.refresh();
  };

  if (menuItem) return <DropdownMenuItem className="min-h-11 cursor-pointer" onSelect={logout}>Se déconnecter</DropdownMenuItem>;
  return <Button variant={variant} className="min-h-11" onClick={logout}>Se déconnecter</Button>;
}
