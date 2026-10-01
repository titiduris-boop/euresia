"use server";
import { redirect } from "next/navigation";
import { claimCurrentUsernameV1 } from "@/lib/auth/public-identity-v1";
import { USERNAME_MESSAGES } from "@/lib/auth/identity-rules-v1";
export async function claimUsernameAction(_previous: { error: string }, form: FormData) {
  const value = form.get("username");
  if (typeof value !== "string") return { error: USERNAME_MESSAGES.invalid };
  let result: string;
  try { result = await claimCurrentUsernameV1(value); }
  catch { return { error: "Connexion au service impossible. Réessaie." }; }
  if (result === "unauthenticated") redirect("/auth/login");
  if (result === "claimed" || result === "already_complete") redirect("/auth/continue");
  return { error: USERNAME_MESSAGES[result as keyof typeof USERNAME_MESSAGES] ?? "Connexion au service impossible. Réessaie." };
}
