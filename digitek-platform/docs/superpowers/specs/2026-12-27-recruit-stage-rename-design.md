# תכנון — שלבים מוצעים + עריכת שם בגיוס (SmartItur / recruit)

**תאריך**: 27.12.2026 · **סטטוס**: ממתין לאישור

## כוונה ולמה
השלבים בגיוס (מפ"ל / מבחנים / ראיונות / תנאי סף...) מוצגים היום כקבועים עם שמות קשיחים. "מפ"ל" הוא מונח פנים-ארגוני — HR או משרד אחר לא בהכרח מכירים אותו. המשתמש רוצה שהשלבים יהיו **הצעה** שהכותב מתאים: לשנות שם, להסיר, או להוסיף — "אם לא את זה אז מה כן, הכותב מחליט" — וחייב להישאר לפחות שלב אחד.

## מטרות
- עריכת שם לכל שלב מובנה (עפרון ✎), פר-גיוס.
- העריכה זמינה **גם בוויזרד הפתיחה (שלב 4)** וגם **אחר כך** ב"עורך השלבים".
- השם המותאם מוצג בכל המודול (תפריט, מסכים, סיכום).
- הצגת השלבים כ"הצעה" ברורה שאפשר להתאים (הסר/הוסף — על תשתית קיימת).

## לא-מטרות
- שינוי הלוגיקה מאחורי שלב מובנה — rename הוא **ויזואלי בלבד**. "מפ"ל"→"סינון ראשוני" עדיין מפעיל את `MapalPage` ואת אותה לוגיקת ניקוד.
- ברירת מחדל גלובלית לכל הגיוסים (ה-override הוא פר-גיוס — ראה החלטות).
- הגדרת ניקוד מלאה (scoring/criteria) בתוך הוויזרד — נשאר בעורך השלבים.

## אנטי-מטרה
- גיוס בלי אף שלב פעיל. חייב להישאר ≥1.

## גישה שנבחרה
**גישה 1, וריאציה A** (אושרו ע"י המשתמש במוקאפ [public/mockups/recruit-stages/](../../../public/mockups/recruit-stages/index.html)): עריכה inline במסך המשקולות הקיים (שלב 4), בסגנון "רשימה שקטה" — כל שלב שורה: אייקון · שם (✎ ב-hover) · משקל · 🗑. "➕ הוסף שלב" למטה.
חלופות שנדחו: B (כרטיסים — יפה אך ארוך), C (הצעה מודגשת עם toggle — מסך משקולות נפרד, overhead).

## מבנה DB
עמודה חדשה על `recruit.tenders`:
```sql
alter table recruit.tenders add column stage_labels jsonb not null default '{}'::jsonb;
-- מפתח = key של שלב מובנה, ערך = שם מותאם. לדוגמה: {"mapal":"סינון ראשוני"}
```
- **rename** → `stage_labels`. **הסרה** → `disabled_stages` (קיים). **הוספה** → `custom_stages` (קיים). **משקל** → `stage_weights` (קיים).
- migration במספר הבא (`049`+ בתיקיית recruit — לבדוק מספר פנוי). RLS: `tenders_write` הקיים (admin) כבר מכסה UPDATE.

## מה משתנה (קבצים)
1. **[lib/stages.ts](../../../src/modules/recruit/lib/stages.ts)** — helper חדש `stageLabel(key, labels)` שמחזיר `labels[key] ?? BUILTIN_LABEL[key]`. `buildPipeline` מקבל פרמטר `labels` ומחיל על ה-`label` של שלבים מובנים (שומר אימוג'י מ-`BUILTIN_STAGES`, מחליף טקסט).
2. **[types.ts](../../../src/modules/recruit/types.ts)** — `Tender.stage_labels: Record<string,string>`.
3. **[hooks/useData.ts](../../../src/modules/recruit/hooks/useData.ts)** — `buildPipeline` נקרא עם `tender.stage_labels`.
4. **6 קוראים ל-BUILTIN_LABEL ישירות** (HomePage `plainLabel`, StagesEditorPage ×4, CustomStagePage) → עוברים ל-`stageLabel(key, tender.stage_labels)`.
5. **[pages/HomePage.tsx](../../../src/modules/recruit/pages/HomePage.tsx)** — שלב 4 בוויזרד (`NewTenderWizard`) משוכתב לרשימת שלבים (וריאציה A): rename inline (state מקומי `stageLabels`), 🗑 (מוסיף ל-`disabledKeys`), ➕ הוסף שלב (שם בלבד → נוצר `custom_stage` בסיסי ב-`create()`), משקל למשוקללים. `create()` שומר `stage_labels` + `disabled_stages` על ה-tender.
6. **[pages/StagesEditorPage.tsx](../../../src/modules/recruit/pages/StagesEditorPage.tsx)** — כפתור ✎ חדש על צומת שלב מובנה → עריכת שם inline → `update tenders set stage_labels`.

## החלטות שקיבלתי (calls שלי — תקן אם לא מתאים)
1. **פר-גיוס, לא גלובלי** — `stage_labels` על ה-tender, עקבי עם `disabled_stages`/`custom_stages`. כל גיוס שם משלו; גיוס חדש מתחיל עם ברירות המחדל ("מפ"ל").
2. **"הוסף שלב" בוויזרד = שם בלבד** — נוצר `custom_stage` עם ברירת מחדל (עבר/לא-עבר + שער), וההגדרה המלאה (ניקוד/נושאים) נעשית אחר כך ב"עורך השלבים". שומר את הוויזרד קליל.
3. **משקל רק לשלבים המשוקללים** (מפ"ל/מבחנים/ראיונות + custom weighted). לתנאי-סף/ממליצים/סיכום — שורה עם שם ניתן-לעריכה אבל בלי שדה משקל (תגית "שער"/"—"). סכום המשקולות = 100% על המשוקללים בלבד (כמו היום).
4. **rename ויזואלי בלבד** — ה-key נשאר (`mapal`), רק התצוגה משתנה.

## מה נשאר לבונה
- בחירת מספר migration פנוי בתיקיית recruit.
- אייקון ברירת מחדל לשלב מותאם שנוצר מהוויזרד.
- ולידציה: ≥1 שלב פעיל לפני "פתח את הגיוס".
- אימות: `tsc` + Playwright (desktop + 390px) — מאחורי auth, לכן QA סופי ע"י המשתמש בפריוויו.
