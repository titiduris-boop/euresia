import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";

type Admin = ReturnType<typeof createAdminClient>;

// Only the public, immutable 300-node taxonomy is cached. User identity,
// mastery, ratings and access rights are NEVER stored in this module.
type Entry = { promise: Promise<unknown[]>; expiresAt: number };
const publicCatalogs = new Map<string, Entry>();
const MAX_AGE_MS = 5 * 60 * 1000;
const MAX_RELEASES = 2;

export function getSharedTrainableCatalogV3(admin: Admin, releaseId: string): Promise<unknown[]> {
  if (!releaseId.startsWith("culture-g-v3-")) {
    return Promise.reject(new Error("Unrecognized trainable catalogue release"));
  }
  const now = Date.now();
  const cached = publicCatalogs.get(releaseId);
  if (cached && cached.expiresAt > now) return cached.promise;
  if (cached) publicCatalogs.delete(releaseId);

  const entry: Entry = { promise: Promise.resolve([]), expiresAt: now + MAX_AGE_MS };
  entry.promise = Promise.resolve(admin.rpc("selection_trainable_catalog_v3")).then(({ data, error }) => {
    if (error || !Array.isArray(data) || data.length !== 300) {
      throw new Error("Knowledge catalogue unavailable");
    }
    return data as unknown[];
  }).catch(error => {
    // Never cache an RPC failure or a partial catalogue.
    if (publicCatalogs.get(releaseId) === entry) publicCatalogs.delete(releaseId);
    throw error;
  });
  publicCatalogs.set(releaseId, entry);
  while (publicCatalogs.size > MAX_RELEASES) {
    const oldest = publicCatalogs.keys().next().value;
    if (oldest === undefined) break;
    publicCatalogs.delete(oldest);
  }
  return entry.promise;
}
