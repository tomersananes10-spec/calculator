# CLAUDE.md — הוראות עבודה לפרויקט LIBA

> קרא קובץ זה לפני כל פעולה. אל תשנה רכיבים ללא אישור מפורש.
> **כל תשובה חייבת להיות בעברית.**

> **📍 מיקום עבודה:** `C:\Users\tomer\tools\dev\CLAUDE_CODE_TOMER` (תיקייה לא-מסונכרנת).
> **אל תעבוד מ-OneDrive / Desktop / Downloads או כל תיקייה מסונכרנת** — סנכרון של node_modules (167K+ קבצים) תקע את המחשב. אם קובצי `.git` מועתקים מ-OneDrive הם מגיעים עם attribute של ReadOnly; נקה אותו (`attrib -R` / PowerShell) לפני git/build.

## 0. מפת פרויקטים — PROJECTS/

בתיקייה [PROJECTS/](PROJECTS/_INDEX.md) יש קובץ תפעולי לכל פרויקט (LIBA, COE-HUB, COE-RECRUIT, TRIPSHARE, ELIGIBILITY, MASTER-CONTRACTORS).
**הנוהל המחייב**: כשתומר אומר "עבוד על X" — קרא קודם את `PROJECTS/X.md` (ומשם את ה-CLAUDE.md של אותו פרויקט). **בסוף כל סשן** — הוסף שורה ליומן בקובץ הפרויקט שנגעת בו (תאריך · מה נעשה · צעד הבא). הקובץ הזה (CLAUDE.md) ממשיך לשמש את LIBA עצמה.

**תקן "ארכיטקטורה מלאה" (19.08.2026, מוגדר ב-`PROJECTS/_INDEX.md`)**: כל מערכת חיה — וכל מערכת חדשה מיום 1 — חייבת: (1) ריפו GitHub פרטי, (2) deploy אוטומטי מ-push דרך Vercel git connect, (3) Supabase עם RLS (סכמה פר-אפליקציה בעולם COE), (4) env vars בכל סביבות Vercel, (5) תיעוד CLAUDE.md + PROJECTS/. נכון להיום עומדות בתקן: LIBA, COE Hub, COE Recruit.

---

## 1. מהי המערכת

**LIBA** — כלי פנים-ארגוני לניהול רכש ממשלתי, כולל:
- מחשבון תכ"ם (תקן כוח מקצועי) — הכלי המרכזי
- מחולל בריפים (Brief Generator) — wizard של 10 שלבים ליצירת מסמכי דרישה
- רובד 5 — ניהול שירותים מאושרים לרכישה
- דשבורד ניהולי מרכזי עם סטטיסטיקות אמיתיות
- ניהול ספקים, פרויקטים, אישורים (stubs — בפיתוח)

---

## 2. URLs

| סביבה | כתובת |
|--------|--------|
| Production (main) | `https://calculator-ashen-delta-32.vercel.app` |
| Preview (develop) | `https://calculator-git-develop-tomersananes10-3173s-projects.vercel.app` |

---

## 3. Stack טכנולוגי

| שכבה | טכנולוגיה |
|------|-----------|
| Frontend | React 19 + TypeScript + Vite 8 |
| Routing | react-router-dom v7 (SPA) |
| Styling | CSS Modules + theme.css (משתני CSS גלובליים) |
| Auth | Supabase Auth (Google OAuth + Email/Password) |
| Database | Supabase PostgreSQL + RLS |
| Storage | Supabase Storage (avatars, logos buckets) |
| API Proxy | Vercel Serverless Functions (`/api/`) |
| AI | Gemini 2.5 Flash (דרך `/api/ai-advisor`) |
| Deploy | Vercel — branch `develop` → preview, `main` → production |
| Export | docx (Word), html2pdf, xlsx |

### Environment Variables
```
VITE_SUPABASE_URL          # Supabase project URL
VITE_SUPABASE_ANON_KEY     # Supabase anon key
VITE_BYPASS_AUTH=true       # (dev only) עוקף auth עם mock user
GEMINI_API_KEY              # (server-side) עבור AI advisor
```

---

## 3. מבנה הפרויקט

