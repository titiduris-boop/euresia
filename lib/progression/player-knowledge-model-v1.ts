import "server-only";
import { KNOWLEDGE_STATE_LABELS } from "./player-progression-model-v1";

type TaxonomyFact = { slug: string; name: string; sort_order: number };
export type PlayerKnowledgeFactsV1 = {
  user_id: string;
  as_of: string;
  nodes: {
    knowledge_node_id: string; slug: string; title: string;
    domain: TaxonomyFact & { is_active: boolean };
    theme: TaxonomyFact; chapter: TaxonomyFact;
    current_state: "learning" | "fragile" | "mastered";
    next_review_at: string | null; last_seen_at: string | null;
    canonical_approved: boolean; available: boolean; mission_id: string | null; active_session_id: string | null;
  }[];
};

export function buildPlayerKnowledgeV1(userId: string, facts: PlayerKnowledgeFactsV1) {
  if (facts.user_id !== userId) throw new Error("Knowledge ownership mismatch");
  // Defense against inconsistent transport facts; historical states are never merged.
  const nodes = facts.nodes.filter((n) => n.canonical_approved && n.available && n.domain.is_active && n.mission_id).map((n) => ({
    knowledgeNodeId: n.knowledge_node_id, slug: n.slug, title: n.title,
    domain: { slug: n.domain.slug, name: n.domain.name, sortOrder: n.domain.sort_order, isActive: n.domain.is_active },
    theme: { slug: n.theme.slug, name: n.theme.name, sortOrder: n.theme.sort_order },
    chapter: { slug: n.chapter.slug, name: n.chapter.name, sortOrder: n.chapter.sort_order },
    currentState: n.current_state, stateLabel: KNOWLEDGE_STATE_LABELS[n.current_state],
    reviewDue: n.next_review_at !== null && Date.parse(n.next_review_at) <= Date.parse(facts.as_of),
    nextReviewAt: n.next_review_at, lastSeenAt: n.last_seen_at,
    available: n.available,
    missionId: n.available ? n.mission_id : null,
    activeSessionId: n.available ? n.active_session_id : null,
  }));
  const rank = (n: typeof nodes[number]) => n.reviewDue ? 0 : n.currentState === "fragile" ? 1 : n.currentState === "learning" ? 2 : 3;
  nodes.sort((a, b) => rank(a) - rank(b)
    || a.domain.sortOrder - b.domain.sortOrder || a.domain.slug.localeCompare(b.domain.slug)
    || a.theme.sortOrder - b.theme.sortOrder || a.theme.slug.localeCompare(b.theme.slug)
    || a.chapter.sortOrder - b.chapter.sortOrder || a.chapter.slug.localeCompare(b.chapter.slug)
    || a.slug.localeCompare(b.slug) || a.knowledgeNodeId.localeCompare(b.knowledgeNodeId));
  return { asOf: facts.as_of, nodes, summary: summarizeKnowledge(nodes) };
}

export function summarizeKnowledge(nodes: readonly { currentState: string; reviewDue: boolean }[]) {
  return {
    totalSeen: nodes.length,
    masteredCount: nodes.filter((n) => n.currentState === "mastered").length,
    fragileCount: nodes.filter((n) => n.currentState === "fragile").length,
    learningCount: nodes.filter((n) => n.currentState === "learning").length,
    reviewDueCount: nodes.filter((n) => n.reviewDue).length,
  };
}
export type PlayerKnowledgeV1 = ReturnType<typeof buildPlayerKnowledgeV1>;
export type PlayerKnowledgeNodeV1 = PlayerKnowledgeV1["nodes"][number];
