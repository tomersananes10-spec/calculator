-- 061: הקשחת אבטחה ל-projects (אחרי סקירה אוטומטית על 060).
-- (1) הסרת dev-bypass ל-anon + צמצום owner ל-authenticated בלבד — projects
--     היה פתוח ל-anon (broken access control). לא מפיצים את זה לטבלה חדשה.
-- (2) IDOR: ה-FK project_id בדק רק *קיום* פרויקט, לא בעלות — משתמש יכול היה
--     לשייך תוצר לפרויקט של מישהו אחר. טריגר על 5 הטבלאות אוכף בעלות דרך RLS.

-- (1) RLS מאובטח ל-projects
drop policy if exists "Dev bypass - anon select" on public.projects;
drop policy if exists "Dev bypass - anon insert" on public.projects;
drop policy if exists "Dev bypass - anon update" on public.projects;
drop policy if exists "Dev bypass - anon delete" on public.projects;
drop policy if exists "Owner can do everything" on public.projects;
create policy "Owner can do everything" on public.projects
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.projects from anon;

-- (2) אכיפת בעלות על project_id (מניעת IDOR). invoker-rights: ה-EXISTS על
-- projects כפוף ל-RLS, אז הוא רואה רק פרויקטים של המשתמש ⇒ שיוך לפרויקט זר
-- מחזיר not-exists ו-raise. project_id = NULL תמיד מותר.
create or replace function public.enforce_project_ownership()
returns trigger language plpgsql as $$
begin
  if NEW.project_id is not null
     and not exists (select 1 from public.projects where id = NEW.project_id) then
    raise exception 'project_id % not found or not owned by current user', NEW.project_id
      using errcode = '42501';
  end if;
  return NEW;
end $$;

do $$
declare t text;
begin
  foreach t in array array['calculations','briefs','tenders','implementation_plans','journeys'] loop
    execute format('drop trigger if exists %I_enforce_project_owner on public.%I', t, t);
    execute format('create trigger %I_enforce_project_owner before insert or update of project_id on public.%I for each row execute function public.enforce_project_ownership()', t, t);
  end loop;
end $$;
