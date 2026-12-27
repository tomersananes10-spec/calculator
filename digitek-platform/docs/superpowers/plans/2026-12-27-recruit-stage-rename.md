# שלבים מוצעים + עריכת שם בגיוס — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** לאפשר לכותב הגיוס לשנות שם של שלב מובנה (מפ"ל→"סינון ראשוני"), להסיר ולהוסיף שלבים — גם בוויזרד הפתיחה וגם בעורך השלבים.

**Architecture:** override שמות פר-גיוס ב-`stage_labels jsonb` על `recruit.tenders`. helper `stageLabel()` ב-stages.ts הוא מקור האמת; `buildPipeline` וכל הקוראים הישירים ל-`BUILTIN_LABEL` עוברים דרכו. הסרה/הוספה רוכבות על `disabled_stages`/`custom_stages` הקיימים.

**Tech Stack:** React 19 + TS, Supabase (schema `recruit`, digitek-dev `ildwyncxoytvallkrqjo`).

**Spec:** [docs/superpowers/specs/2026-12-27-recruit-stage-rename-design.md](../specs/2026-12-27-recruit-stage-rename-design.md)

## Global Constraints
- כל טקסט UI בעברית, RTL. צבעי theme בלבד (`var(--*)`).
- rename **ויזואלי בלבד** — ה-key (`mapal`) לא משתנה, רק התצוגה.
- override פר-גיוס (על ה-tender), לא גלובלי.
- אין unit tests למודול recruit → verification = `npx tsc --noEmit` + Playwright (מאחורי auth → QA סופי ע"י המשתמש).
- מודול recruit ניגש ל-DB דרך `supabaseRecruit` (proxy, schema `recruit`).

## Review Focus
- **שם ריק אחרי עריכה** → לא לשמור ריק; fallback לשם המקורי (`labels[key]` לא נכתב / נמחק). מכוסה ב-Task 2+3.
- **הסרת כל השלבים** → גיוס בלי שלב פעיל. ולידציה ≥1 שלב לפני "פתח את הגיוס". Task 2.
- **גיוס קיים (stage_labels = null/חסר)** → `buildPipeline` ו-`stageLabel` חייבים לטפל ב-`undefined`/`{}`. migration עם `default '{}'`. Task 1.
- **סכום משקולות ≠ 100%** → כבר קיים `wSum` validation; לשמר אחרי השכתוב. Task 2.
- **custom stage מהוויזרד בלי scoring** → ברירת מחדל `passfail`+`gate` חוקית ונפתחת בעורך השלבים. Task 2.

---

### Task 1: תשתית — migration + type + helper + החלה בכל הקוראים

**Files:**
- Migration (via Supabase MCP `apply_migration`, schema recruit)
- Modify: `src/modules/recruit/types.ts` — `Tender`
- Modify: `src/modules/recruit/lib/stages.ts` — `stageLabel` + `buildPipeline`
- Modify: `src/modules/recruit/hooks/useData.ts` — קריאת buildPipeline
- Modify: `src/modules/recruit/pages/HomePage.tsx:16` (`plainLabel`), `RecruitApp.tsx`, `SummaryPage.tsx`, `StagesEditorPage.tsx` (×4), `CustomStagePage.tsx:137` — קוראי `BUILTIN_LABEL`

**Interfaces:**
- Produces: `stageLabel(key: string, labels?: Record<string,string>): string` — מחזיר `labels?.[key] ?? BUILTIN_LABEL[key] ?? key`.
- Produces: `buildPipeline(customStages, disabled, labels?)` — חתימה מורחבת בפרמטר שלישי אופציונלי; שלב מובנה מקבל `label` = אימוג'י מ-`BUILTIN_STAGES` + `stageLabel(key, labels)`.
- Produces: `Tender.stage_labels: Record<string, string>`.

- [ ] **Step 1:** migration `recruit`: `alter table recruit.tenders add column if not exists stage_labels jsonb not null default '{}'::jsonb;` — דרך `apply_migration` (project `ildwyncxoytvallkrqjo`). בחר מספר פנוי (בדוק `list_migrations`/`supabase/migrations/` — ככל הנראה `057`+ בשורש או הבא בתיקיית recruit).
- [ ] **Step 2:** אמת ב-`execute_sql`: `select column_default from information_schema.columns where table_schema='recruit' and table_name='tenders' and column_name='stage_labels'` → `'{}'::jsonb`.
- [ ] **Step 3:** `types.ts` — הוסף `stage_labels: Record<string, string>` ל-`Tender`.
- [ ] **Step 4:** `stages.ts` — הוסף `export function stageLabel(key, labels?)`; הרחב `buildPipeline` בפרמטר `labels?` והחל על `label` של ענפי `builtin` (שמור את האימוג'י מ-`b.label`, החלף רק את הטקסט — או הרכב `${emoji} ${stageLabel(b.key, labels)}`; חלץ אימוג'י מ-`BUILTIN_STAGES` לשדה נפרד אם צריך).
- [ ] **Step 5:** `useData.ts` — העבר `tender?.stage_labels` כפרמטר שלישי לכל קריאות `buildPipeline`. גם `HomePage`/`RecruitApp`/`StagesEditorPage` שקוראים `buildPipeline` ישירות.
- [ ] **Step 6:** החלף 6 קריאות `BUILTIN_LABEL[...]` הישירות ב-`stageLabel(key, tender?.stage_labels)` (HomePage `plainLabel`, StagesEditorPage ×4, CustomStagePage). היכן שאין `tender` בהישג יד — העבר `labels` כ-prop או קרא מ-`data.tender`.
- [ ] **Step 7:** `npx tsc --noEmit` — Exit 0.
- [ ] **Step 8:** Commit — `feat(recruit): תשתית stage_labels + helper stageLabel (שמות שלבים מותאמים)`.

---

### Task 2: שלב 4 בוויזרד — רשימת שלבים עם rename/remove/add/weight (וריאציה A)

**Files:**
- Modify: `src/modules/recruit/pages/HomePage.tsx` — `NewTenderWizard`, שלב 4 (`step === 4`) + `create()`

**Interfaces:**
- Consumes: `stageLabel`, `BUILTIN_STAGES`, `Tender.stage_labels` (Task 1).

- [ ] **Step 1:** הוסף state ל-wizard: `stageLabels: Record<string,string>` (ריק), `disabledKeys: string[]` (ריק), `extraStages: {name:string;icon:string}[]` (שלבים שנוספו). ברירת המחדל של `stage_weights` נשמרת (`wMapal/wTests/wIv`).
- [ ] **Step 2:** שכתב את גוף `step === 4` לרשימה (וריאציה A): שורה לכל שלב מובנה **פעיל** (`BUILTIN_STAGES` פרט ל-`disabledKeys`) — אייקון · שם עם ✎ (לחיצה→input inline; שמירה ל-`stageLabels[key]`, ריק→מחיקת המפתח) · שדה משקל **רק** ל-`mapal`/`tests`/`interviews` (ממופה ל-`wMapal`/`wTests`/`wIv`), לאחרים תגית "שער"/"—" · 🗑 (מוסיף ל-`disabledKeys`). שורות `extraStages` עם שם+🗑. "➕ הוסף שלב" → מוסיף ל-`extraStages` (שם "שלב חדש", אייקון `🧩`). סכום משקולות + אזהרת ≠100% כמו היום.
- [ ] **Step 3:** ולידציה — כפתור "פתח את הגיוס" חסום אם `activeBuiltins.length + extraStages.length < 1` או `wSum !== 100` (קיים).
- [ ] **Step 4:** עדכן `create()` — ב-insert ל-`tenders` הוסף `stage_labels: stageLabels`, `disabled_stages: disabledKeys`. אחרי יצירת ה-tender, לכל `extraStages` → `insert custom_stages` עם `{tender_id, name, icon, scoring:'passfail', gate:true, weighted:false, attach_file:true, has_notes:true, after_key:'interviews', ord:i, criteria:[], weight:0, threshold:70}`.
- [ ] **Step 5:** `npx tsc --noEmit` — Exit 0.
- [ ] **Step 6:** אם Playwright זמין — אמת רשימת שלבים, rename inline, הסרה, הוספה, מובייל 390px. אחרת תעד לבדיקת המשתמש.
- [ ] **Step 7:** Commit — `feat(recruit): שלב 4 בוויזרד — עריכת שם/הסרה/הוספת שלבים (וריאציה A)`.

---

### Task 3: עורך השלבים — עפרון ✎ לשלב מובנה (עריכה מאוחרת)

**Files:**
- Modify: `src/modules/recruit/pages/StagesEditorPage.tsx`

**Interfaces:**
- Consumes: `stageLabel`, `Tender.stage_labels` (Task 1).

- [ ] **Step 1:** הוסף `✎` ל-`seNode` של שלב מובנה (ליד ה-🗑 הקיים; כיום `✎` רק ל-custom). state `renameKey: string | null` + `renameVal: string`.
- [ ] **Step 2:** לחיצה על ✎ → input inline (או modal קטן) עם `stageLabel(key, tender.stage_labels)`. שמירה → `update tenders set stage_labels = {...stage_labels, [key]: val.trim()}` (ריק→מחק מפתח) `.eq('id', tender.id)` → `data.reload()`.
- [ ] **Step 3:** ודא שהתצוגה בעורך (`it.label`, הסתרה/החזרה) משתמשת ב-`stageLabel` (מ-Task 1) כך שהשם המותאם מופיע.
- [ ] **Step 4:** `npx tsc --noEmit` — Exit 0.
- [ ] **Step 5:** Commit — `feat(recruit): עפרון עריכת שם לשלב מובנה בעורך השלבים`.

---

## הערות ביצוע
- כל שלבי ה-commit = commit **+ sync** ל-develop (מונח המשתמש), ועדכון alias develop לדפלוי החדש.
- בסיום: עדכון שורת היסטוריה + "שיחה אחרונה" ב-CLAUDE.md.
- QA סופי ע"י המשתמש בפריוויו (המודול מאחורי login).
