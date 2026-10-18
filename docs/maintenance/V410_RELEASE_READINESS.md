# Eurésia V4.10 — Readiness review (2026-10-16)

## Current decision
**BLOCKED for player activation.** This is a release-readiness scaffold, NOT an approved scoring replacement.

## Evidence (aggregated read-only query)
- 485 attempts, 23 distinct players, 117 distinct knowledge nodes.
- Only 288 of 485 attempts have a content release ID.
- 0 of 485 attempts contain a persisted presentation ID.
- 48 completed missions.
- Format mix: 367 short answers, 61 true/false, 57 multiple choice.
- Format success: 39.8%, 82.0%, 82.5%, respectively. These are not calibrated item difficulty estimates.

## Why activation is blocked
A stable experimental Elo-like calculation is not sufficient evidence that the inferred rating predicts independent future outcomes. The historical samples are small, repeated and heterogeneous. Candidate 4 and V4.9.1 use different priors from V0.1. Do not directly migrate or relabel existing player ratings.

## Contract
- Existing V0.1 remains canonical. No retroactive score replacement, no XP changes.
- New scoring must first replay authoritative, versioned future events; fail closed on missing releases/presentations.
- Snapshot evidence must be captured atomically with the authoritative answer event; do not infer a before state from earlier history.
- Review Supabase RLS grants, the mission completion retry contract, authorized access, concurrency, backfills and rollback.
- Replay scores on an isolated test DB, then use shadow mode, then small monitored cohorts before full activation.
- Rollback must restore the old read path without destroying historical V4 events.

## Gate
`lib/learning/scoring-v410-release-gate.ts` exposes a pure decision function. The observed evidence object is conservative by design; all future approvals must be supported by independent validation, not editing booleans just to open a gate.

## Database lab
`sql/v496_isolated_lab.sql` now creates the snapshots table before enabling RLS. This fixes a prototype setup bug, not the deeper requirement of real transactional integration. No SQL was executed in the live Supabase project.

## Test
`node scripts/test-scoring-v410-release-gate.mts`
