/** Bound PostgREST .in() filters: long UUID lists can exceed gateway URL limits.
 * Every result must arrive; a failed batch never returns a partial candidate list.
 * No DB writes and no changes to persisted missions, states or history.
 */
export const SUPABASE_IN_BATCH_SIZE_V1 = 120;
const MAX_CONCURRENT_BATCHES_V1 = 4;

export async function selectInBatchesV1<T>(
  ids: readonly string[],
  request: (batch: string[]) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const uniqueIds = [...new Set(ids)];
  if (!uniqueIds.length) return [];
  const batches: string[][] = [];
  for (let start = 0; start < uniqueIds.length; start += SUPABASE_IN_BATCH_SIZE_V1) {
    batches.push(uniqueIds.slice(start, start + SUPABASE_IN_BATCH_SIZE_V1));
  }
  const all: T[] = [];
  for (let start = 0; start < batches.length; start += MAX_CONCURRENT_BATCHES_V1) {
    const results = await Promise.all(
      batches.slice(start, start + MAX_CONCURRENT_BATCHES_V1).map(batch => Promise.resolve(request(batch))),
    );
    for (const result of results) {
      if (result.error || !result.data) {
        throw result.error ?? new Error("Incomplete catalog batch");
      }
      all.push(...result.data);
    }
  }
  return all;
}
