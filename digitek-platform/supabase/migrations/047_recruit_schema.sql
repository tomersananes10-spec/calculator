-- 047: סכמת recruit — SmartItur (מערכת גיוס) מועברת מ-coe-hub ל-digitek-dev
-- מאחד את כל 18 המיגרציות של coe-recruit למצב סופי

create schema if not exists recruit;
comment on schema recruit is 'SmartItur — מערכת גיוס חכמה (מחיצה ייעודית)';

-- ===== 1) טבלאות ליבה =====

create table if not exists recruit.users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id),
  email text not null unique,
  full_name text not null default '',
  role text not null default 'viewer' check (role in ('admin','interviewer','viewer')),
  status text not null default 'pending' check (status in ('pending','active')),
  phone text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists recruit.tenders (
  id uuid primary key default gen_random_uuid(),
  number text not null,
  title text not null,
  pass_threshold numeric not null default 70,
  stage_weights jsonb not null default '{"mapal":40,"tests":30,"interview":30}'::jsonb,
  test_names jsonb not null default '["מבחן התאמה","מבחן מקצועי","מבחן נוסף"]'::jsonb,
  status text not null default 'active' check (status in ('active','closed')),
  role_title text not null default '',
  opened_at date not null default current_date,
  manager_id uuid references recruit.users(id),
  has_cvs boolean not null default false,
  disabled_stages text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists recruit.criteria (
  id uuid primary key default gen_random_uuid(),
  tender_id uuid not null references recruit.tenders(id) on delete cascade,
  key text not null,
  label text not null,
  weight numeric not null,
  ord int not null default 0,
  unique (tender_id, key)
);

create table if not exists recruit.candidates (
  id uuid primary key default gen_random_uuid(),
  tender_id uuid not null references recruit.tenders(id) on delete cascade,
  name text not null,
  vendor text not null default '',
  vendor_contact text not null default '',
  phone text not null default '',
  email text not null default '',
  threshold_status text not null default 'pass' check (threshold_status in ('pass','warn')),
  threshold_note text not null default '',
  exp text not null default '',
  summary text not null default '',
  flags text not null default '',
  stability_level text not null default 'stable' check (stability_level in ('stable','mid','low')),
  stability_note text not null default '',
  interview_questions jsonb not null default '[]'::jsonb,
  cv_path text,
  withdrawn boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists recruit.scores (
  candidate_id uuid primary key references recruit.candidates(id) on delete cascade,
  base_scores jsonb not null default '{}'::jsonb,
  final_scores jsonb,
  evidence jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists recruit.decisions (
  candidate_id uuid primary key references recruit.candidates(id) on delete cascade,
  decision text check (decision in ('go','think','no')),
  note text not null default '',
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);

create table if not exists recruit.test_scores (
  candidate_id uuid primary key references recruit.candidates(id) on delete cascade,
  scores jsonb not null default '[null,null,null]'::jsonb,
  note text not null default '',
  decision text check (decision in ('go','think','no')),
  updated_at timestamptz not null default now()
);

create table if not exists recruit.interviews (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references recruit.candidates(id) on delete cascade,
  interviewer_id uuid not null references auth.users(id) on delete cascade,
  scores jsonb not null default '{}'::jsonb,
  summary text not null default '',
  recommendation text not null default '' check (recommendation in ('hot','yes','maybe','no','')),
  override_score numeric,
  updated_at timestamptz not null default now(),
  unique (candidate_id, interviewer_id)
);

create table if not exists recruit.exam_reviews (
  candidate_id uuid primary key references recruit.candidates(id) on delete cascade,
  per_question jsonb not null default '[]'::jsonb,
  recommended_total numeric not null default 0,
  ai_level text not null default 'low' check (ai_level in ('low','medium','high')),
  ai_evidence text not null default '',
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists recruit.interview_slots (
  candidate_id uuid primary key references recruit.candidates(id) on delete cascade,
  scheduled_at timestamptz not null,
  duration_minutes int not null default 45,
  updated_at timestamptz not null default now()
);

create table if not exists recruit.panel_members (
  id uuid primary key default gen_random_uuid(),
  tender_id uuid not null references recruit.tenders(id) on delete cascade,
  first_name text not null,
  last_name text not null default '',
  role_title text not null default '',
  phone text not null default '',
  email text not null default '',
  company text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists recruit.interview_panelists (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references recruit.candidates(id) on delete cascade,
  panel_member_id uuid references recruit.panel_members(id) on delete cascade,
  user_id uuid,
  created_at timestamptz not null default now(),
  constraint ipan_one_target check ((panel_member_id is not null)::int + (user_id is not null)::int = 1)
);
create unique index if not exists ipan_uniq_member on recruit.interview_panelists (candidate_id, panel_member_id) where panel_member_id is not null;
create unique index if not exists ipan_uniq_user on recruit.interview_panelists (candidate_id, user_id) where user_id is not null;

create table if not exists recruit.requirements (
  id uuid primary key default gen_random_uuid(),
  tender_id uuid not null references recruit.tenders(id) on delete cascade,
  label text not null,
  description text not null default '',
  keywords text[] not null default '{}',
  min_years int,
  ord int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists recruit.hr_screenings (
  candidate_id uuid primary key references recruit.candidates(id) on delete cascade,
  auto_results jsonb not null default '[]',
  auto_score int,
  decisions jsonb not null default '{}',
  hr_status text not null default 'pending' check (hr_status in ('pending','approved','needs_docs','rejected')),
  note text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists recruit.candidate_references (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references recruit.candidates(id) on delete cascade,
  slot smallint not null check (slot in (1,2)),
  ref_name text not null default '',
  ref_role text not null default '',
  ref_company text not null default '',
  relationship text not null default '',
  phone text not null default '',
  email text not null default '',
  score numeric,
  note text not null default '',
  updated_by uuid,
  updated_at timestamptz not null default now(),
  unique (candidate_id, slot)
);

create table if not exists recruit.final_decisions (
  candidate_id uuid primary key references recruit.candidates(id) on delete cascade,
  verdict text check (verdict in ('pass','fail','think')),
  note text not null default '',
  updated_by uuid,
  updated_at timestamptz not null default now()
);

create table if not exists recruit.custom_stages (
  id uuid primary key default gen_random_uuid(),
  tender_id uuid not null references recruit.tenders(id) on delete cascade,
  name text not null,
  icon text not null default '',
  attach_file boolean not null default false,
  has_notes boolean not null default true,
  scoring text not null default 'score' check (scoring in ('score','criteria','passfail','none')),
  criteria jsonb not null default '[]',
  gate boolean not null default true,
  weighted boolean not null default false,
  weight numeric not null default 0,
  threshold numeric not null default 70,
  after_key text not null default 'tests',
  ord numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists recruit.custom_stage_entries (
  id uuid primary key default gen_random_uuid(),
  stage_id uuid not null references recruit.custom_stages(id) on delete cascade,
  candidate_id uuid not null references recruit.candidates(id) on delete cascade,
  score numeric,
  scores jsonb not null default '{}',
  verdict text check (verdict in ('pass','fail')),
  file_ref text,
  file_is_link boolean not null default false,
  notes text not null default '',
  updated_by uuid,
  updated_at timestamptz not null default now(),
  unique (stage_id, candidate_id)
);

-- ===== 2) RLS =====

alter table recruit.users enable row level security;
alter table recruit.tenders enable row level security;
alter table recruit.criteria enable row level security;
alter table recruit.candidates enable row level security;
alter table recruit.scores enable row level security;
alter table recruit.decisions enable row level security;
alter table recruit.test_scores enable row level security;
alter table recruit.interviews enable row level security;
alter table recruit.exam_reviews enable row level security;
alter table recruit.interview_slots enable row level security;
alter table recruit.panel_members enable row level security;
alter table recruit.interview_panelists enable row level security;
alter table recruit.requirements enable row level security;
alter table recruit.hr_screenings enable row level security;
alter table recruit.candidate_references enable row level security;
alter table recruit.final_decisions enable row level security;
alter table recruit.custom_stages enable row level security;
alter table recruit.custom_stage_entries enable row level security;

-- ===== 3) פונקציות עזר =====

create or replace function recruit.role()
returns text
language sql stable security definer set search_path = ''
as $$
  select role from recruit.users
  where user_id = auth.uid() and status = 'active'
$$;
revoke execute on function recruit.role() from public, anon;
grant execute on function recruit.role() to authenticated;

create or replace function recruit.claim_profile(p_full_name text default '')
returns recruit.users
language plpgsql security definer set search_path = ''
as $$
declare
  v_row recruit.users;
  v_email text := lower(coalesce(auth.email(), ''));
begin
  if auth.uid() is null or v_email = '' then
    raise exception 'not authenticated';
  end if;

  select * into v_row from recruit.users where user_id = auth.uid();
  if found then return v_row; end if;

  update recruit.users
     set user_id = auth.uid(),
         full_name = case when full_name = '' and p_full_name <> '' then p_full_name else full_name end
   where lower(email) = v_email and user_id is null
  returning * into v_row;
  if found then return v_row; end if;

  insert into recruit.users (user_id, email, full_name, role, status)
  values (auth.uid(), v_email, coalesce(p_full_name, ''), 'viewer', 'pending')
  returning * into v_row;
  return v_row;
end;
$$;
revoke execute on function recruit.claim_profile(text) from public, anon;
grant execute on function recruit.claim_profile(text) to authenticated;

create or replace function recruit.interview_candidates()
returns setof uuid
language sql
security definer
set search_path = recruit, public
as $$
  select t.candidate_id
  from recruit.test_scores t
  where exists (select 1 from recruit.users u where u.user_id = auth.uid() and u.status = 'active')
    and (
      t.decision = 'go'
      or (
        t.decision is null
        and coalesce((
          select avg((e.v)::numeric)
          from jsonb_array_elements(t.scores) as e(v)
          where jsonb_typeof(e.v) = 'number'
        ), 0) >= 70
      )
    );
$$;
revoke all on function recruit.interview_candidates() from public, anon;
grant execute on function recruit.interview_candidates() to authenticated;

create or replace function recruit.admin_user_activity()
returns table (rid uuid, last_sign_in_at timestamptz)
language plpgsql
security definer
set search_path = recruit, auth, public
as $$
begin
  if not exists (
    select 1 from recruit.users
    where user_id = auth.uid() and role = 'admin' and status = 'active'
  ) then
    raise exception 'forbidden';
  end if;
  return query
  select u.id, au.last_sign_in_at
  from recruit.users u
  left join auth.users au on au.id = u.user_id;
end;
$$;
revoke execute on function recruit.admin_user_activity() from public, anon;
grant execute on function recruit.admin_user_activity() to authenticated;

-- ===== 4) Policies =====

create policy users_select on recruit.users for select to authenticated
  using (user_id = auth.uid() or recruit.role() in ('admin','viewer'));
create policy users_admin_update on recruit.users for update to authenticated
  using (recruit.role() = 'admin') with check (recruit.role() = 'admin');
create policy users_admin_delete on recruit.users for delete to authenticated
  using (recruit.role() = 'admin');
create policy users_admin_insert on recruit.users for insert to authenticated
  with check (recruit.role() = 'admin');

create policy tenders_select on recruit.tenders for select to authenticated using (recruit.role() is not null);
create policy tenders_write on recruit.tenders for all to authenticated
  using (recruit.role() = 'admin') with check (recruit.role() = 'admin');

create policy criteria_select on recruit.criteria for select to authenticated using (recruit.role() is not null);
create policy criteria_write on recruit.criteria for all to authenticated
  using (recruit.role() = 'admin') with check (recruit.role() = 'admin');

create policy candidates_select on recruit.candidates for select to authenticated using (recruit.role() is not null);
create policy candidates_write on recruit.candidates for all to authenticated
  using (recruit.role() = 'admin') with check (recruit.role() = 'admin');

create policy scores_select on recruit.scores for select to authenticated using (recruit.role() in ('admin','viewer'));
create policy scores_write on recruit.scores for all to authenticated
  using (recruit.role() = 'admin') with check (recruit.role() = 'admin');

create policy decisions_select on recruit.decisions for select to authenticated using (recruit.role() in ('admin','viewer'));
create policy decisions_write on recruit.decisions for all to authenticated
  using (recruit.role() = 'admin') with check (recruit.role() = 'admin');

create policy test_scores_select on recruit.test_scores for select to authenticated using (recruit.role() in ('admin','viewer'));
create policy test_scores_write on recruit.test_scores for all to authenticated
  using (recruit.role() = 'admin') with check (recruit.role() = 'admin');

create policy interviews_select on recruit.interviews for select to authenticated
  using (recruit.role() in ('admin','viewer') or (recruit.role() = 'interviewer' and interviewer_id = auth.uid()));
create policy interviews_insert on recruit.interviews for insert to authenticated
  with check (recruit.role() = 'admin' or (recruit.role() = 'interviewer' and interviewer_id = auth.uid()));
create policy interviews_update on recruit.interviews for update to authenticated
  using (recruit.role() = 'admin' or (recruit.role() = 'interviewer' and interviewer_id = auth.uid()))
  with check (recruit.role() = 'admin' or (recruit.role() = 'interviewer' and interviewer_id = auth.uid()));
create policy interviews_delete on recruit.interviews for delete to authenticated
  using (recruit.role() = 'admin');

create policy exam_reviews_select on recruit.exam_reviews for select to authenticated
  using (recruit.role() in ('admin','viewer'));
create policy exam_reviews_write on recruit.exam_reviews for all to authenticated
  using (recruit.role() = 'admin') with check (recruit.role() = 'admin');

create policy slots_select on recruit.interview_slots for select to authenticated using (recruit.role() is not null);
create policy slots_write on recruit.interview_slots for all to authenticated
  using (recruit.role() = 'admin') with check (recruit.role() = 'admin');

create policy panel_select on recruit.panel_members for select to authenticated using (recruit.role() is not null);
create policy panel_write on recruit.panel_members for all to authenticated
  using (recruit.role() = 'admin') with check (recruit.role() = 'admin');

create policy ipan_select on recruit.interview_panelists for select to authenticated using (recruit.role() is not null);
create policy ipan_write on recruit.interview_panelists for all to authenticated
  using (recruit.role() in ('admin','interviewer')) with check (recruit.role() in ('admin','interviewer'));

create policy req_select on recruit.requirements for select to authenticated using (recruit.role() in ('admin','viewer'));
create policy req_write on recruit.requirements for all to authenticated
  using (recruit.role() = 'admin') with check (recruit.role() = 'admin');

create policy hrs_select on recruit.hr_screenings for select to authenticated using (recruit.role() in ('admin','viewer'));
create policy hrs_write on recruit.hr_screenings for all to authenticated
  using (recruit.role() = 'admin') with check (recruit.role() = 'admin');

create policy cref_select on recruit.candidate_references for select to authenticated using (recruit.role() in ('admin','viewer'));
create policy cref_write on recruit.candidate_references for all to authenticated
  using (recruit.role() = 'admin') with check (recruit.role() = 'admin');

create policy fdec_select on recruit.final_decisions for select to authenticated using (recruit.role() in ('admin','viewer'));
create policy fdec_write on recruit.final_decisions for all to authenticated
  using (recruit.role() = 'admin') with check (recruit.role() = 'admin');

create policy cs_select on recruit.custom_stages for select to authenticated using (recruit.role() is not null);
create policy cs_write on recruit.custom_stages for all to authenticated
  using (recruit.role() = 'admin') with check (recruit.role() = 'admin');

create policy cse_select on recruit.custom_stage_entries for select to authenticated using (recruit.role() in ('admin','viewer'));
create policy cse_write on recruit.custom_stage_entries for all to authenticated
  using (recruit.role() in ('admin','interviewer')) with check (recruit.role() in ('admin','interviewer'));

-- ===== 5) Storage =====

insert into storage.buckets (id, name, public, file_size_limit)
values ('recruit-cvs', 'recruit-cvs', false, 10485760)
on conflict (id) do nothing;

create policy recruit_cvs_read on storage.objects for select to authenticated
  using (bucket_id = 'recruit-cvs' and recruit.role() is not null);
create policy recruit_cvs_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'recruit-cvs' and recruit.role() = 'admin');
create policy recruit_cvs_update on storage.objects for update to authenticated
  using (bucket_id = 'recruit-cvs' and recruit.role() = 'admin');
create policy recruit_cvs_delete on storage.objects for delete to authenticated
  using (bucket_id = 'recruit-cvs' and recruit.role() = 'admin');

-- ===== 6) Grants =====

grant usage on schema recruit to anon, authenticated, service_role;
grant all on all tables in schema recruit to authenticated, service_role;
alter default privileges in schema recruit grant all on tables to authenticated, service_role;

-- ===== 7) חשיפת הסכמה ל-Data API =====
-- (pgrst.db_schemas מוגדר ב-migration 048 אחרי הוספת eligibility)
