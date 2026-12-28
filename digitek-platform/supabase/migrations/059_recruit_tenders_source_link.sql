-- 059: link a recruit tender back to the LIBA process it was born from
-- (takam/aiml calculation, brief, or a knowledge-hub journey). Lets the global
-- "active recruitment" reminder show WHICH recruitment and WHERE it came from.
-- Backward-compatible: existing rows get source_label='' and null kind/id.

alter table recruit.tenders
  add column if not exists source_kind  text,
  add column if not exists source_id    uuid,
  add column if not exists source_label text not null default '';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'recruit_tenders_source_kind_chk'
  ) then
    alter table recruit.tenders
      add constraint recruit_tenders_source_kind_chk
      check (source_kind is null or source_kind in ('takam','aiml','brief','journey'));
  end if;
end $$;

comment on column recruit.tenders.source_kind  is 'LIBA origin: takam | aiml | brief | journey (null = created directly in recruit)';
comment on column recruit.tenders.source_id    is 'Optional id of the originating LIBA entity (calculation/brief/journey_step) when it was already saved';
comment on column recruit.tenders.source_label is 'Human label of the originating process, e.g. חישוב תכ"ם: מנהל מוצר';