```
CLAUDE_CODE_TOMER/
├── digitek-platform/              ← הפרויקט הראשי (React)
│   ├── src/
│   │   ├── App.tsx                ← Router — כל ה-routes
│   │   ├── components/
│   │   │   ├── AppLayout.tsx      ← Layout עם Sidebar + Topbar
│   │   │   ├── Sidebar.tsx        ← תפריט צד
│   │   │   ├── Topbar.tsx         ← בר עליון
│   │   │   └── ProtectedRoute.tsx ← Auth guard
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx      ← דף הבית — כרטיסי מודולים + סטטיסטיקות
│   │   │   ├── Calculator.tsx     ← wrapper למחשבון תכ"ם
│   │   │   ├── BriefGenerator.tsx ← wrapper לויזרד בריפים
│   │   │   ├── Login.tsx          ← דף כניסה
│   │   │   ├── Profile.tsx        ← פרופיל + העלאת תמונה
│   │   │   ├── Admin.tsx          ← פאנל ניהול
│   │   │   ├── Roved5Page.tsx     ← רובד 5
│   │   │   ├── ApprovalsPage.tsx  ← אישורים (stub)
│   │   │   ├── SuppliersPage.tsx  ← ספקים (stub)
│   │   │   └── ProjectsPage.tsx   ← פרויקטים (stub)
│   │   ├── modules/
│   │   │   ├── takam-calculator/  ← מחשבון תכ"ם (4 שלבים)
│   │   │   │   ├── TakamCalculator.tsx  ← Wizard ראשי
│   │   │   │   ├── Step1Setup.tsx       ← הגדרות (לקוח, פרויקט, גודל)
│   │   │   │   ├── Step2Roles.tsx       ← בחירת תפקידים
│   │   │   │   ├── Step3Mix.tsx         ← תמהיל ו-matching
│   │   │   │   ├── Step4Results.tsx     ← תוצאות + ייצוא
│   │   │   │   ├── AiAdvisorModal.tsx   ← יועץ AI
│   │   │   │   ├── HistoryPanel.tsx     ← פאנל היסטוריית חישובים
│   │   │   │   ├── ShareDialog.tsx      ← דיאלוג שיתוף
│   │   │   │   ├── calc.ts             ← לוגיקת חישוב (אסור לשנות ללא אישור)
│   │   │   │   ├── data.ts             ← טבלאות תעריפים
│   │   │   │   ├── types.ts            ← טיפוסים
│   │   │   │   ├── useCalculator.ts    ← hook ראשי
│   │   │   │   └── useCalculationHistory.ts ← שמירה/טעינה מ-Supabase
│   │   │   ├── brief-generator/   ← מחולל בריפים (10 שלבים)
│   │   │   │   ├── BriefWizard.tsx      ← Wizard ראשי
│   │   │   │   ├── Step1-Step10*.tsx    ← שלבי הויזרד
│   │   │   │   ├── briefAIHelper.ts     ← עזר AI למילוי שדות
│   │   │   │   ├── briefData.ts         ← נתוני ברירת מחדל
│   │   │   │   ├── types.ts             ← טיפוסים
│   │   │   │   └── wordExport.ts        ← ייצוא ל-Word
│   │   │   ├── aiml-calculator/    ← מחשבון AI/ML (3.16) — ויזרד 4 שלבים
│   │   │   │   ├── AimlCalculator.tsx   ← ויזרד ראשי
│   │   │   │   ├── Step1AimlSetup.tsx   ← שם פרויקט + משרד
│   │   │   │   ├── Step2AimlSelect.tsx  ← בחירת תוצרים (16 כרטיסים)
│   │   │   │   ├── Step3AimlSizing.tsx  ← גודל וכמויות (size pills + qty)
│   │   │   │   ├── Step4AimlResults.tsx ← תוצאות + סיכום מע"מ
│   │   │   │   ├── data.ts             ← 16 פריטים × 3 גדלים + תיאורי תכולות
│   │   │   │   ├── calc.ts             ← חישוב סה"כ
│   │   │   │   ├── useAimlCalculator.ts ← reducer + localStorage + currentStep
│   │   │   │   └── types.ts            ← AimlItem, AimlEntry, AimlStep
│   │   │   └── roved5/             ← רובד 5 — שירותים מאושרים
│   │   │       ├── Roved5.tsx           ← רשימה + חיפוש
│   │   │       ├── ServiceCard.tsx      ← כרטיס שירות
│   │   │       ├── ServiceModal.tsx     ← מודל פרטים
│   │   │       └── roved5AI.ts          ← חיפוש AI
│   │   ├── lib/
│   │   │   └── supabase.ts        ← Supabase client init
│   │   ├── hooks/
│   │   │   ├── useAuth.ts         ← auth + BYPASS_AUTH + admin check
│   │   │   └── useBriefs.ts       ← CRUD בריפים
│   │   ├── data/
│   │   │   ├── briefTemplates.ts  ← תבניות בריפים
│   │   │   ├── clusters.ts        ← אשכולות שירותים
│   │   │   └── roved5Services.json ← נתוני רובד 5
│   │   └── styles/
│   │       └── theme.css          ← משתני CSS גלובליים
│   ├── supabase/migrations/       ← מיגרציות DB
│   └── vite.config.ts
├── api/
│   └── ai-advisor.ts              ← Vercel serverless — proxy ל-Gemini
├── vercel.json                     ← Vercel config (build, rewrites)
├── dashboard.html                  ← (legacy) דף HTML ישן
├── takam-calculator.html           ← (legacy) מחשבון HTML ישן
├── calculator.html                 ← (legacy) מחשבון בסיסי ישן
└── CLAUDE.md                       ← הקובץ הזה
```

