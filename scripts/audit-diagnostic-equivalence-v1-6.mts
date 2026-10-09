import { createClient } from '@supabase/supabase-js';
import { loadContentCatalog } from './content/catalog-v2.mjs';
import { KNOWLEDGE_EQUIVALENCE_GROUPS, KNOWLEDGE_EQUIVALENCE_VERSION, knowledgeEquivalenceKeyV1_6 } from '../lib/learning/knowledge-equivalence-registry-v1-6.ts';
import { planDistinctDiagnosticQuestionsV1_6, excludeDiagnosticKnowledgeV1_6, type DistinctDiagnosticCandidateV1_6 } from '../lib/learning/diagnostic-exclusions-v1-6.ts';

if (process.argv.slice(2).some(arg => arg !== '--supabase-read-only')) throw new Error('Unknown audit option');
const remote = process.argv.includes('--supabase-read-only');
type Node = { id: string; slug: string; chapter_id: string; validation_status: string };
type Interaction = { id: string; knowledge_node_id: string; interaction_type: string; base_difficulty: number; validation_status: string };
type Solution = { interaction_id: string; solution_payload: { accepted_answers?: unknown } };
const candidates: DistinctDiagnosticCandidateV1_6[] = [];
let validatedNodes = 0, invalidShortAnswers = 0;
const allNodes: { id: string; slug: string }[] = [];
if (remote) {
  // Explicit read-only flag; never load credentials for a local catalogue audit.
  process.loadEnvFile('.env.local');
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) throw new Error('Read-only audit credentials unavailable');
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  type Table = 'knowledge_nodes' | 'interactions' | 'interaction_solutions' | 'chapters' | 'themes' | 'domains';
  async function read<T>(table: Table, fields: string): Promise<T[]> {
    const rows: T[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await db.from(table).select(fields).order(table === 'interaction_solutions' ? 'interaction_id' : 'id').range(offset, offset + 999);
      if (error || !data) throw new Error(`Catalogue read failed: ${table}`);
      rows.push(...data as T[]);
      if (data.length < 1000) return rows;
    }
  }
  const nodes = await read<Node>('knowledge_nodes', 'id,slug,chapter_id,validation_status');
  const interactions = await read<Interaction>('interactions', 'id,knowledge_node_id,interaction_type,base_difficulty,validation_status');
  const solutions = await read<Solution>('interaction_solutions', 'interaction_id,solution_payload');
  const chapters = await read<{ id: string; theme_id: string }>('chapters', 'id,theme_id');
  const themes = await read<{ id: string; domain_id: string }>('themes', 'id,domain_id');
  const domains = await read<{ id: string; name: string; sort_order: number; is_active: boolean }>('domains', 'id,name,sort_order,is_active');
  const nodeMap = new Map(nodes.map(n => [n.id, n])), solutionMap = new Map(solutions.map(s => [s.interaction_id, s.solution_payload]));
  const chapterMap = new Map(chapters.map(c => [c.id, c.theme_id])), themeMap = new Map(themes.map(t => [t.id, t.domain_id]));
  const domainMap = new Map(domains.map(d => [d.id, d]));
  allNodes.push(...nodes.filter(n => n.validation_status === 'validated'));
  validatedNodes = allNodes.length;
  for (const interaction of interactions) {
    const node = nodeMap.get(interaction.knowledge_node_id);
    if (interaction.validation_status !== 'validated' || interaction.interaction_type !== 'short_answer' || node?.validation_status !== 'validated') continue;
    const answers = solutionMap.get(interaction.id)?.accepted_answers;
    const domain = domainMap.get(themeMap.get(chapterMap.get(node.chapter_id) ?? '') ?? '');
    if (!Array.isArray(answers) || !answers.length || answers.some(a => typeof a !== 'string' || !a.trim()) || !domain?.is_active || !Number.isFinite(Number(interaction.base_difficulty))) {
      invalidShortAnswers++; continue;
    }
    candidates.push({ interactionId: interaction.id, knowledgeNodeId: node.id, knowledgeNodeSlug: node.slug,
      domainId: domain.name, interactionDifficulty: Number(interaction.base_difficulty), domainSortOrder: domain.sort_order, preferencePosition: null });
  }
} else {
  const nodes = loadContentCatalog().map(entry => entry.content).filter(n => n.editorial_review?.status === 'approved');
  validatedNodes = nodes.length;
  for (const node of nodes) {
    // Local IDs are synthetic and never replace database UUIDs.
    allNodes.push({ id: `local:${node.slug}`, slug: node.slug });
    for (const interaction of node.interactions) {
      if (interaction.type !== 'SHORT_ANSWER') continue;
      const answers = interaction.solution?.accepted_answers;
      if (!Array.isArray(answers) || !answers.length || answers.some(a => typeof a !== 'string' || !a.trim())) { invalidShortAnswers++; continue; }
      candidates.push({ interactionId: interaction.slug, knowledgeNodeId: `local:${node.slug}`, knowledgeNodeSlug: node.slug,
        domainId: node.domain, interactionDifficulty: interaction.difficulty, domainSortOrder: [...new Set(nodes.map(n => n.domain))].indexOf(node.domain), preferencePosition: null });
    }
  }
}
// Detect contradictory UUID/slug mappings even on nodes without SHORT_ANSWER.
for (const node of allNodes) knowledgeEquivalenceKeyV1_6({ knowledgeNodeId: node.id, knowledgeNodeSlug: node.slug });
const initial = planDistinctDiagnosticQuestionsV1_6({ candidates, count: 10 });
const used = initial.questions.map(q => candidates.find(c => c.interactionId === q.interactionId)!);
const deep = planDistinctDiagnosticQuestionsV1_6({ candidates, used, count: 30 });
const legacyGroupReferences = KNOWLEDGE_EQUIVALENCE_GROUPS.map(group => ({ interactionId: `legacy:${group.key}`, knowledgeNodeId: group.members[0].knownNodeIds[0], knowledgeNodeSlug: group.members[0].slug }));
const byDomain = [...new Set(candidates.map(c => c.domainId))].sort().map(domain => {
  const rows = candidates.filter(c => c.domainId === domain);
  return { domain, interactions: rows.length, distinctKnowledge: new Set(rows.map(knowledgeEquivalenceKeyV1_6)).size,
    difficultyCounts: Object.fromEntries([...new Set(rows.map(c => c.interactionDifficulty))].sort((a,b) => a-b).map(level => [level, rows.filter(c => c.interactionDifficulty === level).length])) };
});
const summary = {
  source: remote ? 'supabase-read-only' : 'local-approved-catalogue', version: KNOWLEDGE_EQUIVALENCE_VERSION,
  validatedNodes, usableShortAnswers: candidates.length, invalidShortAnswers,
  groups: KNOWLEDGE_EQUIVALENCE_GROUPS.length, groupedNodes: KNOWLEDGE_EQUIVALENCE_GROUPS.reduce((n,g) => n + g.members.length, 0),
  missingGroupSlugs: KNOWLEDGE_EQUIVALENCE_GROUPS.flatMap(g => g.members).filter(m => !allNodes.some(n => n.slug === m.slug)).map(m => m.slug),
  distinctKnowledge: new Set(candidates.map(knowledgeEquivalenceKeyV1_6)).size,
  remainingAfterInitial10: excludeDiagnosticKnowledgeV1_6(candidates, used).length,
  remainingAfterThreeLegacyGroups: excludeDiagnosticKnowledgeV1_6(candidates, legacyGroupReferences).length,
  initial10: initial.status, deep30: deep.status, combinedDistinct: new Set([...used, ...deep.questions.map(q => candidates.find(c => c.interactionId === q.interactionId)!)].map(knowledgeEquivalenceKeyV1_6)).size,
  byDomain,
};
// Aggregate metadata only: no solutions, responses, player rows or identifiers.
console.log(JSON.stringify(summary, null, 2));
if (initial.status !== 'ready' || deep.status !== 'ready' || summary.combinedDistinct !== 40 || byDomain.length !== 7) process.exitCode = 1;
