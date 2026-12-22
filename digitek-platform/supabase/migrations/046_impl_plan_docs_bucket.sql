-- 046_impl_plan_docs_bucket.sql
-- Storage bucket + RLS לקבצי בריף שמועלים בתוך "תכנית יישום" (פרטי).
-- מוסכמת נתיב: {plan_id}/{any} → בעלות נגזרת מהתיקייה הראשונה מול
-- implementation_plans.user_id (הטבלה כבר פר-משתמש).

insert into storage.buckets (id, name, public)
values ('impl-plan-docs', 'impl-plan-docs', false)
on conflict (id) do nothing;

create policy "Plan owners can upload impl-plan docs"
  on storage.objects for insert
  with check (
    bucket_id = 'impl-plan-docs'
    AND EXISTS (
      SELECT 1 FROM public.implementation_plans p
      WHERE p.id::text = (storage.foldername(name))[1]
        AND p.user_id = auth.uid()
    )
  );

create policy "Plan owners can read impl-plan docs"
  on storage.objects for select
  using (
    bucket_id = 'impl-plan-docs'
    AND EXISTS (
      SELECT 1 FROM public.implementation_plans p
      WHERE p.id::text = (storage.foldername(name))[1]
        AND p.user_id = auth.uid()
    )
  );

create policy "Plan owners can update impl-plan docs"
  on storage.objects for update
  using (
    bucket_id = 'impl-plan-docs'
    AND EXISTS (
      SELECT 1 FROM public.implementation_plans p
      WHERE p.id::text = (storage.foldername(name))[1]
        AND p.user_id = auth.uid()
    )
  );

create policy "Plan owners can delete impl-plan docs"
  on storage.objects for delete
  using (
    bucket_id = 'impl-plan-docs'
    AND EXISTS (
      SELECT 1 FROM public.implementation_plans p
      WHERE p.id::text = (storage.foldername(name))[1]
        AND p.user_id = auth.uid()
    )
  );
