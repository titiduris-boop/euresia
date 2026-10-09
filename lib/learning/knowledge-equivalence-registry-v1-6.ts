/** Reviewed exclusion groups, NOT merges or inference from similar words. */
export const KNOWLEDGE_EQUIVALENCE_VERSION = "knowledge-equivalence-v1.6.1";
export type EquivalenceGroup = {
  key: string;
  justification: string;
  members: readonly { slug: string; knownNodeIds: readonly string[] }[];
};
export const KNOWLEDGE_EQUIVALENCE_GROUPS: readonly EquivalenceGroup[] = [
  {
    key: "mercure-orbite-plus-proche-soleil",
    justification: "Même idée centrale : Mercure possède l'orbite planétaire la plus proche du Soleil. La durée orbitale du SHORT_ANSWER est une autre interaction de cette même connaissance, pas une nouvelle connaissance à réévaluer.",
    members: [
      { slug: "mercure-planete-proche-soleil", knownNodeIds: ["b1000000-0000-4000-8000-000000000006"] },
      { slug: "mercure-planete-plus-proche-soleil", knownNodeIds: ["b4e8dfee-616f-4212-adf1-7b188ef55c1e"] },
    ],
  },
  {
    key: "cout-opportunite-meilleure-alternative",
    justification: "Même définition : valeur de la meilleure alternative abandonnée lorsqu'un choix est fait. Reformulation du même concept, pas l'avantage comparatif qui s'appuie sur celui-ci.",
    members: [
      { slug: "cout-opportunite", knownNodeIds: ["b1000000-0000-4000-8000-000000000014"] },
      { slug: "cout-opportunite-meilleure-alternative", knownNodeIds: ["8e0c44be-8964-4525-977e-cbdde704dc21"] },
    ],
  },
  {
    key: "assemblee-nationale-motion-censure",
    justification: "Même mécanisme de l'article 49 : l'Assemblée nationale met en cause la responsabilité du Gouvernement par motion de censure. Le délai de vote est une interaction du même nœud ; l'article 49 alinéa 3 reste une connaissance distincte.",
    members: [
      { slug: "assemblee-nationale-motion-censure", knownNodeIds: ["b1000000-0000-4000-8000-000000000016"] },
      { slug: "motion-censure-assemblee-nationale", knownNodeIds: ["7267bb74-8f8f-4604-b424-b877931436be"] },
    ],
  },
];

export function createKnowledgeEquivalenceIndex(groups: readonly EquivalenceGroup[] = KNOWLEDGE_EQUIVALENCE_GROUPS) {
  const ids = new Map<string, string>(), slugs = new Map<string, string>(), keys = new Set<string>();
  for (const group of groups) {
    if (!group.key || keys.has(group.key) || !group.justification.trim() || group.members.length < 2) {
      throw new Error("Invalid knowledge equivalence group");
    }
    keys.add(group.key);
    for (const member of group.members) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(member.slug) || slugs.has(member.slug) || !member.knownNodeIds.length) {
        throw new Error("Invalid or overlapping knowledge equivalence member");
      }
      slugs.set(member.slug, group.key);
      for (const id of member.knownNodeIds) {
        if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) || ids.has(id)) {
          throw new Error("Invalid or overlapping knowledge equivalence UUID");
        }
        ids.set(id, group.key);
      }
    }
  }
  return (node: { knowledgeNodeId: string; knowledgeNodeSlug?: string | null }): string => {
    if (!node.knowledgeNodeId) throw new Error("Missing knowledge identity");
    const byId = ids.get(node.knowledgeNodeId), bySlug = node.knowledgeNodeSlug ? slugs.get(node.knowledgeNodeSlug) : undefined;
    if (byId && bySlug && byId !== bySlug) throw new Error("Conflicting knowledge equivalence identity");
    return byId || bySlug ? `group:${byId ?? bySlug}` : `node:${node.knowledgeNodeId}`;
  };
}
export const knowledgeEquivalenceKeyV1_6 = createKnowledgeEquivalenceIndex();
