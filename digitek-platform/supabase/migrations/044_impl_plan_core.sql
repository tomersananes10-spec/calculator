-- מודול "תכנית יישום" (Implementation Plan Builder) — בונה גנרי לתכנית יישום
-- מלאה (סופר בריף · תקציב · גאנט + תקני כ"א · אבני דרך/סיכונים · שכבות נתונים).
-- כל התכנית נשמרת כאובייקט state יחיד (JSONB), בדפוס briefs/calculations.
-- פר-משתמש עם RLS; ניתן לקשר ל-journey_step מהמסע במרכז הידע.

-- ---------------------------------------------------------------------------
-- 1. Table
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.implementation_plans (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title            text NOT NULL DEFAULT 'טיוטה ללא שם',
  ministry         text,
  state            jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_draft         boolean NOT NULL DEFAULT true,
  grand_total      numeric NOT NULL DEFAULT 0,
  current_step     integer NOT NULL DEFAULT 0,
  journey_step_id  uuid REFERENCES public.journey_steps(id) ON DELETE SET NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS impl_plans_user_idx
  ON public.implementation_plans (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS impl_plans_journey_step_idx
  ON public.implementation_plans (journey_step_id) WHERE journey_step_id IS NOT NULL;

-- ---------------------------------------------------------------------------
-- 2. updated_at trigger (reuse the knowledge-hub touch function)
-- ---------------------------------------------------------------------------

DROP TRIGGER IF EXISTS impl_plans_touch_updated_at ON public.implementation_plans;
CREATE TRIGGER impl_plans_touch_updated_at
  BEFORE UPDATE ON public.implementation_plans
  FOR EACH ROW EXECUTE FUNCTION public._knowledge_hub_touch_updated_at();

-- ---------------------------------------------------------------------------
-- 3. RLS — per-user only
-- ---------------------------------------------------------------------------

ALTER TABLE public.implementation_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS impl_plans_owner_all ON public.implementation_plans;
CREATE POLICY impl_plans_owner_all ON public.implementation_plans
  FOR ALL TO authenticated
  USING      (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 4. Journey back-link — auto-mark step done on INSERT (reuse shared fn)
-- ---------------------------------------------------------------------------

DROP TRIGGER IF EXISTS impl_plans_complete_journey_step ON public.implementation_plans;
CREATE TRIGGER impl_plans_complete_journey_step
  AFTER INSERT ON public.implementation_plans
  FOR EACH ROW EXECUTE FUNCTION public._knowledge_hub_complete_step();

-- ---------------------------------------------------------------------------
-- 5. Allow 'impl-plan' as a journey_steps.module_key (extend existing CHECK)
-- ---------------------------------------------------------------------------

ALTER TABLE public.journey_steps
  DROP CONSTRAINT IF EXISTS journey_steps_module_key_check;

ALTER TABLE public.journey_steps
  ADD CONSTRAINT journey_steps_module_key_check
  CHECK (module_key IN ('brief','takam','aiml','tenders','roved5','suppliers','expertise','impl-plan'));
