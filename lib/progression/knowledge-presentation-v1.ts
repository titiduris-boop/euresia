import type { PlayerKnowledgeNodeV1 } from "./player-knowledge-model-v1";

export const KNOWLEDGE_FILTERS = [
  { value: "review", label: "À revoir" }, { value: "fragile", label: "À consolider" },
  { value: "learning", label: "En apprentissage" }, { value: "mastered", label: "Maîtrisé" },
  { value: "all", label: "Tous" },
] as const;
export type KnowledgeFilter = typeof KNOWLEDGE_FILTERS[number]["value"];
export function parseKnowledgeFilter(value: unknown): KnowledgeFilter {
  return KNOWLEDGE_FILTERS.find((f) => f.value === value)?.value ?? "all";
}
export function filterKnowledge(nodes: readonly PlayerKnowledgeNodeV1[], filter: KnowledgeFilter) {
  return nodes.filter((n) => filter === "all" || (filter === "review" ? n.reviewDue : n.currentState === filter));
}
export function knowledgeTrainingPath(node: PlayerKnowledgeNodeV1) {
  return `/protected/knowledge/train/${[node.domain.slug, node.theme.slug, node.chapter.slug, node.slug].map(encodeURIComponent).join("/")}`;
}
