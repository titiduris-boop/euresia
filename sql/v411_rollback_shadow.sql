-- V4.11 controlled rollback (MANUAL ONLY).
-- First disable V411_CAPTURE_ENABLED in ALL Vercel environments and deploy V0 runtime.
-- Drops ONLY the additive V4.11 evidence schema; never touches XP, KR,
-- historical attempts or the legacy content-version presentation_id.
-- WARNING: any V4.11 shadow receipts/events are lost. Export them first.
BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';
DROP TRIGGER IF EXISTS v411_attempt_requires_receipt ON public.attempts;
DROP TRIGGER IF EXISTS v411_attempt_atomic_shadow ON public.attempts;
DROP TRIGGER IF EXISTS v411_attempt_reference_immutable ON public.attempts;
ALTER TABLE public.attempts DROP COLUMN IF EXISTS v411_presentation_id;
DROP TABLE IF EXISTS public.v411_shadow_attempt_events;
DROP TABLE IF EXISTS public.v411_mission_presentations;
DROP FUNCTION IF EXISTS public.v411_capture_atomic_shadow();
DROP FUNCTION IF EXISTS public.v411_require_issued_evidence();
DROP FUNCTION IF EXISTS public.v411_guard_attempt_reference();
DROP FUNCTION IF EXISTS public.v411_issue_presentations(uuid, uuid, jsonb);
DROP FUNCTION IF EXISTS public.v411_reject_mutation();
COMMIT;
