export const RESERVED_USERNAMES_V1 = ["admin", "administrator", "moderator", "mod", "support", "system", "culturepointg", "culture_point_g", "openai"] as const;
export function normalizeUsername(value: string) { return value.replace(/^[ \t\n\r\f\v]+|[ \t\n\r\f\v]+$/g, ""); }
export function validateUsername(value: string): "invalid" | "reserved" | null {
  const username = normalizeUsername(value);
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return "invalid";
  return RESERVED_USERNAMES_V1.some(name => name === username.toLowerCase()) ? "reserved" : null;
}
export function validatePassword(password: string, confirmation: string) {
  if (password.length < 8) return "Le mot de passe doit contenir au moins 8 caractères.";
  if (password !== confirmation) return "Les mots de passe ne correspondent pas.";
  return null;
}
export function authErrorMessage(error: { code?: string } | null | undefined) {
  switch (error?.code) {
    case "invalid_credentials": return "Email ou mot de passe incorrect.";
    case "email_not_confirmed": return "Confirme ton email avant de te connecter.";
    case "weak_password": return "Ce mot de passe ne respecte pas les règles de sécurité du service.";
    case "over_request_rate_limit": case "over_email_send_rate_limit": return "Trop de tentatives. Réessaie dans quelques instants.";
    case "user_already_exists": return "Impossible de créer ce compte. Essaie de te connecter ou de réinitialiser ton mot de passe.";
    default: return "Impossible de terminer cette action. Réessaie dans quelques instants.";
  }
}
export const USERNAME_MESSAGES = {
  invalid: "Utilise 3 à 20 caractères : lettres, chiffres et _.",
  reserved: "Ce pseudo est réservé. Choisis-en un autre.",
  taken: "Ce pseudo est déjà pris. Choisis-en un autre.",
  profile_missing: "Ton profil est indisponible. Réessaie plus tard.",
  already_complete: "Ton pseudo a déjà été choisi.",
};
