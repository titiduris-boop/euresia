export const ONBOARDING_MOTIVATIONS = [
  {
    value: "curiosity",
    label:
      "Développer ma culture générale",
    description:
      "Découvrir, comprendre et apprendre de nouvelles choses.",
  },
  {
    value: "daily_life",
    label:
      "Être plus à l'aise au quotidien",
    description:
      "Mieux comprendre les sujets, discussions et actualités.",
  },
  {
    value: "challenge",
    label:
      "Me challenger",
    description:
      "Mesurer mon niveau et voir jusqu'où je peux progresser.",
  },
  {
    value: "study",
    label:
      "Pour mes études ou concours",
    description:
      "Renforcer mes connaissances avec une progression structurée.",
  },
] as const;

export type OnboardingMotivation =
  (typeof ONBOARDING_MOTIVATIONS)[number]["value"];