---

## 4. Routes (App.tsx)

| Route | דף | סטטוס |
|-------|----|-------|
| `/` | Dashboard | עובד |
| `/calculator` | מחשבון תכ"ם | עובד |
| `/aiml-calculator` | מחשבון AI/ML (3.16) | עובד |
| `/briefs` | מחולל בריפים | עובד |
| `/brief-generator` | מחולל בריפים (alias) | עובד |
| `/layer5` | רובד 5 | עובד |
| `/approvals` | אישורים | stub |
| `/suppliers` | ספקים | stub |
| `/projects` | פרויקטים | stub |
| `/profile` | פרופיל משתמש | עובד |
| `/admin` | פאנל ניהול | עובד |
| `/login` | כניסה | עובד |

---

## 5. Supabase — טבלאות ו-RLS

### טבלאות עיקריות:
- `profiles` — פרטי משתמש (full_name, company, phone, address, logo_url)
- `calculations` — חישובי תכ"ם (is_draft, current_step, data JSON)
- `calculation_shares` — הרשאות שיתוף (view/edit)
- `briefs` — בריפים שמורים
- `admins` — טבלת admin

### RPC Functions:
- `check_is_admin()` — בדיקת admin (SECURITY DEFINER)
- `admin_get_all_profiles()` — שליפת כל הפרופילים לפאנל admin

### Storage Buckets:
- `avatars` — תמונות פרופיל
- `logos` — לוגואים של חברות

---

## 6. כללי עיצוב — לא לשנות ללא אישור

### משתני CSS (מוגדרים ב-theme.css :root)
```css
/* Primary - Blue */
--primary / --primary-light / --primary-bg / --primary-dark
/* Legacy aliases */
--teal / --teal2 / --teal3 / --teal-pale / --teal-mid
/* Neutrals */
--navy / --slate / --text / --text2 / --text3 / --bg / --surface / --border / --border2
/* Status */
--green / --red / --amber  (+  --green-bg / --red-bg / --amber-bg)
/* Layout */
--radius: 12px / --sidebar-w: 260px
```

### כללים מחייבים:
- תמיד להשתמש במשתני CSS — אין קידוד צבעים ישיר
- פונט: **Heebo** בלבד
- כיוון: **RTL**, עברית
- Styling: **CSS Modules** (קובץ `.module.css` ליד כל component)
- הטופבר והסיידבר אחידים בכל הדפים — לא לשנות ללא אישור מפורש

---

## 7. רכיבים שאסור לשנות ללא אישור

- מבנה Sidebar + Topbar
- משתני CSS ב-`:root` (theme.css)
- לוגיקת חישוב ב-`calc.ts`
- טבלאות תעריפים ב-`data.ts`
- Routes ב-`App.tsx`

---

## 8. איך לעבוד נכון בכל שיחה

