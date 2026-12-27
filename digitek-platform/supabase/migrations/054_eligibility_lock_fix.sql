-- Migration 054: fix self-conflict in lock trigger + INSERT hardening + narrow UPDATE grant

-- ============================================================
-- 1. Fix _lock_decided_check: allow server-side pending→decided
--    The SECURITY DEFINER _mark_check_decided trigger is the only
--    caller that can flip status because UPDATE(status) is revoked
--    from authenticated. We detect it by: status changes pending→decided,
--    no other column changed, and a decision exists for this check.
-- ============================================================

create or replace function eligibility._lock_decided_check()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- Permit the server-side pending→decided flip (only reachable by SECURITY DEFINER trigger)
  if old.status = 'pending'
     and new.status = 'decided'
     and (to_jsonb(new) - 'status') = (to_jsonb(old) - 'status')
     and exists (select 1 from eligibility.decisions d where d.check_id = old.id)
  then
    return new;
  end if;

  -- Block any update once the check is decided
  if old.status = 'decided' then
    raise exception 'check_already_decided: cannot modify a decided check';
  end if;

  -- Block any update when a decision already exists (regardless of status column)
  if exists (select 1 from eligibility.decisions d where d.check_id = old.id) then
    raise exception 'check_has_decision: cannot modify a check that already has a decision';
  end if;

  return new;
end;
$$;

-- ============================================================
-- 2. BEFORE INSERT on eligibility_checks: force server-side fields
--    Prevents client from setting status, checked_by, created_at
-- ============================================================

create or replace function eligibility._enforce_check_metadata()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.status     := 'pending';
  new.created_at := now();
  new.checked_by := auth.uid();
  return new;
end;
$$;

create or replace trigger trg_enforce_check_metadata
  before insert on eligibility.eligibility_checks
  for each row execute function eligibility._enforce_check_metadata();

-- ============================================================
-- 3. Narrow UPDATE grant: only descriptive fields, not evidence
--    cv_text, cv_file_path, results, overall_status, overall_score,
--    estimated_years are written at creation and must not be altered
-- ============================================================

revoke update on eligibility.eligibility_checks from authenticated;
grant update (candidate_name, candidate_company)
  on eligibility.eligibility_checks to authenticated;
