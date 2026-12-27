-- 057 — recruit: שמות מותאמים לשלבים מובנים, פר-גיוס
-- מאפשר לכותב הגיוס לשנות שם של שלב מובנה (למשל "מפ"ל" → "סינון ראשוני")
-- בלי לשנות את ה-key/הלוגיקה. override ויזואלי בלבד, עקבי עם disabled_stages.
-- key של שלב מובנה (hr/mapal/tests/interviews/references/summary) → שם לתצוגה.

alter table recruit.tenders
  add column if not exists stage_labels jsonb not null default '{}'::jsonb;
