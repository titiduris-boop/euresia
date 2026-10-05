import "server-only";
import { createHash } from "node:crypto";

/** Stable opaque UUID: the existing primary key arbitrates concurrent retries.
 * Include the authenticated owner and mutation scope; no process-local lock.
 */
export function mutationIdV1(scope: string, ...keys: string[]): string {
  const hash = createHash("sha256").update(JSON.stringify(["euresia-mutation-v1", scope, ...keys])).digest("hex");
  const uuid = hash.slice(0, 12) + "8" + hash.slice(13, 16) + ((parseInt(hash[16], 16) & 3) | 8).toString(16) + hash.slice(17, 32);
  return `${uuid.slice(0, 8)}-${uuid.slice(8, 12)}-${uuid.slice(12, 16)}-${uuid.slice(16, 20)}-${uuid.slice(20)}`;
}
