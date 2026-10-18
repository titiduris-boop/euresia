# Euresia V4.9.5 - Contract for future atomic scoring snapshots (REVIEW ONLY)

Status: experimental, **no production capture**, no migration, no active feature flag.
Predecessor: local commit `7cf3f08` (V4.9.4), not necessarily available on remote GitHub.

## Problem to solve

`/api/attempts` currently inserts the canonical answer, then rebuilds `user_knowledge_states` and other caches in **separate Supabase API transactions**. `/api/mission-runs/complete` marks a mission completed, then ensures XP/streak and rebuilds V0.1 ratings in separate operations. Some retries resume after a partial failure. A new `before` query added at completion is already too late to describe the state before the mission's first answer.

`user_rating_history` currently stores V0.1 post-event records, not authenticated before/after pairs. The V4.9.4 `historicalDelta=null` guarantee MUST remain in place for pre-existing missions.

## Verified read-only DB inventory (2026-10-16)

- 48 completed runs, with 48 sets of 8 post-event historical V0.1 rows (global + 7 domains), no attested before snapshot.
- 4 pairs of potentially overlapping run lifetimes across 2 users. This measures **overlapping timestamps**, not proof of simultaneous answers or corruption.
- 147 mission attempt records, 44 without `content_release_id`; all 147 have `presentation_id` null. The absence of a presentation ID is not alone proof that a versioned question cannot be reconstructed, but is insufficient to attest the exact options shown.
- `attempts` already has a per-run-step deterministic primary key approach in the application. `mission_runs` has a unique session slot and an existing completion flow.

These statistics can change as people play. The audit itself was read-only.

## Non-negotiable boundaries

1. The new scoring is **shadow only**. Do not change the current V0.1 KR, XP, mission rewards, V4.9.3 comparison, or historical V4.9.4 display.
2. A proposed pair of JSON snapshots is not an attested pair: pure validation MUST always return `historicallyAttested=false` and `historicalDelta=null`.
3. An authoritative `before` belongs **immediately before the first persisted authoritative attempt**, never at a later read after `user_knowledge_states` changed. An authoritative `after` belongs **after the last authoritative attempt and the validated mission completion**, not to a recalculated unrelated current score.
4. Both states must use the same model/config/content contracts, a completely defined evidence set and a revision order serialized across **all** learning contexts for the same user.
5. Player ownership and source event identity must be authenticated server-side. Client-submitted snapshots, revisions, hashes and model scores are not trusted.
6. If a mission overlaps with other learning evidence or the metadata/version is incomplete, do not show an attributed delta. Allow a distinct 'unavailable' reason.
7. Changing the observed set of domains can make an observed-global mean non-comparable even if each partial score is valid. Do not display a delta across distinct domain coverage sets.

## Transactional architecture to validate on staging

**Not implemented by this pack.** Do not connect this plan directly to the live `/api/attempts` route as another independent HTTP write.

The future service must provide a single authoritative PostgreSQL transaction boundary per mutation, e.g. via a reviewed RPC/private DB service:

1. Authenticate the account and verify the run and canonical mission step/interaction ownership. Reject mismatches; the client cannot choose another `user_id`.
2. Acquire a **per-user serialization lock** (`SELECT ... FOR UPDATE` on a stable revision row, with an explicit lock order, or equivalent transaction-level advisory lock). Every mutating path must honor it: mission answers, diagnostic answers, reviews and standalone answers. A lock only on the mission row is insufficient.
3. Pin a monotonic per-user revision and the immutable attempt identity/content: run ID, step, interaction, content release, presented options/formats when applicable and model-configuration fingerprint.
4. On the first canonical mission answer, persist one **before** candidate snapshot while the user state is still guaranteed unchanged by this answer, before applying the mutation. A duplicate request must return the same existing record, not overwrite it.
5. Commit the canonical answer and the state/evidence update **atomically** or store a complete immutable event stream that deterministically permits the same exact before/after reconstruction. Current multiple `supabase-js` calls do not provide an atomic multi-call transaction.
6. On final authoritative completion, validate all expected mission steps, source/order/revision, absence of intervening foreign learning events, pinned content/config and state reconciliation. Persist an **after** candidate snapshot through the same trusted boundary; retries must be idempotent.
7. Store an immutable outcome: 'attested' only after both transaction receipts and the complete ordered evidence ledger are verified; otherwise explicit 'pending'/'unverifiable' without fabricated deltas. Never treat a developer-set boolean as a trust certificate.
8. Run V4/Candidate 4 in shadow using these pinned inputs. If the exact QCM option count or question presentation is unknown, mark that model's reconstruction unavailable; do not guess metadata.

