# הצעת מודול גיוס קונטקסטואלית — תכנית יישום

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** להציג טוסט פינתי חד-פעמי שמציע את מודול הגיוס (`/recruit`) כשהמשתמש מגיע למסך התוצאות של מחשבון תכ"ם / AI-ML / תצוגת הבריף, עם לינק עדין נשאר אחרי סירוב.

**Architecture:** רכיב משותף יחיד `<RecruitNudge source=.. />` שמנהל state ב-localStorage, מרנדר טוסט `fixed` פעם אחת ולינק עדין inline אחרי סירוב. מושתל בסוף שלושת מסכי התוצאות. ללא שינוי DB.

**Tech Stack:** React 19 + TS, react-router-dom v7 (`useNavigate`), CSS Modules, theme vars.

**Spec:** `docs/superpowers/specs/2026-12-24-recruit-nudge-design.md`

## Global Constraints
- כל תשובה/קוד בעברית ו-RTL; פונט Heebo; CSS Modules.
- אקסנט ורוד-סגול מקומי `#ec4899`→`#d946ef` (SmartItur); שאר הצבעים — theme vars בלבד.
- ללא שינוי DB; state ב-localStorage key `liba:recruitNudge` ∈ `unset | 'dismissed' | 'clicked'`.
- אין test runner בפרויקט — אימות פר-task הוא `npx tsc --noEmit` נקי + בדיקה חזותית. אין להוסיף תשתית בדיקות.
- כל שינוי UI מאומת ב-Playwright גם ב-390px לפני deploy.
- Deploy: push ל-`develop`, ואז **לעדכן את ה-alias** `calculator-git-develop-*` ל-deploy החדש (לא מתעדכן אוטומטית).

## Review Focus
- **localStorage חסום/זורק (מצב פרטי/הרשאות):** הקריאה/כתיבה ב-`try/catch` — כשל לא יקרוס את מסך התוצאות; ברירת מחדל = להתנהג כ-`unset` אך לא לשבור.
- **ערך לא-צפוי ב-key:** כל ערך שאינו `'dismissed'`/`'clicked'` נחשב `unset` (fallthrough בטוח).
- **unmount לפני תום ההשהיה:** ה-`setTimeout` חייב `clearTimeout` ב-cleanup של ה-effect (מניעת setState על רכיב מפורק).
- **מעבר קדימה/אחורה בוויזרד:** הרכיב מתמונט מחדש כשחוזרים לשלב התוצאות — מכונת המצבים מונעת טוסט חוזר אחרי `dismissed`/`clicked`.
- **ניווט מה-CTA:** שימוש ב-`useNavigate('/recruit')` (SPA) ולא `<a href>` (רענון מלא).

---

### Task 1: רכיב RecruitNudge (טוסט B + לינק עדין + מכונת מצבים)

**Files:**
- Create: `src/components/RecruitNudge.tsx`
- Create: `src/components/RecruitNudge.module.css`

**Interfaces:**
- Produces: `export function RecruitNudge(props: { source: 'takam' | 'aiml' | 'brief' }): JSX.Element | null`

- [ ] **Step 1: צור `RecruitNudge.module.css`** — סגנונות וריאציה B מהמוקאפ `public/mockups/recruit-nudge/index.html` (מחלקות `toast`, `recIcon`, `nTitle`, `nText`, `nActions`, `btnPrimary`, `btnGhost`, `closeX`, `gentle`): טוסט `position: fixed; bottom:20px; left:20px; z-index` גבוה, אנימציית `slideUp`, אקסנט ורוד-סגול ל-icon/CTA, `gentle` dashed ורוד inline. ב-`@media(max-width:560px)`: טוסט `left/right:3%`, כפתורים `width:100%`.

