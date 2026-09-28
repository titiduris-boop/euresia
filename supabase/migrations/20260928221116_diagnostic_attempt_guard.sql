-- =========================================================
-- Culture Point G
-- One authoritative attempt per Diagnostic item
-- =========================================================

create unique index attempts_diagnostic_item_unique_idx
on public.attempts (
  diagnostic_item_id
)
where diagnostic_item_id is not null;