import type { PlayerProgressionV1 } from "./player-progression-model-v1";
import type { PlayerKnowledgeV1 } from "./player-knowledge-model-v1";
import { summarizeKnowledge } from "./player-knowledge-model-v1";
import { getHomeDomainAppearance, presentHomeRating } from "./home-presentation-v1";

/** VISUAL PLACEHOLDER UNTIL FIGMA BRAIN ASSET.
 * Presentation contract for cards today, seven Figma zones later. No geometry or IDs.
 */
export function presentBrainDomains(progression: PlayerProgressionV1, knowledge: PlayerKnowledgeV1) {
  return progression.domains.map((domain) => {
    const counts = summarizeKnowledge(knowledge.nodes.filter((node) => node.domain.slug === domain.slug));
    const appearance = getHomeDomainAppearance({...domain, knowledge: counts});
    return {
      slug: domain.slug, name: domain.name,
      href: `/protected/brain/${encodeURIComponent(domain.slug)}`,
      rating: presentHomeRating(domain), ratingValue: domain.rating, knowledge: counts,
      colorToken: appearance.token, intensity: appearance.strength,
      intensityLabel: appearance.strength === "unseen" ? "Aucune connaissance vue"
        : appearance.strength === "consolidated" ? "Connaissances consolidées" : "En progression",
    };
  });
}
export type BrainDomainPresentationV1 = ReturnType<typeof presentBrainDomains>[number];

export function presentBrainThemes(knowledge: PlayerKnowledgeV1, domainSlug: string) {
  const nodes = knowledge.nodes.filter((node) => node.domain.slug === domainSlug && node.domain.isActive);
  const themes = new Map<string, { slug: string; name: string; sortOrder: number }>();
  for (const node of nodes) themes.set(node.theme.slug, node.theme);
  return [...themes.values()].sort((a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug))
    .map((theme) => ({slug: theme.slug, name: theme.name,
      knowledge: summarizeKnowledge(nodes.filter((node) => node.theme.slug === theme.slug))}));
}
