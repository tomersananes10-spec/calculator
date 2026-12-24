-- Admin document center — private links to sales/planning artifacts.
-- Security (24.12.2026): the claude.ai artifact URLs (ERD, migration, security
-- risk matrix, GCP plan) must NOT be hardcoded in the client bundle, where
-- anyone can extract them regardless of the isAdmin UI gate. They are moved to
-- this table, guarded by RLS so only is_admin users can SELECT them, and fetched
-- at runtime. The public public/docs-hub.html is removed in the same change.

CREATE TABLE IF NOT EXISTS public.admin_documents (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sort_order  integer NOT NULL DEFAULT 0,
  doc_num     text    NOT NULL,
  title       text    NOT NULL,
  description text    NOT NULL DEFAULT '',
  icon        text    NOT NULL DEFAULT '📄',
  href        text    NOT NULL,
  color       text    NOT NULL DEFAULT 'blue',
  tags        jsonb   NOT NULL DEFAULT '[]'::jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_documents ENABLE ROW LEVEL SECURITY;

-- Only admins may read. No write policies → inserts/updates/deletes are blocked
-- for every normal role; the catalog is seeded/maintained via migrations or
-- service_role (same approach as other static admin catalogs).
DROP POLICY IF EXISTS admin_documents_select_admin ON public.admin_documents;
CREATE POLICY admin_documents_select_admin
  ON public.admin_documents
  FOR SELECT
  TO authenticated
  USING (COALESCE((SELECT is_admin FROM public.profiles WHERE id = auth.uid()), false));

-- ---------------------------------------------------------------------------
-- Seed the 5 documents (idempotent: clear + insert).
-- ---------------------------------------------------------------------------
DELETE FROM public.admin_documents;

INSERT INTO public.admin_documents (sort_order, doc_num, title, description, icon, href, color, tags) VALUES
(1, '01 · מצגת Pre-Sale', 'מצגת מכירה — 50 שקופיות',
 'מצגת HTML מלאה לממשק עם מנהלי רכש ממשלתיים. 10 מודולים, יתרונות תחרותיים, מסלולי פריסה, תמחור. ניווט מקלדת + swipe.',
 '🎯', '/presale/index.html', 'blue',
 '[{"label":"HTML מלא"},{"label":"RTL · Heebo"},{"label":"מוכן להצגה","variant":"g"}]'::jsonb),
(2, '02 · ERD', 'ERD ומבנה מסד הנתונים',
 '4 דיאגרמות Mermaid: public core, Tenders CRM (25 טבלאות), eligibility ו-recruit. סיכום מלא של 69 הטבלאות ו-3 הסכמות.',
 '🗄️', 'https://claude.ai/artifact/NJonfGrPYuZsSCSEihAomB', 'teal',
 '[{"label":"69 טבלאות"},{"label":"Mermaid ERD"},{"label":"3 סכמות"}]'::jsonb),
(3, '03 · תכנית מיגרציה', 'תכנית מיגרציה ורכישה',
 '7 שלבים מקצה לקצה: Code → DB → Auth → Deploy → Handoff. פקודות pg_dump/restore, 8 env vars, לוח 14 יום, 10-item checklist.',
 '🔄', 'https://claude.ai/artifact/CyBoA1pMhMpJmvacwFTA2f', 'purple',
 '[{"label":"7 שלבים"},{"label":"14 ימים"},{"label":"לקוח חדש","variant":"a"}]'::jsonb),
(4, '04 · אבטחת מידע', 'ניתוח אבטחת מידע לממשלה',
 'רע"מ (סיווג ב''), ISO 27001:2022, חוק הגנת הפרטיות. מטריצת סיכונים R1–R10, הערכת מוכנות 14 תחומים, תכנית פעולה Q1–Q4 2027.',
 '🔒', 'https://claude.ai/artifact/JBK8XVJQRsdXautkVPuB46', 'red',
 '[{"label":"רע\"מ סיווג ב''"},{"label":"ISO 27001"},{"label":"GovCloud"}]'::jsonb),
(5, '05 · תכנית GCP', 'תכנית מעבר GCP + BigQuery',
 'מיגרציה מ-Vercel+Supabase ל-GCP me-west1 (ישראל). Cloud SQL, Firebase Auth, Cloud Run, BigQuery CDC. 12 שבועות, מטריצת סיכונים, תנאי מעבר.',
 '☁️', 'https://claude.ai/artifact/4w8jd8PF8NELgWXSYMdGku', 'green',
 '[{"label":"me-west1 ישראל"},{"label":"BigQuery"},{"label":"12 שבועות"},{"label":"Data Residency","variant":"g"}]'::jsonb);
