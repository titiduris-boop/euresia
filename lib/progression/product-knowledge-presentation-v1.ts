import type { PlayerProgressionV1 } from "./player-progression-model-v1";
import type { PlayerKnowledgeV1 } from "./player-knowledge-model-v1";
import { summarizeKnowledge } from "./player-knowledge-model-v1";

/** Step 21 presentation only. 21A facts, KR and stored learning states stay intact. */
export function presentProductKnowledgeCounts(progression: PlayerProgressionV1, knowledge: PlayerKnowledgeV1): PlayerProgressionV1 {
  return {
    ...progression,
    knowledge: {...knowledge.summary, totalKnown: knowledge.summary.totalSeen, unseenCount: null},
    domains: progression.domains.map((domain) => ({...domain,
      knowledge: summarizeKnowledge(knowledge.nodes.filter((node) => node.domain.slug === domain.slug)),
    })),
  };
}
