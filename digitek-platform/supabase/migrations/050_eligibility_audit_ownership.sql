-- Migration 050: Fix eligibility audit functions + candidate ownership scope

-- ============================================================
-- 1. Replace ACTUAL bound trigger functions to use auth.uid()
--    (previous migration created unused on_check_created/on_decision_made)
-- ============================================================

create or replace function eligibility._audit_check_created()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into eligibility.audit_log (event_type, check_id, performed_by, payload)
  values ('check_created', new.id, auth.uid(), jsonb_build_object(
    'candidate_name', new.candidate_name,
    'role_template_id', new.role_template_id,
    'overall_status', new.overall_status
  ));
  return new;
end;
$$;

create or replace function eligibility._audit_decision_made()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into eligibility.audit_log (event_type, check_id, performed_by, payload)
  values ('decision_made', new.check_id, auth.uid(), jsonb_build_object(
    'overall_decision', new.overall_decision
  ));
  return new;
end;
$$;

-- Drop the unused stub functions created in 049
drop function if exists eligibility.on_check_created();
drop function if exists eligibility.on_decision_made();

-- ============================================================
-- 2. Scope candidates policy to owner (created_by = auth.uid())
-- ============================================================

drop policy if exists candidates_auth on eligibility.candidates;

create policy candidates_select on eligibility.candidates
  for select to authenticated using (created_by = auth.uid());

create policy candidates_insert on eligibility.candidates
  for insert to authenticated with check (created_by = auth.uid());

create policy candidates_update on eligibility.candidates
  for update to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

create policy candidates_delete on eligibility.candidates
  for delete to authenticated using (created_by = auth.uid());

-- ============================================================
-- 3. Add decided_by = auth.uid() to decisions WITH CHECK
-- ============================================================

drop policy if exists decisions_own on eligibility.decisions;

create policy decisions_own on eligibility.decisions
  for all to authenticated
  using (exists (
    select 1 from eligibility.eligibility_checks ec
    where ec.id = decisions.check_id and ec.checked_by = auth.uid()
  ))
  with check (
    decided_by = auth.uid()
    and exists (
      select 1 from eligibility.eligibility_checks ec
      where ec.id = decisions.check_id and ec.checked_by = auth.uid()
    )
  );
