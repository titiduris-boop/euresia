import type { PlayerKnowledgeNodeV1 } from "./player-knowledge-model-v1";

export const KNOWLEDGE_FILTERS = [
  { value: "review", label: "Révision à faire" }, { value: "fragile", label: "À consolider" },
  { value: "learning", label: "En apprentissage" }, { value: "mastered", label: "Maîtrisé" },
  { value: "all", label: "Tous" },
] as const;
export type KnowledgeFilter = typeof KNOWLEDGE_FILTERS[number]["value"];
export function parseKnowledgeFilter(value: unknown): KnowledgeFilter {
  return KNOWLEDGE_FILTERS.find((f) => f.value === value)?.value ?? "all";
}
export function parseKnowledgeDomain(value: unknown, allowed: readonly string[]): string {
  return typeof value === "string" && allowed.includes(value) ? value : "all";
}
export function knowledgeFilterHref(filter: KnowledgeFilter, domain: string): string {
  const query = new URLSearchParams({filter});
  if(domain!=="all")query.set("domain",domain);
  return `/jeu/savoirs?${query.toString()}`;
}
export function filterKnowledge(nodes: readonly PlayerKnowledgeNodeV1[], filter: KnowledgeFilter, domain="all") {
  return nodes.filter(n =>
    (domain==="all" || n.domain.slug===domain) &&
    (filter==="all" || (filter==="review" ? n.reviewDue : n.currentState===filter)));
}
export function knowledgeTrainingPath(node: PlayerKnowledgeNodeV1) {
  return `/jeu/savoirs/entrainement/${[node.domain.slug, node.theme.slug, node.chapter.slug, node.slug].map(encodeURIComponent).join("/")}`;
}
