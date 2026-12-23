-- Migration 053: server-side state transitions + timestamp integrity

-- ============================================================
-- 1. AFTER INSERT on decisions → set check status server-side
--    Client can no longer set status='decided'; DB does it
-- ============================================================

create or replace function eligibility._mark_check_decided()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update eligibility.eligibility_checks
    set status = 'decided'
  where id = new.check_id;
  return new;
end;
$$;

create or replace trigger trg_mark_check_decided
  after insert on eligibility.decisions
  for each row execute function eligibility._mark_check_decided();

-- ============================================================
-- 2. Strengthen lock: also reject update when decision exists
--    Client-set status='decided' is no longer the only gate
-- ============================================================

create or replace function eligibility._lock_decided_check()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'decided' then
    raise exception 'check_already_decided: cannot modify a decided check';
  end if;
  if exists (select 1 from eligibility.decisions d where d.check_id = old.id) then
    raise exception 'check_has_decision: cannot modify a check that already has a decision';
  end if;
  return new;
end;
$$;

-- ============================================================
-- 3. Backfill: mark checks that already have decisions
-- ============================================================

update eligibility.eligibility_checks ec
  set status = 'decided'
  where exists (select 1 from eligibility.decisions d where d.check_id = ec.id)
    and ec.status <> 'decided';

-- ============================================================
-- 4. BEFORE INSERT on decisions → overwrite created_at + decided_by
--    Prevents timestamp backdating and actor spoofing
-- ============================================================

create or replace function eligibility._enforce_decision_metadata()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.created_at := now();
  new.decided_by := auth.uid();
  return new;
end;
$$;

create or replace trigger trg_enforce_decision_metadata
  before insert on eligibility.decisions
  for each row execute function eligibility._enforce_decision_metadata();

-- ============================================================
-- 5. Restrict UPDATE on eligibility_checks to non-status columns
--    Status is now server-controlled only
-- ============================================================

revoke update on eligibility.eligibility_checks from authenticated;
grant update (candidate_name, candidate_company, cv_text, cv_file_path, results, overall_status, overall_score, estimated_years)
  on eligibility.eligibility_checks to authenticated;
