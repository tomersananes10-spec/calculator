-- 048: סכמת eligibility — מנוע זכאות מועבר מ-coe-hub ל-digitek-dev
-- + חשיפת שתי הסכמות החדשות (recruit + eligibility) ל-Data API

create schema if not exists eligibility;
comment on schema eligibility is 'מנוע זכאות — בדיקת עמידה בתנאי סף (מחיצה ייעודית)';

-- ===== 1) טבלאות =====

create table if not exists eligibility.candidates (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  company text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists eligibility.eligibility_checks (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid references eligibility.candidates(id) on delete set null,
  candidate_name text not null,
  candidate_company text,
  role_template_id text not null,
  role_template_name text not null,
  cv_text text not null default '',
  cv_file_path text,
  engine_version text not null default '1.0',
  overall_status text not null default 'pass' check (overall_status in ('pass','fail','requires_review')),
  overall_score numeric not null default 0,
  estimated_years numeric not null default 0,
  results jsonb not null default '[]'::jsonb,
  checked_by uuid references auth.users(id),
  status text not null default 'pending' check (status in ('pending','decided')),
  created_at timestamptz not null default now()
);

create table if not exists eligibility.decisions (
  id uuid primary key default gen_random_uuid(),
  check_id uuid not null references eligibility.eligibility_checks(id) on delete cascade,
  requirement_decisions jsonb not null default '{}'::jsonb,
  overall_decision text not null check (overall_decision in ('approved','requires_docs','rejected')),
  decision_notes text,
  decided_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists eligibility.audit_log (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  check_id uuid references eligibility.eligibility_checks(id) on delete set null,
  performed_by uuid references auth.users(id),
  payload jsonb,
  created_at timestamptz not null default now()
);

-- ===== 2) Triggers לאודיט =====

create or replace function eligibility._audit_check_created()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into eligibility.audit_log (event_type, check_id, performed_by, payload)
  values ('check_created', new.id, new.checked_by, jsonb_build_object(
    'candidate_name', new.candidate_name,
    'role_template_id', new.role_template_id,
    'overall_status', new.overall_status
  ));
  return new;
end;
$$;

create or replace trigger trg_eligibility_check_created
  after insert on eligibility.eligibility_checks
  for each row execute function eligibility._audit_check_created();

create or replace function eligibility._audit_decision_made()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into eligibility.audit_log (event_type, check_id, performed_by, payload)
  values ('decision_made', new.check_id, new.decided_by, jsonb_build_object(
    'overall_decision', new.overall_decision
  ));
  return new;
end;
$$;

create or replace trigger trg_eligibility_decision_made
  after insert on eligibility.decisions
  for each row execute function eligibility._audit_decision_made();

-- ===== 3) RLS — פרמיסיבי (כלי פנימי, BYPASS_AUTH) =====

alter table eligibility.candidates enable row level security;
alter table eligibility.eligibility_checks enable row level security;
alter table eligibility.decisions enable row level security;
alter table eligibility.audit_log enable row level security;

create policy candidates_all on eligibility.candidates
  for all to anon, authenticated using (true) with check (true);
create policy checks_all on eligibility.eligibility_checks
  for all to anon, authenticated using (true) with check (true);
create policy decisions_all on eligibility.decisions
  for all to anon, authenticated using (true) with check (true);
create policy audit_read on eligibility.audit_log
  for select to anon, authenticated using (true);

-- ===== 4) Storage =====

insert into storage.buckets (id, name, public, file_size_limit)
values ('cv-files', 'cv-files', false, 10485760)
on conflict (id) do nothing;

create policy cv_files_all on storage.objects
  for all to anon, authenticated
  using (bucket_id = 'cv-files') with check (bucket_id = 'cv-files');

-- ===== 5) Grants =====

grant usage on schema eligibility to anon, authenticated, service_role;
grant all on all tables in schema eligibility to anon, authenticated, service_role;
alter default privileges in schema eligibility grant all on tables to anon, authenticated, service_role;

-- ===== 6) חשיפת שתי הסכמות ל-Data API =====
-- מוסיף recruit ו-eligibility לרשימת הסכמות החשופות
alter role authenticator set pgrst.db_schemas =
  'public, graphql_public, eligibility, recruit';
