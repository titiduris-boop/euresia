# V4.9.5 - Read-only inventory and acceptance gates

Inventory observed on 2026-10-16, Supabase project connected to Euresia, read-only aggregate queries:

| Signal | Observation | Consequence |
| --- | ---: | --- |
| Completed runs | 48 | Existing missions are historical baseline only |
| Runs with post V0.1 snapshots | 48 | These are not pre-mission snapshots |
| Attested before/after pairs | 0 | Historical delta remains null |
| Overlapping run-lifetime pairs | 4 | Lock across player contexts is required; timestamps alone are not proof of contamination |
| Players with overlapping lifetime pairs | 2 | User-scoped serialization needs QA |
| Mission attempts | 147 | Exact replay needs pinned context |
| Mission attempts missing content release ID | 44 | Mark candidate model unreplayable without additional verified provenance |
| Mission attempts missing presentation_id | 147 | Verify option count/format provenance separately before calibrating C4 |

## Regression matrix

| Case | Expected |
| --- | --- |
| 3 authoritative answers with pinned metadata | Candidate for later transactional verification, synthetic +22 only |
| Exact replay of same answer ID | Same result, no double credit |
| Same ID but different answer | Blocked |
| Two different canonical answers for same step | Blocked |
| Interleaved diagnostic | Blocked |
| Cross-account/cross-mission input | Blocked |
| Snapshot BEFORE captured after first answer | Blocked |
| Changed scoring config/content release | Blocked |
| Missing presentation fingerprint | Blocked |
| Changed covered domain set | Blocked for global delta |
| Missing AFTER | Incomplete, no delta |
| Untrusted payload with structurally valid shape | No historical or synthetic delta |
| Admin access | Require server-side admin check; non-admin redirect |
| No DB transport | No Supabase client/writes/XP calls in package |
| Next.js 16 build | No `dynamic=force-dynamic` with `cacheComponents` |

## Known limitations

- Node tests do not establish real SQL transaction isolation, RLS behavior or server ownership.
- Hex-looking hash strings in synthetic fixtures are markers, NOT computed integrity hashes.
- Data model currently lacks a complete per-player immutable revision ledger.
- V4 Candidate 4 and V4.9.1 confidence indicators remain uncalibrated.
- `historicalDelta` intentionally remains `null` in every test output.

Go/no-go for a production capture requires explicit authorization, a staging migration and real Postgres concurrency tests. No database migration is included in this ZIP.
