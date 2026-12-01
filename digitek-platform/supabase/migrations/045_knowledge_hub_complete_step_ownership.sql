-- אבטחה: חיזוק _knowledge_hub_complete_step מפני IDOR.
-- הפונקציה (SECURITY DEFINER, מאז 038) סימנה journey_step כ-done ללא בדיקת
-- בעלות — כך שמשתמש מאומת יכול היה להכניס ישות (brief/calculation/tender/
-- implementation_plan) עם journey_step_id של מסע של מישהו אחר, ולסמן את השלב
-- הזר כהושלם (עוקף RLS). מוסיפים גייט בעלות: מסמנים את השלב רק אם המסע שלו
-- שייך ל-auth.uid() (ה-JWT של המבקש זמין גם בטריגר SECURITY DEFINER).
-- מתקן את כל 4 הטבלאות המשתמשות בפונקציה בבת אחת.

CREATE OR REPLACE FUNCTION public._knowledge_hub_complete_step()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.journey_step_id IS NULL THEN
    RETURN NEW;
  END IF;

  UPDATE public.journey_steps js
     SET status              = 'done',
         linked_entity_table = TG_TABLE_NAME,
         linked_entity_id    = NEW.id,
         completed_at        = now()
   WHERE js.id = NEW.journey_step_id
     AND js.status <> 'done'
     AND EXISTS (
       SELECT 1 FROM public.journeys j
       WHERE j.id = js.journey_id
         AND j.user_id = auth.uid()
     );

  RETURN NEW;
END;
$$;

-- הגנת-עומק: דחיית תכנית יישום שמצביעה ל-journey_step שהמבקש אינו בעליו.
DROP POLICY IF EXISTS impl_plans_owner_all ON public.implementation_plans;
CREATE POLICY impl_plans_owner_all ON public.implementation_plans
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND (
      journey_step_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.journey_steps js
        JOIN public.journeys j ON j.id = js.journey_id
        WHERE js.id = implementation_plans.journey_step_id
          AND j.user_id = auth.uid()
      )
    )
  );
