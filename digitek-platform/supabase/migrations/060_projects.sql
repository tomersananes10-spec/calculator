-- 060: "פרויקט 360" — מיכל-על חוצה-מודולים.
-- טבלת projects + project_id (nullable) על 5 טבלאות + RLS owner-only (+ dev-bypass
-- anon כמו calculations/briefs, נדרש ל-BYPASS_AUTH). ON DELETE SET NULL — מחיקת
-- פרויקט משאירה את התוצרים (לא מוחקת). ספק: 2026-12-30-projects-ecosystem-design.md

create table if not exists public.projects (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null,
  ministry   text,
  status     text not null default 'active' check (status in ('active','completed','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists projects_user_idx on public.projects (user_id, created_at desc);

alter table public.projects enable row level security;

-- owner-only (כל התפקידים; עבור anon auth.uid() הוא null ⇒ false, ואז ה-dev-bypass תופס)
drop policy if exists "Owner can do everything" on public.projects;
create policy "Owner can do everything" on public.projects
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- dev-bypass ל-anon (תואם calculations/briefs) — מאפשר BYPASS_AUTH
drop policy if exists "Dev bypass - anon select" on public.projects;
create policy "Dev bypass - anon select" on public.projects for select to anon using (true);
drop policy if exists "Dev bypass - anon insert" on public.projects;
create policy "Dev bypass - anon insert" on public.projects for insert to anon with check (true);
drop policy if exists "Dev bypass - anon update" on public.projects;
create policy "Dev bypass - anon update" on public.projects for update to anon using (true) with check (true);
drop policy if exists "Dev bypass - anon delete" on public.projects;
create policy "Dev bypass - anon delete" on public.projects for delete to anon using (true);

-- updated_at trigger (מיחזור הפונקציה הגנרית הקיימת)
drop trigger if exists projects_touch_updated on public.projects;
create trigger projects_touch_updated before update on public.projects
  for each row execute function public.tender_touch_updated_at();

-- backlinks (nullable) — רשומות ישנות נשארות תקינות ללא פרויקט
alter table public.calculations         add column if not exists project_id uuid references public.projects(id) on delete set null;
alter table public.briefs               add column if not exists project_id uuid references public.projects(id) on delete set null;
alter table public.tenders              add column if not exists project_id uuid references public.projects(id) on delete set null;
alter table public.implementation_plans add column if not exists project_id uuid references public.projects(id) on delete set null;
alter table public.journeys             add column if not exists project_id uuid references public.projects(id) on delete set null;

create index if not exists calculations_project_idx         on public.calculations (project_id)         where project_id is not null;
create index if not exists briefs_project_idx               on public.briefs (project_id)               where project_id is not null;
create index if not exists tenders_project_idx              on public.tenders (project_id)              where project_id is not null;
create index if not exists implementation_plans_project_idx on public.implementation_plans (project_id) where project_id is not null;
create index if not exists journeys_project_idx             on public.journeys (project_id)             where project_id is not null;
