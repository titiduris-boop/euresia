import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeUsername, validateUsername, USERNAME_MESSAGES } from "./identity-rules-v1.ts";
type Auth = SupabaseClient["auth"];
const unavailable = "Connexion au service impossible. Réessaie dans un instant.";
export async function beginAnonymousV1(auth: Auth, username: string, enabled: boolean, captchaToken?: string) {
  const invalid = validateUsername(username);
  if (invalid) return { error: USERNAME_MESSAGES[invalid] };
  try {
    const current = await auth.getUser();
    if (current.data.user) return { userId: current.data.user.id, isAnonymous: Boolean(current.data.user.is_anonymous), username: normalizeUsername(username), reused: true };
    if (current.error && current.error.name !== "AuthSessionMissingError") return { error: unavailable };
    if (!enabled) return { error: "Le démarrage avec un pseudo est temporairement indisponible. Tu peux te connecter à ton compte." };
    const result = await auth.signInAnonymously(captchaToken ? { options: { captchaToken } } : undefined);
    if (result.error || !result.data.user || !result.data.session) return { error: "Ton profil n’a pas pu être ouvert. Vérifie ta connexion et réessaie." };
    return { userId: result.data.user.id, username: normalizeUsername(username), reused: false };
  } catch { return { error: unavailable }; }
}
export async function anonymousSwitchV1(auth: Auth, confirmedUserId?: string) {
  const { data: { user }, error } = await auth.getUser();
  if (error && error.name !== "AuthSessionMissingError") throw new Error(unavailable);
  return user?.is_anonymous && user.id !== confirmedUserId ? user.id : null;
}
export async function attachAnonymousEmailV1(auth: Auth, email: string) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return { error: "Saisis une adresse e-mail valide." };
  try {
    const { data: { user }, error } = await auth.getUser();
    if (error || !user) return { error: "Ta session est indisponible. Reviens sur le navigateur où tu as commencé à jouer." };
    if (!user.is_anonymous) return { error: "Ton profil est déjà associé à un compte. Aucune nouvelle association n’a été effectuée." };
    const result = await auth.updateUser({ email: email.trim() });
    if (result.error) return { error: ["email_exists", "user_already_exists", "email_address_already_exists"].includes(result.error.code ?? "")
      ? "Cette adresse est déjà liée à un compte Eurésia. Tu peux te connecter à ce compte ; les progressions ne seront pas fusionnées."
      : "L’e-mail de vérification n’a pas pu être envoyé. Réessaie dans un instant.", emailConflict: ["email_exists", "user_already_exists", "email_address_already_exists"].includes(result.error.code ?? "") };
    if (result.data.user?.id !== user.id) return { error: "La session a changé. L’association n’a pas pu être confirmée." };
    return { pending: true, userId: user.id, email: email.trim() };
  } catch { return { error: unavailable }; }
}
export async function verifyAnonymousEmailV1(auth: Auth, email: string, token: string, expectedUserId: string, verifier: Auth) {
  if (!/^\d{6,8}$/.test(token)) return { error: "Saisis les 6 à 8 chiffres du code reçu par e-mail." };
  try {
    const before = await auth.getUser();
    if (before.error || before.data.user?.id !== expectedUserId) return { error: "Ta session a changé. Retourne sur le navigateur de ton profil avant de vérifier cet e-mail." };
    if (before.data.user.new_email?.toLowerCase() !== email.toLowerCase()) return { error: "Cette adresse n’est pas en attente de vérification pour ton profil. Demande un nouveau code." };
    const result = await verifier.verifyOtp({ email, token, type: "email_change" });
    if (result.error) return { error: "Ce code est incorrect ou expiré. Vérifie-le ou demande un nouvel e-mail." };
    const verifiedUser = result.data.user;
    if (!result.data.session || verifiedUser?.id !== expectedUserId || verifiedUser.is_anonymous || !verifiedUser.email_confirmed_at || verifiedUser.email?.toLowerCase() !== email.toLowerCase())
      return { error: "La vérification ne correspond pas à ton profil. Ta session actuelle a été conservée." };
    const installed = await auth.setSession({ access_token: result.data.session.access_token, refresh_token: result.data.session.refresh_token });
    if (installed.error) return { error: "Ton e-mail est vérifié, mais la session n’a pas pu être actualisée. Réessaie sur ce navigateur." };
    const { data: { user }, error } = await auth.getUser();
    if (error || user?.id !== expectedUserId || user.is_anonymous || !user.email_confirmed_at || user.email?.toLowerCase() !== email.toLowerCase())
      return { error: "La vérification n’a pas pu être confirmée pour ton profil. Ne ferme pas ce navigateur et réessaie." };
    return { verified: true, userId: user.id };
  } catch { return { error: unavailable }; }
}
