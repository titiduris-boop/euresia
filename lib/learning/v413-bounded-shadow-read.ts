/**
 * V4.13 - bounded, complete evidence retrieval for the experimental scoring lab.
 * NEVER silently truncate an immutable attempt history. Read-only helpers.
 */
export const V413_MAX_SHADOW_EVENTS = 600;
export const V413_MAX_CANONICAL_ANSWERS = 900;
export const V413_BATCH_SIZE = 40;
// Bounded read-only concurrency. Never launch unbounded PostgREST requests.
export const V413_MAX_PARALLEL_READS = 3;

type BatchResult<T> = Readonly<{ data: T[] | null; error: unknown }>;

export function chunksV413(keys: readonly string[], size = V413_BATCH_SIZE): string[][] {
  if(!Number.isInteger(size) || size<1 || size>V413_BATCH_SIZE)
    throw new Error("V4.13 invalid evidence batch size");
  if(keys.length>V413_MAX_CANONICAL_ANSWERS ||
     keys.some(key=>typeof key!=="string"||!key.trim()) ||
     new Set(keys).size!==keys.length)
    throw new Error("V4.13 invalid or unbounded evidence keys");
  const result:string[][]=[];
  for(let offset=0;offset<keys.length;offset+=size)
    result.push([...keys.slice(offset,offset+size)]);
  return result;
}

export async function readExactByIdV413<T extends {id:string}>(
  keys:readonly string[],
  fetchBatch:(ids:string[])=>Promise<BatchResult<T>>,
):Promise<T[]> {
  const result:T[]=[];
  const pages=chunksV413(keys);
  // Fetch up to 3 independent pages together, but verify and append them in
  // the original order so scoring evidence remains deterministic.
  for(let offset=0;offset<pages.length;offset+=V413_MAX_PARALLEL_READS){
    const batch=pages.slice(offset,offset+V413_MAX_PARALLEL_READS);
    const responses=await Promise.all(batch.map(async ids=>({
      ids,
      response:await fetchBatch(ids),
    })));
    for(const {ids,response} of responses){
      if(response.error||!response.data)
        throw new Error("V4.13 evidence lookup unavailable");
      const expected=new Set(ids), observed=new Set<string>();
      for(const row of response.data){
        if(!expected.has(row.id)||observed.has(row.id))
          throw new Error("V4.13 foreign or duplicated evidence row");
        observed.add(row.id);
        result.push(row);
      }
      if(observed.size!==expected.size)
        throw new Error("V4.13 missing evidence rows");
    }
  }
  return result;
}

export async function readManyByKeysV413<T>(
  keys:readonly string[],
  fetchBatch:(ids:string[])=>Promise<BatchResult<T>>,
):Promise<T[]> {
  const result:T[]=[];
  const pages=chunksV413(keys);
  for(let offset=0;offset<pages.length;offset+=V413_MAX_PARALLEL_READS){
    const responses=await Promise.all(
      pages.slice(offset,offset+V413_MAX_PARALLEL_READS).map(fetchBatch),
    );
    for(const response of responses){
      if(response.error||!response.data)
        throw new Error("V4.13 incomplete provenance query");
      if(response.data.length>950)
        throw new Error("V4.13 unexpectedly unbounded provenance page");
      result.push(...response.data);
      if(result.length>V413_MAX_CANONICAL_ANSWERS)
        throw new Error("V4.13 provenance cohort exceeds audit limit");
    }
  }
  return result;
}
