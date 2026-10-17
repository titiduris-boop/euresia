# Euresia V4.10.8 - authenticated capture preparation

Status: PREPARATION / NOT CONNECTED / NOT DEPLOYED.

## Goal

Prepare a reliable owner-bound server contract for optional V4 capture of a real mission, WITHOUT enabling the V4 rating algorithm, altering existing knowledge scores, XP, streaks or any live Supabase rows.

## Package contents

- `lib/learning/v4108-authenticated-shadow-gate.ts` - pure fail-closed planning for presentation issue, reuse, answer submission and replay.
- `scripts/test-v4108-authenticated-shadow-gate.mts` - 33 safety assertions (no DB required).
- This document, and a safe PowerShell installer.

The library does NOT mutate PostgreSQL. It must not be mistaken for a deployed capture protocol or for a real RLS test.

## Trust boundaries (mandatory for the later real API adapter)

1. `actor` must be derived on the server from a verified Supabase Auth session (`getUser()` or the project's `getAdminActorV1`), never from a JSON request parameter, cookie-provided plain user ID, or a client-provided role.
2. `serverResolvedRole` must come from a current server-side `admin_members_v1` lookup. Owner and admin are the only allowed roles during preparation.
3. `run`, current `step`, release, immutable versioned public question and existing persisted presentation MUST be queried on the server under owner/step/release checks, not reconstructed from browser input.
4. The `proofFactory` MUST be bound to the existing `publicQuestionProofV4107` on the server. The test script's SHA factory is only a mock and is NOT a compliant cross-language canonicalizer.
5. The client may supply ONLY an explicit opt-in and the run/step/presentation references. It must not choose actor, role, content digest or an attempt ID. The official answer pipeline must calculate the normalized response and server-validated answer digest.
6. Flag `V4108_AUTH_SHADOW_LAB=1` (conceptual until a reviewed adapter is installed) must stay unset in production. Environment must be explicit preview/development; unknown environments must fail closed. Do NOT enable the existing V4105 flag in production either.
7. Plans are internal server-to-database inputs. Their IDs, digests, and owner metadata must not be shown to normal players; no user-facing debug information.
8. If implemented later, writes MUST occur in the single PostgreSQL transaction defined by the isolated `submit_linked_answer_v4106` protocol, or an audited equivalent. Pure JS/TS plans cannot guarantee atomicity or exactly-once concurrent updates.
9. Stored presentation and response contracts must be immutable. Refresh/retry returns the first persisted receipt; divergent replay is rejected.
10. No V4 historical before/after delta or visual display proof is claimed by this code. Server preparation does not establish that the browser actually displayed the question.

## Inputs and decisions

`prepareAuthenticatedPresentationV4108`:
- Denies unauthenticated, non-owner/admin, production and unknown deployment environments.
- Denies untrusted request keys (`userId`, `role`, forged hash, etc.).
- Binds the trusted mission owner, release and current expected step.
- Reuses an exact persisted presentation; only creates a server UUID for a genuinely new preview plan.
- Emits a planning object; it writes nothing.

`prepareAuthenticatedAnswerV4108`:
- Checks an existing trusted presentation and its proof against the current authoritative content.
- Verifies the answer digest was obtained server-side, and that retries have the same answer identity/hash.
- Rejects foreign/stale/contradictory receipts, and refuses a new answer to an already completed run.
- Emits a planning object naming the isolated V4.10.6 SQL procedure; it writes nothing.

## Local QA

From the feature branch, after adding these new files:

```powershell
node --experimental-strip-types scripts/test-v4108-authenticated-shadow-gate.mts
npm run check:local
npm run build
```

Expected local isolated suite:
`PASS V4.10.8: 33 local safety assertions, owner/session/release binding, replay, no writes, V0.1 unchanged`

This does NOT replace the V4.10.7 PostgreSQL gold-vector QA. Confirm the `PASS V4.10.7 PostgreSQL / Node golden UTF8 digest` line separately if it has not been observed.

## Future integration is not included in this offline package

1. Read both current API files from the live feature branch and review their actual security/response contracts.
2. Have the adapter use the authenticated actor and authenticated mission ownership; do not wire it from a browser-supplied actor ID.
3. Add end-to-end interrupted requests, concurrent tabs, retries, RLS and transaction tests on a disposable local DB.
4. Confirm existing V0.1 responses and XP are byte-compatible with normal player requests; preserve pseudo-first onboarding.
5. Run independent scoring calibration and explicitly approve each release gate. No V4 activation by default.

This add-only preparation is not a database migration, not a complete authenticated backend integration, not a GitHub commit and not a Vercel deployment.
