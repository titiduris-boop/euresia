"use server";
import { redirect } from "next/navigation";
import { claimCurrentUsernameV1 } from "@/lib/auth/public-identity-v1";
import { USERNAME_MESSAGES } from "@/lib/auth/identity-rules-v1";
export type UsernameClaimStateV1 = { error: string; redirectTo?: "/auth/continue" };
export async function claimUsernameAction(_previous: UsernameClaimStateV1, form: FormData): Promise<UsernameClaimStateV1> {
  const value = form.get("username");
  if (typeof value !== "string") return { error: USERNAME_MESSAGES.invalid };
  let result: string;
  try { result = await claimCurrentUsernameV1(value); }
  catch { return { error: "Connexion au service impossible. Réessaie." }; }
  if (result === "unauthenticated") redirect("/auth/login");
  // A full browser navigation preserves the session when the destination is a
  // redirecting Route Handler, rather than a React Server Component page.
  if (result === "claimed" || result === "already_complete") return { error: "", redirectTo: "/auth/continue" };
  return { error: USERNAME_MESSAGES[result as keyof typeof USERNAME_MESSAGES] ?? "Connexion au service impossible. Réessaie." };
}