There is an architectural choice to review before SQL implementation: moving the mastery recomputation into a DB-contained transaction vs. writing a complete immutable event ledger that can later be replayed deterministically with a sealed revision. Neither is implemented here; each must preserve current correctness/retry semantics. A before/after pair is not authoritative unless the *entire* mutation flow participates in the chosen isolation mechanism.

## Proposed DB entities (blueprint, no executable DDL)

- `learner_revision_v495`: `(user_id PK, revision BIGINT, updated_at)`, transactional serialization target; must be shared by all relevant authoritative writers.
- `learning_event_ledger_v495`: `(user_id, revision) UNIQUE`, `event_id UNIQUE`, immutable event kind, source, pinned content/presentation evidence, server timestamp, digest. No raw answer payload in client-visible snapshots.
- `mission_scoring_snapshot_v495`: `(user_id, mission_run_id, model_version, config_hash, boundary) UNIQUE`, boundary enum, revision, event anchor, content release, model values (global/domain, coverage, internal confidence), evidence hash, server-captured timestamp. Two immutable boundaries; never `UPSERT` over conflicting evidence.
- `mission_scoring_capture_audit_v495`: captures rejected/incomplete/conflicted outcomes (excluding raw private answer data), server-only operational monitoring.

On delete of account: user-related rows cascade; retention must be aligned with the privacy policy. Before choosing whether snapshots are in `public` or a private schema, review the Data API exposure settings. If exposed in `public`: enable RLS, explicitly revoke client writes, grant only intended `SELECT` with `auth.uid() = user_id` and verify cross-account denial. Only the server's narrowly scoped trusted writer may insert. If using a private RPC, review its `EXECUTE` grants, `search_path` and privileged role; no callable `SECURITY DEFINER` function should be exposed unintentionally.

**Important 2026 platform change:** Supabase's default public-table Data API grants are transitioning to explicit grants (enforcement announced for 2026-10-30). Do not assume a table created via SQL is immediately reachable by the API. Conversely, do not apply broad grants as a workaround.

## Idempotence, consistency and rollbacks

- Recommended unique key: `user_id + mission_run_id + model_version + config_hash + boundary` (composite DB unique constraint, not just a client-generated string).
- If a duplicate insert presents identical event digest/ledger revision, return the existing snapshot; a different digest must produce a conflict **without replacing the original**.
- A concurrent mission, diagnostic or review whose event lies between the boundaries invalidates the attributed delta unless a stronger causal model is explicitly implemented and validated.
- An answer that persists but fails on a derived state update must not be mistaken for a completed/attested pair. The next transaction repairs or marks it unavailable; it does not invent prior knowledge states.
- All changes behind a **server-only disabled-by-default feature flag** when eventually implemented. A rollback disables shadow capture and leaves V0.1/XP and existing historical rows intact.

## Gates before implementation / rollout

A. Review the actual current source on the developer's PC (local commits are not necessarily on GitHub), especially both routes and diagnostics. No blind edits to endpoints.

B. Create a reviewed migration with the installed Supabase CLI (`supabase migration new ...`) on a staging branch, then security advisors, RLS/grants tests and migration review. **This pack contains no migration SQL and applies no DDL.**

C. Exercise real Postgres concurrency (two tabs, duplicate POST, missing network response, diagnostic overlap, mid-transaction error, abnormal completion, account deletion). Pure Node simulation is not an atomicity proof.

D. Test the privileged writer with owner and player accounts: no BOLA/IDOR, no anonymous writes, no leakage, no `service_role` in a frontend bundle.

E. Compare before/after only on matched versions, coverage and attested immutable revisions. Keep `historicalDelta=null` in the admin until all gates pass.

F. Run full `check:local`, `build`, browser UI and manual InPrivate non-admin check. No push/deploy before approval.

## What this pack actually delivers

- A pure contract + validation of 11 synthetic cases, including retries and failures.
- An additive admin-only simulation page `/admin/v4-lab/capture` with no Supabase transport.
- A regression test asserting fail-closed behavior, admin gate and no historical deltas.
- A non-destructive SQL audit and documented staged migration plan.

It does **not** capture live player snapshots; that requires the DB transaction and API work described above. It must not be represented as live capture in documentation or in the UI.