1. קרא קובץ זה תחילה — זה נותן לך את כל ההקשר
2. **אל תסרוק את כל הקוד בתחילת שיחה** — סמוך על מה שכתוב כאן
3. לפני שינוי קובץ — הודע מה בדיוק אתה משנה
4. לאחר שינוי — עדכן את סקשן "שיחה אחרונה" למטה
5. **כל תשובה בעברית**
6. **בדיקת באגים**: אבחן והצג — חכה לאישור לפני שינוי קוד
7. **אל תחליף תשתיות** (API, מודלים, שירותים) ללא אישור מפורש
8. **UI/UX ברמה הכי גבוהה — תמיד**: אחרי כל שינוי שמשפיע על הממשק, ודא שהפריסה נשארת מאוזנת — `grid-template-columns` תואם למספר האריחים, אין חורים ריקים, יישור/spacing/responsive עובדים. הסרת אריח מ-grid של 4 → עדכן ל-3. הוספת אלמנט → ודא שלא דחס/שבר אחרים. דאגה לפרטים הוויזואליים היא חלק מהעבודה — לא צריך תזכורת מהמשתמש.

---

## 9. היסטוריית פיתוח

> היומן המלא (טבלת ההיסטוריה + סיכומי כל הסשנים הקודמים) עבר ל-[docs/CLAUDE-history.md](docs/CLAUDE-history.md) כדי לקצר את הקובץ הזה שנטען בכל שיחה. **הוסף שורות יומן חדשות שם.**

## 10. שיחה אחרונה

> **תאריך**: 01.01.2027
> **נושא**: בר ניווט אחיד בליבה — פירורי־לחם + כפתור חזרה דינמי (brainstorming → מוקאפים → spec → plan → Native execution)

### מה קרה
1. **בר ניווט אחיד** (פירורי־לחם + כפתור חזרה דינמי): תומר ביקש שבכל מסך יהיה ברור איפה הוא ואיך חוזר. אחרי 3 מוקאפים בחר **שילוב ב'+ג'**. מומש בר אחד ב-`AppLayout` (פירורים נגזרים מ-route + כפתור חזרה לאב). 4 משימות, כל אחת עם טסטים. אומת חי ב-Playwright (מחשב + מובייל 390px).
2. **כרטיס "התיקיות שלי" בפרופיל**: תומר שמר חישוב לפרויקט ושאל איפה רואים תיקיות. דף הפרויקטים (`/projects`) קיים אבל הקישור בסיידבר מכובה. לבקשתו הוספתי קישור **בתוך דף הפרופיל** (לא בתפריט) — כרטיס חדש שמוביל ל-`/projects`.
3. **שני השינויים עלו לפרודקשן** (מוזגו ל-main, `9fc0b5d`). במהלך ההעלאה develop התקדם ע"י סשן אחר (טבלת ההיסטוריה עברה ל-[docs/CLAUDE-history.md](docs/CLAUDE-history.md)) — פתרתי את ההתנגשויות ושמרתי את ה-WIP של תומר בגיבוי.

### נותר
- [ ] אישור חזותי של תומר לכרטיס הפרופיל (הדפדפן האוטומטי ננעל — אומת מבנית בלבד).
- [ ] פאזה 2 (אופציונלי): שילוב שלבי האשפים בפירור הניווט (כפתור = "שלב קודם").
- [ ] **גיבוי WIP של תומר**: `git stash list` → `stash@{0}: nav-rebase2`. למחוק (`git stash drop`) אחרי שתומר יוודא שהקבצים שלו תקינים.

### לקח
- **הבר in-flow, לא sticky** — כל overflow≠visible על אב שובר `position:sticky` של צאצאים (לקח 06.08, מתועד ב-CSS).
- **להעלאה לפרודקשן עם עץ עבודה מלוכלך**: לעבוד בתיקיית-עבודה זמנית נפרדת (worktree) + לשמור את ה-WIP של המשתמש בגיבוי — לא לגעת בקבצים שלו.

---

## (היסטוריית שיחה קודמת — 30.12.2026)

> **תאריך**: 30.12.2026
> **נושא**: מרכז הידע — תיקון סופי של כשלי Gemini + סידור הכפתורים הצפים (StretchFab). שניהם חיים בפרודקשן.

