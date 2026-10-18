# Euresia V4.9.5 - INSTALLATION (prototype, no database changes)

Precondition: local branch `feat/culture-g-v3-integration-staging` includes V4.9.4 commit `7cf3f08`.

1. Unzip into `C:\Users\TitouanPETIT\Dev\euresia`, preserving `app/`, `lib/`, `scripts/`, `docs/`, `reports/`, `sql/` paths.
2. Package uses only NEW filenames and a NEW route. It does not overwrite V4.9.4 or any existing scoring engine.
3. In the VS Code PowerShell terminal, run:

```powershell
cd C:\Users\TitouanPETIT\Dev\euresia
node scripts/test-admin-scoring-capture-v4-9-5.mts
npm run check:local
npm run build
$LASTEXITCODE
git status --short
```

4. A zero exit code for `npm run build` is expected. Open `npm run dev`, then as admin:

`http://localhost:3000/admin/v4-lab/capture`

5. Check the default synthetic success, retry, overlap, missing version, changed coverage and untrusted payload. Every scenario explicitly labels the data as fictitious. The real `historicalDelta` is always unavailable.
6. Manual access-control test: InPrivate account without admin privileges must be redirected away from `/admin/v4-lab/capture` (normally `/jeu`).
7. Do not apply any migration or write to Supabase. This pack has no RPC, no DB client and no write path. Do not push or deploy until local QA and explicit approval.
8. For next steps, read `docs/maintenance/SCORING_V4_9_5_CAPTURE_TRANSACTION_DESIGN.md` and follow the staging/transactional gates before allowing real capture.

Note: the test may print Node module-type warnings on Windows. Errors in TypeScript/ESLint/build are blockers and must be fixed before a commit.
