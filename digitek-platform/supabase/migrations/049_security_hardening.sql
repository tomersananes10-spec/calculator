-- Migration 049: Security hardening
-- Addresses 7 findings from automated security review on migrations 047+048

-- ============================================================
-- 1. ELIGIBILITY SCHEMA: revoke anon access (CRITICAL)
-- ============================================================

-- Drop existing permissive policies
drop policy if exists candidates_all on eligibility.candidates;
drop policy if exists checks_all on eligibility.eligibility_checks;
drop policy if exists decisions_all on eligibility.decisions;
drop policy if exists audit_read on eligibility.audit_log;

-- Remove anon grants
revoke all on all tables in schema eligibility from anon;
revoke usage on schema eligibility from anon;
alter default privileges in schema eligibility revoke all on tables from anon;
alter default privileges in schema eligibility revoke all on sequences from anon;

-- Eligibility candidates: authenticated users own their checks
-- (checked_by = the user who ran the check)
create policy candidates_auth on eligibility.candidates
  for all to authenticated using (true) with check (true);

-- checks: owner = checked_by column
create policy checks_own on eligibility.eligibility_checks
  for select to authenticated using (checked_by = auth.uid());
create policy checks_insert on eligibility.eligibility_checks
  for insert to authenticated with check (checked_by = auth.uid());
create policy checks_update on eligibility.eligibility_checks
  for update to authenticated using (checked_by = auth.uid()) with check (checked_by = auth.uid());
create policy checks_delete on eligibility.eligibility_checks
  for delete to authenticated using (checked_by = auth.uid());

-- decisions: tied to check owner
create policy decisions_own on eligibility.decisions
  for all to authenticated
  using (exists (
    select 1 from eligibility.eligibility_checks ec
    where ec.id = decisions.check_id and ec.checked_by = auth.uid()
  ))
  with check (exists (
    select 1 from eligibility.eligibility_checks ec
    where ec.id = decisions.check_id and ec.checked_by = auth.uid()
  ));

-- audit_log: read-only, own records only
create policy audit_own on eligibility.audit_log
  for select to authenticated
  using (performed_by = auth.uid());

-- ============================================================
-- 2. cv-files STORAGE: remove anon access (CRITICAL)
-- ============================================================

drop policy if exists cv_files_all on storage.objects;

-- Authenticated only, scoped to owner's folder (auth.uid() as first path segment)
create policy cv_files_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'cv-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy cv_files_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'cv-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy cv_files_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'cv-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy cv_files_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'cv-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================
-- 3. ELIGIBILITY TRIGGERS: use auth.uid() for performed_by (MEDIUM)
-- ============================================================

create or replace function eligibility.on_check_created()
returns trigger language plpgsql security definer as $$
begin
  insert into eligibility.audit_log (event_type, check_id, performed_by, payload)
  values ('check_created', new.id, auth.uid(), jsonb_build_object(
    'candidate_name', new.candidate_name,
    'role_template_id', new.role_template_id
  ));
  return new;
end;
$$;

create or replace function eligibility.on_decision_made()
returns trigger language plpgsql security definer as $$
begin
  if (tg_op = 'INSERT') then
    insert into eligibility.audit_log (event_type, check_id, performed_by, payload)
    values ('decision_made', new.check_id, auth.uid(), jsonb_build_object(
      'overall_decision', new.overall_decision
    ));
  end if;
  return new;
end;
$$;

-- ============================================================
-- 4. RECRUIT: split cse_write with interviewer ownership (HIGH)
-- ============================================================

drop policy if exists cse_write on recruit.custom_stage_entries;

-- Admin: full access
create policy cse_admin on recruit.custom_stage_entries
  for all to authenticated
  using (recruit.role() = 'admin')
  with check (recruit.role() = 'admin');

-- Interviewer: select/insert/update only their own rows
create policy cse_iv_select on recruit.custom_stage_entries
  for select to authenticated
  using (recruit.role() = 'interviewer' and updated_by = auth.uid());

create policy cse_iv_insert on recruit.custom_stage_entries
  for insert to authenticated
  with check (recruit.role() = 'interviewer' and updated_by = auth.uid());

create policy cse_iv_update on recruit.custom_stage_entries
  for update to authenticated
  using (recruit.role() = 'interviewer' and updated_by = auth.uid())
  with check (recruit.role() = 'interviewer' and updated_by = auth.uid());

-- ============================================================
-- 5. RECRUIT: interviewer ownership check on panelists (MEDIUM)
-- ============================================================

drop policy if exists ipan_write on recruit.interview_panelists;

-- Admin: full access
create policy ipan_admin on recruit.interview_panelists
  for all to authenticated
  using (recruit.role() = 'admin')
  with check (recruit.role() = 'admin');

-- Interviewer: only their own panelist rows
create policy ipan_iv_select on recruit.interview_panelists
  for select to authenticated
  using (recruit.role() = 'interviewer' and user_id = auth.uid());

create policy ipan_iv_insert on recruit.interview_panelists
  for insert to authenticated
  with check (recruit.role() = 'interviewer' and user_id = auth.uid());

create policy ipan_iv_update on recruit.interview_panelists
  for update to authenticated
  using (recruit.role() = 'interviewer' and user_id = auth.uid())
  with check (recruit.role() = 'interviewer' and user_id = auth.uid());

create policy ipan_iv_delete on recruit.interview_panelists
  for delete to authenticated
  using (recruit.role() = 'interviewer' and user_id = auth.uid());

-- ============================================================
-- 6. RECRUIT: add 'disabled' to status constraint (MEDIUM)
-- ============================================================

alter table recruit.users
  drop constraint if exists users_status_check;

alter table recruit.users
  add constraint users_status_check
  check (status in ('pending', 'active', 'disabled'));

-- ============================================================
-- 7. RECRUIT: require email confirmation in claim_profile (MEDIUM)
-- ============================================================

create or replace function recruit.claim_profile(p_full_name text default '')
returns jsonb language plpgsql security definer as $$
declare
  v_email text;
  v_row recruit.users;
begin
  -- Require confirmed email before allowing profile claim
  if not exists (
    select 1 from auth.users
    where id = auth.uid() and email_confirmed_at is not null
  ) then
    raise exception 'email_not_confirmed';
  end if;

  select lower(email) into v_email
  from auth.users where id = auth.uid();

  update recruit.users
    set user_id = auth.uid(),
        full_name = case when full_name = '' and p_full_name <> '' then p_full_name else full_name end
  where lower(email) = v_email and user_id is null
  returning * into v_row;

  if v_row.id is null then
    select * into v_row from recruit.users
    where user_id = auth.uid();
  end if;

  if v_row.id is null then
    return null;
  end if;

  return jsonb_build_object(
    'id', v_row.id,
    'email', v_row.email,
    'full_name', v_row.full_name,
    'role', v_row.role,
    'status', v_row.status
  );
end;
$$;

revoke execute on function recruit.claim_profile(text) from public, anon;
grant execute on function recruit.claim_profile(text) to authenticated;