### מה קרה (לפי סדר, פירוט מלא בשורות ההיסטוריה 29–30.12)
1. **מרכז הידע — באג "לא הצלחתי לפענח JSON מ-Gemini"**: 3 סבבים. סבב 1 (29.12): `responseSchema` + ניקוי מירכאות (תכ״ם) + `thinkingBudget:0`. סבב 2: `maxOutputTokens:8192` נגד חיתוך. **סבב 3 — השורש האמיתי (30.12)**: אבחון שיטתי חי מול Gemini (vitest זמני) חשף ש-**ה-`responseSchema` עצמו** גרם ל-degeneration loop (Gemini נכנס ללולאת קשקוש אינסופית בשדה title עד MAX_TOKENS). בדיקת A/B: עם schema 4/6 כשל, בלי 20/20 הצלחה. **הסרתי את responseSchema**; escaping המירכאות נפתר ע"י ניקוי הפרומפט; נוסף `extractJsonObject` + **retry עד 3**. אומת 20/20 חי. **מוזג לפרודקשן**.
2. **כפתורים צפים חופפים בפינה**: אחרי 3 מוקאפים ([public/mockups/floating-fabs/](digitek-platform/public/mockups/floating-fabs/)) נבחר **אפשרות ג' מאוחדת** — רכיב `StretchFab` משותף (עיגול שנמתח לכמוסה כמו הבועה הסגולה), מוערמים ב-lanes: autofill(20)·advisor(84)·גיוס(148)·nudge(212). RecruitReminder **מודע-לנתיב**. הוחל בכל המסכים. **אומת ("מקסים") → מוזג לפרודקשן**.

### לקח מרכזי (נשמר לזיכרון)
- **structured-output של Gemini (`responseSchema`) עם סכמות מקוננות יכול לגרום degeneration loops** — `responseMimeType:'application/json'` לבד + prompt נקי + retry יציבים יותר. רלוונטי לכל קריאת Gemini (roved5, autofill, recruit cvExtract). [[gemini-response-schema-loops]]
- **ה-alias של develop (`calculator-git-develop-*`) נתקע כל push** — צריך `npx vercel alias set <latest-preview> <alias>` ידנית אחרי כל דפלוי. (ה-alias של **main** התעדכן אוטומטית.)

---

> סשנים קודמים מלאים: [docs/CLAUDE-history.md](docs/CLAUDE-history.md).

## 11. עדיפויות פיתוח

✅ **Tenders CRM — כל 6 הפאזות הסתיימו (5+6.06.2026)**

QA פעולות מומלצות מהמשתמש:
1. צור הליך חדש דרך `/tenders/new`
2. עבור את כל 12 השלבים מקצה לקצה — בדוק שכל אקציה עובדת
3. בדוק את הדשבורד ב-`/tenders/dashboard` שמציג נתונים נכונים
4. בדוק `/vendor-portal` (דורש שיוך כ-persona vendor להליך)

עדיפויות פיתוח עתידיות (אחרי QA):

### 📧 שיפורי גוף המייל (נדחה ל-15.06+)
תזכורת: המייל עובד אבל יש מקום לשיפור תוכן. לשפר כאשר יש דקות פנויות:
1. [ ] **תרגום `request_type` לעברית** — כרגע מופיע "budget_approval" באנגלית כקוד טכני. צריך לפי `REQUEST_TYPE_LABELS` ב-`ApprovalRequestModal.tsx`. הקובץ: [api/notifications/dispatch.ts](api/notifications/dispatch.ts) (פונקציה `buildHtmlBody`, שורה ~82 — משתנה `reqType`)
2. [ ] **שם השולח** — לשנות מ-`LIBA — מכרזים` ל-`דיגיטק - מורשי חתימה` (או מה שהמשתמש יחליט) דרך env var `RESEND_FROM` ב-Vercel
3. [ ] **דומיין משלך** — לאפשר שליחה לנמענים שאינם המשתמש המקורי. דורש: קניית דומיין (~50₪/שנה), אימות ב-resend.com/domains, עדכון `RESEND_FROM` ל-`tenders@your-domain.com`
4. [ ] **טמפלייט עשיר יותר** — לוגו, צבעי מותג, כפתור CTA במקום לינק טקסט, חתימת המערכת
5. [ ] **שיפורי SLA** — להציג זמן מדויק (X ימים נותרו) במקום רק תאריך יסתיים

### 🔜 פיצ'רים אחרים