- [ ] **Step 2: כתוב את `RecruitNudge.tsx`** — חתימה לעיל. לוגיקה:
  - `useState<'unset'|'dismissed'|'clicked'>` מאותחל מקריאת localStorage ב-`try/catch` (ערך לא מוכר → `'unset'`).
  - `useState(false)` ל-`showToast`.
  - `useEffect`: אם המצב `'unset'` → `setTimeout(()=>setShowToast(true), 1500)`; החזר `clearTimeout` ב-cleanup.
  - helper `persist(v)` — כותב localStorage ב-`try/catch` + `setState(v)`.
  - `useNavigate()` ל-CTA.
  - רינדור: אם `'clicked'` → `return null`. אם `'dismissed'` → רק `div.gentle` (onClick → navigate). אם `'unset'`: `div.gentle` לא מוצג; אם `showToast` → הטוסט (CTA → `persist('clicked')` + `navigate('/recruit')`; × / "מאוחר יותר" → `persist('dismissed')`).
  - טקסט הטוסט: כותרת "נמשיך לגיוס?", גוף "מודול **SmartItur** יעזור לגייס את האנשים לפרויקט שהגדרת — סינון מועמדים חכם, השוואה וניהול תהליך." הלינק העדין: "💡 עדיין אפשר להיעזר במודול הגיוס שלנו ולחסוך זמן ←".

- [ ] **Step 3: אמת `npx tsc --noEmit` נקי (Exit 0).**

- [ ] **Step 4: Commit**
```bash
git add src/components/RecruitNudge.tsx src/components/RecruitNudge.module.css
git commit -m "feat(recruit-nudge): רכיב RecruitNudge — טוסט חד-פעמי + לינק עדין"
```

---

### Task 2: השתלה בשלושת מסכי התוצאות

**Files:**
- Modify: `src/modules/takam-calculator/Step4Results.tsx` (בסוף ה-JSX המוחזר)
- Modify: `src/modules/aiml-calculator/Step4AimlResults.tsx` (בסוף ה-JSX המוחזר)
- Modify: `src/modules/brief-generator/Step10Preview.tsx` (בסוף ה-JSX המוחזר; זהו שלב 12 "תצוגה מקדימה")

**Interfaces:**
- Consumes: `RecruitNudge` מ-Task 1.

- [ ] **Step 1: ייבא והשתל** `<RecruitNudge source="takam" />` כאלמנט האחרון בתוך האלמנט הגוטף שמוחזר מ-`Step4Results` (לפני סגירת ה-root). ודא שהוא בתוך זרימת התוכן כך שהלינק העדין יופיע בתחתית.

- [ ] **Step 2: אותו דבר ב-`Step4AimlResults`** עם `source="aiml"`.

- [ ] **Step 3: אותו דבר ב-`Step10Preview`** עם `source="brief"`.

- [ ] **Step 4: אמת `npx tsc --noEmit` נקי (Exit 0).**

- [ ] **Step 5: Commit**
```bash
git add src/modules/takam-calculator/Step4Results.tsx src/modules/aiml-calculator/Step4AimlResults.tsx src/modules/brief-generator/Step10Preview.tsx
git commit -m "feat(recruit-nudge): השתלת ההצעה בתוצאות תכ"ם/AI-ML/בריף"
```

---

### Task 3: אימות חי + deploy

**Files:** אין (אימות + deploy בלבד).

- [ ] **Step 1: push + alias.** `git push origin develop`; המתן ל-deploy `Ready`; `npx vercel alias set <latest> calculator-git-develop-tomersananes10-3173s-projects.vercel.app`; אמת שהבאנדל ב-alias תואם ל-deploy.

- [ ] **Step 2: Playwright חי (BYPASS/preview).** בדוק במחשבון תכ"ם: הגעה לשלב 4 → אחרי ~1.5ש' הטוסט מופיע בפינה; "מאוחר יותר" → טוסט נעלם, לינק עדין בתחתית; רענון → רק לינק עדין (לא טוסט). CTA → ניווט ל-`/recruit`. חזור על בדיקה מקוצרת ל-AI/ML (שלב 4) ולבריף (שלב 12).

- [ ] **Step 3: מובייל 390px** — הטוסט bottom-sheet, כפתורים רוחב מלא, 0 שגיאות קונסול.

- [ ] **Step 4: עדכן CLAUDE.md** — שורת היסטוריה + סקשן "שיחה אחרונה".

- [ ] **Step 5: Commit + push + alias** (אם היו שינויי אימות/תיעוד).
