-- Migration 051: decisions append-only + cascade audit on check delete

-- Make decisions append-only (legal records must not be editable/deletable by clients)
drop policy if exists decisions_own on eligibility.decisions;

revoke update, delete on eligibility.decisions from authenticated;

create policy decisions_select on eligibility.decisions
  for select to authenticated
  using (exists (
    select 1 from eligibility.eligibility_checks ec
    where ec.id = decisions.check_id and ec.checked_by = auth.uid()
  ));

create policy decisions_insert on eligibility.decisions
  for insert to authenticated
  with check (
    decided_by = auth.uid()
    and exists (
      select 1 from eligibility.eligibility_checks ec
      where ec.id = decisions.check_id and ec.checked_by = auth.uid()
    )
  );

-- Audit check deletions (cascade also removes decisions — record it)
create or replace function eligibility._audit_check_deleted()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into eligibility.audit_log (event_type, check_id, performed_by, payload)
  values ('check_deleted', old.id, auth.uid(), jsonb_build_object(
    'candidate_name', old.candidate_name,
    'overall_status', old.overall_status
  ));
  return old;
end;
$$;

create or replace trigger trg_eligibility_check_deleted
  before delete on eligibility.eligibility_checks
  for each row execute function eligibility._audit_check_deleted();