#### ⏰ ארכיטקטורת ה-cron — להחליט (16.06)
**הבעיה**: GitHub Actions של `Tender CRM Cron` נכשל באופן עקבי ושולח מייל כשלון כל 10 דק' (~144 ביום). הוא קורא ל-`/api/notifications/dispatch` ול-`/api/cron/sla-check` בפרודקשן. הסיבה לכשלון לא הוסקה (יכול להיות: env vars חסרים ב-Vercel, פונקציה שבורה, הדפלוי לא עלה).
**מצב נוכחי (16.06)**: ה-`schedule` ב-[.github/workflows/tender-cron.yml](.github/workflows/tender-cron.yml) הוערך ב-comment — workflow_dispatch בלבד. אין יותר מיילים, אבל גם אין יותר dispatching אוטומטי של התראות ו-SLA breach detection.
**3 אפשרויות לבחירה**:
1. **השתקת התראות בלבד** (הכי מהיר) — להחזיר את ה-cron, להגדיר ב-GitHub Settings → Notifications → "Only failed workflows I triggered". המיילים נעלמים, ה-cron ממשיך. חיסרון: לא תדע אם משהו באמת שבור.
2. **מעבר ל-Supabase pg_cron + pg_net** (מומלץ) — להפעיל extensions ב-digitek-dev, ליצור cron job ב-DB שקורא ל-`tender_check_sla_breaches` ישירות ול-`pg_net.http_post` ל-`/api/notifications/dispatch`. self-contained, חינמי, אמין. חיסרון: דורש החלטה לוותר על GitHub Actions לזה.
3. **מעבר ל-Vercel Cron (vercel.ts)** — היום עם vercel.ts זה יציב. חיסרון: free tier מאפשר רק cron יומי — שעתי דורש Pro (לא מתאים, [feedback_no_paid_upgrades]).
**לפני החלטה**: לבדוק *למה* ה-cron נכשל בכלל (אולי תיקון קצר יחסוך את כל הדיון). הצעד הראשון — `gh run view` על הרצה אחרונה.

#### 🖊️ הגדרת מורשי חתימה לכל שלב מראש (16.06)
**הבעיה**: כיום מורשה החתימה נקבע ב-runtime — בלחיצה על "בקש אישור" המשתמש מקליד כתובת מייל בטופס. אין רשימה מוגדרת מראש של מי חותם על מה. שגיאת הקלדה / כתובת לא נכונה = החלטה נופלת ע״י לא-מורשה.
**הפתרון המוצע**:
1. ב-S0 (preconditions) של הליך — מסך חדש שמגדיר מפת חתימות: לכל role מקצועי (תקציבן המערך, מנהל אלמ"ה, גורם מקצועי, חברי ועדה...) נבחר משתמש/מייל מתוך מאגר.
2. ApprovalRequestModal יציע אוטומטית את המייל מהמפה במקום שדה ריק.
3. ב-DB: טבלה חדשה `tender_signers` (tender_id, role, email/user_id, display_name) או הרחבה של `tender_personas`.
4. UI מציג בכל שלב "המורשה לחתום בשלב הזה: X" — שקיפות מלאה.
5. אדמין יכול לערוך גם אחרי שההליך התחיל (עם audit).

#### 📁 פרויקטים — תיקיות ותת-תיקיות (החלטת עיצוב 30.12, **לא מיושם עדיין**)
פאזה 1 של "פרויקט 360" כבר חיה בפרודקשן (טבלת `projects` + `project_id` על 5 טבלאות + RLS owner-only + טריגר IDOR [migration 060/061], דף `/projects` + פרויקט 360 pipeline + בורר שמירה בתכ״ם). תומר ביקש **היררכיה** של תיקיות/תת-תיקיות. אחרי 3 מוקאפים ([public/mockups/projects-folders/](digitek-platform/public/mockups/projects-folders/)) **נבחר מוקאפ א' — "עץ מקונן"**: פרויקט יכול להכיל תת-פרויקטים דרך **עמודת `parent_id` אחת** על `projects` (עומק חופשי). ה-UX: בורר השמירה = עץ עם הזחות + "＋ תת-פרויקט כאן"; דף `/projects` = drill-in עם breadcrumb ורשימת תת-פרויקטים. ספק עיצוב פאזה 1: [docs/superpowers/specs/2026-12-30-projects-ecosystem-design.md](digitek-platform/docs/superpowers/specs/2026-12-30-projects-ecosystem-design.md). **ממתין לבנייה** (לא ליישם עד אישור מפורש). שאר הפאזות הפתוחות: בוררי שמירה ב-בריף/AI-ML/תכנית-יישום, כפתורי "צור בהקשר" ב-pipeline (deep-link `?project_id=`), ואיחוד journeys→projects אוטומטי.

1. [ ] _הכנס כאן את הפיצ'ר הבא_
