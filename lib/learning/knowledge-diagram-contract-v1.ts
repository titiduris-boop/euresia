/** Optional public editorial labels. No private fields. */
export type KnowledgeDiagramV1Data = { type: "concept_map"; nodes: readonly string[] };
export function isKnowledgeDiagramV1(value: unknown): value is KnowledgeDiagramV1Data {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const diagram = value as Record<string, unknown>;
  return Object.keys(diagram).sort().join(",") === "nodes,type"
    && diagram.type === "concept_map"
    && Array.isArray(diagram.nodes) && diagram.nodes.length >= 1 && diagram.nodes.length <= 4
    && diagram.nodes.every(label => typeof label === "string" && label.trim().length > 0
      && label.length <= 40 && label.trim().split(/\s+/u).length <= 6 && !/[\r\n]/u.test(label));
}
