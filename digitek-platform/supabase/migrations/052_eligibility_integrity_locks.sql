-- Migration 052: eligibility integrity locks
-- Addresses 4 findings from review of migration 051

-- ============================================================
-- 1. ON DELETE RESTRICT on decisions.check_id (HIGH)
--    Prevents cascade bypass of append-only protection
-- ============================================================

alter table eligibility.decisions
  drop constraint if exists decisions_check_id_fkey;

alter table eligibility.decisions
  add constraint decisions_check_id_fkey
  foreign key (check_id)
  references eligibility.eligibility_checks(id)
  on delete restrict;

-- ============================================================
-- 2. Drop FK on audit_log.check_id → immutable reference (MEDIUM)
--    Prevents ON DELETE SET NULL from erasing audit history
-- ============================================================

alter table eligibility.audit_log
  drop constraint if exists audit_log_check_id_fkey;

-- ============================================================
-- 3. Prevent updates to decided checks (MEDIUM)
--    Once status='decided', the check is immutable
-- ============================================================

create or replace function eligibility._lock_decided_check()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'decided' then
    raise exception 'check_already_decided: cannot modify a decided check';
  end if;
  return new;
end;
$$;

create or replace trigger trg_lock_decided_check
  before update on eligibility.eligibility_checks
  for each row execute function eligibility._lock_decided_check();

-- ============================================================
-- 4. One decision per check + require check still pending (MEDIUM)
--    Prevents backdating / decision supersession
-- ============================================================

alter table eligibility.decisions
  drop constraint if exists decisions_check_id_unique;

alter table eligibility.decisions
  add constraint decisions_check_id_unique unique (check_id);

drop policy if exists decisions_insert on eligibility.decisions;

create policy decisions_insert on eligibility.decisions
  for insert to authenticated
  with check (
    decided_by = auth.uid()
    and exists (
      select 1 from eligibility.eligibility_checks ec
      where ec.id = decisions.check_id
        and ec.checked_by = auth.uid()
        and ec.status = 'pending'
    )
  );
