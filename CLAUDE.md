# CLAUDE.md — הוראות עבודה לפרויקט LIBA

> קרא קובץ זה לפני כל פעולה. אל תשנה רכיבים ללא אישור מפורש.
> **כל תשובה חייבת להיות בעברית.**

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

| תאריך | מה נבנה |
|--------|----------|
| 29.03 | מחשבון התכ"ם — בנייה ראשונית |
| 30.03 | דשבורד ראשי — 6 כרטיסיות, ניווט |
| 31.03 | כפתור חזרה לדשבורד, wizard progress |
| 16.04 | הוספת `.vercel` ל-gitignore |
| 17.04 | תיקון API errors ביועץ AI, קיצור wizard עם AI, שיתוף מתקדם, Rename → LIBA |
| 19.04 | היסטוריית חישובים + שיתוף עם הרשאות |
| 20.04 | הפעלת Auth — Google + Email login |
| 21.04 | דשבורד עם נתונים אמיתיים, תיקון RLS recursion, auto-save טיוטות |
| 25.04 | כפתורי פעולה בדשבורד, שדרוג AI Advisor, תיקון matching input |
| 28.04 | תיקון העלאת תמונות בפרופיל — מיגרציה, storage buckets, RLS |
| 28.04 | שדרוג עיצוב דף פרופיל — באנר גרדיאנט, אווטאר חופף, כרטיסים עם אייקונים צבעוניים, אנימציות |
| 28.04 | רובד 5 — תיקון חיפוש, AI timeout, שדרוג UI לכרטיסים מודרניים |
| 12.05 | שדרוג מסך אדמין — 9 טאבים, מודול admin חדש, מיגרציית DB |
| 18.05 | שכתוב מלא של ייצוא Word בבריפים — התאמה לתבנית הממשלתית הרשמית |
| 18.05 | גישת Template-based: טעינת תבנית .docx מקורית + החלפת תוכן דינמי עם שמירת עיצוב מלא |
| 19.05 | מודול Test — הצגת תבנית Word עם docx-preview + ויזרד 3 שלבים לעריכה |
| 19.05 | שדרוג מודול בריפים — מיפוי מלא של כל שלבי הוויזרד ל-Word + docx-preview בתצוגה מקדימה |
| 19.05 | עדכון תבנית Word — 11 תגיות חדשות (ministry, timeline, architecture, management, cloud, goals) |
| 29.05 | Eligibility Engine — פרויקט נפרד: שלבים 1-4 (מנוע keyword, Supabase, דשבורד, העלאת PDF/DOCX) |
| 30.05 | Supabase keep-alive — שחזור digitek-dev, השהיית digitek-platform (לא בשימוש), החלפת Vercel cron שבור ב-GitHub Actions workflow |
| 04.06 | מחשבון AI/ML — מודול חדש: 16 תוצרים × 3 גדלים לפי סעיף 3.16. מסך טבלאי "זריז", localStorage, אינטגרציה ל-Sidebar + Dashboard |
| 04.06 | מחשבון AI/ML — שכתוב לויזרד 4 שלבים זהה ל-TAKAM, בתוך אותו `/calculator` עם toggle "דאטה / AI" בראש |
| 04.06 | מחשבון AI/ML v3 — feature parity, מודאל תכולות, יועץ AI (Gemini פעיל), תיקון `url.insteadOf` + הסרת `vercel.json` cron ⇒ דפלוי חזר לעבוד. סיכום מלא: [docs/sessions/2026-06-04-aiml-calculator.md](docs/sessions/2026-06-04-aiml-calculator.md) |
| 04.06 | מחשבון AI/ML — feature-parity עם TAKAM: תקופת התקשרות, מאצ'ינג, סיכון, שמור + החישובים שלי (localStorage), הסבר UX, scope display, toggle "שעות/תוצרים" |
| 04.06 | **מורשי חתימה / Tenders CRM — פאזה 1 (Foundation)**: 5 migrations חדשים (006-010), 19 טבלאות (`tenders`, `tender_budgets`, `tender_vendors`, `tender_proposals`, `tender_documents`, `tender_personas`, `tender_audit_log`, `tender_committees`, `tender_committee_meetings`, `tender_protocols`, `tender_contract_templates`, `tender_contracts`, `tender_guarantees`, `tender_insurance`, `tender_purchase_orders`, `tender_milestones`, `tender_invoices`, `tender_vendor_evaluations`, `tender_approval_requests`, `tender_sla_events`, `tender_notifications_queue`) + 6 RPCs (`tender_create`, `tender_advance`, `tender_approval_decide`, `tender_committee_schedule`, `tender_evaluate_gateway`, `tender_stats`, `tender_audit_log_write`) + RLS פר תפקיד. מודול חדש `src/modules/tenders/` עם 13 פרסונות, 12 שלבים, 11 Gateways, FSM, 11 סיכונים, 10 KPIs. אין UI עדיין — פאזה 1 בלבד. |
| 04.06 | **Tenders CRM — תיקוני אבטחה**: migrations 011 + 012 לאחר 5 ממצאי HIGH/MEDIUM מסקירה אוטומטית. tighten RLS על `tenders` (משתתפים בלבד), ולידציית FSM ב-`tender_advance`, auth gates ב-`tender_evaluate_gateway` ו-`tender_committee_schedule`, REVOKE EXECUTE מ-PUBLIC לכל ה-RPCs + GRANT ל-authenticated, `tender_audit_log_write` פנימי בלבד. |
| 05.06 | **Tenders CRM — פאזה 2 (Workflow & SLA Engine)**: migration 013 — DB triggers (auto-create SLA event על INSERT אישור, auto-resolve על decide, audit על שינויי signature_status/guarantee/milestone) + טבלת `tender_sla_defaults` עם 12 SLA-ים + RPC `tender_check_sla_breaches`. מודול TS: `lib/slaCalc.ts` (לוח שנה ישראלי — ראשון-חמישי + חגים 2026-2027), `lib/notifications.ts` (תור התראות), `slaEngine.ts` (12 SLA-ים + breach/warn/escalation logic), `workflowEngine.ts` (8 workflows לכל שלב FSM עם sequential/parallel/conditional). |
| 05.06 | **Tenders CRM — פאזה 3 (Core UI)**: 3 דפים חדשים — `TenderListPage` (`/tenders`) עם סטטיסטיקות, חיפוש, פילטר לפי שלב, רשימת כרטיסים; `TenderWizardPage` (`/tenders/new`) — wizard 4 שלבים עם G1/G7/G9 evaluators חיים והערות אזהרה; `TenderDetailPage` (`/tenders/:id`) — Tender 360 עם 6 Tabs (Overview/Documents/Committees/Vendors/Milestones/Audit) + progress bar של 12 שלבים. 2 hooks חדשים: `useTenderList`, `useTender` + `createTender` ו-`advanceTender` wrappers ל-RPCs. `/approvals` עכשיו → Navigate ל-`/tenders`. Sidebar מצביע ל-`/tenders`. |
| 05.06 | **Tenders CRM — פאזה 4 (Stage-Driven Actions, מוקאפ C נבחר)**: `WorkflowBar` בראש Tender 360 שמראה שלב נוכחי + פעולה הבאה + progress; `StageMap` sidebar עם 12 שלבים (done/current/future/skipped); Tab "דרישות שלב" עם checklist ופעולות inline; `GateValidationModal` חוסם מעבר עד כל ה-requirements; 5 action modals — `ApprovalRequestModal` (גנרי ל-budget/olma/professional), `TenderNumberModal` (פנימי/חיצוני), `CommitteeProtocolModal` (יציאה/זכיה). `stageRequirements.ts` declarative — קל להוסיף requirements בעתיד. בפאזה זו S1-S4 (ייזום → בדיקה במערכת); S5-S12 בפאזה 4.5. |
| 05.06 | **Tenders CRM — פאזה 4.5 (Actions לכל 12 השלבים)**: השלמת זרימה end-to-end. `useTender` הורחב לטעון `approval_requests`, `vendors`, `guarantees`, `insurance`, `purchase_orders`, `invoices`, `vendor_evaluations` (13 entities במקביל). `stageRequirements.ts` הורחב לכל S0-S12. 11 modals חדשים: `ApprovalDecisionModal` (אישור/דחיית בקשות פתוחות), S5 (`VendorPickerModal`), S6 (`ProposalModal`, `WinnerSelectionModal`), S8 (`ContractDraftModal`, `GuaranteeModal`, `InsuranceModal`, `SignatoryModal` — שלב 8.5 המקורי), S9 (`PurchaseOrderModal`), S10/S11 (`MilestoneModal`), S12 (`VendorEvaluationModal` — closure blocker). כפתור "📋 N ממתינות לאישור" ב-header מוביל ל-ApprovalDecisionModal. ה-RPC `tender_approval_decide` מחובר דרך wrapper `decideApproval`. |
| 05.06 | **Tenders CRM — פאזה 5 (Integrations + Vendor Portal)**: 5 Vercel Functions ב-`/api/`: `cron/sla-check.ts` (RPC `tender_check_sla_breaches`), `notifications/dispatch.ts` (mock sender — מעדכן status=sent), `webhooks/signature.ts` + `tendering.ts` + `olma.ts` (stubs מתעדים ל-audit log). כולם משתמשים ב-Supabase REST API ישיר (לא SDK) כדי להימנע מ-dependency. אימות דרך `CRON_SECRET` header. GitHub Action חדש [tender-cron.yml](.github/workflows/tender-cron.yml) קורא ל-dispatch כל 10 דקות + ל-SLA check כל שעה. דורש secrets: `VERCEL_BASE_URL`, `TENDER_CRON_SECRET` ב-GitHub, ו-`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` ב-Vercel env. דף חדש [VendorPortalPage.tsx](digitek-platform/src/pages/VendorPortalPage.tsx) ב-`/vendor-portal` — מציג למשתמש שיש לו tender_personas.persona_role='vendor' את ההצעות/הסכמים/PO/חשבוניות שלו. Sidebar item חדש "פורטל ספקים". |
| 05.06 | **Tenders CRM — פאזה 6 (Dashboard + KPIs) + תיקוני אבטחה**: דף חדש [TendersDashboardPage.tsx](digitek-platform/src/pages/TendersDashboardPage.tsx) ב-`/tenders/dashboard` — דשבורד מנהל מינהל הרכש עם 10 KPIs חיים מ-DB (Lead Time ממוצע, % בזמן, % החזרות מועדה, SLA גורם מקצועי, אבני דרך ללא הערות, hever ספק, הפרות SLA 30 יום, הליכים פעילים/סגורים/מבוטלים), בר עומס פעיל לפי 12 שלבים, רשימת 10 הפרות SLA אחרונות (clickable ל-tender), מילון KPIs לפי האפיון. Sidebar item חדש "דשבורד מכרזים". **תיקוני אבטחה לפי סקירה אוטומטית**: 3 webhook endpoints (signature/tendering/olma) קיבלו `Authorization: Bearer <WEBHOOK_SECRET>` + cap לגודל body (64KB) + 503 אם secret לא מוגדר. ה-notifications dispatcher עבר ל-atomic claim — PATCH עם `status=eq.pending` + `id=in.(...)` מבטיח שרק worker אחד תופס כל שורה. |
| 05.06 | **Tenders — נמעני מייל לבקשת אישור**: migration 016 (`recipient_email` + `subject` + user_id nullable + check constraint) + `enqueueNotification` קיבל `recipientEmail`/`subject` לנמענים חיצוניים. שלב 2 ב-`ApprovalRequestModal` שוכתב — chip-input ריבוי מיילים (Enter/פסיק/רווח/הדבקה), שדה נושא, שדה תיאור. לכל נמען נכנסת שורה נפרדת לתור. |
| 05.06 | **Tenders — Gmail SMTP dispatcher + תיקוני RLS**: migration 017 (INSERT policy על `tender_notifications_queue` — לפני זה INSERT נדחה בשקט, ולכן אפס מיילים נכנסו לתור), migration 018 (סטטוס `processing` בנוסף ל-pending/sent/failed). `/api/notifications/dispatch.ts` שוכתב לדיספאצ' אמיתי דרך `nodemailer` + Gmail SMTP: claim ל-`processing`, שליחה, סימון `sent`/`failed`, גוף HTML RTL בעברית. `package.json` חדש בשורש עם `nodemailer` + types. דורש env vars ב-Vercel: `GMAIL_USER` + `GMAIL_APP_PASSWORD` (App Password של 16 תווים מ-Google → Security → 2FA → App Passwords, **לא** הסיסמה הרגילה). |
| 08.06 | **fix(aiml-calc): רענון מחזיר לשלב 1**. ה-`loadFromStorage` במחשבון AI/ML שמר את `currentStep` ב-localStorage ולכן רענון במסך התוצאות נשאר תקוע על שלב 4. עכשיו `currentStep` תמיד מאופס ל-1 על mount; נתוני הטופס עדיין נשמרים (שלא תאבד עבודה ברענון בטעות), וטעינת חישוב שמור דרך "החישובים שלי" עדיין קופצת לשלב 4 דרך action `LOAD`. |
| 08.06 | **fix(dashboard): הסרת status bar**. נמחק ה-bar העליון בדף הבית שהציג `SYSTEM · OPERATIONAL`, `DB · digitek-dev`, `SYNC · HH:MM:SS`, תאריך ושם משתמש. גם ה-state `now` הוסר. שאר ה-Dashboard ללא שינוי. |
| 09.06 | **fix(sidebar): badge בריפים מחובר ל-DB**. ה-badge ליד "בריפים" היה hardcoded על 24. עכשיו שאילתת `count` ל-`briefs` בעת mount (head:true, בלי משיכת רשומות), עם מבנה גנרי `badgeKey` שמאפשר להוסיף badges נוספים בעתיד. ה-badge מוצג רק אם count > 0. |
| 09.06 | **feat(sidebar): badges לכל המודולים, כולל 0**. הורחב המנגנון לכל פריטי הניווט: `calculator` ו-`tenders` נשלפים חיים מ-Supabase (`calculations`, `tenders`), `layer5` סטטי מתוך `roved5Services.json` (327), `suppliers` סטטי (6 — רשימה hardcoded ב-SuppliersPage). ה-badge מוצג גם כאשר count=0; `null` נחשב "עדיין נטען" ומוסתר עד שהשאילתה חוזרת. |
| 09.06 | **fix(sidebar): הסרת badges מ-layer5 ו-suppliers**. שני המודולים הללו מציגים קאונט מקטלוג סטטי (327 שירותים ברובד 5, 6 ספקים) ולא state אישי של המשתמש. ה-badges נשארו רק היכן שיש עבודה אישית: בריפים, חישובי תכ"ם/AI-ML, הליכי מכרזים. |
| 09.06 | **fix(sidebar): סדר חדש + שם ספקים**. סדר התפריט שונה ל-בית → מחשבון → בריפים → מורשי חתימה → רובד 5 → ספקים זוכים. הפריט "ספקים זוכים - LIBA" שונה ל-"ספקים זוכים דיגיטק". |
| 09.06 | **feat(dashboard): החלפה מלאה ל-"תיק העבודה שלי" (Mockup A)**. הוסרו המדדים הפיננסיים שלא תאמו mindset של מנהל רכש ממשלתי (ערך תיק, מצרפי פעיל, Lead Time, SLA הפרות 30d, sparkline 13 שבועות). במקום: 2 עמודות — שמאל 4 קופסאות פר מודול (חישובים/בריפים/הליכים/רובד 5) עם counts אמיתיים, ימין feed פעילות (נשמר מהקודם). אוניברסלי לכל פרסונה ממשלתית. 3 וריאציות (A/B/C) זמינות ב-`dashboard-mockups.html`. |
| 15.06 | **feat(tenders): העלאת מסמכים תומכים ב-ApprovalRequestModal**. migration 020 — bucket חדש `tender-documents` (private) + 4 RLS policies (insert/select/update/delete) שמאמתים בעלות דרך `(storage.foldername(name))[1] = tender_id`. ב-modal נוסף שדה drag-and-drop בשלב 1: PDF/Word/Excel/תמונה, עד 10MB לקובץ, multi-file, validation מקומי. ב-submit כל קובץ נטען ל-Storage (path: `{tender_id}/approval-{request_id}-{ts}-{name}`) + נוצרת שורה ב-`tender_documents` עם `doc_type` מתאים לפי `requestType` (`budget_approval`/`olma_approval`/`committee_request`/`other`), `file_ref`, `mime_type`, `file_size_bytes`, ו-`metadata.approval_request_id`. רשימת הקבצים מועברת ב-`payload.data.attachments` לתור ההתראות. שלב 3 (סקירה) מציג את רשימת הקבצים המצורפים. הקבצים יופיעו אוטומטית גם ב-Tab "מסמכים" של ההליך. |
| 15.06 | **fix(tenders): סטטוס דרישות שלב — pill טקסטואלי במקום עיגול**. העיגול הריק מימין לכל דרישה ב-StageRequirementsTab נראה כמו radio button לחיץ למשתמש. הוחלף ב-pill טקסטואלי: "ממתין" (`amber-bg`) / "✓ הושלם" (`green-bg`). מסירה אמביגואיות שהדרישה היא ניתנת לסימון ידני — היא נגזרת מ-state ההליך. |
| 16.06 | **feat(tenders): שלב 3 — Brief + Calculation picker אמיתי ב-Tender Wizard**. עד עכשיו שלב 3 בוויזרד יצירת הליך ביקש להזין UUID ידנית. הוחלף ל-2 dropdowns: (1) "בריף קיים" — fetch של עד 50 בריפים אחרונים מ-`briefs` עם title, status, תאריך. (2) "חישוב תכ"ם קיים" — fetch של עד 50 חישובים אחרונים שאינם טיוטה מ-`calculations` עם name, ministry, grand_total, תאריך. אם הרשימה ריקה — hint שמכוון את המשתמש ל-`/briefs` או `/calculator`. נוסף info למודול פרוטוקולים העתידי. |
| 16.06 | **feat(tenders): שלב 2 MVP — תזמון ועדת מכרזים**. משתמש לוחץ "📅 קבע דיון ועדה" ב-Tab "ועדות" → modal 3 שלבים: (1) סוג ועדה + תאריך + אגנדה + soft-gate המראה תנאי-סף (בריף/פרוטוקול/אישור תקציבי) — אזהרות בלבד כרגע. (2) משתתפים כ-email chips עם autofill מ-pool, ניווט מקלדת מלא. (3) סקירה ושליחה. migration 026: RPC `tender_schedule_committee_meeting(tender_id, type, scheduled_at, emails[], agenda, duration)` SECURITY DEFINER — מאמת owner/admin, מוצא או יוצר tender_committees row לפי ministry+type, מכניס שורה ל-tender_committee_meetings, מזין לתור התראות שורה לכל אימייל עם subject "זימון לוועדה: {title}". RLS הורחב לאפשר owner+admin (לא רק admin). Tab "ועדות" מציג כעת גם דיונים מתוזמנים וגם פרוטוקולים חתומים בשתי קטגוריות. הרחבות עתידיות (Iteration 2): capture meeting minutes, sequential signing round (משפטי → חשב), pdf lock + handoff. |
| 16.06 | **refactor(tenders): שלב 1 — איחוד 12 שלבים ל-2 שלבי-על + ניקוי כותרת ההליך**. ב-Tender 360 היה עומס מידע: WorkflowBar צהוב גדול ("שלב נוכחי: 1. ייזום ותקצוב · נדרש: ..."), StageMap עם 12 שלבים, KPI tile "שלב נוכחי" — שלושתם חזרו על אותה מידע. בנוסף כותרת ההליך הציגה מידע טכני (`48c2de6a`, רף סכום, סוג בחירה) במקום מה שהמשתמש באמת זקוק לו. שינויים: (1) הוספת `STAGE_GROUPS` ב-stagesBaseline.ts — שלב א' מקבץ S0-S4 (הכנה והגשה למינהל הרכש), שלב ב' מקבץ S5-S12 (ביצוע). ה-DB ממשיך עם 12 הקודים — קיבוץ ויזואלי בלבד. (2) StageMap שודרג: 2 כפתורי-קבוצה לחיצים עם chevron, sub-stages מקוננים מתחת. הקבוצה הנוכחית פתוחה ב-default + ספירה `done/total`. (3) WorkflowBar הוסר לחלוטין. (4) כותרת ההליך: title + `כותב/ת: {full_name}` + `נפתח: {date}` + `{₪amount}` (הוסרו tender_number קצר, ministry, amount_band, selection_type). (5) שורת KPI עברה ל: שלב נוכחי (שם קבוצה + sub-stage), נדרש כעת (הדרישה הבולקרית הראשונה), דרישות פתוחות (N/M), Go-Live מתוכנן. fetch של profiles.full_name לפי owner_id ב-useEffect. |
| 16.06 | **feat(tenders): ניהול גרסאות מסמך inline (וריאציה B)**. במקום רשימת מסמכים שטוחה, ה-RequirementDetailPanel מציג כעת טבלת גרסאות עם הרחבת שורה. גרסה אחרונה בולטת ב-`primary-bg`; כל שורה: v#, שם קובץ, מעלה, זמן, status pill (טיוטה/ממתין לחתימה/התבקש שינוי/אושר/נדחה/גרסה ישנה). הרחבה מציגה הערת המעלה + הערת בקשת שינוי (אם יש) + כפתור הורדה (signed URL לשעה) + כפתורי פעולה contextual. **flow מלא**: המאשר רואה "↩ בקש שינוי" על הגרסה האחרונה ב-pending_review → טופס inline → submitting → migration 025 RPC `tender_document_request_revision` (SECURITY DEFINER, מאמת recipient via metadata.recipients, FOR UPDATE lock על הבקשה, מעדכן document.metadata.version_status='revision_requested' + revision_comment). המעלה רואה כפתור "📤 העלה גרסה חדשה (vN+1)" שמופיע **רק** אחרי revision_requested → drag-drop + הערה → RPC `tender_document_upload_version` (אוטוריזציה: owner/admin/recipient, computes max(version)+1, מעדכן את הגרסה הקודמת ל-`superseded`, יוצר row חדש עם parent_version_id ו-pending_review). InlineApprovalForm מוסתר כשהגרסה האחרונה ב-revision_requested — מציג במקום "⏳ ממתינים להעלאת גרסה חדשה". התקציבן יכול לאשר רק את הגרסה המעודכנת ביותר. רכיב חדש [DocumentVersionsTable.tsx](digitek-platform/src/modules/tenders/components/DocumentVersionsTable.tsx). |
| 16.06 | **feat(tenders): חתימה inline מתוך LIBA — בלי לפתוח את המייל**. תקציבן/מאשר שמחובר ל-LIBA רואה את הבקשה ב-Tender 360 → לוחץ "פתח" → אם המייל שלו ב-`metadata.recipients` של הבקשה, מקבל את הטופס המלא (הערות, drag-drop, שם מלא, checkbox, אשר/דחה) **inline ב-RequirementDetailPanel**, בלי לעבור ל-`/approve`. migration 024 — RPC חדש `tender_approval_decide_as_recipient` (SECURITY DEFINER): מאמת `auth.email() ∈ metadata.recipients` (case-insensitive), נועל את ה-request עם FOR UPDATE, בודק state, מעדכן status + מאחסן signature/attachments ב-metadata, סורק־מסמן כל ה-tokens הקשורים כ-used. רכיב חדש [InlineApprovalForm.tsx](digitek-platform/src/modules/tenders/components/InlineApprovalForm.tsx). RequirementDetailPanel: השוואת `currentEmail` מ-`supabase.auth.getUser()` מול recipients — אם match, מציג את הטופס; אחרת, פאנל view-only (כמו לפני). prop חדש `onRefresh` ב-StageRequirementsTab → RequirementDetailPanel → טופס; מוזרם מ-TenderDetailPage כ-`refresh` מ-useTender. החלטה inline מקבילה ל-flow של ה-token: state-guard, sibling-token invalidation, audit trigger קיים. |
| 16.06 | **refactor(tenders): מסך אישור = view-only למי שאינו המאשר**. הוסר ה-banner של "תצוגת אדמין" — המסך נראה זהה לכל מי שמורשה לצפות. בלי token (אדמין/owner) הטופס (הערות, העלאת קובץ, חתימה, checkbox, כפתורי אשר/דחה) מוסתר לחלוטין ובמקומו פאנל מינימליסטי: "החלטה זו תתקבל ע״י [role]. הקישור לחתימה נשלח ל-[email]. ההחלטה תופיע כאן אוטומטית". הוסרה גם הלוגיקה של mint-token-on-the-fly לאדמין שלא בשימוש יותר. הכפתור ב-RequirementDetailPanel שונה ל-"פתח את מסך הבקשה" (במקום "תצוגת אדמין"). תזכורת ל-feature עתידי "הגדרת מורשי חתימה מראש לכל שלב" נוסף ל-CLAUDE.md priorities. |
| 17.06 | **fix(tenders): resubmit חייב קובץ + כשלי upload לא נבלעים יותר**. באג חמור התגלה: כותב הבריף השיב 4 סבבים של "תיקנתי" ב-resubmit modal, אבל ה-DB הראה 0 מסמכים — לא ב-`tender_documents` ולא ב-`storage.objects`. הסיבה: ב-`ApprovalRequestModal` ה-dropzone היה ויזואלית רחוק מ-textarea של "תגובה לתיקונים", וה-Submit היה enabled גם בלי קובץ. במקביל, כשלי `storage.upload` ו-`tender_documents.insert` הודפסו רק ל-`console.warn` והבקשה נוצרה בכל מקרה. תיקון: (1) ב-resubmit mode ה-dropzone מוצמד מתחת ל-resubmitResponse עם label "קובץ מתוקן" required marker וצבע amber כל עוד 0 קבצים. (2) כפתור "המשך" disabled עד שיש לפחות קובץ אחד. (3) ה-dropzone האופציונלי המקורי מוסתר ב-resubmit כדי שלא יופיע פעמיים. (4) `handleSubmit` אוסף `uploadErrors[]` במקום לבלוע — כשל מציג שגיאה גלויה ועוצר. commit `6b53482`. |
| 20.06 | **feat(tenders/signers): צוות מורשי חתימה פר-הליך (פיצ'ר חדש מלא, 9 משימות)**. פיצ'ר חדש שמאפשר להגדיר את המורשים לחתום ברמת ההליך, עם versioning גלוי בכרטיס Sidebar. **migration 029** — טבלת `tender_signers` עם `replaces_id` + `replaced_at` + 4 RPCs SECURITY DEFINER (`tender_signer_assign/replace/update/remove`) שכותבים ל-audit log. 5 תפקידים בקטלוג: **תקציבן** (T1), **משפטן** (T3/T7), **חשב** (חדש — `treasurer`, T3/T7), **סמנכ"ל** (T3/T7), **מנהלת ועדה** (חדש — `committee_head`, T2/T6). **breaking rename בקוד**: `SignatureRequestModal` עבור חתימת חשב T3/T7 עבר מ-`budget_officer` ל-`treasurer` חדש כדי להפריד מהתקציבן של T1. **שלב 4 חדש בוויזרד** (אופציונלי) ב-[TenderWizardSignersStep.tsx](digitek-platform/src/pages/TenderWizardSignersStep.tsx) — הוויזרד גדל ל-5 שלבים. **כרטיס Sidebar קבוע** ב-Tender 360 ([SignersSidebar.tsx](digitek-platform/src/modules/tenders/components/SignersSidebar.tsx)) שמציג active + history + אזהרות "חסר — נדרש לפני T#" (לפי `SIGNER_ROLE_USED_IN`). **SignersEditModal** ([כאן](digitek-platform/src/modules/tenders/components/modals/SignersEditModal.tsx)) — לכל תפקיד 3 כפתורי mode: עדכן פרטים / החלף אדם / 🗑 הסר. **pre-fill ב-ApprovalRequestModal** — `budget_approval→budget_officer`, `committee_*→committee_head`, `contract_signature→requestedRole`. `npx tsc --noEmit` עבר נקי. spec: [docs/superpowers/specs/2026-06-20-tender-signers-design.md](docs/superpowers/specs/2026-06-20-tender-signers-design.md), plan: [docs/superpowers/plans/2026-06-20-tender-signers.md](docs/superpowers/plans/2026-06-20-tender-signers.md). |
| 20.06 | **refactor(tenders): שכתוב מלא של 12 שלבי FSM ל-9 שלבים (T0–T8)**. ה-12 שלבים הישנים שמומשו לפי תכ"ם 16.2.19 לא תאמו את הזרימה בפועל. המשתמש סיפק baseline חדש של 9 שלבים: 0 בריף+פרוטוקול → 1 אישור תקציבי → 2 ועדת יציאה → 3 חתימות (משפטן→חשב→סמנכ"ל) → 4 מינהל הרכש (black box + כפתור ידני) → 5 פרוטוקול זכייה → 6 ועדת זכייה → 7 חתימות → 8 התקשרות + אבני דרך. שלבי פינגפונג: 1, 2, 6 (גרסאות + revision_requested — תשתית 17.06 ממוחזרת). **migration 028** — TRUNCATE לכל tender_* (DB היה ריק), CHECK חדש על `current_stage` עם 9 קודי T, doc_type הורחב ב-`protocol_initial` + `winner_protocol`, `tender_advance` RPC נכתב מחדש עם FSM סדרתי (forward N→N+1 + return N→N-1, terminal=cancelled/closed). **TS**: `types.ts`, `stagesBaseline.ts` (ללא STAGE_GROUPS — flat), `stateMachine.ts`, `stageRequirements.ts`, `workflowEngine.ts`, `gateways.ts` (הסרת `shouldSkipStage`). **UI**: `StageMap.tsx` flat עם סמן ↺ pingpong, `TenderListPage` filter ל-9 שלבים, `TenderDetailPage` — modals חדשים: `MinhalRechesAdvanceModal` (שלב 4 manual advance עם שדות אופציונליים: ספק/סכום/הערות), `UploadDocumentModal` (T0/T5 uploads עם drag-drop), `SignatureRequestModal` (wrapper על `ApprovalRequestModal` עם `requestedRole`). `ApprovalRequestModal` הורחב ב-`customTitle` + `requestedRole`. `TendersDashboardPage` bar chart מעודכן ל-pingpong color. tab "ספקים" הוסר. הוסרו imports של `VendorPicker/Proposal/WinnerSelection/TenderNumber`. `npx tsc --noEmit` עבר נקי. שלב 4 מינהל הרכש מטופל כקופסה שחורה — תצוגה סטטית + כפתור "התקבל ספק זוכה" שמזיז לשלב 5 דרך RPC. |
| 17.06 | **feat(tenders): ארכיון מסמכי ההליך + כפתור "↩ החזר לתיקונים" + הסרת SLA מה-UI**. שלושה שלבים בקומיטים נפרדים. **שלב 1** (`d143208`) — הוסרו 3 הצגות SLA: שורת "SLA יסתיים" מ-RequirementDetailPanel, מ-ApprovalPage, ומ-ApprovalDecisionModal. DB נשאר כמו שהוא (sla_due_at + sla_events ל-cron עתידי). **שלב 2** (`0183bcc`) — Feature 2 מלא: status `'returned'` הוצא מאיחוד עם `'rejected'` ב-stageRequirements.ts; pill כתום חדש `↩ הוחזר לתיקונים` ב-StageRequirementsTab; כפתור שלישי `↩ החזר לתיקונים` (amber) ב-ApprovalPage וב-InlineApprovalForm, עם ולידציה שהערות חובה גם בהחזרה; ApprovalRequestModal קיבל prop חדש `resubmitOf?: TenderApprovalRequest` שטוען subject/body/emails/amount מההיסטוריה, מציג באנר עם הערות המחזיר, ומוסיף `parent_request_id` + `resubmit_iteration` ל-metadata; ב-RequirementDetailPanel state=returned מציג כפתור CTA גדול "📤 שלח שוב לאחר תיקון". TenderDetailPage הוסיף state נפרד `resubmitRequest` + instance נוספת של ApprovalRequestModal. ה-RPCs ב-DB כבר תמכו ב-`'returned'` מאז פאזה 1. **שלב 3** (`b5f7583`) — Feature 1: ארכיון מסמכים (וריאציה B מבין 3 מוקאפים שהוצגו ב-HTML). כפתור `📚 תיקיית מסמכים (N)` ב-header של Tender 360 → DocumentArchive modal גדול עם sidebar שמאלי של 18 סוגי מסמכים (לפי סדר ההליך, עם count) + main area של גרסאות הסוג הנבחר ממוינות לפי created_at יורד. כל גרסה: ver badge, uploader email, זמן, גודל, status pill (✓ עדכני / ↩ התבקש שינוי / ממתין / superseded / נדחה), signed URL להורדה. אין שינוי DB — הכל על תשתית `tender_documents.metadata` הקיימת. helper חדש `lib/documentGrouping.ts` עם DOC_TYPE_ORDER + LABELS + ICONS. |
| 16.06 | **feat(tenders): גישת admin/owner למסך המאשר ללא token**. עד עכשיו `/approve/:id` היה נגיש רק עם token תקף — אדמין/בעל הליך לא יכלו לצפות במה שהמאשר רואה. שודרג: אם אין token ב-URL, ApprovalPage קורא ל-`supabase.auth.getUser()` ואז שולף ישירות מ-`tender_approval_requests` (RLS הקיים מאפשר owner+admin בלבד). מסומן `adminMode=true` שמציג banner מודגש: "🔓 תצוגת אדמין/בעל הליך — ההחלטה תיחתם בשמך". ה-submit בmode זה מטביע token חדש דרך `mint_approval_token` (אדמין מורשה) ואז קורא לאותו `tender_approval_decide_by_token` — ככה כל ההחלטות עוברות באותו audit trail עם signature+attachments. נוסף כפתור "👁 פתח את מסך המאשר (תצוגת אדמין)" ב-RequirementDetailPanel עבור state=awaiting — פותח tab חדש ב-`/approve/:request_id` בלי token. |
| 16.06 | **feat(tenders): שורות דרישה ניתנות להרחבה עם סטטוס עשיר**. עד עכשיו StageRequirementsTab היה בינארי (ממתין/הושלם) ולא הראה שבכלל נשלחה בקשה — כפתור "בקש אישור" המשיך להופיע גם אחרי שליחה, ויצר בקשות כפולות. שודרג: מ-`check(d): boolean` ל-`getStatus(d): RequirementStatus` שמחזיר אחד מ-5 מצבים (`not_started`/`awaiting`/`approved`/`rejected`/`satisfied`). דרישות מבוססות-אישור (budget, olma, professional_review) משתמשות ב-helper `approvalBasedStatus` שמוצא את ה-`approval_request` האחרון מהסוג המתאים. רכיב חדש [RequirementDetailPanel.tsx](digitek-platform/src/modules/tenders/components/RequirementDetailPanel.tsx) שמופיע כשמרחיבים שורה — מציג למאשרי awaiting: נמענים, תפקיד, זמן ששלחו, SLA, סכום, גוף הבקשה, מסמכים מצורפים (signed URL מ-tender-documents bucket), ושורת highlight "🔒 רק `{role}` יכול להחליט". לאישור/דחיה: שם החותם + תאריך + הערות + מסמכים. ה-row לחיץ לפתיחה/סגירה (ChevronIcon מסתובב). 4 status pills: amber=ממתין, blue=ממתין למאשר, green=אושר, red=נדחה. כפתור actions תלוי-state: not_started→primary, rejected→"פתח בקשה חדשה", approved/awaiting→ללא כפתור. |
| 16.06 | **feat(tenders): מסך אישור חיצוני עם token + חתימה אלקטרונית**. עד עכשיו המייל לתקציבן הוביל ל-`/tenders/:id` שדורש login וגם לא היה שם UI לאשר. נוסף flow מלא: migration 022 — `tender_approval_tokens` (request_id, token unique, recipient_email, expires_at=30d, used_at, used_by) + 3 RPCs SECURITY DEFINER: `mint_approval_token` (owner/admin בלבד, מחזיר token), `redeem_approval_token` (אנון מותר, מחזיר snapshot של הבקשה + tender title/number + flags is_used/is_expired), `tender_approval_decide_by_token` (אנון מותר; מעדכן status, decision, comments, decided_at + שומר signature_name + signature_image_path + attachment_paths ב-metadata; מסמן את ה-token כ-used). ApprovalRequestModal מטביע token פר נמען אחרי יצירת ה-approval_request ומעביר אותו ב-`payload.data.approval_token`. dispatcher בונה לינק `/approve/{request_id}?t={token}` ככפתור CTA במייל (במקום קישור גנרי). דף חדש [ApprovalPage.tsx](digitek-platform/src/pages/ApprovalPage.tsx) ב-route public `/approve/:requestId` (ללא AppLayout) — מציג פרטי הבקשה, שדה הערות (חובה בדחיה), drag-and-drop למסמך חתום אופציונלי, שדה שם מלא + checkbox אישור החלטה, ושני כפתורים ✓ אשר / ❌ דחה. ה-trigger הקיים `tender_trg_resolve_sla_on_decision` נסגר אוטומטית מעדכון ה-status. שלב B (חתימה מצוירת ב-canvas) נדחה. |
| 16.06 | **fix(notifications): normalize recipient emails to lowercase**. Resend's free-tier rejects emails with case mismatch from the signup address (`TOMERSANANES10@GMAIL.COM` ≠ `tomersananes10@gmail.com`). Two defenses: dispatcher lowercases the resolved recipient before send; ApprovalRequestModal lowercases on chip commit and on paste (keeps shared contacts pool clean). הפעלת dispatcher ידנית דרך curl אישרה: 2 הודעות שהיו תקועות (מ-5.6 ו-15.6) נשלחו בהצלחה אחרי התיקון. הקומיט: `c722e36` (merge to main). |
| 15.06 | **refactor(tenders): מעבר מ-Gmail SMTP ל-Resend + merge develop→main**. ה-cron של GitHub Actions לא רץ מעולם כי `tender-cron.yml` היה רק ב-develop, ו-scheduled workflows רצים רק מהענף הדיפולטיבי (=main). שני pending מ-5.6 ו-15.6 הוכיחו שאף dispatcher לא הופעל. בוצע merge develop→main (51 commits, `005e55a`). במקביל, ה-dispatcher (`api/notifications/dispatch.ts`) עבר מ-`nodemailer` + Gmail SMTP ל-Resend SDK. Env vars חדשים: `RESEND_API_KEY` (חובה), `RESEND_FROM` (אופציונלי, default `LIBA — מכרזים <onboarding@resend.dev>`), `PUBLIC_BASE_URL` (אופציונלי, default `https://calculator-ashen-delta-32.vercel.app`). הוסר ה-hardcoded `liba.vercel.app` שלא היה קיים מעולם. `package.json` בשורש עודכן: `nodemailer`/`@types/nodemailer` הוסרו, נוסף `resend@^4.0.1`. דרוש מהמשתמש: יצירת חשבון Resend חינמי, הגדרת `RESEND_API_KEY` + `CRON_SECRET` ב-Vercel prod env, ו-GitHub secrets `VERCEL_BASE_URL` + `TENDER_CRON_SECRET`. ב-free tier של Resend ללא דומיין — אפשר לשלוח **רק לכתובת שאיתה נרשמנו**. |
| 15.06 | **feat(tenders): Autofill מיילים מ-pool משותף**. migration 021 — טבלה חדשה `email_contacts` (email UNIQUE, use_count, last_used_at/by, first_seen_at/by) + RPC `record_email_contact(p_email)` (SECURITY DEFINER, regex validation, atomic upsert עם `use_count++`). RLS: read/insert/update לכל authenticated, delete לאדמינים בלבד. מודול חדש `tenders/lib/emailContacts.ts` עם `searchEmailContacts(prefix, exclude)` ו-`recordEmailContact(email)`. ב-ApprovalRequestModal — dropdown autocomplete מתחת ל-chip input של המיילים: מציג עד 8 הצעות (אם input ריק → המשומשים ביותר; אם יש תוכן → פילטור ב-ilike), keyboard nav (↑↓ Enter Esc), `onMouseDown` ב-items כדי לשמור פוקוס ב-input. ב-submit נקרא `recordEmailContact` לכל מייל (void / non-blocking). |
| 21.06 | **fix(eligibility): העלאת PDF על iOS Safari**. משתמש דיווח על "undefined is not a function (near '...e of t...')" בנייד בעת העלאת קורות חיים ב-eligibility-engine. הסיבה: pdfjs-dist v5.7 משתמש ב-module workers שדורשים iOS Safari 16.4+. תיקון ב-[fileParser.ts](eligibility-engine/src/modules/engine/fileParser.ts) — מעבר ל-`pdfjs-dist/legacy/build/pdf.mjs` + `?url` import של ה-worker (תואם iOS Safari 12+). בנוסף ב-[useCheck.ts](eligibility-engine/src/modules/check-flow/useCheck.ts) — `SET_CV_TEXT` ו-`CLEAR_FILE` מנקים גם `error` כדי שהודעת כשלון ישנה לא תישאר תקועה על המסך אחרי שה-dropzone חוזר ריק. הקומיט גרר גם שינויים pre-existing שהיו בתיקיית העבודה ב-useCheck (reRunWithOverride, applyOverrides). commit `61ba34a`. |
| 21.06 | **feat(tenders): multi-signer בבקשת אישור (AND logic)**. עד היום בקשה הייתה ל-signer יחיד. עכשיו ב-`ApprovalRequestModal` בשלב 2 פיקר מולטי-סלקט מתוך מורשי החתימה של ההליך: בוחר חותם → כרטיס עם תפקיד+שם+מייל; "+ הוסף" → רשימת חותמים פנויים. **לוגיקת AND**: כולם חייבים לאשר כדי שהבקשה תאושר, מי שדוחה → דחיה, מי שמחזיר → חזרה לתיקונים. שינויי DB (migrations 032+033): טבלה חדשה `tender_approval_signatures` (שורה פר חותם נדרש), helpers `_tender_aggregate_approval_status` ו-`_tender_record_signature_decision`, ושני decide RPCs (`by_token` + `as_recipient`) עודכנו לתמוך ב-multi-signer flow עם fallback להתנהגות הישנה. ב-`useTender` נטענים `approvalSignatures`. ה-CC הפך לאופציונלי (החותמים מקבלים מייל אוטומטית כי כתובותיהם נוספות לרשימת הנמענים). commits `f33b122`, `4380690`. עוד לא נבנה: תצוגת התקדמות "N/M חתמו" + InlineApprovalForm מסונן לפי signature row של המשתמש. |
| 21.06 | **feat(tenders): subtitle עם שם ההליך במודאלי בקשות**. כותרת "בקשת פרוטוקול ועדה — יציאה לתיחור" לבדה לא נתנה הקשר על איזה הליך זה. הוסף `subtitle` prop ל-`Modal` (קטן, text-overflow ellipsis), `tenderTitle` ל-`ApprovalRequestModal` ו-`SignatureRequestModal`, ו-`tenderTitle={tender.title}` בכל 8 ה-instances ב-`TenderDetailPage` (T1 budget, T2/T6 committee outbound/winner, T3/T7 3×signatures, resubmit). מציג "עבור הליך: {שם ההליך}". commit `80952f2`. |
| 21.06 | **refactor(tenders): אישור ועדה דרך פינגפונג**. ה-`CommitteeProtocolModal` הציג למשתמש "החלטת הוועדה" כאילו הוא מקבל את ההחלטה — אבל הוועדה היא מאשרת חיצונית, כמו תקציבן ב-T1. ה-flow האמיתי הוא פינגפונג: כותב הבריף שולח בקשה למנהלת הוועדה (signer `committee_head` שכבר ממופה), היא מקבלת מייל ומחליטה inline/דרך לינק — אישור / החזרה לתיקון / דחיה. שינויים: (1) `stageRequirements.ts` — `REQ_COMMITTEE_OUTBOUND_APPROVED` ו-`REQ_COMMITTEE_WINNER_APPROVED` עברו ל-`approvalBasedStatus('committee_outbound'/'committee_winner')` עם fallback לפרוטוקול קיים. (2) `TenderDetailPage.tsx` — 2 ה-`CommitteeProtocolModal` הוחלפו ב-`ApprovalRequestModal`. (3) `StageRequirementsTab` — תוויות "שלח לאישור ועדה" / "שלח לאישור ועדת זכייה". (4) `ApprovalRequestModal` — role hint עודכן מ-"חברי ועדת מכרזים" ל-"מנהלת ועדת מכרזים". commit `97ab524`. |
| 21.06 | **feat(tenders/protocol): העלאת קובץ הפרוטוקול**. ב-`CommitteeProtocolModal` היה רק רישום מטה-דאטה (rationale + decision + signed_at) — בלי אופציה לצרף את הקובץ הסרוק/חתום של הפרוטוקול. הוסף dropzone אופציונלי ב-step 3: העלאה ל-`tender-documents` storage (path: `{tender_id}/protocol-{type}-{ts}-{name}`), עדכון `tender_protocols.file_ref`, ורישום מקביל ב-`tender_documents` עם `doc_type='committee_protocol'` (כבר קיים במיגרציה 028) + `metadata.protocol_id`. הקובץ מופיע אוטומטית בטאב מסמכים ובארכיון. עד 25MB, PDF/Word/תמונה. commit `081e752`. |
| 21.06 | **refactor(tenders/protocol): ניקוי jargon מ-CommitteeProtocolModal**. המודאל הציג קודים פנימיים שמיותרים למשתמש סופי: "(G3)" / "(G8)" = Gateway 3/8 מהמערכת הישנה של 12 שלבים (לא רלוונטי אחרי מעבר ל-9), "סיכון #10" = אינדקס ממטריצת סיכונים, "FSM" = finite state machine, "פאזה 5 (Comsign/DocuSign)" = הערת פיתוח, ו-"החלטה: returned_for_correction" באנגלית. תוקן: PROTOCOL_TYPE_LABELS לתוויות עבריות נקיות, DECISION_LABELS חדש לתרגום ה-decision בסיכום, הסרת הערות פיתוח. commit `d89bae5`. |
| 21.06 | **fix(tenders): "דיון ועדה נקבע" לא נסגר אחרי שתוזם**. הדרישה `REQ_COMMITTEE_OUTBOUND_SCHEDULED` השתמשה ב-`fieldBasedStatus(d => d.protocols.some(p => p.protocol_type === 'outbound_request'))` — בודקת `tender_protocols` (פרוטוקול חתום) במקום `tender_committee_meetings` (התזמון עצמו). RPC `tender_schedule_committee_meeting` כותב ל-`tender_committee_meetings`, אבל ה-hook `useTender` כלל לא טען את הטבלה הזו (היא הייתה ב-state מקומי ב-`TenderDetailPage`). תוקן: (1) `useTender.ts` — `committeeMeetings: TenderCommitteeMeeting[]` נוסף ל-`TenderDetailData` ונשלף ב-Promise.all עם `contains('tender_refs', [tenderId])`. (2) `stageRequirements.ts` — בדיקות עודכנו ל-`d.committeeMeetings.length >= 1` (T2) ו-`>= 2` (T6, כי דיון היציאה כבר נספר). (3) `TenderDetailPage.tsx` — הוסר ה-state המקומי + `loadMeetings()`, עכשיו `committeeMeetings = detail.committeeMeetings` — מקור אחד. commit `10aaddf`. |
| 21.06 | **feat(tenders): טאבים pill + תיעוד עברי קריא**. שתי בעיות UX בדף Tender 360: (1) סרגל הטאבים (דרישות שלב / סקירה / מסמכים / ועדות / אבני דרך / תיעוד) השתמש ב-underline דק שלא נראה כניווט לחיץ. שודרג ל-pill-style: רקע אפור בקונטיינר, הטאב הפעיל ב-border primary + box-shadow + chip לבן על primary. (2) ה-Audit log הציג טקסט טכני "stage_change · tender", "assigned · signer". נוסף helper `formatAuditEntry` ב-`TenderDetailPage.tsx` שמתרגם entity/action לעברית עם אייקון + פירוט (נגזר מ-`before_state`/`after_state`): "ההליך נפתח", "מעבר שלב: T1 → T2", "מורשה חתימה הוקצה — תקציבן · {שם} · {מייל}", "בקשת אישור אושרה" וכו'. תומך ב-7 entity_types. layout חדש: אייקון מימין, כותרת+פירוט במרכז, זמן משמאל. commit `239ba23`. |
| 21.06 | **fix(tenders): כפתור "קבע דיון ועדה" חסר בדרישות שלב**. בשלב T2 (ועדת יציאה) הדרישה "דיון ועדת מכרזים נקבע" הציגה מלבן כחול ריק במקום כפתור. שתי תקלות שנגרמו מהשכתוב 12→9 שלבים (20.06): (1) `ACTION_BUTTON_LABEL` ב-`StageRequirementsTab` כלל ערכים ישנים (`set_tender_number`, `create_olma_approval`, `distribute_to_vendors` וכו') ולא כלל את ה-ActionIds החדשים (`schedule_committee_*`, `request_signature_*`, `upload_brief` וכו') — `label` חזר `undefined` → כפתור חסר טקסט. (2) `handleAction` ב-`TenderDetailPage` לא טיפל ב-`schedule_committee_outbound/winner` — אין modal שנפתח. תוקן: ACTION_BUTTON_LABEL סונן ל-19 הפעולות הקיימות בלבד עם תוויות עבריות; handleAction עכשיו מפנה את שתי הפעולות האלה לפתיחת `CommitteeScheduleModal` הקיים. commit `8c45b5b`. |
| 21.06 | **refactor(tenders/approval): צמצום שדות גם ב-resubmit**. בהמשך לתיקון הקודם — במצב resubmit היו עדיין 3 שדות טקסט: "תגובה לתיקונים" בשלב 1, "נושא" + "תיאור" בשלב 2. "תיאור" ו"תגובה לתיקונים" חפפו (שניהם הסבר על השליחה). כעת ב-resubmit: "תיאור" בשלב 2 מוסתר; "תגובה לתיקונים" משמשת אוטומטית גם כגוף המייל (`effectiveBody = resubmitResponse`); הסיכום בשלב 3 מציג "תגובה לתיקונים" במקום "תיאור". commit `3855d51`. |
| 21.06 | **refactor(tenders/approval): צמצום שדות**. ב-`ApprovalRequestModal` היה שדה "הערות לבקשה" בשלב 1 (state `notes` → `metadata.notes` → "הערות פנימיות" בסיכום) שחפף ל"תיאור" (גוף המייל) בשלב 2. למשתמש זה נראה כמו שני שדות טקסט חופשי באותה בקשה. הוסר לחלוטין — state, UI, metadata, שורה בסיכום. כעת שלב 1: סכום + מסמכים בלבד; שלב 2: תפקיד + מיילים + נושא + תיאור. commit `5c90c3c`. |
| 25.06 | **fix(roved5): AI הוא ברירת המחדל + תיקון timeout (pre-filter prompt)**. שני באגים שדווחו אחרי הצגה ללקוח. (1) המשתמש דיווח שה-AI נכשל ("חיפוש AI לא זמין כרגע — נסה חיפוש טקסט רגיל"). curl ישיר מול prod אישר: 327 שירותים = 20k tokens prompt + 12k thinking tokens של Gemini Flash 2.5 = **58 שניות** תגובה. ה-client היה במצב 15s timeout → נכשל בשקט. **פתרון**: ב-`aiSearch` עכשיו pre-filter עם keyword לפני שליחה: אם keywordSearch מחזיר 8+ תוצאות (עם הנרדפות החדשות זה כמעט תמיד) → שולחים רק את ה-60 הראשונים ל-AI. אם פחות → כל הקטלוג. תגובה ירדה ל-3-5 שניות. גם timeout עלה ל-30s רשת ביטחון, ו-aiSearch מקבל signal חיצוני לביטול נקי. (2) המשתמש דיווח ש-AI כבר ברירת המחדל ברובד 5 ולא צריך כפתור נפרד "הצעת AI". **פתרון**: הוסרו כפתור "✨ חיפוש חכם" מסרגל החיפוש, ה-CTA pill הסגול "✨ נסה חיפוש חכם (AI)", והבאנר האדום של "AI לא זמין". useEffect חדש מפעיל aiSearch אוטומטית 400ms אחרי שהמשתמש מפסיק להקליד (debounce), עם AbortController לביטול אם המשתמש ממשיך. ה-pill "✨ תוצאות חיפוש חכם" נשאר ב-resultsInfo כאישור ויזואלי שה-AI עבד. ניקוי: useState aiError + useCallback triggerAiSearch + handleAiClick הוסרו. commit `3cbb088`. |
| 25.06 | **feat(roved5): מודאל פרטים חדש לפי Mockup B (Split Two-Column)**. אחרי שהמשתמש בחר מתוך 3 המוקאפים את Mockup B, יושם ב-ServiceModal האמיתי + Roved5.module.css. מבנה: Hero דק sticky עם 3 badges (ענן + סוג + PS) + שם + יצרן/ספק; description strip ברקע אפור (full-width); 2 עמודות — שמאל "💼 כלכלי" (discount badge ירוק 28px / "לא רלוונטי" amber dashed + כפתור "צפה במחירון" רק אם URL אמיתי + כרטיס איש קשר עם mailto), ימין "⚙️ טכני" ברקע אפור (7 שורות label-value: מק"ט, ספק, יצרן, ענן, סוג, מועד אישור, PS); Notes section full-width amber callout עם תוכן BYOL/תכ"ם המלא — מוצג רק כשיש תוכן. טיפול ב-edge cases: discount כ-number → אחוז, "לא רלוונטי" → "מודל BYOL / לפי רישיון", ריק → "ללא הנחה ייעודית". responsive: ב-mobile 2 עמודות הופכות ל-stacking. modalBox עלה מ-640 ל-780px. commit `4ac0976`. |
| 25.06 | **fix(roved5): פרסר דטרמיניסטי — תיקון corruption של AWS + סנכרון ראשון מ-Google Sheets**. הסנכרון הראשון מ-Google Sheets חשף באג חמור: הפרסר הישן השתמש ב-`__EMPTY_X` keys שתלויים בתוכן שורת ה-header. כשהורדנו את ה-XLSX מ-Google, שורת ה-header של AWS sheet הייתה מעט שונה מהקובץ הלוקלי (חסר הכותרת "רשימת שירותי..." בעמודה 5) — וזה זז את כל ה-mapping של 243 שירותי ה-AWS בעמודה אחת: discount קיבל "Non-SaaS", contact קיבל priceLink, approvalDate קיבל שם איש קשר ומייל, notes קיבל "8.2023", psServices קיבל את תוכן ה-BYOL/תכ"ם, וה-psServices האמיתי פשוט אבד. **פתרון** ב-`parse-roved5.cjs`: מעבר ל-`{ header: 1, blankrows: false }` — מחזיר arrays עם indexing מספרי דטרמיניסטי (col 0 = serial, col 1 = SKU, ..., col 12 = PS), ללא תלות בכותרת. `findHeaderRow` סורק 10 שורות ראשונות ומאתר ע"י "מק\"ט". ID validation regex מסנן שורות סיכום. helpers נפרדים: parseDate, parsePsServices, parseType עם תמיכה ב-TRUE/FALSE של Google Sheets. הסנכרון הראשון: 84 GCP + 243 AWS = 327 services — עכשיו 108 שירותי AWS מציגים notes מלאים עם BYOL/תכ"ם שלא הוצגו עד היום. backward-compat גם על הקובץ הלוקלי (326). commit `c4e0d69`. |
| 25.06 | **chore(roved5): פרסום 3 מוקאפי מודאל ב-public/mockups/**. 3 כיווני עיצוב למודאל פרטי שירות (A/B/C) הועתקו מתיקיית `mockups/` הלוקלית ל-`digitek-platform/public/mockups/` כדי שיהיו נגישים דרך URL ציבורי ב-Vercel preview — אפשר לפתוח בטלפון, לשלוח ב-WhatsApp או להציג ללקוח. נוסף `index.html` כגלריית בחירה. A: Marketplace Detail (עמודה יחידה, hero גדול). B: Split Two-Column (כלכלי/טכני). C: Tabbed Compact (4 טאבים). המשתמש בחר B. commit `4f198ff`. |
| 23.06 | **feat(roved5): מילון נרדפות עברי-אנגלי + CTA AI + workflow לסנכרון שבועי**. אחרי שהמשתמש דיווח ש"AI לא עובד — רק תיוג", curl ישיר ל-`/api/ai-advisor` הוכיח ש-Gemini עובד מצוין: "אבטחה לדאטה רגיש" → CipherTrust score=10 עם הסבר סמנטי. הבעיה הייתה UX — המשתמש לא ידע שצריך ללחוץ על "✨ חיפוש חכם" כדי להפעיל. (1) **CTA pill סגול גרדיאנט** "✨ נסה חיפוש חכם (AI)" מופיע ב-resultsInfo אחרי 3+ תווים. (2) **מילון נרדפות** ב-roved5AI.ts (18 קבוצות, ~120 מונחים): "אבטחה"↔security↔WAF↔הצפנה↔cyber↔DLP; "גיבוי"↔backup↔recovery↔storage. expandTerms מצמיד נרדפות לכל מונח חיפוש. (3) **GitHub Actions workflow** [.github/workflows/roved5-sync.yml](.github/workflows/roved5-sync.yml) שרץ כל יום ראשון 03:00 שעון ישראל: מוריד XLSX מ-Sheet ID `1tVqGbXrEadyMOkvq1qL` (anyone-with-link) → רץ parse-roved5.cjs → אם JSON השתנה: commit אוטומטי ל-develop → Vercel preview deploy. on failure: פותח GitHub Issue אוטומטי עם label `roved5-sync-failed`. גם workflow_dispatch להפעלה ידנית. parse-roved5.cjs עודכן לקבל path כ-argument (`process.argv[2]`). commit `39ff537`. |
| 25.06 | **chore: הסרת `roved5-sync.yml`**. ה-workflow ייצר מיילי "Run failed: No jobs were run" בכל push ל-develop (5+ ביום אחד). הסיבה: scheduled workflows רצים רק מ-main, והקובץ היה רק ב-develop — כלומר הסנכרון השבועי האוטומטי ממילא לא רץ מעולם. ה-parser ב-[scripts/parse-roved5.cjs](digitek-platform/scripts/parse-roved5.cjs) נשאר לסנכרון ידני אם יידרש. commit `91dde1d`. |
| 26.06 | **feat(knowledge-hub): מודול חדש "מרכז ידע" (OneStopShop) — מסכי חיפוש דמוי-Google + מסעות מודרכים**. דף הבית של LIBA הוחלף מ-Dashboard ל-`KnowledgeHubPage`: כותרת ענק "LIBA" + תיבת חיפוש pill ממורכזת + chips של דוגמאות. המשתמש מקליד חזון/בעיה בטקסט חופשי, Gemini Flash 2.5 (דרך `/api/ai-advisor` הקיים, structured output עם JSON schema) מחזיר 1-10 שלבים מהקטלוג של 6 המודולים (brief/takam/aiml/tenders/roved5/suppliers). כל שלב מציג קישור עם **pre-fill עמוק**: לחיצה על "פתח" מנווטת למודול עם `journey_step_id` + פרמטרים בURL — `BriefGenerator` יוצר טיוטה חדשה עם cluster_id + title + background, `Calculator` (takam/aiml) ממלא name/ministry, `TenderWizardPage` ממלא brief_id/calculation_id, `Roved5`/`Suppliers` מסננים לפי category/cluster. **קישור דו-כיווני**: 3 migrations חדשות (037-039) — `journeys` + `journey_steps` עם RLS פר משתמש, FK חדשים `journey_step_id` ב-`briefs`/`calculations`/`tenders`, ו-DB trigger שמסמן את ה-step כ-done על INSERT/UPDATE (מעקב את ה-entity שנוצר). AIML המקומי + Roved5/Suppliers מסמנים done דרך client. **קבצים חדשים**: [src/modules/knowledge-hub/](digitek-platform/src/modules/knowledge-hub/) — `KnowledgeHubPage`, `JourneyResultView`, `hooks/useJourney`+`useJourneys`, `lib/advisor`+`promptBuilder`+`moduleCatalog`+`stepActions`, `types.ts`. **מחיקת Dashboard.tsx + Dashboard.module.css** ("בית" בסיידבר → "מרכז ידע" עם 💡). פאנל "המסעות שלי" מובנה במסך החיפוש (5 אחרונים, ע"י לחיצה פותח את המסע השמור). מסך החיפוש עצמו (אמפטי-סטייט): פונט Heebo 84px לכותרת, תיבת pill 640px, 4 צ'יפס דוגמאות. מצב תוצאות: header מינימלי עם "LIBA" + כפתור "חיפוש חדש", אז `JourneyResultView` עם 6 כרטיסי שלבים, progress bar, ו-CTA primary "פתח עם הקשר מועבר" פר שלב. `npx tsc --noEmit` עבר נקי. אימות E2E (DB + API + UI) בוצע ב-Vercel preview. |
| 26.06 | **feat(suppliers): מודול ספקים זוכים — Supabase + Edge Function + UI לפי מוקאפ B**. החלפת [SuppliersPage.tsx](digitek-platform/src/pages/SuppliersPage.tsx) הסטאב (6 ספקים hardcoded) במודול מלא end-to-end לפי הסטנדרט החדש של LIBA (Supabase → Vercel, אותה תבנית כמו רובד 5). **migration 036** ב-digitek-dev — 4 טבלאות (`service_clusters` 7, `service_specializations` 43, `winning_suppliers` 148, `winning_supplier_qualifications` 694) + RLS read-לכולם write-service_role + view `v_winning_suppliers_flat` (denormalized) + RPC `suppliers_replace_all(jsonb)` atomic DELETE+INSERT בטרנזקציה אחת עם lookups לפי natural keys. **Edge Function** [sync-suppliers](digitek-platform/supabase/functions/sync-suppliers/index.ts) (Deno + npm:xlsx) — מקבל XLSX כ-base64 ב-POST body, פרסר זהה לפי [האפיון](docs/superpowers/specs/2026-06-26-winning-suppliers-design.md), קורא ל-RPC. ללא pg_cron (המקור מתחדש אחת לכמה שנים). **טעינה ראשונית**: 7 אשכולות / 43 התמחויות / 148 ספקים / 694 הסמכות (0 כפילויות) ב-861ms — תואם אפיון §2.3-§2.4 בדיוק. **frontend** [src/modules/suppliers/](digitek-platform/src/modules/suppliers/): `Suppliers.tsx` (cluster chips + specialty multi-select בפאנל מתקפל + size segment + חיפוש פנימי + 3-col card grid עם פס צבע פר אשכול + paginated 24), `SupplierModal.tsx` (פרטי הסכם + התמחויות מקובצות לפי אשכול עם size pills ו-מק"ט), `Suppliers.module.css` ב-theme vars בלבד, `types.ts`. כרטיס מציג סטטוס תוקף: ירוק "בתוקף עד {שנה}" / כתום "פג בעוד X ימים" אם <90d / אדום "פג תוקף". כל 148 הספקים פגי-תוקף 31.12.2026 → תג כתום יידלק אוטומטית לקראת Q4. `npx tsc --noEmit` עבר נקי. |
| 26.06 | **chore(suppliers): 3 מוקאפי HTML לעיצוב מודול ספקים זוכים**. המשתמש הצביע על כך שמודול "ספקים זוכים" (`/suppliers`) הוא 6 ספקים hardcoded פיקטיביים ב-[SuppliersPage.tsx](digitek-platform/src/pages/SuppliersPage.tsx) — לא רלוונטי. סיפק אקסל רשמי (`רשימת ספקים זוכים מעולמות הטק.xlsx` — נספח ד2 של תכ"ם 16.2.19, מכרז דיגטק 07-2023) ואפיון מפורט. ניתוח: **694 שורות (ספק × התמחות × גודל), 148 ספקים, 42 התמחויות (אחרי TRIM), 7 אשכולות** (תיכנון/ניתוח/פיתוח 113 ספקים, חדשנות 81, אינטגרציה ענן 41, תשתיות והגירה 26, הדרכה 11, אבטחת מידע 6, בסיסי נתונים 4), 2 גדלים (גדול/קטן) + 27 שורות "לא מוגדר". האפיון בוחר 4 טבלאות Supabase + pg_trgm. לפני בנייה — 3 מוקאפי HTML פונקציונליים שטוענים [data.json](digitek-platform/public/mockups/suppliers/data.json) (162KB, כל 694 השורות): (A) ספרייה עם סרגל סינון צדדי, (B) קטלוג דמוי רובד 5 — chips אשכולות + פס צבע, (C) חוקר נתונים — עץ ניווט + טבלה/מטריצה. זמין ב-`/mockups/suppliers/`. ממתין לבחירת המשתמש לפני מימוש. commit `e81af98`. |
| 26.06 | **feat(roved5): סנכרון שבועי דרך Supabase pg_cron + Edge Function — מחליף סטטי JSON ב-DB**. במקום קובץ JSON שמובנה ל-bundle, רובד 5 עכשיו טעון מ-Supabase ומתעדכן אוטומטית כל יום ראשון 00:00 UTC. אדריכלות: **migration 035** יוצרת `roved5_services` (RLS read-לכולם, write-לservice_role בלבד), `app_secrets` (cron_secret RLS-locked), RPC `roved5_replace_all(jsonb)` (atomic DELETE+INSERT, single tx), פונקציית טריגר `roved5_cron_trigger()` שקוראת ל-Edge Function דרך `net.http_post`, ומשמר את ה-job `roved5-weekly-sync` ב-`cron.job`. **Edge Function** `sync-roved5` (Deno) מוריד XLSX מ-Google Sheet, פרסר זהה ל-cjs המקומי, מדדה לפי id (last-wins), קורא ל-RPC. **frontend**: [Roved5.tsx](digitek-platform/src/modules/roved5/Roved5.tsx) ו-[Dashboard.tsx](digitek-platform/src/pages/Dashboard.tsx) קוראים מ-Supabase במקום `import`. הקובץ `digitek-platform/src/data/roved5Services.json` (~85KB) נמחק. ריצה ידנית הראשונה: 326 שורות (84 GCP + 243 AWS, 1 כפילות `A-4991-1` הוסרה), 875ms. אפס מיילים, אפס תלות ב-branches. הסבר מלא ב-[supabase/functions/sync-roved5/index.ts](digitek-platform/supabase/functions/sync-roved5/index.ts). |
| 22.06 | **fix(briefs): .table חסר ב-BriefWizard.module.css — Steps 6/7/8/10 ללא עיצוב**. סריקת QA לפני הצגה ללקוח גילתה ש-Steps 6 (חבילות עבודה), 7 (לוח זמנים), 8 (ניהול) ו-10 (שירותי ענן) משתמשים ב-`<table className={s.table}>` אבל `.table` לא היה מוגדר ב-CSS המודול — מה שגרם לטבלאות הליבה במחולל הבריפים להופיע ללא עיצוב (ברירת מחדל של הדפדפן: בלי border, בלי padding, יישור שמאל). נוסף `.table` עם styling תואם ל-`.milestonesTable` הקיים: th עם רקע אפור-כהה+border תחתון 2px, td עם border 1px בין שורות, hover על השורה. commit `2e50e2e`. |
| 22.06 | **fix(roved5): מודאל פרטי שירות עם עיצוב — overlay, כותרת, grid**. ServiceModal.tsx פנה ל-17 מחלקות CSS שמעולם לא היו קיימות ב-Roved5.module.css (modalOverlay, modalBox, modalTitle, modalGrid, cloudBadge, typeBadge וכו'). לחיצה על כרטיס פתחה תוכן ללא styling — טקסט בולט בעמודה ימנית במקום modal ממורכז עם overlay. נוסף בלוק שלם של modal styles: overlay חצי-שקוף עם blur ואנימציית fade, container ממורכז עם slide-up, close button עיגול שמאל עליון, header עם badges (cloud + type) + title + manufacturer teal, body עם sections, description, grid 2x N לשדות, פרטי קשר, email button primary, responsive: עמודה אחת ב-mobile. commit `d9a6f74`. |
| 22.06 | **feat(roved5): שדרוג עיצוב לפי מוקאפ — כותרת מרכזית + search pill + כרטיסים נקיים**. הדף `/layer5` עוצב מחדש בהשראת מוקאפ שהמשתמש סיפק. שינויים: (1) Header ממורכז עם כותרת `רובד 5` גדולה (38px) + subtitle נקי `327 שירותי ענן מאושרים לרכישה`. (2) שורת חיפוש הפכה ל-pill אחיד עם `border-radius: 999px`, כפתור `✨ חיפוש חכם` teal צמוד בתוך השדה (במקום שני אלמנטים נפרדים). (3) צ'יפס פילטרים ממורכזים בשורה אחת: `הכל / AWS / GCP / כל הסוגים / SaaS / non-SaaS` + כפתור `⚙️ פילטרים מתקדמים` (dashed border). 6 הקטגוריות (security/database/storage/compute/ai_ml/analytics) הוסתרו תחת פאנל מתקפל שנפתח בלחיצה — הלוגיקה זהה, רק המיקום הויזואלי השתנה. (4) כרטיסים: הוסרו פסי הצבע העליונים (`.cardGCP::before`/`.cardAWS::before`), הוסר SKU + הנחה (נשארים ב-ServiceModal), footer חדש מינימלי = `approvalDate` שמאל + `provider` ימין (teal). מבנה: badges (SaaS/non-SaaS + AWS/GCP) → title (navy 17px, weight 800) → manufacturer (teal 13px) → description (2 שורות clamp) → AI reason box (סגול רך, אם פעיל AI) → footer. (5) שורת תוצאות: pill סגול `✨ חיפוש חכם` (רק במצב AI) שמאל + `N תוצאות` ימין. (6) Grid עבר ל-3 עמודות קבועות (auto-fill הוסר); responsive: 2 עמודות tablet, 1 mobile. (7) Pagination active במקום primary-bg הפך ל-primary מלא. שינויים בקבצים: [Roved5.tsx](digitek-platform/src/modules/roved5/Roved5.tsx) (state חדש `showAdvanced`), [Roved5.module.css](digitek-platform/src/modules/roved5/Roved5.module.css) (שכתוב מקיף). `npx tsc --noEmit` עבר נקי. ServiceModal/roved5AI/types/data — ללא שינוי. |
| 06.08 | **fix(layout): position:sticky היה שבור בכל האפליקציה — הסרת overflow-y:auto מ-AppLayout .main**. המשתמש דיווח (בצדק, פעמיים) שכרטיס הסיכום בשלב 3 לא צף. אבחון עם Playwright מקומי: `.main` של AppLayout הוגדר `overflow-y: auto`, אבל `.layout` הוא `min-height: 100vh` (גדל חופשי) — לכן `.main` מעולם לא גלל בפועל (הגלילה על ה-window). הורה עם overflow≠visible הופך לרפרנס של sticky → כל sticky בתוך האפליקציה מת בשקט מאז ומעולם: כרטיס שלב 3 החדש, הכרטיס הסגול של שלב 4 (TAKAM + AIML), StageMap במכרזים. התיקון: הסרת השורה (no-op לגלילה) + comment הסבר. אומת ב-Playwright: אחרי גלילה הכרטיס ננעל על top:20px בדיוק. לקח: הבדיקה הראשונה שלי פוענחה לא נכון (ראיתי שארית כרטיס סטטי וחשבתי שהוא דבוק) — המשתמש התעקש ובצדק. |
| 06.08 | **feat(aiml-calc): סה"כ חי בשלב 3 — כרטיס סיכום צמוד-צד (מוקאפ C נבחר)**. שלב 3 עבר לפריסת 2 עמודות (`s.mainWide` + `s.twoCol` כמו שלב 4): שמאל כרטיסי התוצרים, ימין הכרטיס הסגול (`s.summaryCard` ממוחזר) sticky שמתעדכן חי בכל שינוי כמות — סה"כ עם אנימציית pulse (`key={total}` remount), תוצרים/יחידות/מע"מ/סה"כ כולל. **תקציב יעד**: שדה חדש `budgetTarget` ב-state (נשמר ב-localStorage + בחישובים שמורים), קלט באלפי ₪, progress bar ירוק/כתום (85%+)/אדום עם הודעת "✓ נותרו X" או "⚠ חריגה של X". החיווי מופיע גם בכרטיס שלב 4. הבר הכהה הישן (`summaryBar`) הוסר + CSS יתום נמחק. מובייל: הכרטיס קופץ מעל הרשימה (order:-1) sticky-top במצב קומפקטי (breakdown מוסתר). `npx tsc --noEmit` עבר נקי. |
| 06.08 | **chore(aiml-calc): 3 מוקאפים ל"סה"כ חי" בשלב 3**. המשתמש ביקש לראות את הסה"כ כל הזמן תוך כדי מילוי גדלים/כמויות (לבדוק חריגה). נבנו 3 מוקאפים HTML פונקציונליים ב-[public/mockups/aiml-live-total/](digitek-platform/public/mockups/aiml-live-total/) (סטפרים חיים, גלילה, תקציב יעד): (A) בר עליון דביק — ה-summary bar הקיים sticky + חיווי בתקציב/חריגה; (B) בועה צפה סגולה בפינה התחתונה, נפתחת לפירוט מלא; (C) כרטיס סיכום צמוד-צד כמו שלב 4 עם progress bar תקציב ירוק/כתום/אדום. index.html כגלריה. ממתין לבחירת המשתמש לפני מימוש. |
| 06.08 | **feat(aiml-calc): כמות בסיס + כמות נוספת פר-גודל**. המשך לתיקון הקודם — המשתמש ביקש לראות גם את ההפרדה בסיס/נוספת בכל גודל. `AimlQty {base, extra}` חדש; `AimlEntry.qty` הפך ל-`Record<AimlSize, AimlQty>`. שלב 3: לכל גודל שני סטפרים ("כמות בסיס" / "כמות נוספת") עם שורת כותרות מיושרת grid; במובייל תוויות מוזרקות דרך `data-label`. שלב 4 + Excel: עמודות "כמות בסיס" ו-"כמות נוספת" (נוספת מוצגת כ-`+N`). מיגרציה תלת-שלבית: v3 (`size+baseQty+extraQty`) / v4 (מספר פר-גודל) / v5 — `normalizeEntries` מזהה צורה אוטומטית, localStorage עם fallback keys. יועץ AI מציב base+extra דרך `SET_QTY` עם `field`. `npx tsc --noEmit` עבר נקי. |
| 06.08 | **fix(aiml-calc): כמות נפרדת לכל גודל + ייצוא PDF/Excel**. שני דיווחי משתמש: (1) אי אפשר היה לשלב גדלים באותו תוצר (למשל 2 מסמכי אפיון קטנים + 1 גדול) — `AimlEntry` שונה מ-`size+baseQty+extraQty` ל-`qty: Record<AimlSize, number>`; שלב 3 שוכתב לשורת כמות פר-גודל (stepper − / +, highlight לשורות פעילות, תכולות עבודה רק לגדלים שנבחרו); שלב 4 מציג שורה לכל שילוב תוצר×גודל; מיגרציה אוטומטית `normalizeEntries` מ-localStorage `aimlCalc:v3` ומחישובים שמורים ישנים (LOAD מנרמל). (2) לא היה שום ייצוא אחרי שמירה — נוספו "📥 ייצוא PDF" (html2pdf על printRef, כמו TAKAM) ו-"📊 ייצוא Excel" (xlsx עם RTL + שורות סיכום מלאות) בכרטיס הסיכום. יועץ ה-AI הותאם: `addItem` מאפס גדלים ומציב את ההמלצה דרך `SET_QTY` (הסכמה מול Gemini ללא שינוי). `npx tsc --noEmit` עבר נקי. |
| 07.08 | **feat(suppliers): פיצול המודול לטק/דיגיטל — מוקאפ A מומש end-to-end**. המשתמש בחר את מוקאפ A (טוגל עליון כמו דאטה/AI במחשבון). **migration 040** — עמודת `domain` (`tech`/`digital`) על `service_clusters` + `winning_suppliers` (קיים=tech כברירת מחדל), unique חדש `(domain, name)` על ספקים (ספק שזכה בשני העולמות = שתי שורות עם הסכם שונה), CHECK של `size` הורחב ב-`ל.ר`, view `v_winning_suppliers_flat` מחזיר `domain`, ו-`suppliers_replace_all(p_data, p_domain)` הפך ל-replace פר-domain (טעינת דיגיטל לא מוחקת את הטק). **Edge Function sync-suppliers v2** — פרמטר `domain` בגוף הבקשה, COL map נפרד לכל נספח (ד1 בפריסה שונה), בחירת גיליון "טבלה מסכמת שמית" בד1, `parseExcelDate` תומך `dd.mm.yyyy`, גודל `ל.ר`, מק"ט inline (בלי legend), איחוד איות "תרגום שפות אחרות"→"תרגום לשפה אחרת". **טעינה ראשונית**: 202 ספקים / 5 אשכולות / 25 התמחויות / 408 הסמכות ב-813ms; הטק נשאר שלם (148/43/7/694). **frontend**: טוגל pill בראש `/suppliers` ("🖥️ ספקי טק 148 / 🎨 ספקי דיגיטל 202"), פלטת סגול module-local (`.pageDigital` דורס את `--primary*` — כל הרכיבים מתחלפים אוטומטית), state סינון נשמר פר-עולם (ref + שחזור במעבר), כפתור גודל דינמי פר עולם (ל.ר בדיגיטל / "ללא גודל" בטק), צבעי stripe פר domain, subtitle לפי נספח. **באג שנתפס באימות Playwright**: אחרי הוספת הדיגיטל ה-view חצה את תקרת 1000 השורות של PostgREST וה-fetch נחתך (הטק הציג 136/4 אשכולות) — תוקן ב-fetch מדורג עם `.range()` בלולאה + tiebreaker `qualification_id`. `npx tsc --noEmit` נקי. אומת חי בדפדפן: שני העולמות, טוגל, מודאל עם ל.ר. |
| 07.08 | **chore(suppliers): 3 מוקאפים לפיצול מודול ספקים זוכים — טק / דיגיטל**. התגלה שמכרז דיגיטק 07-2023 כולל שני נספחים: ד2 (מעולמות הטק — מה שכבר טעון ב-DB ומוצג ב-`/suppliers`, 148 ספקים) וד1 (מעולמות הדיגיטל — חדש: 202 ספקים, 5 אשכולות [תוכן/חווית משתמש/דאטה/שינוי תהליכים/ניהול מוצר], 25 התמחויות, 408 הסמכות, מתוך `ספקים דיגיטל .xlsx` גיליון "טבלה מסכמת שמית"; שאר 15 הגליונות = גליונות עבודה פנימיים עם סטטוסי מציעים — הוחלט להציג רק זוכים סופיים). הבדלי פורמט בד1 מול ד2: פריסת עמודות שונה, תאריכים `dd.mm.yyyy` (הפרסר הקיים לא תומך), גודל חדש "ל.ר" (22 שורות), שדות סל הצמדה/ערבות/ביטוח, מק"ט inline בעמודה 14 (בלי legend). נבנו 3 מוקאפים פונקציונליים ב-[public/mockups/suppliers-split/](digitek-platform/public/mockups/suppliers-split/) + `digital-data.json`: (A) Toggle עליון כמו דאטה/AI במחשבון — accent כחול/סגול פר עולם, state סינון נשמר פר-עולם; (B) קטלוג מאוחד — 330 ספקים ייחודיים, badge עולם פר כרטיס (חושף ספקים שזכו בשני העולמות, כמו דלויט), חיפוש חוצה-עולמות; (C) מסך כניסה מפוצל עם 2 hero cards + קטלוג ייעודי פר עולם עם טאבים. אומת ב-Playwright. ממתין לבחירת מוקאפ לפני מימוש (migration `domain` על clusters + הרחבת sync-suppliers + frontend). |
| 01.08 | **fix(keep-alive): הוספת coe-hub ל-Supabase Keep-Alive**. התקבל מייל מ-Supabase ש-coe-hub (`aukflcgnzzppxnimyrcw`) עומד להיות מושהה מחוסר פעילות. ה-workflow היומי [supabase-keep-alive.yml](.github/workflows/supabase-keep-alive.yml) פינג רק את digitek-dev. נוסף step שני שמפנג את coe-hub (REST `profiles?limit=1` עם ה-publishable key). פינג ידני מיידי החזיר 200 — שעון ההשהיה התאפס. הקומיט נדחף גם ל-develop (`e2fc534`) וגם ל-main (`00441a6`, cherry-pick דרך worktree זמני) כי scheduled workflows רצים רק מ-main. |
| 08.08 | **ops(auth): אבחון Google OAuth — LIBA משתמשת בסוד `****3g8u`, אסור למחוק אותו**. במהלך תיקון באג כניסת Google ב-COE Hub מופה ה-OAuth client המשותף `digitek` (פרויקט Google `digitek-492321`, client_id `317774654711-ping59...`): צרכנים = digitek-dev (LIBA, פעיל), coe-hub (COE), digitek-platform (מושהה, לא רלוונטי). מתוך 2 הסודות ב-Google Console, **LIBA משתמשת ב-`****3g8u`** (נוצר 5.4.2026 00:54) — הוכח בבדיקת disable הפיכה + לוג auth (`invalid_grant`=סוד תקין / `invalid_client`=פסול). הסוד השני `****D1F1` היה יתום ונמחק. **לקח קריטי**: Supabase Management API מחזיר את `external_google_secret` **מוצפן** (64-hex) — אסור להעתיק סוד בין פרויקטים דרך ה-API; ככה נשבר Google login ב-COE ב-05.08. ל-COE נוצר סוד חדש נפרד. |
| 31.08 | **ops(eligibility): הגירה מ-DB עצמאי מושהה ל-coe-hub סכמת `eligibility` (לפני הקפאה לצמיתות)**. התקבל מייל מ-Supabase שפרויקט `eligibility-engine` (`ksosadyupiflqselvybv`) יוקפא ב-5 ימים אחרי 85 יום השהיה. אי אפשר לשחזר אותו כפרויקט נפרד — מכסת 2 פרויקטים חינמיים פעילים תפוסה ע"י digitek-dev (LIBA) + coe-hub (COE). לכן הוגר לסכמה `eligibility` ב-coe-hub לפי תבנית המחיצות (כמו recruit/trips). המבנה שוחזר **מהקוד** (מקור האמת — ה-frontend מגדיר טבלאות/עמודות) בלי לשחזר את ה-DB המושהה: migration עם 4 טבלאות (`candidates`, `eligibility_checks`, `decisions`, `audit_log`) + 2 triggers (check_created/decision_made→audit) + RLS פרמיסיבי scoped ל-anon+authenticated (כלי פנימי BYPASS) + grants + bucket `cv-files`. חשיפת הסכמה ל-Data API דרך `pgrst.db_schemas` על authenticator (`public, graphql_public, recruit, trips, eligibility`). frontend: `supabase.ts` עם `db:{schema:'eligibility'}`, `.env` + env ב-Vercel (VITE_SUPABASE_URL/ANON_KEY → coe-hub). deploy CLI ל-https://eligibility-engine-sigma.vercel.app. **לקח**: `npx vercel env add` על Windows+Git Bash **לא קורא stdin** (שומר ערך ריק) — חובה לקרוא ל-binary ישירות (`.bin/vercel`). אימות חי ב-Playwright: REST ל-coe-hub `eligibility_checks?select=*,decisions(*)` → 200, 0 שגיאות קונסול, ה-ref הישן נעדר מה-bundle. נתונים היסטוריים ניתנים לייבוא מגיבוי בהמשך (המייל מבטיח הורדה גם אחרי הקפאה). |
| 15.09 | **fix(calculator): פריסת כותרת מובייל — ביטול גלילה אופקית**. במובייל שורת השלבים+הפעולות ב-`wizardProgress` נגללה אופקית (`overflow-x:auto`) — UX גרוע, במיוחד עם כפתור המחירון הארוך. תוקן ב-`@media(max-width:768px)`: `stepsRow` הפך ל-`column` (עיגולי שלבים ממורכזים ללא scroll בשורה 1, שורת פעולות בשורה 2), `overflow-x:visible`, `wizardActions` עם `flex-wrap`; class חדש `priceBtn` נותן לכפתור המחירון רוחב מלא (`flex:1 1 100%`) בעוד שמור+החישובים חולקים שורה. חל על שני המחשבונים (CSS משותף). אומת ב-Playwright 390px (data + AI). commit `ecf2c6d`. |
| 15.09 | **feat(knowledge-hub): הצ'אט עונה על כל סוגי השאלות — לא רק "מסעות"**. עד היום כל פנייה במרכז הידע הוכרחה להיות מסע רב-שלבי (Gemini החזיר `steps[]`, נשמר כ-journey ב-DB). המשתמש דרש שהצ'אט יענה גם על שאלות מידע ובקשות קובץ. **שינוי**: היועץ מסווג כל פנייה ל-`kind`: **`answer`** (שאלת מידע / בקשת קובץ / "מה זה…" / "כמה עולה…") → תשובה טקסטואלית inline **בלי שמירה ל-DB ובלי ניווט** + כפתורי משאבים; או **`journey`** (יציאה לתהליך) → כמו קודם. **הורדת קבצים מהצ'אט**: exporter משותף חדש [priceTableExport.ts](digitek-platform/src/lib/priceTableExport.ts) בונה את טבלת התעריפים off-screen ומוריד PDF/PNG בקליק (אותם נתונים מ-`data.ts`, בלי לפתוח את המחשבון). resource keys: `takam_price_table`, `aiml_price_table`. קבצים: `promptBuilder.ts` (סיווג + סעיף משאבים + דוגמאות answer), `types.ts` (`AdvisorKind`/`answer`/`resources`), `advisor.ts` (פרסור שתי הצורות + backward-compat), `useJourney.ts` (מחזיר `CreateResult` מובחן), `AnswerView.tsx`+CSS (חדש), `KnowledgeHubPage.tsx` (ענף answer + דוגמאות/כותרת חדשות), `stepActions.ts` (`urlForModule`). `npx tsc --noEmit` נקי. אומת מקומית: מסך חיפוש + נכונות נתוני ה-exporter (חי דרך dynamic import). ⚠️ זרימת ה-AI המלאה + לחיצת הורדה טרם אומתו — ה-preview חסום login ואין GEMINI key מקומי; דורש בדיקת המשתמש בפועל. commit `b036795`. |
| 15.09 | **feat(calculator): מחירון מלא לייצוא PDF/תמונה בשני המחשבונים**. נוסף כפתור "📋 מחירון מלא" בשורת הפעולות העליונה של שני המחשבונים (תכ"ם + AI/ML) — זמין מכל שלב בוויזרד. פותח מודאל עם טבלת מחירון מלאה בדף אחד + 2 כפתורי ייצוא: PDF (`html2pdf.js` הקיים) ותמונה PNG (`html-to-image` — dependency חדש). **תכ"ם**: 37 תפקידים מקובצים לפי 7 קטגוריות × דרגות א׳–ד׳ (₪/שעה, לפני מע"מ), A4 landscape. **AI/ML**: 16 תוצרים × 3 גדלים (קטן/בינוני/גדול, ₪/תוצר לפני מע"מ), A4 portrait. הכפתור זמין תמיד (גם ללא login / view-only) כי המחירון הוא קטלוג סטטי. רכיבים חדשים: [PriceListModal.tsx](digitek-platform/src/modules/takam-calculator/PriceListModal.tsx) + `.module.css`, [AimlPriceListModal.tsx](digitek-platform/src/modules/aiml-calculator/AimlPriceListModal.tsx) (משתף את ה-CSS של תכ"ם). `npx tsc --noEmit` נקי. אומת חי ב-Playwright: שני המודאלים, ייצוא PNG (כל 37 התפקידים בדף אחד), מובייל 390px, 0 שגיאות קונסול. |
| 15.09 | **fix(takam): תיקון תעריפים ושמות ב-`data.ts` מול נספח יג הרשמי**. הפעלת פיצ'ר המחירון חשפה אי-התאמות בין הנתונים שהוזנו ב-2026 לבין טבלת התעריפים הרשמית (נספח יג, תעריפי גג). המשתמש סיפק את המקור הרשמי; הצלבתי 37 שורות תא-תא (30 היו תקינות). **תעריפים** (הזחות/ערכים חסרים): 1.6 PMO `{a151,b202,c232}→{b151,c202,d232}`, 2.1 אחראי פרויקט `{b219,c284}→{b219,c248,d284}`, 6.1 אחראי מע׳ המידע — הסרת `d327` שגוי (שייך ל-6.2), 6.7 ארכיטקט פתרונות `{a275,b340,c358}→{b275,c340,d358}`. **שמות**: 1.2 "פיתוח"→"תפעול", 2.2 "מנחת"→"מנהל", 2.8→"איש ניתוח ויישום פלטפורמה"; יישור נוסף למקור: 2.4 "בודק תוכנה", 2.6 "אפיון חוויית וממשק משתמשים (ui-ux)", 2.9 "פיתוח DevOps", 6.1 "אחראי מע׳ המידע". `data.ts` מוגן (סעיף 7) — בוצע רק אחרי אישור מפורש + מול המקור בלבד, לא על סמך AI. `npx tsc --noEmit` נקי. commit `cc19b55`. |
| 15.09 | **feat/fix(calculator): מחירון מלא לייצוא + תיקון פגינציית PDF**. כפתור "📋 טבלת תעריפים מהוראת התכ"ם להורדה" בשני המחשבונים (תכ"ם + AI/ML), זמין מכל שלב, פותח מודאל עם טבלת מחירון מלאה בדף אחד + ייצוא PDF (`html2pdf.js`) ותמונה PNG (`html-to-image`, dep חדש). תכ"ם: 37 תפקידים × דרגות א׳–ד׳; AI/ML: 16 תוצרים × 3 גדלים; לפני מע"מ. רכיבים: [PriceListModal.tsx](digitek-platform/src/modules/takam-calculator/PriceListModal.tsx) + `.module.css`, [AimlPriceListModal.tsx](digitek-platform/src/modules/aiml-calculator/AimlPriceListModal.tsx). תיקון פגינציה: `pagebreak.avoid='tr'` + `break-inside:avoid` כדי ששורה לא תיחתך בין עמודים. אומת ב-Playwright (מודאלים, PNG, מובייל 390px, 0 שגיאות); ייצוא ה-PDF מפיל את דפדפן ה-headless — לא אומת חזותית. commits `e08e306`, `b61e5fa`, `0fe9053`. |
| 13.09 | **fix(knowledge-hub): שלב "ספקים" עדיין 0 — search מיותר מסנן יתר**. אחרי תיקון האשכול, האשכול היה נכון (ניהול מוצר, 7 ספקים) אבל השלב העביר גם `search="מנהל מוצר"` (מכלל 8 שמכריח מילות מפתח) → 0 תוצאות ("מנהל" ≠ "ניהול", וגם טקסט חופשי לא תואם שמות ספקים). המסך עצמו רמז: "7 ספקים באשכול הזה ללא חיפוש". תיקון ב-[advisor.ts](digitek-platform/src/modules/knowledge-hub/lib/advisor.ts) — כש-`normalizeSupplierClusters` מזהה אשכול ספקים תקין, מוחק `search` + `specialization` (האשכול הוא הסינון המדויק; השאר מיותר ומזיק). `npx tsc --noEmit` נקי. |
| 13.09 | **fix(knowledge-hub): שלב "ספקים" נשלח לאשכול שגוי**. משתמש ביקש "גיוס מנהל מוצר" והמסע שלח אותו לספקים באשכול "פיתוח וניתוח" במקום "ניהול מוצר". **שורש**: ב-[moduleCatalog.ts](digitek-platform/src/modules/knowledge-hub/lib/moduleCatalog.ts) `SUPPLIER_CLUSTERS` הכיל **רק 7 אשכולות טק** — כל 5 אשכולות הדיגיטל (כולל `product-management`) חסרו, אז ל-AI לא הייתה בכלל אפשרות לבחור נכון, והוא העתיק אשכול מדוגמה. **תיקון 3-שכבתי**: (1) `SUPPLIER_CLUSTERS` שוכתב לכל 12 האשכולות (slug=שם+domain), purpose עודכן ל-350 ספקים. (2) [advisor.ts](digitek-platform/src/modules/knowledge-hub/lib/advisor.ts) — `normalizeSupplierClusters` דטרמיניסטי: אם יש שלב brief/expertise עם cluster_id, אשכול הספקים + הכותרת + התיאור נגזרים ממנו דרך `EXPERTISE_TO_SUPPLIER_CLUSTER` (מקור אמת אחד). slug לא-תקין מה-AI נמחק (מציג הכל במקום יעד שגוי). (3) כלל 9 ב-[promptBuilder.ts](digitek-platform/src/modules/knowledge-hub/lib/promptBuilder.ts) — suppliers cluster חייב לתאום את אשכול הבריף. `npx tsc --noEmit` נקי. |
| 13.09 | **fix(knowledge-hub): מרכז ידע נכשל על שלב expertise — הרחבת CHECK constraint**. "מצא לי" במרכז הידע החזיר שגיאה `new row for relation "journey_steps" violates check constraint "journey_steps_module_key_check"`. הסיבה: מודול "אשכולות והתמחויות" חובר למרכז הידע (09.09) — ה-AI וה-catalog מכירים `module_key='expertise'` — אבל ה-CHECK ב-[037_knowledge_hub_journeys.sql](digitek-platform/supabase/migrations/037_knowledge_hub_journeys.sql) התיר רק `brief/takam/aiml/tenders/roved5/suppliers`. **תיקון**: [migration 042](digitek-platform/supabase/migrations/042_journey_steps_allow_expertise.sql) — drop+recreate ה-constraint עם `expertise`. הוחל ב-digitek-dev (חל מיד גם על preview — אותו DB). אומת ב-insert אמיתי של שלב expertise בטרנזקציה + rollback. |
| 13.09 | **feat(expertise): צפייה היברידית בספקים מתוך האשכולות + מיפוי אשכול→אשכול (סגירת הנקודה הפתוחה)**. הכפתור "צפה בספקים" ב-[Expertise.tsx](digitek-platform/src/modules/expertise/Expertise.tsx) ניווט ל-`/suppliers?search={שם ההתמחות}` והציג מודול ריק — כי הטקסונומיות שונות (אשכולות = נספח ב' 12 אשכולות; ספקים = נספח ד1/ד2, 5 דיגיטל + 7 טק). המשתמש חיפש התמחות דיגיטלית בעולם הטק → 0 תוצאות. **פתרון**: (1) [clusterMapping.ts](digitek-platform/src/modules/expertise/clusterMapping.ts) — מיפוי נקי 12→12 (`cluster_id` → `{domain, clusterSlug, clusterName}`) מבוסס slug (יציב). רק "עיצוב שירות"→"חווית משתמש" סמנטי; השאר התאמה מדויקת/כמעט. (2) [SuppliersDrawer.tsx](digitek-platform/src/modules/expertise/SuppliersDrawer.tsx) + `.module.css` — מגירה צדדית (מוקאפ A) שנשארת בתוך מודול האשכולות: שולפת מ-`v_winning_suppliers_flat` לפי domain+cluster_slug, chip נשמר של האשכול (ניתן להסרה + החזרה), חיפוש פנימי, כרטיסי ספקים עם מנו"ף/הסכם/גודל/תוקף, ESC/overlay לסגירה, responsive. (3) כפתור "גש למודול ספקים המלא" מנווט ל-`/suppliers?cluster={slug}` — ה-deep-link הקיים ב-Suppliers.tsx מחליף domain ומסנן אשכול אוטומטית (הפרמטרים עוברים מבחירה לבחירה). אומת חי ב-Playwright מול digitek-dev: אשכול "ניהול מוצר" הציג 7 ספקי דיגיטל אמיתיים, והמעבר למודול נחת על דיגיטל+ניהול מוצר מסונן. `npx tsc --noEmit` נקי. 3 מוקאפים ב-`public/mockups/expertise-suppliers-drawer/`. |
| 09.09 | **feat(expertise): מודול חדש "אשכולות והתמחויות" (נספח ב' דיגיטק)**. מודול שמציג את 12 האשכולות ו-63 ההתמחויות של מכרז דיגיטק 07-2023 (נספח ב') עם תיאור מלא + פעילויות + תוצרים לכל התמחות — ה"מילון" שמסביר *מה* כוללת כל התמחות, משלים ל"ספקים זוכים" (שמראה *מי* זכה). **migration 041**: `expertise_clusters` (cluster_id 1-12, **מיושר ל-BRIEF_CLUSTERS**) + `expertise_specializations` (activities/outputs כ-jsonb), RLS read-לכולם. ה-seed נטען ישירות מהכתובת הציבורית של data.json דרך extension `http` (בלי לשכפל 53KB). **frontend** `src/modules/expertise/`: `useExpertise` (fetch+merge), `expertiseAI` (חיפוש חכם מול Gemini עם responseSchema — מחזיר אשכול+התמחות+הסבר *למה*), `Expertise.tsx` (וריאציית B+C שנבחרה: נחיתת מפת-חום + AI → מאסטר-דיטייל), CSS בצבעי ליבה בלבד. קישור לספקים זוכים מכל התמחות (deep-link, **מבנה הקישור הסופי טרם הובהר — ממתין להסבר המשתמש על מבנה ה"ספקים"**). **מרכז ידע**: `ModuleKey`/catalog/stepActions מכירים `expertise`; כפתור "בנה מסע" מעביר ל-KnowledgeHub דרך `?wish=`. Sidebar: פריט 🧩 route `/expertise`. אומת: tsc נקי, Playwright מקומי (נחיתה+detail עם נתונים חיים), וה-AI endpoint אומת חי מול preview (Gemini החזיר JSON תקין). 3+3 מוקאפים ב-`public/mockups/clusters-specs*/`. |
| 20.06 | **chore: ניקוי .gitignore**. ה-VSCode badge הציג 1518 קבצי untracked. הסתבר ש-`node_modules/` בשורש (785 קבצים) לא היה ב-`.gitignore`, וגם `.claude/`, `.playwright-mcp/`, `.superpowers/`, screenshots/mockups בשורש, env files, ופרויקטים נפרדים (COE, RUN OF MY LIFE, Calculator - AI ML, Tender generator, calculate-TAKAM, liba-pitch, אפיון, מורשי חתימה) — הכל נכנס ל-.gitignore. ירידה מ-1518 ל-35 רשומות. LIBA (`digitek-platform/`, `api/`, `package*.json`, `docs/superpowers/`) לא הושפע. commit `dd4d0d4`. |
| 15.09 | **feat(roved5/admin): ניהול קטלוג רובד 5 — עריכה/הוספה/מחיקה + העלאת אקסל**. בהשראת קטלוג של מתחרה (נימבוס). **החלטה מרכזית**: המערכת הופכת ל**מקור האמת** של רובד 5 — [migration 043](digitek-platform/supabase/migrations/043_roved5_admin_crud.sql) מבטל את ה-cron השבועי `roved5-weekly-sync` (ה-Edge Function `sync-roved5` + `roved5_replace_all` נשארים רדומים, ניתנים להחזרה). 2 RPCs חדשים SECURITY DEFINER עם גייט `profiles.is_admin`: `roved5_admin_upsert(jsonb)` (מיזוג לא-הורס לפי מק"ט — מוסיף חדשים/מעדכן קיימים) ו-`roved5_admin_delete(text)`. טאב חדש "☁️ קטלוג רובד 5" ב-`/admin`: [Roved5Manager](digitek-platform/src/modules/admin/components/Roved5Manager.tsx) (טבלה+חיפוש), [Roved5ProductModal](digitek-platform/src/modules/admin/components/Roved5ProductModal.tsx) (CRUD בודד, 13 שדות, ולידציית מק"ט), [Roved5ExcelModal](digitek-platform/src/modules/admin/components/Roved5ExcelModal.tsx) (drag-drop, פרסור בצד-לקוח עם תצוגה מקדימה חדשים/עדכונים), [roved5ExcelParser.ts](digitek-platform/src/modules/admin/lib/roved5ExcelParser.ts) (פורט מ-`parse-roved5.cjs`, ענן נגזר מקידומת המק"ט G/A). `npx tsc --noEmit` נקי. אומת ב-DB: admin מבצע insert/merge/delete, לא-admin נחסם (0 דליפה). **גילוי**: נוסף כפתור admin-only "⚙️ ניהול מוצרים" בראש דף `/layer5` שמנווט ל-`/admin?tab=roved5`; `AdminPanel` קורא `?tab=` ופותח את הטאב הנכון ישירות (כי המשתמש נכנס ל"רובד 5" בסיידבר וציפה לנהל משם). |
| 17.09 | **fix(roved5): צ'אט AI — תשובות נכונות + מהירות + כפתור "ראה עוד במסך הרגיל"**. המשתמש דיווח שתשובת הצ'אט ל"סריקת מסמכים" שגויה (ענה "אין שירות OCR" והחמיץ את **Kal-Docs**). שלושה באגים תוקנו ברצף עם אבחון חי: (1) הצ'אט סינן מראש ל-60 מועמדים לפי keyword+נרדפות — ההצפה דחפה את Kal-Docs מחוץ לרשימה שה-AI ראה → עכשיו נשלח **כל הקטלוג** (keyword-hits ראשונים). (2) הקטלוג המלא גרם ל-timeout (thinking tokens ~58ש') → נוסף `generationConfig.thinkingConfig.thinkingBudget=0` + `responseMimeType:'application/json'` → ~2ש'. (3) `JSON.parse` נכשל כשה-answer הכיל מירכאות לא-escaped ("אינו זמין" למרות 200) → נוסף `responseSchema` (structured output) שמחייב JSON תקין + helper `extractJsonObject` כ-fallback. **פיצ'ר חדש**: לכל תשובת צ'אט כפתור "🔍 ראה עוד אפשרויות במסך הרגיל" ([Roved5Chat.tsx](digitek-platform/src/modules/roved5/Roved5Chat.tsx) `onSearchInCatalog`) שמעביר את השאילתה לחיפוש הראשי (מנקה פילטרים, סוגר מגירה, גולל למעלה) — כך רואים את כל התוצאות ולא רק 5. אומת חי ב-Playwright: Kal-Docs חוזר, לחיצה על הכפתור → "סריקת מסמכים" בחיפוש → 59 תוצאות. commits `f872525`, `e0127cb`, `e892b6f`, `87da4b4`. |
| 17.09 | **feat(roved5): שדרוג עיצוב מלא לרמת המתחרה "נימבוס" (מוקאפ B)**. המשתמש הראה את [roved-5.ai.studio](https://roved-5.ai.studio/) ושאל למה הוא נראה טוב יותר. אבחון: אותו מידע, ליטוש + פיצ'רים. אחרי 3 מוקאפים ([public/mockups/roved5-redesign/](digitek-platform/public/mockups/roved5-redesign/)) המשתמש בחר **B (לוח בקרה)**. מומש end-to-end על אותה קומפוננטה (חל על `/layer5` ו-`/share/layer5`): **KPI hero** גרדיאנט ([Roved5Stats.tsx](digitek-platform/src/modules/roved5/Roved5Stats.tsx)) עם 5 אריחים קליקים (סה״כ/AWS/GCP/SaaS/Non) + "עודכן" (max approval_date); **טולבר** (חיפוש AI + מועדפים + ייצוא Excel/PDF + שיתוף/ניהול ב-!publicMode); **כרטיסים עשירים** (העתקת מק״ט, מועדף ★, השוואה ⇄, פס צבע פר ענן, הנחה מודגשת/BYOL, לינק מחירון, "פרטים מלאים ←"); **מועדפים** ב-localStorage (`roved5:favorites`) + פילטר; **השוואה** עד 4 (בר צף + [Roved5CompareModal.tsx](digitek-platform/src/modules/roved5/Roved5CompareModal.tsx) טבלה זו-מול-זו); **ייצוא** [roved5Export.ts](digitek-platform/src/modules/roved5/roved5Export.ts) (xlsx RTL + html2pdf); **סייען AI צף** ([Roved5Chat.tsx](digitek-platform/src/modules/roved5/Roved5Chat.tsx) + `roved5Chat()` ב-roved5AI.ts — צ'אט שיחתי דרך `/api/ai-advisor` עם מיני-כרטיסים clickable). `CloudFilter`/`TypeFilter` הועברו ל-types.ts. `npx tsc` נקי. אומת חי ב-Playwright (אנונימי): עיצוב desktop, צ'אט Gemini החזיר 5 שירותי גיבוי אמיתיים, השוואה (בר+מודל), מובייל 390px, 0 שגיאות, publicMode מסתיר שיתוף/ניהול. commit `62ca8ee` (+ מוקאפים `df9d9d2`). |
| 17.09 | **feat(roved5): כפתור שיתוף במודול — בחירה בין צפייה בלבד למערכת מלאה**. המשך לפיצ'ר הציבורי — במקום שהמשתמש יזכור את ה-URL, נוסף כפתור "🔗 שתף" בראש מודול רובד 5 (לכל משתמש מחובר, מוסתר ב-`publicMode`, לצד "ניהול מוצרים" של אדמין) שפותח דיאלוג עם 2 אפשרויות: **צפייה בלבד** → `${origin}/share/layer5` (ללא התחברות/ניהול) או **המערכת המלאה** → `${origin}/` (התחברות לפי הרשאות). הקישור הנבחר מוצג ב-input לקריאה + כפתורי 📋 העתק / 💬 וואטסאפ / 📧 מייל. רכיב חדש [Roved5ShareDialog.tsx](digitek-platform/src/modules/roved5/Roved5ShareDialog.tsx) — ללא DB, קישורים נגזרים מ-`location.origin`. `headerActions` flex-wrapper חדש ב-CSS. `npx tsc --noEmit` נקי. אומת ב-Playwright שהדף הציבורי עדיין נקי (הכפתור לא מופיע ב-publicMode); הכפתור הפנימי לא אומת אוטומטית (דורש התחברות). commit `2209eaf`. |
| 17.09 | **feat(roved5): קישור ציבורי לצפייה ברובד 5 ללא התחברות**. המשתמש רצה לשתף את מודול רובד 5 עם גורמים שאינם מחוברים ל-LIBA, כך שהם נעולים על המודול הזה בלבד. route ציבורי חדש `/share/layer5` ב-[App.tsx](digitek-platform/src/App.tsx) **בלי `<Protected>` ובלי `AppLayout`** (כמו דפוס `/approve`). עמוד עצמאי חדש [PublicRoved5Page.tsx](digitek-platform/src/pages/PublicRoved5Page.tsx) + `.module.css` עם header מינימלי (LIBA + תגית + קישור "כניסה למערכת") שמרנדר `<Roved5 publicMode />` — **בלי Sidebar**, כך שאין ניווט למודולים מוגנים. prop חדש `publicMode` ב-[Roved5.tsx](digitek-platform/src/modules/roved5/Roved5.tsx) עוטף את כפתור "ניהול מוצרים" ב-`!publicMode`. **אין שינוי DB** — RLS של `roved5_services` כבר מתיר SELECT ל-anon (migration 035), ו-`/api/ai-advisor` proxy ללא auth, אז חיפוש AI עובד גם לאנונימיים. `npx tsc --noEmit` נקי. אומת חי ב-Playwright על preview במצב אנונימי: `/share/layer5` נטען (338 שירותים) ללא redirect, 0 שגיאות קונסול, חיפוש AI מחזיר תוצאות, כפתור admin נעדר, מובייל 390px נקי, ו-`/layer5` המוגן עדיין מפנה ל-login. commit `9d260ac`. |
| 01.12 | **feat(impl-plan): מודול חדש "תכנית יישום" — scaffold (שלב 1/7)**. תומר בנה ידנית (ב-Claude Code) אפליקציית HTML עצמאית "מב״ת – תכנית יישום" לשירות התעסוקה (6 סקשנים: סקירה/גאנט+heatmap תקנים/תקציב חי/שכבות נתונים/אבני דרך+סיכונים/סופר בריף). המטרה: להכליל ליכולת גנרית בליבה שכל יוזר בונה בה תכנית יישום. אחרי 3 מוקאפים (`66ea64e`) **נבחר מוקאפ A — Tabbed Workspace** + שם "תכנית יישום". **scaffold**: [migration 044](digitek-platform/supabase/migrations/044_impl_plan_core.sql) — טבלה `implementation_plans` (state JSONB + is_draft + grand_total + journey_step_id), RLS פר-משתמש, טריגרי updated_at + journey-complete, והרחבת CHECK של `journey_steps.module_key` ל-`impl-plan`. הוחל ב-digitek-dev. **TS**: [types.ts](digitek-platform/src/modules/impl-plan/types.ts) (מודל state מלא ל-6 הסקשנים — productLines/roles/gantt/cloud/risks/dataLayers + PLAN_TABS), [useImplPlans](digitek-platform/src/hooks/useImplPlans.ts) (דפוס useBriefs), [ImplPlanBuilder](digitek-platform/src/modules/impl-plan/ImplPlanBuilder.tsx) (שלד 6 טאבים — "סקירה" עם טפסי הגדרות+פרמטרים חיים נשמרים, 5 placeholder), [ImplPlanList](digitek-platform/src/modules/impl-plan/ImplPlanList.tsx), [ImplPlanPage](digitek-platform/src/pages/ImplPlanPage.tsx) (list/builder + deep-link). **Wiring**: route `/implementation-plan`, פריט Sidebar 🗺️ + badge, רישום מרכז ידע (ModuleKey/stepActions/moduleCatalog). אומת חי ב-Playwright (BYPASS): פריסת ליבה מלאה, 6 טאבים+מעבר, מובייל 390px, `tsc` נקי. תכנית מלאה: [warm-plotting-clarke](C:\Users\tomer\.claude\plans\warm-plotting-clarke.md). הבא: שלב 2 — ליבה פיננסית (סופר בריף + תקציב + סקירה). commit `085526c`. |
| 01.12 | **feat(impl-plan): שלב 2/7 — ליבה פיננסית (סופר בריף + תקציב + סקירה)**. 3 הטאבים הראשונים של "תכנית יישום" הפכו לחיים, עם מיחזור מלא של קטלוגי ליבה. **[calc.ts](digitek-platform/src/modules/impl-plan/calc.ts)** — פונקציות טהורות: `lineTotal` (מחיר יחידה × (בסיס+נוספת)), `computeBudget` (perBrief → מאצ'ינג → ריזרב → ספקים → ענן+רישוי → נוספות → מע"מ → סה"כ), `monthlyCashflow` (פריסת כל שורה על חודשי הפעילות startM–endM), `layerDistribution`, ו-`fmtIls`/`fmtCompact`. **[catalog.ts](digitek-platform/src/modules/impl-plan/catalog.ts)** — ממחזר `ROLES_DATA`/`LEVEL_LABELS` מ-takam-calculator ו-16 תוצרי `AIML_ITEMS` מ-aiml-calculator; `priceForLine` (תכ"ם = תעריף×שעות-חודש, AI/ML = מחיר לפי גודל, מותאם = ידני), `makeLine`, `levelsForRole`. **טאב סקירה**: 4 KPI tiles חיים (תקציב כולל/משך/בריפים·שורות/אבני-דרך·סיכונים) + בר התפלגות שכבה + טבלה + טופס הגדרות. **טאב סופר בריף**: 3 בריפים, לכל אחד שורות תוצר מ-3 מקורות (תפריט ➕ תכ"ם/AI-ML/מותאם), תמחור אוטומטי מחדש על שינוי קטלוג/גודל/דרגה, סכום-ביניים חי. **טאב תקציב**: עורך פרמטרים (ריזרב/מע"מ/FX/נימבוס/מאצ'ינג) + טבלת סיכום חיה + תזרים חודשי (bar chart) + עורכי ענן ועלויות נוספות. ל-ProductLine נוסף `level?`. **אומת חי ב-Playwright** (BYPASS): AI/ML בינוני=70K→גדול=90K×3=270K, תכ"ם מפתח-תוכנה דרגה-א=146×180=26,280, סיכום ריזרב 53,330/מע"מ 62,930/סה"כ 412,540, ענן 1000$×3.1×11=34,100, תזרים 98,760 לחודשים 1–3, מובייל 390px, 0 שגיאות JS (רק 401 צפוי ב-BYPASS). `tsc` נקי. הבא: שלב 3 — גאנט + heatmap תקנים. commit `fdae405`. |
| 01.12 | **feat(impl-plan): שלב 3/7 — גאנט + heatmap תקני כוח אדם**. טאב "גאנט & תקנים" חי. רכיב חדש [GanttTab.tsx](digitek-platform/src/modules/impl-plan/components/GanttTab.tsx): (1) **עורך גאנט** — כפתורי ➕ שלב/משימה/אבן דרך; כל שורה עם שם, בחירת שכבה (6 שכבות עם צבע), חודשי התחלה–סיום, ו-toggle נתיב קריטי ▲; מרונדר כטבלת גאנט עם עמודת תווית דביקה + עמודות חודש 0..N, ברים צבועים פר שכבה למשימות, ◆ אדום לאבני דרך, band לשלבים. (2) **heatmap תקני כ"א** — ➕ תפקיד בוחר מקטלוג תכ"ם (37 תפקידים) עם דרגה+שכבה; תאי FTE עריכים פר חודש (step 0.25) עם צביעת רקע לפי עוצמה (alpha=min(1,fte/2)) + שורת סה"כ חיה + שיא תקינה. helpers ב-calc.ts: `fteTotals`, `resizeArray` (פריסת FTE מחדש כשמשך משתנה). ל-ProductLine כבר יש layer; roles/gantt נשמרים ב-state JSONB. **אומת חי ב-Playwright** (BYPASS): שלב+משימה (ברים 1–3)+אבן דרך (◆ בחודש 1), תפקיד 2.1 דרגה ב, FTE חודש1=2/חודש2=1.5 → צביעה מדורגת + סה"כ 2/1.5 + שיא 2, מובייל 390px (גלילה אופקית + תווית דביקה), 0 שגיאות JS. `tsc` נקי. הבא: שלב 4 — מטריצת סיכונים + תלויות + אבני דרך (טאב). commit `811e6e0`. |
| 01.12 | **feat(impl-plan): שלב 4/7 — אבני דרך + מטריצת סיכונים + תלויות**. טאב "אבני דרך & סיכונים" חי. רכיב חדש [MilestonesTab.tsx](digitek-platform/src/modules/impl-plan/components/MilestonesTab.tsx): (1) **אבני דרך** — נגזרות מרכיבי `type='ms'` שבגאנט (מקור אמת אחד, בלי כפילות) עם עריכת שם/חודש/תנאי מעבר; הוספה כאן מוסיפה גם שורת ms לגאנט. (2) **מטריצת סיכונים** — כותרת + select חומרה (נמוך/בינוני/גבוה) כ-pill צבעוני דינמי (ירוק/כתום/אדום דרך `SEV_CLASS`) + מענה. (3) **תלויות בין-בריפים** — מ-/אל/מה עובר. כל החלקים add/edit/remove inline, נשמרים ב-state JSONB (`gantt`/`risks`/`dependencies`). **אומת חי ב-Playwright** (BYPASS): 3 החלקים מרונדרים, החלפת חומרה בינוני(כתום)→גבוה(אדום) מחליפה pill, מובייל 390px (עמודות נערמות), 0 שגיאות JS. `tsc` נקי. הבא: שלב 5 — שכבות נתונים. commit `1cc3be7`. |
| 01.12 | **feat(impl-plan): שלב 5/7 — שכבות נתונים**. טאב "שכבות נתונים" חי. רכיב חדש [LayersTab.tsx](digitek-platform/src/modules/impl-plan/components/LayersTab.tsx): אמפטי-סטייט עם "📋 טען תבנית" שמזריע 4 שכבות דרך `seedDataLayers()` (אפליקציה → סמנטית → אגם → תשתית) או "שכבה ריקה". כל שכבה מרונדרת ככרטיס עם גבול צבעוני פר שכבה (`LAYER_COLOR`), חץ זרימה ↑ בין שכבות (מציג את `flow` של השכבה מתחת), ו-4 שדות עריכים (אחראי/מי-בונה/מה-עובר/הערה). **עלות פר שכבה נגזרת אוטומטית** מ-`layerDistribution` (סכום שורות התוצר שהוקצו לשכבה). פעולות: ↑/↓ סידור, ➕ הוספה, ✕ מחיקה. **אומת חי ב-Playwright** (BYPASS): טעינת תבנית → 4 שכבות עם צבעים (l3 כתום/l2 טורקיז/l1 כחול/infra אפור) + חצי זרימה + שדות מאוכלסים, מובייל 390px (עמודות נערמות), 0 שגיאות JS. `tsc` נקי. הבא: שלב 6 — ייצוא/שיתוף. commit `f69bf3d`. |
| 01.12 | **feat(impl-plan): שלב 6/7 — ייצוא HTML עצמאי + PDF (מודול הושלם)**. מודול חדש [exportHtml.ts](digitek-platform/src/modules/impl-plan/exportHtml.ts): `buildPlanHtml(state)` בונה **מסמך HTML עצמאי מלא** (inline CSS, RTL, Heebo מ-Google Fonts) מכל 6 הסקשנים — כותרת + KPIs, בר התפלגות שכבה, סופר-בריף (טבלה פר-בריף), סיכום תקציב + תזרים חודשי, גאנט (month-grid עם ברים/◆/▲), heatmap FTE (תאים צבועים), אבני דרך/סיכונים/תלויות, שכבות עם חצי זרימה. **כל שדות המשתמש עוברים `esc()`** (הגנת XSS; התוכן בלאו הכי עצמי). `downloadPlanHtml` (Blob+anchor) + `exportPlanPdf` (html2pdf על קונטיינר offscreen, A4 portrait). כפתור "⬇ ייצוא" ב-topbar עם תפריט HTML/PDF (החליף את ה-ייבא הקודם). **אומת חי ב-Playwright** (BYPASS): הרצת `buildPlanHtml` על state לדוגמה (8ח', 2 שורות, גאנט+ms, role FTE, סיכון, תלות, 2 שכבות) → 10,415 תווים, רונדר מלא ומדויק (449,133 כולל מע"מ, כל הסקשנים), תפריט הייצוא נפתח באפליקציה, 0 שגיאות JS. `tsc` נקי. **מודול "תכנית יישום" הושלם — 6 שלבים (scaffold→ליבה→גאנט→סיכונים→שכבות→ייצוא)**. נותר אופציונלי: ייבוא מבריף/חישוב שמור, ייצוא Word, קישור שיתוף `/share`. commit `7856b0f`. |
| 01.12 | **fix(security): הקשחת XSS בייצוא HTML (מסקירה אוטומטית)**. הסקירה תפסה ב-[exportHtml.ts](digitek-platform/src/modules/impl-plan/exportHtml.ts) ערכים דינמיים שהוזרקו ל-HTML בלי escape: מספרים (`l.base`/`l.extra`/`m.s`/`durationMonths`/`riskPct`/`vat`/FTE), תוויות שכבה עם fallback לערך גולמי (`LAYER_LABEL[k] || k`), וצבעים ל-attribute `style`. אף שהתוכן עצמי (RLS פר-משתמש, self-XSS בלבד) — ההגנה זולה. תוקן: `esc` מכסה כעת גם `'`, כל מספר/תווית עובר `esc()`, `safeColor` מאמת מול `^#[0-9a-f]{3,8}$` (אחרת #94a3b8), `layerLabel` מבריח fallback. ה-innerHTML ב-PDF מקבל כעת רק תוכן ממולט. **אומת ב-Playwright עם payload זדוני** (`<img onerror>`/`<script>`/attribute breakout של layer): `pwned=false`, 0 אלמנטים מסוכנים, הכול מבורח לישויות, צבע נפל ל-fallback. `tsc` נקי. commit `a908071`. |
| 01.12 | **feat(knowledge-hub): היועץ מציע "תכנית יישום" בפרויקטי בנייה מלאים**. המשתמש שם לב שמסע למערכת BI/דאטה/בוט לא כלל impl-plan. **אבחון**: המודול היה בקטלוג (Gemini ידע עליו) אבל אף אחת מ-4 דוגמאות המסע ב-[promptBuilder.ts](digitek-platform/src/modules/knowledge-hub/lib/promptBuilder.ts) לא כללה אותו — ומודל few-shot מחקה דוגמאות, אז אף פעם לא בחר בו; גם לא היה חוק תפוקה שמנחה מתי. **תיקון** (prompt-only): חוק #10 (בפרויקט מערכת/פלטפורמה שלמה — הוסף impl-plan אחרי בריף+עלות, לפני ספקים/מכרז) + שילוב השלב בדוגמה D. **אומת חי** מול Gemini (POST ל-`/api/ai-advisor` עם ה-payload החדש): "מערכת שלמה של אקו-סיסטם דאטה/בוט/BI" החזיר `בריף → תכ"ם → impl-plan → ספקים → מכרז`. `tsc` נקי. commit `7dbde3d`. |
| 01.12 | **feat(impl-plan): בורר מקור בריף בטאב סופר-בריף (מוקאפ A, אחרי 3 מוקאפים)**. המשתמש ביקש שכל סלוט בריף יוכל לבוא מ-3 מקורות, ושבריף חדש ישאל רגיל/סופר. **החלטות (AskUserQuestion)**: רגיל=נושא אחד · סופר=מאגד תתי-נושאים; ייבוא ממחולל = קובץ ה-Word שהופק; העלאה = צירוף קובץ + אשכול ידני. **מומש מוקאפ A** (בורר inline): 3 כפתורי מקור בכל סלוט → ממחולל (רשימת בריפים שמורים, בחירה מקשרת id/שם/אשכול) / העלאה (`<input file>` → Storage) / חדש (כרטיסי רגיל/סופר). מקור נבחר = doc chip ירוק עם ✕. **migration 046** — bucket `impl-plan-docs` פרטי + 4 RLS policies (בעלות דרך `implementation_plans.user_id`, `path[1]=plan_id`), הוחל ב-digitek-dev. **types**: `BriefSlot` + `briefSlots?` על ImplPlanState (JSONB). **[briefSources.ts](digitek-platform/src/modules/impl-plan/briefSources.ts)**: `fetchSavedBriefs` (טבלת briefs, cluster_id→שם) + `uploadBriefDoc` + `signedDocUrl`. **רפקטור**: הטאב חולץ ל-[SuperBriefTab.tsx](digitek-platform/src/modules/impl-plan/components/SuperBriefTab.tsx) חדש (כולל LineRow) — ה-builder דק יותר. **אומת חי ב-Playwright** (BYPASS): בורר 3 המקורות לכל בריף, חדש→סופר→chip, פאנל ממחולל (ריק ב-BYPASS עם hint), הוספת שורת תוצר עדיין עובדת (₪70K), מובייל 390px (בורר נערם). `tsc` נקי. **follow-up**: ייבוא ממחולל כרגע מקשר את הבריף (id/שם/אשכול); הורדת/יצירת ה-Word עצמו בלחיצה = שלב הבא. commit `4d5dbdc`. |
| 02.12 | **fix(impl-plan): העלאת בריף עם שם קובץ עברי נכשלה (Invalid key)** — Supabase Storage דוחה תווים לא-ASCII במפתח. `uploadBriefDoc` בנה מפתח עם שם הקובץ המקורי. תוקן: מפתח = `{plan}/brief{n}-{ts}.{ext}` (ASCII, סיומת מסוננת ל-`a-z0-9`); השם העברי נשמר רק לתצוגה ב-chip. commit `6203030`. |
| 22.12 | **release: מיזוג develop→main — הפרודקשן השתחרר מיוני (192 קומיטים עלו חי)**. המשתמש דיווח שכפתור "מלא לי" בבריף לא מופיע; אבחון: הפרויקט ב-Vercel **שוּנה שם** מ-`calculator` ל-`liba` (פרויקט יחיד), וה-production (`calculator-ashen-delta-32.vercel.app` = branch `main`) היה **תקוע מאז יוני** (`00441a6`) — כל עבודת ספט'–דצמ' חיה רק ב-`develop` preview. כתובות `calculator-git-develop-*` קפואות, רק `liba-git-develop-*` עדכני (אבל דורש login). **פתרון — URL אחד**: מיזוג `develop`→`main` ב-worktree מבודד (`../liba-merge`, בלי לגעת ב-working tree המלוכלך), **אפס קונפליקטים** (11 הקומיטים של main היו merge-commits היסטוריים), `npx vite build` עבר נקי, push ל-main → Vercel בנה production אוטומטית. אומת: `calculator-ashen-delta-32.vercel.app` מגיש כעת bundle עם 3 כפתורי autofill (polling 0→3). merge commit `91180b7`. **לקח**: אם המשתמש אומר "לא רואה שינוי" — לבדוק קודם ש-URL הוא הפרודקשן העדכני (`calculator-ashen-delta-32`=main) ולא alias ישן/preview; `npx vercel project ls` מראה ש-production URL של `liba` הוא `calculator-ashen-delta-32`. |
| 24.12 | **fix(security): חסימת הסלמת הרשאות — `is_admin` בלתי-כתיב ללקוח**. המשך לממצא הקודם: סקירה אוטומטית תפסה ש-RLS של `admin_documents` (וכל גייט אדמין במערכת) נשען על `profiles.is_admin`, בעוד ש-anon+authenticated החזיקו **GRANT כללי ברמת הטבלה** על `profiles` (כל העמודות, כולל `is_admin`), וה-policy "update own profile" הוא `USING(auth.uid()=id)` ללא `WITH CHECK`. כך כל משתמש מחובר יכול היה `UPDATE profiles SET is_admin=true WHERE id=auth.uid()` ולהפוך לאדמין-על. אבחון: הרשאה הייתה ברמת-טבלה (שלילה ברמת-עמודה = no-op). [migration 056](digitek-platform/supabase/migrations/056_profiles_lock_is_admin.sql) — `REVOKE INSERT,UPDATE` על הטבלה מ-anon+authenticated, ואז `GRANT` ברמת-עמודה על כל העמודות הבטוחות (ללא `is_admin`) ל-authenticated. החלפת אדמין ממשיכה דרך `admin_update_profile()` (SECURITY DEFINER, עוקף grants); Profile.tsx לא נשבר; anon לא מקבל כתיבה (RLS חוסם ממילא). Audit: רק הבעלים הלגיטימי היה admin. אומת ב-SQL: אפס grant כתיבה על `is_admin`, העמודות הבטוחות נשמרו. commit `a469db6`. |
| 24.12 | **fix(security): קישורי מרכז המסמכים → DB עם RLS admin-only**. סקירת אבטחה אוטומטית תפסה שקישורי ה-artifacts (ERD, מיגרציה, מטריצת סיכוני אבטחה, GCP) היו קשיחים ב-bundle — גייט `isAdmin` מסתיר UI בלבד, לא את ה-URL; ובנוסף `public/docs-hub.html` היה חשוף לגמרי ללא auth. [migration 055](digitek-platform/supabase/migrations/055_admin_documents.sql) — טבלה `admin_documents` עם RLS `SELECT` ל-`is_admin` בלבד (ללא write policies; תבנית `COALESCE((SELECT is_admin FROM profiles WHERE id=auth.uid()),false)`), 5 מסמכים seeded. hook [useAdminDocuments.ts](digitek-platform/src/modules/admin/hooks/useAdminDocuments.ts) שולף ב-runtime; [DocsHub.tsx](digitek-platform/src/modules/admin/components/DocsHub.tsx) מרנדר מה-DB עם loading/empty states + מיפוי `color`→class. `public/docs-hub.html` נמחק. אומת: `tsc` נקי + Playwright מקומי (BYPASS=anon → RLS חוסם → empty state, 0 שגיאות). **פתוח לתומר**: הקישורים היו ציבוריים — כדאי ל-unshare/לפרסם מחדש את ה-artifacts ב-claude.ai (אם היו "anyone with link") + לעדכן את ה-URLs בטבלה. commit `fd44f32`. |
| 24.12 | **feat(admin): טאב "מסמכים" חדש בפאנל הניהול**. המרה של `digitek-platform/public/docs-hub.html` (מרכז מסמכים — 5 מסמכי מכירה/תכנון) לרכיב React תקני [DocsHub.tsx](digitek-platform/src/modules/admin/components/DocsHub.tsx) + [DocsHub.module.css](digitek-platform/src/modules/admin/components/DocsHub.module.css). טאב חדש 📄 "מסמכים" ב-`/admin` ליד "תמיכה" (`'docs'` ב-`AdminTab`, lazy import + רינדור ב-AdminPanel, deep-link `?tab=docs`). 5 כרטיסים (מצגת Pre-Sale, ERD, מיגרציה, אבטחה, GCP) עם תגיות/פס צבע/אייקונים, קישורים `target=_blank`, CSS בצבעי ליבה (`color-mix` כבר בשימוש). אומת: `tsc` נקי + Playwright דסקטופ + מובייל 390px (0 שגיאות). commit `a3d0257`. |
| 24.12 | **fix(infra): שחזור URL יומי — Vercel rename + Supabase auth**. פרויקט Vercel שונה בחזרה מ-`liba` ל-`calculator` דרך CLI (`npx vercel project rename`) — ה-URL `calculator-git-develop-*` חזר לחיים. קוד auth חזר ל-`window.location.origin` (commit `16cd6ff`). Supabase Site URL תוקן מ-`localhost:5173` ל-`https://calculator-ashen-delta-32.vercel.app`. נוסף `https://calculator-ashen-delta-32.vercel.app/**` ל-Redirect URLs. |
| 23.12 | **fix(auth): redirectTo לא מנסה preview URLs שאינם ב-Supabase whitelist**. `window.location.origin` על `liba-git-develop-*` גרם ל-Supabase ליפול ל-`localhost:5173` באיפוס סיסמה וכניסת Google. `AUTH_REDIRECT_BASE` ב-useAuth.ts + Login.tsx עכשיו = `VITE_APP_URL` ∣∣ production URL לכל מה שאינו localhost. commit `f0df95b`. |
| 23.12 | **feat(infra): הגירת coe-hub → digitek-dev — מודולי eligibility + SmartItur/recruit מובְנים ב-LIBA**. coe-hub הושהה לצמיתות. **migration 047** — סכמת `recruit` מלאה ב-digitek-dev (18 טבלאות, 4 RPCs, RLS 3 תפקידים, bucket `recruit-cvs`). **migration 048** — סכמת `eligibility` ב-digitek-dev (4 טבלאות, 2 triggers, RLS פרמיסיבי, bucket `cv-files`). שתי הסכמות נחשפות ל-Data API: `alter role authenticator set pgrst.db_schemas = 'public, graphql_public, eligibility, recruit'`. **מודול eligibility** (27 קבצים): `src/modules/eligibility/` עם engine/check-flow/pages/hooks/data/components, `src/lib/supabaseEligibility.ts` (digitek-dev + schema eligibility). **מודול recruit** (27 קבצים): `src/modules/recruit/` — SmartItur הועתק מ-coe-recruit, כל paths עודכנו ל-`/recruit/*`, supabase → digitek-dev + schema recruit, `src/lib/supabaseRecruit.ts`. **חיבור ל-LIBA**: routes `/eligibility/*` + `/recruit/*` ב-App.tsx; פריטי Sidebar `🔍 בדיקת זכאות` + `🎯 SmartItur — גיוס`. **הסרת coe-hub מ-keep-alive** (`.github/workflows/supabase-keep-alive.yml`). `tsc` נקי. עדיין נדרש: QA ידני ב-preview + מחיקת coe-hub ע"י תומר ב-Supabase dashboard + deprecation של coe-recruit-sigma / eligibility-engine-sigma ב-Vercel. |
| 22.12 | **feat(ai-autofill): שכפול ל-מחולל בריפים**. שכפול שני — המודול הראשון ב-`useState` (לא reducer), מוכיח שהמנוע עובד גם בלי actions. קובץ adapter אחד [briefAutofill.ts](digitek-platform/src/modules/brief-generator/briefAutofill.ts) (`AutofillModule<BriefFill>`) ממלא 20 שדות טקסט חופשי לפי dot-paths של `WizardState` (זיהוי / מצב קיים / ארכיטקטורה / תיאור / יעדים); `responseSchema` עם `fields:[{path(enum),value}]`, `validate` whitelist שזורק path שאינו ברשימה (מגן מפני כתיבה לשדות לא-צפויים), `buildPreview` מקבץ לפי קטגוריה. ב-[BriefWizard.tsx](digitek-platform/src/modules/brief-generator/BriefWizard.tsx): `applyAiFields` ממחזר את `setPath` הקיים ב-**setState אטומי יחיד** (במקום N×onChange → N re-renders), באנר + מודאל, `onApplied`→`goStep(1)`. אין פעולת reducer חדשה — רק closure. `tsc` נקי. **אומת חי ב-Playwright** (BYPASS, fetch mock, אשכול ניתוח מערכות): preview מקובץ, path לא-חוקי נזרק (9→8), מילוי — `identification.*` + `currentSituation.businessProblem` העמוק + `projectDescription.*` + `goals.*`, שדות שלא סופקו שמרו על ברירת התבנית (overwrite סלקטיבי), קפיצה לשלב 1, מובייל 390px. הבא: תכנית יישום (`setMeta`/`setParams`). commit `371f226`. |
| 10.12 | **feat(ai-autofill): שכפול ל-מחשבון AI/ML**. שכפול ראשון של המנוע הגנרי (אימות הארכיטקטורה). קובץ adapter אחד [aimlAutofill.ts](digitek-platform/src/modules/aiml-calculator/aimlAutofill.ts) (`AutofillModule<AimlFill>`) — `systemPrompt` מקטלוג 16 התוצרים של סעיף 3.16, `validate` זורק itemId שאינו ב-`AIML_ITEMS` + size לא חוקי (מגן על `data.ts`), `buildPreview` מציג גודל·כמות·₪ פר תוצר, `applyToState`→`APPLY_AI_FILL`. action `APPLY_AI_FILL` חדש ב-[useAimlCalculator.ts](digitek-platform/src/modules/aiml-calculator/useAimlCalculator.ts) (replace/merge — בונה מחדש את `entries` כך שכל הקטלוג נוכח, replace מתחיל ריק+unchecked). באנר + מודאל ב-[AimlCalculator.tsx](digitek-platform/src/modules/aiml-calculator/AimlCalculator.tsx), היועץ הישן→FAB משני "💬 התייעץ (פר-תוצר)". `tsc` נקי. **אומת חי ב-Playwright** (BYPASS, fetch mock, טאב "תוצרי AI"): preview מלא, itemId לא-חוקי נזרק (3→2), מילוי — spec בינוני base=1, llm גדול base=1+extra=1 (₪600K), project/period 12/matching off הוחלו, בדיוק 2 מסומנים (replace), קפיצה לשלב 3, מובייל 390px. **מוכיח: הוספת מודול = קובץ adapter אחד + action אחד.** הבא: בריף (`onChange(path,val)`, ללא reducer) → תכנית יישום (`setMeta`/`setParams`). commit `1d07362`. |
| 10.12 | **feat(ai-autofill): מנוע מילוי AI גנרי — POC במחשבון תכ"ם**. העוזר AI הפך פרו-אקטיבי: באנר "✨ רוצה שאמלא לך את הטופס?" → המשתמש מתאר את הפרויקט → Gemini מחזיר נתונים מובְנים → **תצוגה מקדימה + אישור** → מילוי אטומי של הטופס. ארכיטקטורת **Adapter Pattern** (inversion of control) — הוספת מודול = קובץ adapter אחד שמממש `AutofillModule<T>`, בלי נגיעה במנוע. **3 קבצים גנריים חדשים**: [aiAutofill.ts](digitek-platform/src/lib/aiAutofill.ts) (transport — קורא ל-`/api/ai-advisor` עם `responseSchema`+`responseMimeType:'application/json'`+`thinkingBudget:0`, דפוס `roved5Chat` האמין במקום regex-strip, לעולם לא זורק, שגיאות עברית), [autofillModule.ts](digitek-platform/src/lib/autofillModule.ts) (החוזה: `systemPrompt`/`responseSchema`/`validate`/`buildPreview`/`applyToState`), [AiAutofillModal.tsx](digitek-platform/src/components/AiAutofillModal.tsx)+CSS (מכונת מצבים input→loading→preview→apply; `applyToState` רק בלחיצת "מלא"; ביטול בקשה בסגירה). **POC תכ"ם**: [takamAutofill.ts](digitek-platform/src/modules/takam-calculator/takamAutofill.ts) (adapter — `validate` זורק ids שאינם ב-`rolesData` + מכריח רמה קיימת לתפקיד → **מגן על `data.ts` המוגן**), action `APPLY_AI_FILL` אטומי ב-[useCalculator.ts](digitek-platform/src/modules/takam-calculator/useCalculator.ts)+types (replace/merge, מחליף N×ADD_AI_ROLE), באנר ב-[TakamCalculator.tsx](digitek-platform/src/modules/takam-calculator/TakamCalculator.tsx) + `onApplied`→GO_STEP 3. `AiAdvisorModal` הישן נשמר כ-FAB משני "💬 התייעץ (פר-תפקיד)". `tsc` נקי. **אומת חי ב-Playwright** (BYPASS, fetch mock ל-endpoint): preview מלא, id לא-חוקי נזרק (3→2), מילוי לתמהיל עם רמה ג' (PMO ₪202, אחראי פרויקט ₪248 — תואם נספח יג), קפיצה לשלב 3, סה"כ ₪95K חי, מובייל 390px (bottom-sheet). הקריאה האמיתית ל-Gemini תיבדק ב-preview. **הבא: שכפול ל-AI/ML → בריף → תכנית יישום** (רק 5 שדות ה-adapter משתנים). commit `fba1c10`. |
| 25.12 | **feat(ecosystem): מעבר לגיוס עם pre-fill מהמחשבון/בריף (deep-link)**. המשתמש ביקש שהמעבר לגיוס יביא איתו מה שכבר ידוע ("כל היופי באקו-סיסטם"). לחיצה על "למודול הגיוס" (טוסט/בועה) מנווטת כעת ל-`/recruit/home?new=1&title=...&ministry=...` במקום `/recruit` ריק. `RecruitNudge` קיבל prop `prefill` + helper `recruitUrl` (URLSearchParams, עברית מקודדת). כל מסך תוצאות גוזר מה-state: **תכ"ם** — תפקיד יחיד→שם התפקיד, כמה→שם הפרויקט (`state.mix`/`rolesData`/`project`); **AI/ML** — שם הפרויקט (`state.project`); **בריף** — `identification.projectName`. צד הגיוס: [HomePage.tsx](digitek-platform/src/modules/recruit/pages/HomePage.tsx) קורא `useSearchParams`, פותח אוטומטית את אשף "גיוס חדש" כש-`new=1` (admin בלבד), ממלא `roleTitle`=title + hint "↳ מתוך הפרויקט ב{ministry}", ומנקה את הפרמטרים (replace) שרענון לא יפתח שוב. אומת: בניית ה-URL (עברית→%XX→פענוח תקין) + `tsc` נקי. צד הגיוס מאחורי auth → QA ב-preview. **הרחבה עתידית**: מילוי דרישות סף (keywords) מהתפקיד. commit `94a2526`. |
| 27.12 | **fix(recruit): deadlock ב-`onAuthStateChange` תקע את כל מודול הגיוס + 2 תיקוני ויזרד**. המשתמש דיווח: BACK מהגיוס לליבה נתקע על "טוען..." לנצח, dropdown "מנהל" ריק, "כל מערכת גיוס לא עובדת". **בדיקה מקיפה** (DB→client): ה-DB **תקין לגמרי** — recruit חשוף ל-Data API, 51 RLS policies (כולל `recruit_cvs_insert` דרך WITH CHECK — טעיתי בתחילה כשחיפשתי INSERT ב-USING), `recruit.role()`=admin ל-tomer, buckets + RPCs (`claim_profile`/`interview_candidates`). `tenders=0` היה **תסמין** (אף גיוס לא נוצר), לא סיבה. **השורש — client-side**: [recruit/hooks/useAuth.ts](digitek-platform/src/modules/recruit/hooks/useAuth.ts) עשה `await claim()` **בתוך** callback של `onAuthStateChange` — ה-callback רץ בנעילת `navigator.locks` של GoTrue, ו-await לקריאת Supabase שם **תוקע את הנעילה לצמיתות** → כל `getSession`/query עתידי נתקע (BACK="טוען...", data.users לא נטען → dropdown ריק, `create()` תקוע → אף גיוס). אותו class כמו 25.12, שורש אחר. **תיקון**: callback סינכרוני + `setTimeout(0)` שדוחה את `claim()` מחוץ לנעילה. **נלווים** ([HomePage.tsx](digitek-platform/src/modules/recruit/pages/HomePage.tsx) NewTenderWizard): (1) שלב 1 — כפתור "המשך" כבר לא נעול בשקט; בלחיצה עם שם גיוס/תפקיד חסר מוצף חיווי אדום. (2) dropdown "מנהל" — effect שבוחר ברירת מחדל כשה-users נטענים (הוויזרד נפתח דרך deep-link `?new=1` לפני שה-reload הסתיים → initializer רץ על users ריק). `tsc` נקי. **מאחורי auth → QA ב-preview**: היכנס לגיוס → צור גיוס מקצה-לקצה → BACK לליבה. commit `559919c`. |
| 27.12 | **feat(recruit): שלבים מוצעים + עריכת שם שלב (SDD מלא — brainstorming→spec→plan→execute)**. המשתמש: "מפ"ל" הוא ז'רגון שלא כל HR מכיר; השלבים צריכים להיות **הצעה** שהכותב מתאים (שם/הסרה/הוספה), "אם לא את זה אז מה כן — הכותב מחליט". אחרי brainstorming + 3 מוקאפים ([public/mockups/recruit-stages/](digitek-platform/public/mockups/recruit-stages/index.html) — A רשימה / B כרטיסים / C הצעה-מודגשת) נבחר **A**. spec: [specs/2026-12-27-recruit-stage-rename-design.md](digitek-platform/docs/superpowers/specs/2026-12-27-recruit-stage-rename-design.md), plan: [plans/2026-12-27-recruit-stage-rename.md](digitek-platform/docs/superpowers/plans/2026-12-27-recruit-stage-rename.md). **מבנה**: override שמות **פר-גיוס** ב-`stage_labels jsonb` על `recruit.tenders` ([migration 057](digitek-platform/supabase/migrations/057_recruit_tenders_stage_labels.sql), default `{}`, הוחל ב-digitek-dev); rename ויזואלי בלבד (ה-key `mapal` לא משתנה — אותו מסך/לוגיקה). helper `stageLabel(key,labels)` ב-[stages.ts](digitek-platform/src/modules/recruit/lib/stages.ts) = מקור אמת; `buildPipeline` מקבל `labels` ושומר אימוג'י (`icon` חדש ב-BUILTIN_STAGES); כל 9 הקוראים (3 buildPipeline + 6 BUILTIN_LABEL ישירים) עברו דרכו. **שלב 4 בוויזרד** ([HomePage.tsx](digitek-platform/src/modules/recruit/pages/HomePage.tsx)) שוכתב לרשימת שלבים: ✎ שינוי שם inline, 🗑 הסרה (→`disabled_stages`+שחזור), ➕ הוספה (→`custom_stage` passfail+gate בסיסי, הגדרה מלאה אחר כך בעורך), משקל לשלבי דירוג. ולידציה ≥1 שלב. **עורך השלבים** ([StagesEditorPage.tsx](digitek-platform/src/modules/recruit/pages/StagesEditorPage.tsx)) — ✎ חדש לשלב מובנה (עד היום רק למותאם) → update `stage_labels`. **self-review fix**: `wSum` נספר רק משלבים משוקללים **פעילים** (הסרת שלב משוקלל גרעה אותו). `tsc` נקי. **QA ע"י המשתמש** (מאחורי auth). commits `559919c`→(stage rename: תשתית/ויזרד/עורך/fix). |
| 28.12 | **fix(recruit): סבב QA ללקוח על ויזרד הגיוס — 6 תיקונים + העלאה לפרודקשן**. אחרי בדיקת המשתמש בפריוויו: (1) **שלב ציון מול עבר/לא-עבר** — באג: אחרי הסרת שלב משוקלל (ראיונות 30%) אי אפשר היה להוסיף שלב שייקח את האחוזים החסרים (כל שלב שנוסף נולד כשער). ➕ "הוסף שלב" פותח כעת בחירה — "📊 שלב ציון (אחוזים)" או "✅ שלב עבר/לא-עבר"; שלב ציון מקבל שדה % ונספר ב-wSum (→ `custom_stage` weighted, נספר ב-SummaryPage דרך `customParts`). (2) הוסרו המלל "שער" ושורת ההסבר — שלב ללא משקל מוצג "—". (3) **dropdown "מנהל" ריק** — `useData.reload` חזר מוקדם על `tenders=0` *לפני* שליפת `users`; עכשיו נשלף גם ב-early-return. (4) **ניסוח קו"ח** — "יש קו"ח לטעינה" → "האם כבר אספת קורות חיים?" + hint שההעלאה בשלב הבא. (5) **שדה אחוז עם 0 תקוע** — `value={x||''}` + `onFocus select`. (6) **שם שלב חדש** — נולד `name=''` (לא "שלב חדש" שנדבק להקלדה) + `extraWeighted` נספר רק עם שם. `tsc` נקי בכל commit. **מוזג ל-main → פרודקשן**. commits `00165ff`,`43c5998`,`c61519d`,`178bab0`,`21c60ed`. |
| 28.12 | **feat(recruit): הוספת מועמדים ב-3 מסלולים (SDD מלא — brainstorming→spec→plan→execute)**. המשתמש הגיע למסך "מועמדים וקו"ח" (הוספה ידנית שמית בלבד) ושאל "ככה אני טוען מועמדים?". ביקש 3 מסלולים: ידני שמי · **קו"ח בכמות** (עד 150 PDF/Word, המערכת "מחלצת ויודעת לטעון") · אקסל. אחרי brainstorming + מוקאפ ([public/mockups/recruit-candidates/](digitek-platform/public/mockups/recruit-candidates/index.html)) + spec/plan. **ללא שינוי DB** — `candidates` + bucket `recruit-cvs` קיימים. **[lib/cvExtract.ts](digitek-platform/src/modules/recruit/lib/cvExtract.ts)** (חדש) — `extractFromCv`: קו"ח עם טקסט → `parseCvFile` → Gemini; קו"ח סרוק (טקסט<40) → `renderPdfFirstPageImage` (pdfjs→canvas) → Gemini **vision** (`inline_data`). הכל דרך `/api/ai-advisor` (proxy שקוף) עם `responseSchema`; `parseExtractResponse` pure עם `extractJsonObject` fallback (לעולם לא זורק). **[lib/excelImport.ts](digitek-platform/src/modules/recruit/lib/excelImport.ts)** (חדש) — `guessColumns` (זיהוי שם/חברה/טלפון/אימייל לפי מילות מפתח עברית+אנגלית) + `parseCandidatesXlsx` (`header:1`→`string[][]`). **[CandidatesPage.tsx](digitek-platform/src/modules/recruit/pages/CandidatesPage.tsx)** שוכתב — 3 כרטיסי מסלול; קו"ח bulk ב-batches של 5 עם פס התקדמות; אקסל עם מיפוי ניתן-לתיקון; **טבלת תצוגה מקדימה משותפת** (עריכה, תג מקור, "כבר קיים", שם חובה) → `createFromPreview` יוצר candidates+scores+מצרף קו"ח. הטופס הידני/רשימת הקו"ח/ייבוא JSON הקיימים נשמרו. 8 unit tests (parse+columns) עוברים, `tsc` נקי. **3 תיקוני אבטחה מסקירה אוטו'**: (א) PII — שמות מועמדים אמיתיים במוקאפ הוחלפו בפיקטיביים; (ב) `XLSX_MAX_MB=8` + `sheetRows:2000` (DoS/decompression-bomb); (ג) contentType מפורש + `allowed_mime_types` על bucket (migration 058, server-side). ⚠️ **PII עובר ל-Gemini** (תוכן הקו"ח נשלח ל-Google לחילוץ — חלק מהדרישה). **QA ע"י המשתמש** (מאחורי auth, ה-AI נבדק חי בפריוויו). commits `6d137e9`→`49e5fd1`. |
| 28.12 | **fix(recruit): QA/נרמול טלפון בייבוא מועמדים**. המשתמש בדק חי — ה-AI חילץ טלפונים בפורמטים מגוונים מהקו"ח (`+972-53-500-1214`, `053 437 9787`, `0534.13.13.12`). נוסף `normalizeIsraeliPhone` ([cvExtract.ts](digitek-platform/src/modules/recruit/lib/cvExtract.ts)) — מסיר רווחים/מקפים/נקודות, ממיר `972+`→`0`, ומחזיר ריק אם לא מספר ישראלי תקין (9–10 ספרות) — "אם לא תקין, לא לרשום". מוחל ב-`parseExtractResponse` (cv) וב-`buildExcelPreview` (אקסל). + רמז ב"קורות חיים" שמסביר למה 0 (התצוגה המקדימה טרם נשמרה). 4 unit tests חדשים. **מוזג ל-main → פרודקשן**. commit `38ea990`. |
| 28.12 | **feat(recruit): כפתור "👁 הצג" לקו"ח ברשימת המועמדים**. עד היום היה רק "החלף"/"העלה". נוסף כפתור "הצג" (רק כשיש `cv_path`) שיוצר signed URL ל-bucket הפרטי `recruit-cvs` (שעה) ופותח בטאב חדש — PDF מוצג inline (contentType תקין ממיגרציה 058), Word יורד. 2 הכפתורים עטופים ב-span flex. `tsc` נקי. commit (dev). |
| 28.12 | **feat(recruit): בחירה מרובה בתנאי סף — העברה/פסילה/השלמה גורפת**. עד היום החלטת HR הייתה פר-מועמד בלבד (בתוך השורה הנפתחת). נוסף ל-[HrPage.tsx](digitek-platform/src/modules/recruit/pages/HrPage.tsx): checkbox פר שורה + "בחר הכל" בכותרת (admin), וסרגל פעולות דביק (`bulkBar`) שמופיע כשיש בחירה — "✔ אשר סף → מפ"ל" / "📎 דורש השלמה" / "✖ פסול בסף" / ביטול. `bulkStatus` עושה **upsert** ל-`hr_screenings` (`onConflict: candidate_id`) — יוצר רשומת screening אם חסרה (חשוב למועמדים שיובאו דרך CandidatesPage ואין להם screening). `colSpan` עודכן ל-`colCount` דינמי. `tsc` נקי. commit (dev). |
| 27.12 | **feat(sidebar): הפרדת פריטי BETA לתחתית התפריט**. המשתמש ביקש ששני פריטי ה-BETA (תכנית יישום 🗺️, בדיקת זכאות 🔍) לא יהיו חלק מהתפריט הפרודקשן העובד. ב-[Sidebar.tsx](digitek-platform/src/components/Sidebar.tsx) הם הועברו ב-`NAV_ITEMS` מאמצע הרשימה לסופה (אחרי ספקים זוכים), והרינדר מוסיף כותרת מפרידה "בפיתוח" לפני פריט ה-BETA הראשון (`isFirstBeta = item.beta && !NAV_ITEMS[i-1]?.beta`). CSS: `.betaSep` עם `margin-top:auto` + קו מפריד — דוחף את קבוצת ה-BETA לתחתית, בדיוק מעל "ניהול מערכת" (אדמין בלבד). `margin-top:auto` עבר מ-`.adminLink` ל-`.betaSep`. `tsc` נקי. commit `79afa8a`. |
| 25.12 | **fix(recruit-nudge): התזכורת לא הופיעה בחישובים שמורים — תיקון מצב `clicked` + מיקום**. המשתמש דיווח שהתזכורת לא מופיעה בחישובים קיימים/שמורים. **אבחון**: לא ספציפי לשמורים — במצב `clicked` (אחרי כניסה אחת למודול הגיוס) הרכיב החזיר `return null` → שום דבר בשום מסך תוצאות. בנוסף הבועה ישבה באותה פינה כמו `.aiFab` (autofill bottom:24 + advisor bottom:80) → חפיפה. **תיקון**: (1) הבועה (`.waReminder`) מופיעה כעת גם ב-`clicked` וגם ב-`dismissed` — רק הטוסט המלא נשאר חד-פעמי, כך שבכל מסך תוצאות (חדש או שמור) יש כניסה עדינה לגיוס. (2) הבועה הוזזה ל-`bottom:132px` (מובייל 128) כדי לשבת מעל ה-FABs של המודול בלי לכסותם. אומת חי (state=clicked → בועה מופיעה מעל הכפתורים). `tsc` נקי. commit `c67b4de`. |
| 25.12 | **fix(recruit-nudge): ה-fallback אחרי "מאוחר יותר" = בועת וואטסאפ עדינה (לא לינק)**. המשתמש דיווח שהפופ-אפ לא קפץ אחרי חישוב; אבחון (שחזור מקומי נקי) הראה שהפיצ'ר **עובד** — הטוסט קופץ בשלב 4 במצב נקי. אצלו ה-`localStorage['liba:recruitNudge']` כבר `dismissed` → לפי העיצוב (פעם אחת) מוצג ה-fallback. אבל ה-fallback היה **לינק טקסט מקווקו** — לא תאם לכוונה "עדין כמו הודעת וואטסאפ". תוקן: ה-fallback (`state==='dismissed'`) הוחלף לבועה צפה בסגנון "לא נקרא" (`.waReminder` — אייקון ורוד + נקודה ירוקה פועמת + "מודול הגיוס מחכה"), אותה שפה ויזואלית של `RecruitReminder`. אומת חי (dismissed→בועה מופיעה בשלב 4). `tsc` נקי. commit `0151840`. |
| 25.12 | **fix(perf): מעברי ליבה↔מודול נתקעו על "טוען..." — ביטול GoTrueClient כפול**. המשתמש דיווח שהמעבר בין ליבה לגיוס (והפוך) לוקח "שנים" עם "טוען..." אינסופי. **אבחון**: 3 Supabase clients נפרדים — `supabase.ts` (ראשי), `supabaseRecruit.ts`, `supabaseEligibility.ts` — כל אחד `createClient` עם GoTrueClient משלו על **אותו מפתח אחסון auth**. שני+ GoTrueClients מתחרים על `navigator.locks` ⇒ `getSession()` נתקע בכל מעבר (אותו class כמו באג 24.12; התיקון אז העביר רק *קריאות* auth ל-client הראשי אבל ה-clients השניים עדיין נוצרו). ה-eligibility client נטען app-wide ולכן השפיע על כל המעברים. **תיקון**: שני הקבצים הומרו מ-`createClient` ל-**Proxy דק מעל ה-client הראשי** — `.from`/`.rpc` → `main.schema('recruit'|'eligibility')` (נושא JWT → RLS נשמר), `.auth`/`.storage` → מואצלים לראשי. **GoTrueClient יחיד** → אין תחרות. ללא churn בקוד המודולים (אותו API). **אומת מקומית**: אזהרת "Multiple GoTrueClient" **נעלמה** מהקונסול (הייתה קבועה לפני), `tsc` נקי. flow auth מלא דורש QA ב-preview. commit `cb17db1`. |
| 25.12 | **feat(recruit): סדר בטופבר מערכת הגיוס (מוקאפ B מתוך 3)**. המשתמש דיווח שהטופבר מבולגן (מיתוג + "🏠 בית" כחול + "⬅ לליבה" דחוסים, שני "בית" מבלבלים, דף בית כמעט ריק). אחרי brainstorming + 3 מוקאפים ([public/mockups/recruit-nav/](digitek-platform/public/mockups/recruit-nav/index.html) — A פירורי לחם / B יציאה מופרדת+chip / C לוגו=בית מינימלי) נבחר **B**. ב-[RecruitApp.tsx](digitek-platform/src/modules/recruit/RecruitApp.tsx) `Layout`: הוסר הטאב "🏠 בית" (הלוגו עצמו לחיץ → `/recruit/home` = רשימת גיוסים); "⬅ לליבה" מובדל בקצה (`nav('/')`); **בתוך גיוס** (`!isGlobal && tender`) המיתוג מוחלף ב-**chip ורוד** `📋 {role_title||title}` (שם הגיוס הפעיל) לצד טאבי השלבים; דף הבית נקי מטאבי שלבים. CSS: `.tenderChip` + `.brand{cursor:pointer}`. אפיון: [specs/2026-12-25-recruit-nav-design.md](digitek-platform/docs/superpowers/specs/2026-12-25-recruit-nav-design.md). `tsc` נקי; הטופבר מאחורי auth של גיוס → QA ידני ב-preview (לא ניתן ב-BYPASS). commit `49053b0`. |
| 29.12 | **fix(knowledge-hub): שגיאת "לא הצלחתי לפענח JSON מ-Gemini" בצ'אט מרכז הידע**. תומר דיווח (מול צילום מסך של "אני רוצה את טבלת התעריפים של התכ״ם להורדה") על `Expected ',' or '}' after property value in JSON at position 52`. **אבחון** — שני גורמים מחברים: (1) [promptBuilder.ts](digitek-platform/src/modules/knowledge-hub/lib/promptBuilder.ts) `buildGeminiPayload` כלל רק `responseMimeType:'application/json'` **בלי `responseSchema`** — Gemini לא מחויב ל-escaping תקין. (2) **הדוגמאות ב-prompt עצמן היו JSON שבור** — `תכ"ם`/`מע"מ` נכתבו עם מירכאות כפולות ASCII לא-escaped בתוך ערכי JSON (שורות 57-60), אז Gemini חיקה וייצר `"summary":"...התכ"ם..."` שהמירכאה בו סוגרת את המחרוזת מוקדם (שורה 3 בתשובה = `summary`). אותו class כמו הבאג שתוקן ברובד 5 (17.09). **תיקון 3-חלקי** (מוכח ברובד 5): (א) הוספת `responseSchema` מלא ל-`generationConfig` (kind/summary/tags/answer/resources/steps + `prefill_params` עם 12 המפתחות האפשריים כ-properties, כי Gemini דורש properties לא-ריקות ל-object). (ב) helper `extractJsonObject` כ-fallback ב-[advisor.ts](digitek-platform/src/modules/knowledge-hub/lib/advisor.ts) — אם `JSON.parse` ישיר נכשל, שולף את האובייקט המאוזן ומנסה שוב. (ג) ניקוי כל `תכ"ם`/`מע"מ`/`תכ\\"ם` בדוגמאות לגרש עברי `״` (U+05F4) כדי לא ללמד את Gemini מירכאות שוברות. `tsc` נקי. **עודכן בהמשך** — ראה השורה הבאה (ה-`responseSchema` עצמו הסתבר כגורם הבעיה). |
| 30.12 | **feat(takam): הקלדת שעות מדויקות ל"משרה מלאה" (לא רק סליידר)**. תומר ביקש אופציה להזין מספר שעות מדויק בכרטיס הסיכום העליון של שלב 3 (עד היום רק סליידר 120–250). נוסף שדה `type=number` ([Step3Mix.tsx](digitek-platform/src/modules/takam-calculator/Step3Mix.tsx)) מסונכרן עם הסליידר דרך `SET_HOURS_MULTIPLIER` (payload = `hours/180` **בדיוק מלא** — בלי עיגול ל-2 ספרות שהיה גורם לסטייה של שעה, למשל 190→191). טווח 40–400, `onFocus select`, הסתרת spinners. סליידר הורחב ל-300. CSS `.hoursTopInput` לרקע הכהה (לבן שקוף). השעות המדויקות פר-תפקיד כבר היו קיימות דרך ✏️. `tsc` נקי. |
| 30.12 | **fix(ui): כפתורים צפים חופפים בפינה — רכיב StretchFab מאוחד + תיאום lanes (אפשרות ג')**. תומר דיווח (צילום) שהכפתורים הצפים נדחסים/חופפים בפינה שמאל-למטה: כפתור ה-autofill ("✨ רוצה שאמלא", bottom:24), ה-advisor ("💬 התייעץ פר-תפקיד", bottom:80), ובועת הגיוס RecruitReminder (bottom:20) — כולם באותה פינה. אחרי 3 מוקאפים ([public/mockups/floating-fabs/](digitek-platform/public/mockups/floating-fabs/)) נבחר **אפשרות ג' מאוחדת**: כל הבועות כעיגול 52px שנמתח לכמוסה ב-hover (אותה אנימציה של RecruitReminder), מוערמים ב-lanes. רכיב משותף חדש [StretchFab.tsx](digitek-platform/src/components/StretchFab.tsx)+CSS (icon/label/variant teal·slate·pink/bottom/openWidth/badge; `--open-w` inline; CSS `:hover`/`:focus-within` stretch). **lanes**: autofill(20) · advisor(84) · RecruitReminder(148) · RecruitNudge waReminder(212) — אפס חפיפה. **RecruitReminder מודע-לנתיב** (`useLocation`): bottom:148 בעמודי `FAB_PAGES` (/calculator /briefs /brief-generator), bottom:20 בשאר — כך אין פער כשאין כפתורי מחשבון. הוחל ב-TAKAM (autofill+advisor), AI/ML (autofill+advisor), BriefWizard (autofill), RecruitReminder, RecruitNudge. `tsc` + `vite build` נקיים. **אומת ע"י תומר ("מקסים") — מוזג develop→main, חי בפרודקשן** (`calculator-ashen-delta-32`, bundle `index-CrOlPZai.js`). |
| 30.12 | **fix(knowledge-hub): השורש האמיתי — `responseSchema` גרם ל-degeneration loop ב-Gemini**. אחרי שהתיקון מ-29.12 (responseSchema + ניקוי מירכאות + thinkingBudget) העלה לפרודקשן, תומר דיווח שעדיין נכשל — הפעם על "אני רוצה אפליקציה לחדרי מיון" ("לא הצלחתי לפענח את תשובת Gemini"). **אבחון שיטתי חי מול Gemini** (סדרת בדיקות vitest זמניות מול ה-endpoint): (1) אימות שכל ה-URLs + ה-bundle בפרודקשן אכן מכילים את התיקון (שללתי cache/alias). (2) `finishReason=MAX_TOKENS` עם 16k טוקנים — Gemini נכנס ל**לופ קשקוש אינסופי** בתוך שדה `prefill_params.title` של השלב הראשון (כותב ומוסיף מילים בלי רווחים עד התקרה). ה-`maxLength` בסכמה **התעלם ממנו לגמרי**. (3) temperature לא היה הלֶבֶר (0.2→87% כשל, 0.75→50%, 0.9→75% — כולם גרועים). (4) **בדיקת A/B מכרעת**: עם `responseSchema` → 4/6 כשל; **בלי** `responseSchema` → 6/6 הצלחה. ה-structured-output עם הסכמה המקוננת (`prefill_params`) הוא שהכניס את Gemini ללופ. **התיקון**: הסרת `responseSchema` לחלוטין; ה-escaping של מירכאות (תכ״ם) נפתר ממילא ע"י ניקוי הדוגמאות בפרומפט (לא ע"י הסכמה). נשארו: `responseMimeType:'application/json'`, `thinkingBudget:0`, temperature 0.4, `maxOutputTokens:6144`, חוק #0 לתמציתיות, `extractJsonObject` fallback, ו-**retry עד 3 פעמים** ב-advisor.ts (מזהה MAX_TOKENS/empty/parse-fail → מנסה שוב; הכשל לא-דטרמיניסטי). **אימות סופי**: 20/20 (5 שאילתות × 4, כולל חדרי מיון והלופ) דרך `fetchAdvisorResponse` האמיתי מול Gemini החי, 4-9ש' לכל אחת. `tsc` נקי. commits `6bde059`, `f054337`, + הנוכחי. **מוזג develop→main → פרודקשן**. **לקח**: structured-output של Gemini יכול לגרום degeneration loops בסכמות מקוננות — responseMimeType לבד + prompt נקי יציבים יותר. |
| 29.12 | **fix(knowledge-hub): ה-AI בוחר התמחות מדויקת לבריף (לא רק אשכול)**. תומר העיר (מול צילום מסך של "אפליקציית תורים לחדר מיון") ש"ניתוח מערכות" אינה ההתמחות הנכונה לבניית אפליקציה. **אבחון**: ה-AI בחר את האשכול נכון ("ניתוח ופיתוח", id 8) אבל ה-deep-link ממרכז הידע העביר **רק `cluster_id`**, ו-[BriefGenerator.tsx](digitek-platform/src/pages/BriefGenerator.tsx) נפל קשיחות ל-`cluster.specializations[0]` — שבאשכול 8 היא 8.1 "ניתוח מערכות". כל פרויקט באשכול קיבל אותה התמחות ללא קשר למהות. **תיקון** (אפשרות 1 — ה-AI בוחר): [moduleCatalog.ts](digitek-platform/src/modules/knowledge-hub/lib/moduleCatalog.ts) חושף `BRIEF_SPECIALIZATIONS` (63 התמחויות id+שם פר אשכול) ומוסיף `specialization_id` לסכמת הבריף; [promptBuilder.ts](digitek-platform/src/modules/knowledge-hub/lib/promptBuilder.ts) — בלוק "התמחויות הבריף", חוק #11 (בחר התמחות תואמת-אשכול, "פיתוח ולא ניתוח מערכות"), דוגמאות C→10.1 ו-D→8.4 מובייל; [stepActions.ts](digitek-platform/src/modules/knowledge-hub/lib/stepActions.ts) מעביר `specialization_id` ב-URL; [BriefGenerator.tsx](digitek-platform/src/pages/BriefGenerator.tsx) משתמש בו אם תקף ושייך לאשכול, אחרת **fallback לראשונה** (לינקים ישנים ממשיכים לעבוד). `tsc` נקי. ⚠️ השינוי המהותי ב-prompt של Gemini — אומת רק מול ה-AI החי (אין מפתח מקומי). **מוזג ל-main → פרודקשן**. |
| 29.12 | **feat(recruit-nudge): פאנל הבועה בסגנון סטטוס/שלב (מוקאפ C)**. המשתמש אמר שהפאנל "לא נפתח יפה" (שני תהליכים בשם "BI" בלי פירוט, רשימה שטוחה) וביקש 3 מוקאפים. נבנו ([public/mockups/recruit-panel/](digitek-platform/public/mockups/recruit-panel/index.html)): A כרטיסים עשירים · B מרכז התראות · C סטטוס ושלב. **נבחר C**. כל גיוס מרונדר ככרטיס עם פס צבע ורוד (`border-inline-start`), `pill` ירוק "N מועמדים" (או כתום "איסוף מועמדים" כש-0), שורת מקור ↳, ובר התקדמות = שיעור המועמדים שעברו תנאי סף. **נתון אמיתי בלי join**: `threshold_status` יושב על שורת `recruit.candidates`, אז שאילתה קלה אחת (`.in('tender_id', ids)` select 3 עמודות) מספקת count + passed פר-גיוס; aggregation ב-Map בצד לקוח. `tsc` נקי. אומת ב-Playwright עם mock זמני שהוחזר (דסקטופ: כרטיס "12 מועמדים" + בר 5/12, כרטיס "איסוף מועמדים" + בר ריק; מובייל 390px). commit `c8c6ea6`. |
| 29.12 | **feat(recruit-nudge): בועת הגיוס מכווצת לעיגול נוטיפיקציה + פאנל תהליכים ב-hover**. המשתמש ביקש שהבועה הצפה ([RecruitReminder](digitek-platform/src/components/RecruitReminder.tsx)) תהיה עיגול ורוד קטן עם נוטיפיקציה (כמו אפליקציה במובייל) ולא גלולה אופקית תמידית שמפריעה. שוכתב למכונת מצבים `intro || hover`: **מצב רגיל** = עיגול 52px + נקודה ירוקה פועמת + badge מספר הגיוסים הפעילים בפינה; **בפתיחת האתר** = `intro` פותח את הפאנל אוטומטית לרגע (setTimeout ~3.4ש') ואז נסגר חזרה לעיגול; **ב-hover/focus** = פאנל popover מעל העיגול עם רשימת כל תהליכי הגיוס הפתוחים (שם + שורת מקור ↳), כל שורה לחיצה ל-`/recruit`. השליפה הורחבה מ-`limit(1)` ל-`limit(6)` כדי להציג את הרשימה. CSS: `.fab` עיגול + `.badge` פינתי + `.panel` עם `panelIn` animation; מובייל 390px → `max-width: calc(100vw-28px)`. `tsc` נקי. **אומת חי ב-Playwright** (BYPASS, mock זמני שהוחזר): 3 מצבים — עיגול מכווץ עם badge "3", פאנל hover עם 3 תהליכים, מובייל 390px. commit `f75f51f`. |
| 29.12 | **feat(recruit-nudge): בועת הגיוס נפתחת ב"מתיחה" — עיגול→כמוסה→עיגול (מוקאפ A)**. המשתמש לא אהב איך הבועה ([RecruitReminder](digitek-platform/src/components/RecruitReminder.tsx)) "נפתחת" — הפאנל הקופץ מהסשן הקודם (29.12 `f75f51f`/`c8c6ea6`) לא תאם את כוונתו. הוא רצה פתיחה כמו **stretch**: העיגול נמתח ימינה לכמוסה וחוזר להתכווץ לעיגול. אחרי 3 מוקאפים ([public/mockups/recruit-stretch/](digitek-platform/public/mockups/recruit-stretch/index.html) — A קו-אחד / B שם+מקור / C מתיחה+רשימה) נבחר **A**. הרכיב שוכתב: הכמוסה **היא** הכפתור — `width` עובר מ-52px (עיגול) ל-230px (כמוסה) ב-`cubic-bezier(.22,1,.36,1)`, דיסק הוורוד הוא העוגן הקבוע שממנו נמתחים, התווית "גיוס: {שם}" fade+slide פנימה. intro אוטומטי ~3.4ש' בטעינה → התכווצות; hover/focus מותח שוב. ננטשה שליפת ה-aggregation של מועמדים (לא נדרשת לקו-אחד) — שאילתה קלה אחת ל-latest tender + count. badge רק כש-count>1. CSS שוכתב (`.cap`/`.ic`/`.pad`), מובייל 390px (`width:min(230px,100vw-28px)`). `tsc` נקי. **מאחורי auth → QA ע"י המשתמש**. commit (dev). |
| 28.12 | **feat(recruit): הבועה "גיוס פעיל" מראה איזה גיוס + מאיזה תהליך בליבה הוא נולד**. המשתמש העיר שהבועה הצפה (RecruitReminder) אמרה "תהליך גיוס פעיל" גנרי בלי לקשר לאיזה תהליך בליבה היא שייכת. **אבחון**: `recruit.tenders` לא החזיק *שום* קישור חזרה לישות בליבה — ה-deep-link מהאקו-סיסטם (25.12 `94a2526`) העתיק רק טקסט (title/ministry), בלי id/מקור. **פתרון** (החלטות המשתמש: קישור לחישוב/בריף/מסע, הבועה מציגה שם+מקור): [migration 059](digitek-platform/supabase/migrations/059_recruit_tenders_source_link.sql) — 3 עמודות על `recruit.tenders` (`source_kind` ∈ takam/aiml/brief/journey + CHECK, `source_id uuid null`, `source_label text default ''`), backward-compatible. **deep-link**: `RecruitNudge.prefill` הורחב ב-`sourceKind`/`sourceId`/`sourceLabel`; `recruitUrl` מוסיף `skind`/`sid`/`slabel` ל-URL; 3 נקודות ההזרקה ([Step4Results](digitek-platform/src/modules/takam-calculator/Step4Results.tsx)/[Step4AimlResults](digitek-platform/src/modules/aiml-calculator/Step4AimlResults.tsx)/[Step10Preview](digitek-platform/src/modules/brief-generator/Step10Preview.tsx)) מספקות label ("חישוב תכ\"ם: {שם}" / "חישוב AI/ML: {שם}" / "בריף: {שם}") + `calculationId` כ-id במחשבונים; `HomePage` קורא את הפרמטרים ושומר ב-insert. **הבועה** ([RecruitReminder](digitek-platform/src/components/RecruitReminder.tsx)) שוכתבה — שולפת את הגיוס האחרון הפתוח (`order by created_at desc limit 1` + count), מציגה "גיוס: {role_title}" + שורת מקור "↳ {source_label}" (fallback לגיוסים ישנים ללא מקור), badge רק כש-count>1; CSS ellipsis+max-width (240px / 60vw מובייל). גם כרטיס הגיוס ב-HomePage מציג "↳ {source_label}". `tsc` נקי; מיגרציה הוחלה ב-digitek-dev; השאילתה אומתה חי (גיוס "BI" קיים → fallback חינני). **QA ע"י המשתמש** (מאחורי auth). commit (dev). |
| 25.12 | **feat(recruit): גיוס קונטקסטואלי — הסרה מהסרגל + חזרה לליבה + תזכורת צפה (3 חלקים)**. (A) "SmartItur — גיוס" הוסר מ-NAV_ITEMS בסרגל — מגיעים אליו רק קונטקסטואלית דרך RecruitNudge. (B) כפתור "⬅ לליבה" נוסף לטופבר של מודול הגיוס ([RecruitApp.tsx](digitek-platform/src/modules/recruit/RecruitApp.tsx), `nav('/')`) + `.backToLiba` ב-theme — יש סוף סוף דרך חזרה לליבה ("בית" נשאר רשימת הגיוסים הפנימית). (C, מוקאפ A מתוך 3) רכיב חדש [RecruitReminder.tsx](digitek-platform/src/components/RecruitReminder.tsx) + CSS ב-AppLayout — **בועה צפה בסגנון "הודעה שלא נקראה"** (עיגול ורוד + נקודה ירוקה פועמת + תג אדום), מופיעה בכל דפי הליבה כשיש `recruit.tenders` עם `status≠closed`; לחיצה → `/recruit`. שליפה דרך `supabase.schema('recruit')` של ה-client הראשי (בלי GoTrueClient כפול); RLS מגביל לחברי גיוס. **אימות**: `tsc` נקי; A אומת חי (סרגל ללא גיוס); C אומת ויזואלית (desktop + 390px, כפייה זמנית הוחזרה) — recruit.tenders ריק כרגע אז הבועה לא תופיע עד גיוס אמיתי; B+C דורשים session גיוס לתצוגה חיה (QA ידני). 3 מוקאפים: [public/mockups/recruit-reminder/](digitek-platform/public/mockups/recruit-reminder/index.html). commit `c88466d`. |
| 25.12 | **feat(calc): כפתורי פעולה נקיים — pills רכים (מוקאפ A)**. אחרי 3 מוקאפים ([public/mockups/calc-buttons/](digitek-platform/public/mockups/calc-buttons/index.html) — A pills רכים / B segmented / C מינימלי) נבחר **A**. שורת הפעולות בראש שני המחשבונים (תכ"ם + AI/ML, CSS משותף): "טבלת תעריפים" ו"החישובים שלי" הפכו ל-pills אפורים רכים ללא border (`--border` resting, `--border2` hover, `border-radius:999px`); "שמור" pill כחול מלא עם צל עדין; `historyBadge` לבן עם טקסט primary (קריא על ה-pill האפור). התווית הארוכה "טבלת תעריפים מהוראת התכ"ם להורדה" קוצרה ל"טבלת תעריפים". אומת חי ב-Playwright (desktop 1600px + מובייל 390px, pills נעטפים). `tsc` נקי. commit `3b8ec94`. |
| 24.12 | **feat(recruit-nudge): הצעת מודול גיוס קונטקסטואלית (SDD, מוקאפ B)**. מודול הגיוס מוצע כעת ברגע הטבעי — טוסט פינתי חד-פעמי שקופץ ~1.5ש' אחרי שמגיעים למסך התוצאות של מחשבון תכ"ם (שלב 4), AI/ML (שלב 4), או תצוגת הבריף (שלב 12). רכיב משותף יחיד [RecruitNudge.tsx](digitek-platform/src/components/RecruitNudge.tsx) + CSS, prop `source`, מכונת מצבים ב-localStorage (`liba:recruitNudge` ∈ unset/dismissed/clicked): פעם אחת טוסט; אחרי "מאוחר יותר" → רק לינק עדין בתחתית ("💡 עדיין אפשר להיעזר במודול הגיוס שלנו ולחסוך זמן"); אחרי CTA → כלום. אקסנט ורוד-סגול של SmartItur. השתלה בסוף ה-JSX של `Step4Results`/`Step4AimlResults`/`Step10Preview`. ללא שינוי DB. אחרי 3 מוקאפים (A מודאל / B טוסט / C באנר) נבחר **B**. spec+plan: [docs/superpowers/](digitek-platform/docs/superpowers/plans/2026-12-24-recruit-nudge.md). **אומת חי ב-Playwright** (BYPASS, שרת מקומי): טוסט מופיע אחרי השהיה בשלב 4 → סירוב מחליף ללינק עדין + localStorage=dismissed → ניווט ל-/recruit → מובייל 390px bottom-sheet + כפתורים רוחב מלא; 0 שגיאות מהרכיב (רק 401/FK צפוי ב-BYPASS). `tsc` נקי. commits `9930335`, `546f2be`. |
| 24.12 | **feat(eligibility): סימון "בפיתוח" + מוקאפ AI**. המודול `/eligibility` סומן BETA בסרגל + באנר כתום "בפיתוח" + כרטיס "בקרוב — מנוע AI לסיווג קורות חיים", עם מוקאפ UI שנוצר ב-Gemini 3 Pro Image (גרסה עברית RTL) מוטמע כתצוגה מקדימה. commits `63f373f`, `1b620c0`. **לקח תשתית**: ה-alias `calculator-git-develop-*` לא מתעדכן אוטומטית ב-push — חובה `npx vercel alias set <latest> <alias>` אחרי כל deploy אחרת המשתמש רואה קוד ישן (נשמר בזיכרון). |
| 02.12 | **feat(impl-plan): ניווט אשף — השלב הבא / השלב הקודם**. המשתמש ביקש שהבנייה תרגיש כאשף מודרך ולא רק טאבים חופשיים. נוסף סרגל ניווט בתחתית [ImplPlanBuilder](digitek-platform/src/modules/impl-plan/ImplPlanBuilder.tsx) העובר רציף בין 6 הטאבים לפי `PLAN_TABS`: "→ השלב הקודם" (מושבת בשלב 1), חיווי "שלב N מתוך 6 · {שם}", "השלב הבא ←" (בשלב 6 → "סיום ✓" הקורא ל-onClose וחוזר לרשימה). הטאבים נשארו לחיצים כקיצור/progress. אומת ב-Playwright: מעבר 1→2 (הקודם מופעל), קפיצה לשלב 6 (סיום ✓), מובייל 390px. `tsc` נקי. commit `070b1f8`. |
| 30.11 | **feat(expertise): סינון גודל (גדול/קטן/ל.ר) ב-SuppliersDrawer**. המשתמש ביקש לסנן ספקים לפי גודל כבר במגירה של מודול האשכולות, בלי לעבור למודול הספקים המלא. נוסף סרגל pills ([SuppliersDrawer.tsx](digitek-platform/src/modules/expertise/SuppliersDrawer.tsx) + `.module.css`) **דינמי** — מציג רק את הגדלים הקיימים באשכול (טק: גדול/קטן · דיגיטל: + ל.ר), כל pill עם מספר הספקים (distinct). סינון הגודל פועל כשכבה מעל סינון ההתמחות הקיים (`specFilteredRows`→`sizeStats`→`visibleRows`). כרטיס הספק מציג כעת רק את הגדלים הרלוונטיים (`s.lr` נספר לראשונה) במקום "קטן 0" קבוע; `countLine` מציין את הגודל הנבחר. אומת חי ב-Playwright (BYPASS מקומי מול digitek-dev): ניתוח מערכות — הכל 37/גדול 18/קטן 19, סינון גדול→18 מדויק; אשכול דיגיטלי (accent סגול); "עריכה לשונית" — pill ל.ר דינמי (הכל 14/ל.ר 14, כרטיסים "ל.ר 1"); מובייל 390px; 0 שגיאות קונסול; `npx tsc` נקי. commit `ac6d661`. |
| 30.11 | **fix(expertise): הסופר-באג — SuppliersDrawer הציג את כל האשכול במקום להתמחות שנבחרה**. ב-[SuppliersDrawer.tsx](digitek-platform/src/modules/expertise/SuppliersDrawer.tsx) `specName` שימש רק ל-chip תצוגה; השליפה הייתה לפי `cluster_slug` בלבד → "ניתוח מערכות" החזירה את כל 113 ספקי האשכול במקום 37. המיפוי היה אשכול→אשכול בלבד (13.09) מתוך הנחה שהטקסונומיות שונות מדי. בדיקת הנתונים משני הצדדים הוכיחה שהן כמעט זהות (הבדלי כתיב/פיסוק/ניסוח בלבד). נבנה [specializationMapping.ts](digitek-platform/src/modules/expertise/specializationMapping.ts) — מיפוי מפורש **לכל 63 ההתמחויות** של נספח ב' → השמות המקבילים בצד הספקים (נספח ד1/ד2), כולל שמות שונים מהותית ("Data Governance"→"משילות נתונים (DataGovernance)", "ייעוץ ויישום AI/ML"→"ייעוץ ופיתוח AI/ML") ו-one-to-many ("ניהול ניו מדיה"→אתרי אינטרנט + רשתות חברתיות). ה-drawer מסנן כעת ברמת ה-qualification, עם chip "התמחות: X" ✕ הניתן להסרה (↺ חזרה לכל האשכול); התמחות ללא מקבילה נופלת חזרה אלגנטית לכל האשכול. `npx tsc` נקי. אומת חי ב-Playwright (BYPASS מקומי מול digitek-dev): ניתוח מערכות→37, AI/ML→30 (המקרה הקשה שנרמול היה מפספס), הסרת סינון→113, מובייל 390px, 0 שגיאות. commit `2a0c74e`. |

---

## 10. שיחה אחרונה

> **תאריך**: 30.12.2026
> **נושא**: מרכז הידע — תיקון סופי של כשלי Gemini + סידור הכפתורים הצפים (StretchFab). שניהם חיים בפרודקשן.

### מה קרה (לפי סדר, פירוט מלא בשורות ההיסטוריה 29–30.12)
1. **מרכז הידע — באג "לא הצלחתי לפענח JSON מ-Gemini"**: 3 סבבים. סבב 1 (29.12): `responseSchema` + ניקוי מירכאות (תכ״ם) + `thinkingBudget:0`. סבב 2: `maxOutputTokens:8192` נגד חיתוך. **סבב 3 — השורש האמיתי (30.12)**: אבחון שיטתי חי מול Gemini (vitest זמני) חשף ש-**ה-`responseSchema` עצמו** גרם ל-degeneration loop (Gemini נכנס ללולאת קשקוש אינסופית בשדה title עד MAX_TOKENS). בדיקת A/B: עם schema 4/6 כשל, בלי 20/20 הצלחה. **הסרתי את responseSchema**; escaping המירכאות נפתר ע"י ניקוי הפרומפט; נוסף `extractJsonObject` + **retry עד 3**. אומת 20/20 חי. **מוזג לפרודקשן**.
2. **כפתורים צפים חופפים בפינה**: אחרי 3 מוקאפים ([public/mockups/floating-fabs/](digitek-platform/public/mockups/floating-fabs/)) נבחר **אפשרות ג' מאוחדת** — רכיב `StretchFab` משותף (עיגול שנמתח לכמוסה כמו הבועה הסגולה), מוערמים ב-lanes: autofill(20)·advisor(84)·גיוס(148)·nudge(212). RecruitReminder **מודע-לנתיב**. הוחל בכל המסכים. **אומת ("מקסים") → מוזג לפרודקשן**.

### לקח מרכזי (נשמר לזיכרון)
- **structured-output של Gemini (`responseSchema`) עם סכמות מקוננות יכול לגרום degeneration loops** — `responseMimeType:'application/json'` לבד + prompt נקי + retry יציבים יותר. רלוונטי לכל קריאת Gemini (roved5, autofill, recruit cvExtract). [[gemini-response-schema-loops]]
- **ה-alias של develop (`calculator-git-develop-*`) נתקע כל push** — צריך `npx vercel alias set <latest-preview> <alias>` ידנית אחרי כל דפלוי. (ה-alias של **main** התעדכן אוטומטית.)

---

## (היסטוריית שיחה קודמת — 28.12.2026)

> **תאריך**: 28.12.2026
> **נושא**: סשן ארוך על מודול הגיוס — QA ויזרד (עלה לפרודקשן) + פיצ'ר ייבוא מועמדים ב-3 מסלולים

### הנושאים (לפי סדר, פירוט מלא בשורות ההיסטוריה 28.12)
1. **QA ויזרד הגיוס → פרודקשן**: 6 תיקונים אחרי בדיקת המשתמש (שלב ציון/עבר-לא-עבר, dropdown מנהל, ניסוח קו"ח, שדה אחוז תקוע, שם שלב). **מוזג develop→main → חי בפרודקשן** (`calculator-ashen-delta-32`).
2. **ייבוא מועמדים ב-3 מסלולים** (SDD מלא: brainstorming→מוקאפ→spec→plan→execute): ידני / **קו"ח bulk עם חילוץ AI** (טקסט→Gemini, סרוק→vision) / אקסל. 2 lib חדשים (`cvExtract`/`excelImport`) + שכתוב `CandidatesPage` + טבלת תצוגה מקדימה. ללא שינוי DB. 8 unit tests. 3 תיקוני אבטחה מסקירה אוטו' (PII במוקאפ, decompression-bomb, mime allowlist על bucket). **עלה לפרודקשן**.
3. **3 ליטושים אחרי QA חי (כולם עלו לפרודקשן)**: (א) **נרמול טלפון** — ה-AI העתיק פורמטים מגוונים; `normalizeIsraeliPhone` מנקה ומחזיר ריק אם לא תקין ("לא תקין → לא לרשום"). (ב) כפתור **"👁 הצג"** לקו"ח ברשימת המועמדים (signed URL, PDF inline / Word download). (ג) **בחירה מרובה בתנאי סף** — checkbox + סרגל דביק להעברה/פסילה/השלמה גורפת (upsert ל-hr_screenings, עובד גם על מועמדים מיובאים).

### Rulings (ייבוא מועמדים)
- `xlsx@0.18.5` CVE — dependency קיים (roved5/suppliers); admin-only upload; mitigations: `string[][]` output, `sheetRows:2000`, size cap, mime allowlist. **שדרוג ל-CDN build = החלטה גלובלית — ממתין להחלטת תומר.**
- `useAuth.test.ts` (2 failures) — **pre-existing** (אומת ב-stash), מחוץ להיקף, לא תוקן.
- magic-bytes לא יושם (admin-only + allowlist server-side מספיק).

### ⚠️ awareness
- **תוכן קורות החיים נשלח ל-Google Gemini** לחילוץ הפרטים (חלק מהדרישה "תפעיל OCR ולחלץ"). PII של מועמדים עובר דרך `/api/ai-advisor`.

### 4. קישור הבועה "גיוס פעיל" לתהליך בליבה (חדש בסשן זה)
המשתמש העיר (מול צילום מסך) שהבועה הצפה אומרת "תהליך גיוס פעיל" בלי לקשר לאיזה תהליך בליבה היא שייכת. אובחן ש-`recruit.tenders` לא החזיק קישור חזרה. נבנה end-to-end: migration 059 (source_kind/source_id/source_label), deep-link מורחב (RecruitNudge→recruitUrl→HomePage insert), והבועה שוכתבה להציג "גיוס: {שם} · ↳ {מקור}". `tsc` נקי, מיגרציה חיה ב-digitek-dev. **מאחורי auth → QA ע"י המשתמש בפריוויו**: צור חישוב/בריף → "למודול הגיוס" → צור גיוס → חזור לליבה וראה שהבועה מציגה את שם הגיוס + המקור.

---

## (היסטוריית שיחה קודמת — 27.12.2026)

> **תאריך**: 27.12.2026
> **נושא**: (1) deadlock ב-`onAuthStateChange` תקע את מודול הגיוס · (2) פיצ'ר "שלבים מוצעים + עריכת שם שלב" (SDD מלא)

### חלק 2 — פיצ'ר עריכת שלבים (אחרי תיקון ה-deadlock)
תהליך מלא: brainstorming → 3 מוקאפים (נבחר A) → spec → plan → executing-plans (3 tasks + self-review fix). המשתמש רצה שהשלבים יהיו **הצעה** שהכותב מתאים — "מפ"ל" ז'רגון, HR אולי קורא לזה אחרת. מומש: `stage_labels jsonb` פר-גיוס (migration 057), helper `stageLabel`, שלב 4 בוויזרד שוכתב לרשימת שלבים (✎ rename / 🗑 הסרה / ➕ הוספה / משקל), ו-✎ בעורך השלבים. פירוט בשורת ההיסטוריה 27.12. **QA ע"י המשתמש בפריוויו** (מאחורי auth). `tsc` נקי בכל השלבים.

### חלק 1 — תיקון ה-deadlock

### הדיווח
המשתמש: BACK מהגיוס לליבה נתקע על "טוען..." לנצח · dropdown "מנהל" בוויזרד ריק · "כל מערכת גיוס שהעברת לליבה לא עובדת" · "כפתור טעינת קו"ח לא טעון כלל".

### הבדיקה המקיפה (DB → client, דרך Supabase MCP)
**ה-DB תקין לחלוטין** — ההגירה מ-coe-hub (23.12) הצליחה:
- `recruit` חשוף ל-Data API (`pgrst.db_schemas`), 18 טבלאות, **51 RLS policies** (כולל `recruit_cvs_insert`), `recruit.role()`=`admin` ל-tomer (אומת ב-impersonation של ה-JWT), buckets `recruit-cvs`, RPCs `claim_profile`/`interview_candidates`.
- `tenders=0` הוא **תסמין** (אף גיוס לא נוצר), לא סיבה.
- ⚠️ טעות אבחון זמנית שלי: חיפשתי INSERT policy ב-`polqual` (USING) והיא חסרה שם — אבל ל-INSERT policies יש רק `WITH CHECK` (`polwithcheck`). היא קיימת ותקינה.

### הבאג המרכזי — client-side deadlock (תוקן, `559919c`)
[recruit/hooks/useAuth.ts](digitek-platform/src/modules/recruit/hooks/useAuth.ts) עשה `await claim()` **בתוך** callback של `onAuthStateChange`. ה-callback רץ בנעילת `navigator.locks` של GoTrue; `await` לקריאת Supabase שם **תוקע את הנעילה לצמיתות** → כל `getSession`/query עתידי נתקע לא-עקבית: BACK="טוען..." לנצח, `data.users` לא נטען (dropdown "מנהל" ריק), `create()` תקוע (אף גיוס). אותו class כמו 25.12, שורש אחר. **תיקון**: callback סינכרוני + `setTimeout(0)` שדוחה את `claim()` מחוץ לנעילה.

### 2 תיקוני ויזרד נלווים ([HomePage.tsx](digitek-platform/src/modules/recruit/pages/HomePage.tsx))
1. שלב 1 — כפתור "המשך" כבר לא נעול בשקט; בלחיצה עם שם גיוס/תפקיד חסר מוצף חיווי אדום (במקום כפתור מת ללא הסבר — המקור ל"לא נותן ללחוץ").
2. dropdown "מנהל" — effect שבוחר ברירת מחדל כשה-users נטענים (הוויזרד נפתח דרך deep-link `?new=1` לפני שה-reload הסתיים → initializer רץ על `users` ריק).

### אימות ונותר
- ✅ `tsc` נקי, הכל חי על develop.
- [ ] **QA ב-preview (מאחורי auth — לא ניתן ב-BYPASS)**: היכנס לגיוס → צור גיוס חדש מקצה-לקצה → BACK לליבה. אם ה-deadlock היה השורש (סביר מאוד), כל השלושה יעבדו.

### לקח
- **לעולם לא `await` של קריאת Supabase בתוך `onAuthStateChange`** — זה רץ בנעילת GoTrue. לדחות עם `setTimeout(0)`. זהו הדפוס השלישי של אותו באג-נעילה (24.12 copy-secret, 25.12 client כפול, 27.12 await-in-callback).
- בבדיקת storage/INSERT policies — לבדוק `polwithcheck`, לא רק `polqual`.

---

## (היסטוריית שיחה קודמת — 26.12.2026)

> **תאריך**: 26.12.2026
> **נושא**: טאב "מסמכים" בפאנל הניהול + 2 תיקוני אבטחה (RLS admin-only + הסלמת הרשאות)

### מה קרה (הכל חי על develop + DB)
1. **טאב "מסמכים" 📄 חדש ב-`/admin`** (ליד "תמיכה", בחירת המשתמש: טאב נפרד) — המרה של `public/docs-hub.html` (מרכז מסמכים, 5 מסמכי מכירה/תכנון) לרכיב React תקני [DocsHub.tsx](digitek-platform/src/modules/admin/components/DocsHub.tsx) + CSS מודול. אומת Playwright דסקטופ+מובייל. `a3d0257`.
2. **fix(security) #1 — קישורים → DB עם RLS admin-only**: הקישורים היו קשיחים ב-bundle (גייט isAdmin מסתיר UI בלבד) + `docs-hub.html` חשוף ציבורית. [migration 055](digitek-platform/supabase/migrations/055_admin_documents.sql) — טבלה `admin_documents` + RLS `SELECT` ל-`is_admin` בלבד, hook [useAdminDocuments](digitek-platform/src/modules/admin/hooks/useAdminDocuments.ts) שולף ב-runtime; הקובץ הציבורי נמחק. `fd44f32`.
3. **fix(security) #2 — הסלמת הרשאות (HIGH)**: התגלה ש-`profiles` נתן GRANT כללי ברמת-טבלה ל-anon+authenticated על **כל** העמודות כולל `is_admin`, ו-policy "update own" ללא WITH CHECK → כל משתמש מחובר יכל `SET is_admin=true` ולהפוך לאדמין-על. [migration 056](digitek-platform/supabase/migrations/056_profiles_lock_is_admin.sql) — REVOKE טבלתי + GRANT עמודתי בטוח (ללא `is_admin`). Audit: רק הבעלים היה admin. `a469db6`.

### אימות
- ✅ המשתמש ראה חי ב-preview את הטאב טוען 5 כרטיסים מה-DB (ה-RLS עבר כי הוא admin).
- ✅ SQL: אפס grant כתיבה על `is_admin`; העמודות הבטוחות נשמרו; GRANT טבלתי הוסר. החלפת אדמין עדיין דרך `admin_update_profile()` (SECURITY DEFINER).

### לקח מרכזי
- **RLS שנשען על `profiles.is_admin` בטוח רק אם העמודה בלתי-כתיבה ללקוח**. לבדוק תמיד `role_table_grants` (grant טבלתי) **וגם** `column_privileges` — REVOKE עמודתי הוא no-op מול grant טבלתי.

### נותר / follow-up
- [ ] **ל-claude.ai**: unshare/פרסום מחדש של 4 ה-artifacts (ERD/מיגרציה/אבטחה/GCP) — היו ציבוריים — + עדכון ה-URLs בטבלה `admin_documents` (אני אכין UPDATE).
- [ ] QA ידני preview לשאר המודולים (מהסשן הקודם).
- [ ] **merge develop→main** — פרודקשן עדיין מאחור.
- [ ] מחיקת coe-hub ב-Supabase · deprecation של coe-recruit-sigma / eligibility-engine-sigma.

---

## (היסטוריית שיחה קודמת — 25.12.2026)

> **תאריך**: 25.12.2026
> **נושא**: סשן ארוך — eligibility BETA, עיצוב, גיוס קונטקסטואלי מלא, תיקון perf, pre-fill אקו-סיסטם

### מה קרה (לפי סדר, הכל חי על develop)
1. **eligibility סומן "בפיתוח"**: BETA בסרגל + באנר + כרטיס "בקרוב — מנוע AI לסיווג קו"ח" עם מוקאפ Gemini 3 Pro Image (עברית RTL). `63f373f`, `1b620c0`.
2. **כפתורי מחשבון נקיים** (מוקאפ A — pills רכים). `3b8ec94`.
3. **מודול גיוס קונטקסטואלי**: הוסר מהסרגל · כפתור "⬅ לליבה" · תזכורת צפה גלובלית (RecruitReminder, WhatsApp-style, כש-tender פעיל). `c88466d`.
4. **סדר בטופבר הגיוס** (מוקאפ B — יציאה מופרדת + chip הגיוס; הלוגו=בית). `49053b0`.
5. **fix(perf) קריטי**: מעברי ליבה↔מודול נתקעו על "טוען..." — **GoTrueClient כפול** (supabaseRecruit + supabaseEligibility clients נפרדים על אותו auth key). הומרו ל-Proxy מעל ה-client הראשי → GoTrueClient יחיד. אזהרת "Multiple GoTrueClient" נעלמה. `cb17db1`.
6. **RecruitNudge — fallback וואטסאפ** (`0151840`) + **מופיע גם ב-clicked, מעל ה-FABs** כך שיש תזכורת בכל חישוב כולל שמורים (`c67b4de`).
7. **ecosystem deep-link** — מעבר לגיוס עם **pre-fill** (שם תפקיד/פרויקט + משרד) מהמחשבון/בריף → אשף "גיוס חדש" נפתח ממולא. `94a2526`.

### לקחים שנשמרו לזיכרון (סשן זה)
- **"בוצע" = חי ב-preview** → תמיד commit+sync. ה-alias `calculator-git-develop-*` **לא מתעדכן אוטומטית** → `npx vercel alias set <latest> <alias>` אחרי כל push.
- **לפני אישור פיצ'ר UI — תמיד מוקאפים**.
- **אל תשאל שאלה שכבר הוחלטה** — לבדוק ב-CLAUDE.md/spec קודם.
- **GoTrueClient יחיד**: מודולי-סכמה (recruit/eligibility) = Proxy מעל ה-client הראשי, לא `createClient` חדש.

---

## (היסטוריית שיחה קודמת — 23.12.2026)

> **תאריך**: 23.12.2026
> **נושא**: fix(auth) + הגירת coe-hub + הקשחת eligibility (049–054)

### מה קרה

**הגירת coe-hub → digitek-dev (23.12)**:
מודולי eligibility + SmartItur/recruit הוגרו לסכמות `eligibility` / `recruit` ב-digitek-dev, מחוברים ל-LIBA דרך routes + Sidebar (`/eligibility/*` + `/recruit/*`). פרטים בהיסטוריה 23.12 למטה.

**הקשחת eligibility — מיגרציות 049–054 (23.12)**:

| migration | מה תוקן |
|-----------|---------|
| 047 | סכמת `recruit` מלאה (18 טבלאות, 4 RPCs, RLS 3 תפקידים, bucket `recruit-cvs`) |
| 048 | סכמת `eligibility` ב-digitek-dev (4 טבלאות, 2 audit triggers, RLS פרמיסיבי, bucket `cv-files`) |
| 049 | הסרת anon מ-eligibility + storage scoped, XSS ב-CustomStagePage, RLS splits ב-recruit |
| 050 | תיקון שמות פונקציות טריגר שגויים, scope candidates לבעלים, `decided_by=auth.uid()` |
| 051 | החלטות append-only (revoke UPDATE/DELETE), audit על מחיקת בדיקה |
| 052 | ON DELETE RESTRICT, drop FK על audit_log, lock trigger לבדיקות מוחלטות, UNIQUE(check_id) |
| 053 | `_mark_check_decided`: server-side state flip; `_enforce_decision_metadata`: מונע backdating; revoke UPDATE(status) |
| 054 | **תיקון self-conflict**: `_lock_decided_check` חוסם `_mark_check_decided` שלו עצמו — תוקן ע"י detect pending→decided בלבד; `_enforce_check_metadata` BEFORE INSERT; צמצום UPDATE grant ל-(candidate_name, candidate_company) בלבד |

- commits: `e7a5f65` (053) → `a6acd74` (054)
- מודול recruit: XSS fix ב-[CustomStagePage.tsx](digitek-platform/src/modules/recruit/pages/CustomStagePage.tsx) — ולידציית URL scheme לפני `window.open`

**fix(auth): redirectTo תמיד מצביע ל-production (23.12)** commit `f0df95b`:
**שורש הבעיה**: `window.location.origin` על preview URLs (`liba-git-develop-*`) לא ב-Supabase allowed-redirect list → Supabase נפל חזרה ל-`localhost:5173`. תוקן ב-[useAuth.ts](digitek-platform/src/hooks/useAuth.ts) + [Login.tsx](digitek-platform/src/pages/Login.tsx): `AUTH_REDIRECT_BASE` = `VITE_APP_URL` אם מוגדר, אחרת `calculator-ashen-delta-32.vercel.app` לכל מה שאינו localhost. חל על `resetPasswordForEmail` + `signInWithOAuth(google)`. **לאחר הפתרון האמיתי** (הוספת URLs ל-Supabase allowed list): אפשר להחזיר ל-`window.location.origin`.

**פתרון ארוך טווח** (עדיין נדרש): להיכנס ל-Supabase Dashboard → Authentication → URL Configuration → הוסף:
- `https://liba-git-develop-tomersananes10-3173s-projects.vercel.app/**`
- `https://calculator-git-develop-tomersananes10-3173s-projects.vercel.app/**`
- (אופציונלי) `https://*.vercel.app/**` לכסות כל preview עתידי

### נותר לתומר
- [ ] **QA ידני ב-preview** — `/eligibility` (בדיקה חדשה עם PDF) + `/recruit` (login → מסך בית → גיוס)  
- [ ] **בדיקת auth**: נסה כניסה עם Google + שכחתי סיסמה על `https://liba-git-develop-tomersananes10-3173s-projects.vercel.app`
- [ ] **Supabase Dashboard** → Authentication → URL Configuration → הוסף `https://*.vercel.app/**` ל-Additional Redirect URLs (פתרון ארוך-טווח)
- [ ] **מחיקת coe-hub** ב-Supabase dashboard (לאחר QA)
- [ ] **deprecation** של coe-recruit-sigma / eligibility-engine-sigma ב-Vercel (הפנייה ל-LIBA)

---

## (היסטוריית שיחה קודמת — תכנית יישום)

> **תאריך**: 01.12.2026
> **נושא**: מודול "תכנית יישום" — נבנה במלואו (6 שלבים) + תיקון אבטחה IDOR

### מה קרה
המודול החדש **"תכנית יישום"** (`/implementation-plan`, מוקאפ A — Tabbed Workspace) הושלם מקצה-לקצה — כלי גנרי שכל יוזר בונה בו תכנית ביצוע מלאה (סופר בריף · תקציב · גאנט · תקנים · סיכונים · שכבות), מבוסס על ה-HTML שתומר בנה לשירות התעסוקה, עם מיחזור מקסימלי של קטלוגי הליבה.

| שלב | מה נבנה | commit |
|-----|---------|--------|
| 1 — Scaffold | migration 044 (`implementation_plans`), types, `useImplPlans`, builder (6 טאבים), route + Sidebar 🗺️ + מרכז ידע | `085526c` |
| 🔒 אבטחה | **IDOR** בטריגר `_knowledge_hub_complete_step` (קיים מ-038, משפיע על 4 טבלאות) — migration 045: גייט `auth.uid()` בפונקציה + RLS WITH CHECK | `ec83fc3` |
| 2 — ליבה פיננסית | calc.ts + catalog.ts (מיחזור תעריפי תכ"ם + 16 תוצרי AI/ML); טאבים סקירה/סופר-בריף/תקציב + תזרים | `fdae405` |
| 3 — גאנט + תקנים | GanttTab: עורך גאנט (שלב/משימה/אבן-דרך, שכבה, נתיב קריטי) + תצוגה חזותית + heatmap FTE צבוע | `811e6e0` |
| 4 — סיכונים | MilestonesTab: אבני דרך (נגזרות מ-ms בגאנט) + מטריצת סיכונים (pill דינמי) + תלויות | `1cc3be7` |
| 5 — שכבות | LayersTab: תבנית שכבתית עריכה + חצי זרימה + עלות נגזרת פר שכבה | `f69bf3d` |
| 6 — ייצוא | exportHtml.ts: HTML עצמאי מלא (כל 6 הסקשנים) + PDF (html2pdf); כפתור ⬇ ייצוא | `7856b0f` |

- **אימות**: כל שלב עבר `tsc` נקי + Playwright חי (BYPASS מול digitek-dev) + מובייל 390px. חישובים אומתו תא-תא (AI/ML 90K×3=270K, תכ"ם 146×180=26,280, ריזרב/מע"מ/ענן, תזרים, FTE). ייצוא ה-HTML רונדר מלא (449,133 כולל מע"מ). 0 שגיאות JS (רק 401 צפוי ב-BYPASS, אין session אמיתי).

### נותר / אופציונלי
- [ ] **ייבוא מבריף/חישוב תכ"ם/AI-ML שמור** — כפתור deep-link למילוי שורות התוצר (לא מומש; תוכנן כ"תוך כדי").
- [ ] **ייצוא Word** + **קישור שיתוף** בדפוס `/share` של רובד 5 (אופציונלי).
- [ ] QA ידני של המשתמש ב-preview על `/implementation-plan` (כל 6 הטאבים + ייצוא בפועל).
- [ ] **merge develop→main** — production (`main`) עדיין תקוע על commit מיוני (`00441a6`); כל העבודה מספט' קיימת רק ב-preview/develop.

---

## (היסטוריית שיחה קודמת — סופר-באג + QA + סינון גודל)

> **תאריך**: 30.11.2026
> **נושא**: חזרה ל-LIBA — בדיקת תקינות + תיקון הסופר-באג + סקירת QA + פיצ'ר סינון גודל ב-drawer

### מה קרה
- **בדיקת תקינות**: Supabase digitek-dev פעיל (advisors = ממצאים ישנים מוכרים בלבד, אין regression). Vercel `calculator` — כל ה-deployments READY, preview של develop עדכני.
- ⚠️ **נקודה שחשוב לדעת**: ה-**production (`main`) עדיין תקוע על commit מיוני** (`00441a6`). כל עבודת ספט'–נוב' (עיצוב רובד 5, `/share/layer5`, מודול אשכולות, פיצול ספקים, תיקוני היום) קיימת **רק ב-preview/develop**. דרוש merge ל-main לפרודקשן.
- **הסופר-באג תוקן** (`2a0c74e`): `SuppliersDrawer` סינן לפי אשכול בלבד. נבנה `specializationMapping.ts` — מיפוי מדויק ל-63 ההתמחויות, והמגירה מסננת כעת ברמת ההתמחות. אומת: ניתוח מערכות→37, AI/ML→30, הסרה→113.
- **סקירת QA (לבקשת המשתמש — "תעבור על כל האתר")**: 2 סוכני Explore סרקו מחרוזות UI + באגים לוגיים במודולים הפעילים. **מסקנה**: אין שגיאות איות אמיתיות בקוד; שגיאות הכתיב ב-`specializationMapping` (PAYTHON/ORCALE/איפיון/אסטרגיית) הן **הנתונים המדויקים מה-DB** (מהאקסל הרשמי של דיגיטק) — חובה שיישארו אחרת הסינון נשבר. אין באגים קריטיים — רק 2-3 נקודות ליטוש ספקולטיביות שלא טופלו (לא קריטי, שינוי התנהגות שעדיף לאשר בנפרד).
- **פיצ'ר סינון גודל** (`ac6d661`): נוספו pills דינמיים (הכל/גדול/קטן/ל.ר) ב-drawer. אומת חי: הכל 37/גדול 18/קטן 19, ל.ר דינמי, מובייל 390px, 0 שגיאות.

### נותר / אופציונלי
- [ ] **merge develop→main** — כדי שכל העבודה (כולל תיקוני ופיצ'רי היום) תעלה לפרודקשן. כרגע הכל רק ב-preview.
- [ ] QA ידני של המשתמש ב-preview על `/expertise` (סינון התמחות + גודל במגירה).
- [ ] אופציונלי: לעבור על 2-3 נקודות הליטוש שהסוקר העלה (stale closure ב-TakamCalculator auto-save, מחיקת URL params ב-Suppliers לפני אישור עדכון) — לא דחוף.

---

## (היסטוריית שיחה קודמת — קישור ציבורי רובד 5)

> **תאריך**: 17.09.2026
> **נושא**: קישור ציבורי לצפייה ברובד 5 ללא התחברות

### מה קרה
- המשתמש רצה לתת לגורמים שאינם מחוברים ל-LIBA לצפות בקטלוג **רובד 5** דרך קישור, נעולים על המודול הזה בלבד.
- **גילוי מהיר**: התשתית כבר כמעט מוכנה — RLS על `roved5_services` מתיר SELECT ל-anon (migration 035), `/api/ai-advisor` proxy ל-Gemini ללא auth, וקיים דפוס route ציבורי (`/approve`).
- **החלטות שאושרו** (AskUserQuestion): קישור קבוע ופתוח (בלי טוקן/DB) · חיפוש AI נשאר פעיל · מעטפת מינימלית (בלי Sidebar).
- **בוצע**: route ציבורי `/share/layer5` (בלי `<Protected>`/`AppLayout`), עמוד עצמאי [PublicRoved5Page.tsx](digitek-platform/src/pages/PublicRoved5Page.tsx) + CSS עם header מינימלי, prop `publicMode` ב-[Roved5.tsx](digitek-platform/src/modules/roved5/Roved5.tsx) שמסתיר את כפתור הניהול. אין שינוי DB.
- **אימות חי (Playwright, preview, אנונימי)**: `/share/layer5` נטען (338 שירותים) בלי redirect, 0 שגיאות קונסול, חיפוש AI מחזיר תוצאות, בלי כפתור admin/Sidebar, מובייל 390px נקי, ו-`/layer5` המוגן עדיין מפנה ל-login.
- **הקישור לשיתוף (production אחרי merge ל-main)**: `https://<domain>/share/layer5`. כרגע חי ב-preview של develop.
- commit `9d260ac` נדחף ל-develop (עם retry אחרי שגיאת שרת חולפת של GitHub).

### נותר / אופציונלי
- [ ] merge ל-main כדי שהקישור יהיה יציב על דומיין הפרודקשן (הקישור הנוכחי הוא per-deploy preview).

---

## (היסטוריית שיחה קודמת — אשכולות והתמחויות)

> **תאריך**: 09.09.2026
> **נושא**: מודול חדש "אשכולות והתמחויות" בליבה (נספח ב' של מכרז דיגיטק)

### מה קרה
- המשתמש סיפק דשבורד HTML ("מפת ההתמחויות — דיגיטק") וביקש לבנות ממנו מודול חדש בליבה בשם **"אשכולות והתמחויות"**, עם: התאמת UI/UX לליבה, 3 מוקאפים לפני, פונקציונליות טובה יותר מה-HTML, חיפוש חכם AI (איזה אשכול מתאים לבעיה שלי), והוספה לתוצאות במרכז הידע.
- **המקור**: 12 אשכולות, 63 התמחויות, לכל אחת תיאור + פעילויות (`acts`) + תוצרים (`outs`) + scope + תאריך. **תובנה**: 12 האשכולות זהים בדיוק (שם+סדר) ל-`BRIEF_CLUSTERS` (id 1-12) — אז השתמשתי ב-cluster_id 1-12 שמיישר את המודול עם הבריפים ומרכז הידע.
- **החלטות שאושרו**: אחסון ב-Supabase (digitek-dev), קישור מלא לספקים זוכים, AI מחזיר אשכול+התמחויות+הסבר וגם כפתור "בנה מסע".
- **מוקאפים**: סבב 1 (`public/mockups/clusters-specs/` — A מגזין / B מאסטר-דיטייל / C AI-first). המשתמש ביקש שילוב **B+C** עם B כמסך ראשי, וציין שהנראות של סבב 1 סטתה מצבעי ליבה. סבב 2 (`public/mockups/clusters-specs-v2/` — v1/v2/v3) תוקן לצבעי ליבה בלבד. **המשתמש בחר וריאציה 2** (נחיתת מפת-חום + AI → מאסטר-דיטייל).
- **מומש end-to-end**: migration 041 (2 טבלאות + RLS, seed 12+63 שנטען דרך extension `http` מהכתובת הציבורית), `src/modules/expertise/` (types/hook/AI/component/CSS), route `/expertise`, פריט Sidebar 🧩, אינטגרציה למרכז ידע (ModuleKey/catalog/stepActions + `?wish=` ב-KnowledgeHub). `npx tsc --noEmit` נקי. אומת ב-Playwright מקומי + curl ל-AI endpoint על ה-preview (Gemini תקין).

### ✅ נסגר (13.09.2026) — מבנה ה"ספקים" והקישור מהתמחות
- **הנקודה הפתוחה נפתרה**: המיפוי הוא **אשכול→אשכול** (החלטת המשתמש). נספח ב' (12 אשכולות) ממופה נקי ל-12 אשכולות הספקים (5 דיגיטל + 7 טק) ב-[clusterMapping.ts](digitek-platform/src/modules/expertise/clusterMapping.ts). המיפוי ברמת **אשכול** ולא ברמת התמחות (הטקסונומיות של ההתמחויות שונות בין נספח ב' לד1/ד2). הקישור החדש: "צפה בספקים" פותח **מגירה** בתוך מודול האשכולות (לא ניווט החוצה), ורק "גש למודול ספקים" מנווט ל-`/suppliers?cluster={slug}`. פרטים מלאים בשורת ההיסטוריה 13.09.
- **פתוח קל (לא קריטי)**: מיפוי #1 "עיצוב שירות"→"חווית משתמש" הוא סמנטי — אם המשתמש ירצה, אפשר לכוונן. אין מיפוי ברמת התמחות (מכוון).

### (היסטוריית שיחה קודמת — COE Recruit)

> **תאריך**: 18.08.2026
> **נושא**: COE Recruit — הפיכת מערכת הסינון ל-web app רב-משתמשי מלא (לא קשור לקוד LIBA)

### מה קרה
- **ארכיטקטורת-על סופית (הוחלטה ובוצעה)**: **LIBA לבד על digitek-dev — לא נוגעים**. כל השאר על **coe-hub עם מחיצות סכמה של Postgres** (ניהול DBA מסודר): `public`=COE Hub, `recruit`=מערכת הגיוס, `trips`=שמור ל-TripShare (נוצרה ריקה). אין פרויקט Supabase שלישי לעולם (מגבלת 2 חינמיים). סכמת recruit נחשפה ל-Data API דרך `pgrst.db_schemas` על role authenticator (בלי dashboard!); ה-client עובד עם `db:{schema:'recruit'}` וטבלאות בלי prefix. בוצע migration 004 + deploy + QA מלא מחדש (עיוורון מראיין אומת גם על הסכמה החדשה).
- **נבנה מאפס `coe-recruit/`** — אפליקציה נפרדת (React 19+Vite) על ה-DB של coe-hub עם טבלאות `recruit_*`: 3 migrations, seed מכרז 31-2026 + 29 מועמדים (ציונים+ראיות+יציבות+שאלות) + 29 קו"ח PDF ב-Storage. חילוץ ה-seed מה-HTML נעשה עם policy זמני ל-anon (נפתח ונסגר באותה דקה).
- **3 תפקידים** עם RLS אמיתי: מנהל (הכל), מראיין (עיוור — בלי מפ"ל/החלטות/מבחנים/ראיונות אחרים; אומת ברמת REST ישיר: 0 שורות), צופה (הכל, קריאה בלבד). הרשמה חופשית → pending → אישור מנהל ב-⚙️ ניהול.
- **מסכים**: login/signup/pending, מפ"ל (מלא — כולל fitScores והחלטות), מבחנים, ראיונות (מרובה מראיינים), סיכום משוקלל, ניהול (משתמשים/מועמדים/קו"ח/ייבוא JSON מהמערכת הישנה).
- **Production**: https://coe-recruit-sigma.vercel.app — אומת חי (login, 29 שורות, מובייל 390px). ה-HTML הישן + העותק בשולחן העבודה נשארו כגיבוי.
- פרטים מלאים: coe-recruit/CLAUDE.md. תוכנית: `C:\Users\tomer\.claude\plans\steady-honking-forest.md`.

### נותר לתומר
- [ ] כניסה ראשונה ב-https://coe-recruit-sigma.vercel.app — האימייל שלך כבר admin
- [ ] אופציונלי: הוספת הכתובת ל-Redirect URLs ב-Supabase (Authentication → URL Configuration) כדי ש-magic link יחזור לאפליקציית הגיוס ולא ל-COE Hub
- [ ] ייבוא הנתונים האישיים: ⬇ ייצוא הערות מה-HTML → ⚙️ ניהול → ייבוא JSON

---

## (היסטוריית שיחה קודמת — סינון מועמדים)

> **תאריך**: 16.08.2026
> **נושא**: סינון 29 מועמדים למשרת מנהל פרויקט דאטה ו-AI ב-CoE (מכרז 31-2026) — לא קשור לקוד LIBA

### מה קרה
- המשתמש סיפק 29 קו"ח בתיקיית `קוח/` למשרה ממשלתית ב-CoE של יחידת הדאטה וה-AI (פנייה 31-2026, מערך הדיגיטל הלאומי)
- תנאי הסף חולצו מדף המשרה (Playwright על govextra); המפ"ל אושר ע"י המשתמש: 30% הובלת DATA/AI (תקצוב+גאנט) · 30% אפיון וייזום (BI/DWH/Data Lake/ETL) · 15% מטריציוני+ספקים · 10% ארכיטקטורה+ענן (יתרון AWS/GCP) · 15% בכירים. סף מעבר 70. הוחלט: אי-עמידה בתנאי סף = דגל אזהרה, לא פסילה
- שני מעברים: (1) קריאת כל 29 ה-PDF ללמידה + הערות, (2) ניקוד ראייתי פר-קריטריון
- **תוצר**: [קוח/screening-results.html](קוח/screening-results.html) — טבלה אינטראקטיבית עצמאית (RTL, Heebo): מיון, חיפוש, פילטרים, שורות נפתחות עם ראיות ושאלות ראיון, חברות מפנות + אנשי קשר. אומת ב-Playwright כולל מובייל 390px; כל 29 החישובים המשוקללים אומתו תכנותית
- **תוצאה**: 11 עוברים (≥70), 18 נפסלים. צמרת: דרור ברדיצ'ב 85.3, ברק קורנט 80.3, הדס לוסטגרטן 80.1, דניאל בלאווט 78.9, נועם חלא 77.1
- 5 קו"ח ללא זיהוי חברה מפנה בקובץ (מסומנים בטבלה); קובצי עזר זמניים נמחקו

---

## (היסטוריית שיחה קודמת — ספקים טק/דיגיטל)

> **תאריך**: 07.08.2026
> **נושא**: פיצול מודול ספקים זוכים לטק/דיגיטל — לימוד אקסלים + 3 מוקאפים

### מה קרה
- המשתמש ביקש לפצל את מודול הספקים ל-2 עולמות כמו המחשבון (דאטה/AI), אחרי שסיפק שני אקסלים ב-`digitek-platform/`
- **לימוד הקבצים**: המודול הקיים = נספח ד2 (טק). החדש = נספח ד1 (דיגיטל) מתוך `ספקים דיגיטל .xlsx` גיליון "טבלה מסכמת שמית" — 202 ספקים, 5 אשכולות, 25 התמחויות, 408 הסמכות. פרטי פורמט מלאים בשורת ההיסטוריה של 07.08 ובתוכנית `C:\Users\tomer\.claude\plans\dreamy-booping-pearl.md`
- **הוחלט** (אושר ע"י המשתמש): מציגים רק זוכים סופיים (לא סטטוסי ביניים מגליונות העבודה)
- נבנו 3 מוקאפים + גלריה ב-`digitek-platform/public/mockups/suppliers-split/` — A (טוגל עליון), B (קטלוג מאוחד), C (מסך כניסה מפוצל). אומתו ב-Playwright

### המשך (באותו יום): מוקאפ A נבחר ומומש במלואו
- migration 040 + Edge Function v2 + טעינת 202 ספקי דיגיטל + frontend עם טוגל — פרטים מלאים בשורת ההיסטוריה feat(suppliers) של 07.08
- אומת חי ב-Playwright (כולל תפיסת באג תקרת 1000 שורות של PostgREST)

### עוד לא בוצע
- [ ] QA ידני של המשתמש ב-Vercel preview על `/suppliers`
- [ ] אופציונלי בעתיד: הצגת שדות ערבות/ביטוח/סל הצמדה של נספח ד1 (קיימים באקסל, לא נטענים ל-DB — בפועל כמעט תמיד "לא")

---

## (היסטוריית שיחה קודמת — מורשי חתימה)

> **תאריך**: 20–21.06.2026
> **נושא**: צוות מורשי חתימה פר-הליך — פיצ'ר חדש מלא (9 משימות)

### החלטות מקדימות
- המשתמש העלה תקלה שכל הנמענים יכולים לחתום על בקשת אישור — צריך הבחנה בין "מורשי חתימה" אמיתיים לבין משתתפים אחרים
- בוצע brainstorming מובנה (skill `superpowers:brainstorming`) עם 3 מוקאפים — נבחר **מוקאפ A**: שלב בוויזרד + כרטיס Sidebar
- 5 תפקידים בקטלוג קבוע (תקציבן, משפטן, חשב, סמנכ"ל, מנהלת ועדה). המשתמש בוחר אילו רלוונטיים פר-הליך
- הגדרה בוויזרד T0 (אופציונלי) + עריכה דרך כרטיס Sidebar בכל שלב
- החלפה עם versions גלוי בכרטיס (replaces_id + replaced_at)
- בקשות in-flight לא נוגעים — הטוקן הישן נשאר תקף
- **breaking rename**: `SignatureRequestModal` של חתימת חשב T3/T7 עבר מ-`budget_officer` ל-`treasurer` חדש כדי להפריד מהתקציבן של T1
- spec: [docs/superpowers/specs/2026-06-20-tender-signers-design.md](docs/superpowers/specs/2026-06-20-tender-signers-design.md)
- plan: [docs/superpowers/plans/2026-06-20-tender-signers.md](docs/superpowers/plans/2026-06-20-tender-signers.md)

### מה בוצע — 9 משימות בקומיטים נפרדים (SDD)
תכנון וביצוע דרך skill `superpowers:writing-plans` + `superpowers:subagent-driven-development`. כל משימה: implementer → reviewer → progress ledger.

| # | משימה | קומיט |
|---|-------|--------|
| 1 | Migration 029 + 4 RPCs (assign/replace/update/remove) | `99816b2` |
| 2 | Types `SignerRole` + `TenderSigner` + `lib/signers.ts` (RPC wrappers) | `4e217f9` |
| 3 | budget_officer → treasurer rename ב-T3/T7 חתימות (5 occurrences ב-3 קבצים) | `6736e8d` |
| 4 | `useTender` extension (signers כשליפה 14 מקבילית) | `1b9bd82` |
| 5 | SignersSidebar component + embed ב-Tender 360 | `e9894b7` |
| 6 | SignersEditModal (assign/update/replace/remove ב-modal יחיד) | `0180f49` |
| 7 | Wizard step 4 חדש (`TenderWizardSignersStep`) — 5 שלבים סה"כ | `0dd357d` |
| 8 | ApprovalRequestModal + SignatureRequestModal pre-fill מ-active signer | `e78b998` |
| 9 | CLAUDE.md update + סיכום הפיצ'ר | (זה) |

### אימות
- ✅ `npx tsc --noEmit` Exit 0 אחרי כל משימה (9/9 קומיטים)
- ✅ Migration 029 הוחל בהצלחה ב-digitek-dev (`apply_migration` הצליח, `execute_sql` החזיר `table_exists=1, rpc_count=4`)
- ✅ כל משימה עברה task-reviewer subagent — אישורים נקיים ב-1, 2, 3, 4, 7, 8; משימות 5+6 אושרו עם הערות UX polish שנשמרו ב-`.superpowers/sdd/progress.md` לסקירה הסופית
- ⚠️ **QA ידני** עדיין לא בוצע ב-Vercel preview — דורש מהמשתמש

### עוד לא בוצע
- [ ] **QA ידני E2E**: יצור הליך עם 3 תפקידים בוויזרד → ודא Sidebar → ערוך → החלף → ודא history → pre-fill ב-T1 budget approval
- [ ] **Polish (אופציונלי)**: extract של inline tab styles ב-`SignersEditModal` ל-CSS module; loading state פר-button במצב remove; styled confirm modal במקום `window.confirm`
- [ ] **Final whole-branch review** (skill `superpowers:requesting-code-review`) לסקירה רחבה לפני merge ל-main

---

## (היסטוריית שיחה קודמת — שכתוב 12→9 שלבים)

> **תאריך**: 20.06.2026
> **נושא**: שכתוב מלא של 12 שלבי FSM ל-9 שלבים (T0–T8) — מתאים לזרימה האמיתית בארגון

### החלטות מקדימות
- המשתמש סיפק סקיצת ידיים + רשימה כתובה של 9 שלבים: 0 בריף+פרוטוקול → 1 אישור תקציבי → 2 ועדת יציאה → 3 חתימות (משפטן→חשב→סמנכ"ל) → 4 מינהל הרכש → 5 פרוטוקול זכייה → 6 ועדת זכייה → 7 חתימות → 8 התקשרות
- 12 השלבים הישנים (S0–S12) "לחלוטין לא נכונים" — לזריקה מלאה
- DB ריק (0 tenders + audit log רק 3 שורות) → wipe נקי בלי מיגרציית נתונים
- שלבי פינגפונג (תומכי גרסאות + revision_requested): **1, 2, 6** — לרכוב על תשתית 17.06
- שלב 4 (מינהל הרכש): black box — תצוגה סטטית + כפתור ידני "התקבל ספק זוכה"
- שלב 0 — גם בריף וגם פרוטוקול חובה לפתיחה
- ועדות (2, 6) — להמשיך עם `tender_schedule_committee_meeting` (16.06)
- STAGE_GROUPS לבטל — 9 פלאט מספיק
- תוכנית מלאה: [staged-chasing-conway.md](C:\Users\tomer\.claude\plans\staged-chasing-conway.md)

### מה נבנה
**DB** — [migration 028_tenders_redesign_9_stages.sql](digitek-platform/supabase/migrations/028_tenders_redesign_9_stages.sql):
- TRUNCATE כל ה-tender_* (CASCADE)
- CHECK חדש על `current_stage` עם 11 ערכים (T0..T8 + cancelled + closed)
- `doc_type` הורחב עם `protocol_initial` + `winner_protocol`
- `tender_advance` נכתב מחדש — FSM סדרתי, allowed transitions: forward N→N+1 או return N→N-1 בלבד, terminal=cancelled/closed תמיד אפשרי
- `tender_create` עם default `T0_brief_protocol`

**TypeScript** — שכבת הליבה:
- [types.ts](digitek-platform/src/modules/tenders/types.ts) — `TenderStage` ל-9 קודי T, `DocumentType` הורחב
- [stagesBaseline.ts](digitek-platform/src/modules/tenders/data/stagesBaseline.ts) — 9 `STAGES` עם `pingpong: boolean`. הוסר `STAGE_GROUPS` + helpers ישנים. נוספו `STAGE_ORDER`, `getStageIndex`, `getNextStage`, `getPrevStage`
- [stateMachine.ts](digitek-platform/src/modules/tenders/stateMachine.ts) — FSM סדרתי, `FORWARD_TRANSITIONS` ו-`RETURN_TRANSITIONS` נגזרים מ-`STAGE_ORDER`, `canAdvance` מאפשר רק ±1
- [stageRequirements.ts](digitek-platform/src/modules/tenders/data/stageRequirements.ts) — `STAGE_REQUIREMENTS` חדש לכל 9 השלבים. נוסף helper `approvalBasedByRole` לחתימות. `metadataBlockers` הוסר (לא רלוונטי לזרימה החדשה)
- [workflowEngine.ts](digitek-platform/src/modules/tenders/workflowEngine.ts) — workflows ל-T1/T2/T3/T6/T7/T8 בלבד (שלבים עם בקשת אישור פעילה)
- [gateways.ts](digitek-platform/src/modules/tenders/data/gateways.ts) — נשמרו רק evaluateG1/G2/G6/G7/G9 לצרכי הסבר בוויזרד. `shouldSkipStage` הוסר

**UI**:
- [StageMap.tsx](digitek-platform/src/modules/tenders/components/StageMap.tsx) + [.module.css](digitek-platform/src/modules/tenders/components/StageMap.module.css) — שכתוב מלא: רשימה פלאט של 9 שלבים, סמן ↺ amber לשלבי פינגפונג שבוצעו/בוצעים
- [TenderListPage.tsx](digitek-platform/src/pages/TenderListPage.tsx) — dropdown filter עם 9 קודי T, stats מעודכן
- [TenderDetailPage.tsx](digitek-platform/src/pages/TenderDetailPage.tsx) — הוסר `getStageGroup`/`currentGroup`, הוסר tab "ספקים", KPI "שלב נוכחי" משתמש ב-`stageNumber.shortLabel` + סמן ↺ אם pingpong, modal block שוכתב לפי 9 השלבים החדשים (8 modals נדרשים)
- [TendersDashboardPage.tsx](digitek-platform/src/pages/TendersDashboardPage.tsx) — bar chart משתמש ב-`stage.pingpong` במקום `isCriticalPath`

**Modals חדשים**:
- [MinhalRechesAdvanceModal.tsx](digitek-platform/src/modules/tenders/components/modals/MinhalRechesAdvanceModal.tsx) — שלב 4: form עם שדות אופציונליים (מספר ההליך החיצוני, שם ספק, סכום סופי, הערות) + `tender_advance` ל-T5
- [UploadDocumentModal.tsx](digitek-platform/src/modules/tenders/components/modals/UploadDocumentModal.tsx) — generic upload modal עבור T0 (בריף + פרוטוקול ראשוני) ו-T5 (פרוטוקול זכייה). drag-drop, 25MB max
- [SignatureRequestModal.tsx](digitek-platform/src/modules/tenders/components/modals/SignatureRequestModal.tsx) — wrapper דק על `ApprovalRequestModal` עם `requestType='contract_signature'` + `requestedRole` (legal_professional/budget_officer/signatory). משתמש בכל מנגנון הפינגפונג הקיים

**הרחבת ApprovalRequestModal**:
- 2 props חדשים: `requestedRole` (override) ו-`customTitle`
- הוספת `contract_signature` ל-`REQUEST_TYPE_LABELS` + `REQUEST_TYPE_ROLE_HINT` + `DOC_TYPE_BY_REQUEST` (→ `contract`)
- `DOC_TYPE_BY_REQUEST` עכשיו `Partial<Record>` עם fallback ל-`'other'`

### אימות
- ✅ `npx tsc --noEmit` עבר נקי (Exit 0)
- ⚠️ `npx vite build` נכשל עם שגיאה pre-existing על `react-is` מ-`recharts` (לא קשור לשינויים — אומת ע"י `git stash`). build ב-Vercel רץ ב-rollup רגיל ועובד
- ⚠️ לא נבדק ידנית בדפדפן — דורש QA ב-Vercel preview

### עוד לא בוצע
- [ ] **QA ידני end-to-end**: יצירת הליך → 9 שלבים מקצה-לקצה. בעיקר: T2/T6 פינגפונג + revision_requested + T4 כפתור ידני
- [ ] **ניקוי modals ישנים שאינם בשימוש**: `TenderNumberModal`, `StageActionsS5_S6` (`VendorPickerModal`/`ProposalModal`/`WinnerSelectionModal`), `VendorEvaluationModal` מ-`StageActionsS9_S12`. כרגע נשארו במאגר אך לא ב-imports
- [ ] **מודול פרוטוקולים** — עתידי. כיום `protocol_initial` ו-`winner_protocol` upload ידני בלבד
- [ ] **הגדרת מורשי חתימה לכל שלב מראש** — סעיף עתידי (בסקשן 11)
- [ ] **ארכיטקטורת cron** — סקשן 11 עדיין רלוונטי

---

## (היסטוריית שיחה קודמת — פאזה 4 מוקאפ C)

> **תאריך**: 05.06.2026
> **נושא**: Tenders CRM — פאזה 4 (Stage-Driven Actions — מוקאפ C)

### החלטות מקדימות
- המשתמש ביקש לראות 3 מוקאפים לכיוון UX לפני פיתוח: נוצר [mockups-tenders-phase4.html](mockups-tenders-phase4.html) עם 3 וריאציות (A/B/C)
- **המשתמש בחר מוקאפ C** — Stage-Driven Workflow Bar
- היקף מוסכם: תשתית גנרית מלאה + 5 actions לשלבים S1-S4 (לא לכל 12 השלבים)

### מה נבנה
**תשתית גנרית** [src/modules/tenders/components/](digitek-platform/src/modules/tenders/components/):
- [WorkflowBar.tsx](digitek-platform/src/modules/tenders/components/WorkflowBar.tsx) — פס workflow בראש Tender 360. מציג שלב נוכחי, פעולה הבאה, progress, כפתור "המשך לפעולה ←". משנה צבעים: רגיל / amber במצב gate / dashed במצב terminal
- [StageMap.tsx](digitek-platform/src/modules/tenders/components/StageMap.tsx) — sticky sidebar עם 12 השלבים. צבעים: ירוק=done, כחול=current, אפור=future, קו חצוץ=skipped (לפי G1/G7)
- [StageRequirementsTab.tsx](digitek-platform/src/modules/tenders/components/StageRequirementsTab.tsx) — Tab חדש (ראשון) עם checklist של דרישות לשלב הנוכחי + כפתורי inline ליצירת ה-action
- [GateValidationModal.tsx](digitek-platform/src/modules/tenders/components/GateValidationModal.tsx) — בודק requirements לפני `tender_advance`. אם blocker פתוח — מציג רשימה ולא מאפשר. אם הכל בסדר — מבקש הערות ומבצע
- [Modal.tsx](digitek-platform/src/modules/tenders/components/Modal.tsx) — wrapper גנרי עם overlay + ESC + StepDots component משותף

**הגדרות declarative** [stageRequirements.ts](digitek-platform/src/modules/tenders/data/stageRequirements.ts):
- כל requirement = predicate על TenderDetailData + action הצבעה. כדי להוסיף שלב חדש בעתיד — מספיק להוסיף entry לטבלת `STAGE_REQUIREMENTS`. `evaluateStageRequirements()` עושה את החישוב + מחזיר `{ canAdvance, pending, progressPct }`
- בפאזה זו הוגדרו: S1 (budget_approved + tender_number), S2 (olma_approved), S3 (committee_outbound_approved), S4 (tender_number_external + professional_review_approved)

**5 Action Modals** [src/modules/tenders/components/modals/](digitek-platform/src/modules/tenders/components/modals/):
- [ApprovalRequestModal.tsx](digitek-platform/src/modules/tenders/components/modals/ApprovalRequestModal.tsx) — wizard 3 שלבים גנרי לכל ApprovalRequestType. משמש ל-budget/olma/professional_review. מחשב SLA אמיתי דרך `computeDueAt` מ-slaEngine. עבור budget_approval — יוצר גם רשומת `tender_budgets` בסטטוס pending
- [TenderNumberModal.tsx](digitek-platform/src/modules/tenders/components/modals/TenderNumberModal.tsx) — modal פשוט להזנת מס' תיחור פנימי או חיצוני. כולל אזהרת סיכון #9 (לא להזין שנה)
- [CommitteeProtocolModal.tsx](digitek-platform/src/modules/tenders/components/modals/CommitteeProtocolModal.tsx) — wizard 3 שלבים ליצירת פרוטוקול ועדה (יציאה/זכיה). decision options: approved/returned/completion/rejected. מציג הסבר על השפעת ההחלטה על FSM
- חיווט אוטומטי לפי `activeAction` ב-TenderDetailPage — כל action מ-StageRequirementsTab או מ-WorkflowBar פותח את ה-modal המתאים

**עדכון TenderDetailPage**:
- ה-layout השתנה ל-2 עמודות (main content + StageMap sidebar)
- WorkflowBar בראש לפני ה-KPIs
- "דרישות שלב" Tab חדש כראשון (default)
- 7 modal handlers בתחתית

### אימות
- ✅ `npx tsc --noEmit` עבר נקי
- ✅ `npx vite build` עבר נקי (1.46MB / 380KB gzipped)
- ⚠️ לא נבדק ידנית בדפדפן — צריך לאמת ב-Vercel preview שהזרימה עובדת end-to-end עם הליך אמיתי

### עוד לא בוצע
- [ ] **פאזה 4.5**: actions ל-S5 (הפצת פניה לספקים), S6 (רישום הצעות + ניקוד), S7 (פרוטוקול זכיה — modal כבר קיים, צריך רק requirements), S8 (חוזה + ערבות + ביטוח + חתימה), S9 (PO), S10-S11 (אבני דרך + חשבוניות), S12 (הערכת ספק)
- [ ] **פאזה 5**: אינטגרציות חיצוניות + פורטל ספקים + cron ל-SLA breaches + dispatcher אמיתי לתור התראות
- [ ] **פאזה 6**: דשבורדים, דוחות KPI, פאנל אדמין מורחב

---

## (היסטוריית שיחה קודמת — פאזה 3)

> **תאריך**: 05.06.2026
> **נושא**: Tenders CRM — פאזה 3 (Core UI: Tender List + Wizard + Tender 360)

### מה נבנה בפאזה 3
**3 דפים חדשים** [src/pages/](digitek-platform/src/pages/):
- [TenderListPage.tsx](digitek-platform/src/pages/TenderListPage.tsx) — `/tenders` — סטטיסטיקות (4 קופסאות), חיפוש, פילטר לפי שלב, רשימת כרטיסי הליכים עם amount band + stage badge. החלף את ה-stub של `/approvals`.
- [TenderWizardPage.tsx](digitek-platform/src/pages/TenderWizardPage.tsx) — `/tenders/new` — wizard 4 שלבים: פרטים → פיננסים → קישורים → סקירה. ולידציה פר שלב + הצגת תוצאות Gateway G1/G7/G9 חיים (אזהרות אלמ"ה, מסלול פשוט, תבנית חוזה). יצירה דרך RPC `tender_create`.
- [TenderDetailPage.tsx](digitek-platform/src/pages/TenderDetailPage.tsx) — `/tenders/:id` — Tender 360 עם 6 Tabs: Overview (פרטים + תקציב + צוות + progress bar 12 שלבים), Documents, Committees (protocols), Vendors (proposals), Milestones (+ contracts), Audit log.

**2 hooks חדשים** [src/modules/tenders/hooks/](digitek-platform/src/modules/tenders/hooks/):
- [useTenderList.ts](digitek-platform/src/modules/tenders/hooks/useTenderList.ts) — fetch מ-`tenders` עם פילטרים
- [useTender.ts](digitek-platform/src/modules/tenders/hooks/useTender.ts) — fetch מקבילי של 9 ישויות לתיק מלא + wrappers `createTender` ו-`advanceTender`

**Routing** [src/App.tsx](digitek-platform/src/App.tsx) + [src/components/Sidebar.tsx](digitek-platform/src/components/Sidebar.tsx):
- 3 routes חדשים: `/tenders`, `/tenders/new`, `/tenders/:id`
- `/approvals` → `<Navigate to="/tenders">` (תאימות לאחור)
- Sidebar "מורשי חתימה" עכשיו → `/tenders` (badge הוסר — יחזור בפאזה 4 עם count אמיתי של אישורים ממתינים)

### אימות
- ✅ `npx tsc --noEmit` עבר נקי
- ✅ `npx vite build` עבר נקי (132KB CSS, 374KB JS gzipped)
- ⚠️ לא נבדק ידנית בדפדפן — דורש מהמשתמש לפתוח את ה-preview ב-Vercel ולוודא:
  - `/tenders` עולה ומציג רשימה ריקה (אין הליכים עדיין ב-DB)
  - לחיצה על "+ הליך חדש" פותחת את ה-Wizard
  - מילוי 4 השלבים יוצר tender ומפנה ל-`/tenders/:id`
  - 6 ה-Tabs ב-Detail עולים

### עוד לא בוצע
- [ ] **פאזה 4**: actions בתוך ה-Tabs — יצירת בקשת אישור, רישום הצעה, יצירת חוזה, יצירת אבן דרך, הזנת הערכת ספק
- [ ] **פאזה 4**: dropdowns לבחירת brief/calculation בויזרד (במקום input ידני של UUID)
- [ ] **פאזה 5**: אינטגרציות + פורטל ספקים + Vercel cron
- [ ] **פאזה 6**: דשבורדים, דוחות KPI

---

## (היסטוריית שיחה קודמת — פאזה 2)

> **תאריך**: 05.06.2026
> **נושא**: Tenders CRM — פאזה 2 (Workflow & SLA Engine)

### מה נבנה בפאזה 2
**מודול TS חדש** [src/modules/tenders/](digitek-platform/src/modules/tenders/):
- [lib/slaCalc.ts](digitek-platform/src/modules/tenders/lib/slaCalc.ts) — לוח שנה ישראלי. `isBusinessDay`, `addBusinessDays`, `businessDaysBetween`, `nextBusinessDay`. ראשון-חמישי + 25 חגים יהודיים 2026-2027 (hardcoded — לא ספריה חיצונית, [feedback_no_paid_upgrades])
- [lib/notifications.ts](digitek-platform/src/modules/tenders/lib/notifications.ts) — abstraction מעל `tender_notifications_queue`. `enqueueNotification`, `notifySlaApproaching`, `notifySlaBreached`. dispatch אמיתי בפאזה 5
- [slaEngine.ts](digitek-platform/src/modules/tenders/slaEngine.ts) — 12 SLA definitions לכל `ApprovalRequestType`. `computeDueAt`, `evaluateSlaStatus` (on_track/approaching/breached/escalated), `slaProgress`
- [workflowEngine.ts](digitek-platform/src/modules/tenders/workflowEngine.ts) — 8 workflows (S1-S12) עם sequential/parallel/conditional steps. `getWorkflow`, `getNextStep` (approve/reject/return)

**Migration 013** [(013_tenders_sla_triggers.sql)](digitek-platform/supabase/migrations/013_tenders_sla_triggers.sql):
- טבלה חדשה `tender_sla_defaults` (12 רשומות seed — מראה את `SLA_DEFINITIONS` מ-TS)
- 5 DB triggers (כולם SECURITY DEFINER + REVOKE EXECUTE FROM PUBLIC/anon/authenticated):
  - `tender_trg_create_sla_on_approval` — INSERT על אישור → INSERT אוטומטי ב-sla_events
  - `tender_trg_resolve_sla_on_decision` — UPDATE על status → resolve SLA
  - `tender_trg_audit_contract_status` — שינוי signature_status → audit log
  - `tender_trg_audit_guarantee_status` — שינוי status → audit log
  - `tender_trg_audit_milestone_status` — שינוי status → audit log
- RPC `tender_check_sla_breaches` (admin only) — sweep ל-breach + escalation, מיועד ל-Vercel cron בעתיד

### אימות
- ✅ `npx tsc --noEmit` עבר נקי (Exit 0)
- ✅ Migration 013 הוחל בהצלחה ב-digitek-dev
- ✅ `SELECT * FROM tender_sla_defaults` מחזיר 12 רשומות תקינות

### עוד לא בוצע (פאזות 3-6)
- [ ] **פאזה 3**: Wizard פתיחת הליך + Tender 360 (6 Tabs) + החלפת `/approvals` ב-TenderListPage
- [ ] **פאזה 4**: מסכי מודול — ועדות, מסמכים, חוזים, אבני דרך, הערכת ספק
- [ ] **פאזה 5**: אינטגרציות + פורטל ספקים + Vercel cron שמפעיל `tender_check_sla_breaches` + dispatcher אמיתי לתור ה-notifications
- [ ] **פאזה 6**: דשבורדים, דוחות KPI, פאנל אדמין מורחב

---

## (היסטוריית שיחה קודמת — פאזה 1)

> **תאריך**: 04.06.2026
> **נושא**: מורשי חתימה / Tenders CRM — פאזה 1 Foundation (Schema + Types)

### הקשר
המשתמש סיפק 2 קבצי אפיון בתיקיית `מורשי חתימה/`:
- `אפיון עסקי - מורשי חתימה.docx` — אפיון עסקי מקצה-לקצה (CRM מכרזי דיגיטק לפי תכ"ם 16.2.19)
- `אפיון_עסקי_מכרז_דיגיטק_גאנט.xlsx` — 5 גליונות (גאנט, שלבים, פרסונות, סיכונים, גאנט ויזואלי)

האפיון מגדיר 15 מודולים, 13 פרסונות, 19 ישויות נתונים, 11 Gateways, 7 אינטגרציות, 12 שלבי תהליך (209 ימים סה"כ).

**החלטות שאושרו ב-Plan Mode** (פלאן: `C:\Users\tomer\.claude\plans\joyful-jumping-honey.md`):
1. היקף: כל 15 המודולים — בפאזות
2. מיקום: מודול חדש ב-`digitek-platform/src/modules/tenders/` (החלפת stub של `/approvals`)
3. התחלה: Schema + Types — ללא UI עדיין

### מה נבנה בפאזה 1
**5 migrations חדשים** (כולם הופעלו ב-digitek-dev דרך Supabase MCP — `tender_stats()` מחזיר 19 קאונטרים תקינים):
- [006_tenders_core.sql](digitek-platform/supabase/migrations/006_tenders_core.sql) — 7 ישויות הליבה
- [007_tenders_committees.sql](digitek-platform/supabase/migrations/007_tenders_committees.sql) — ועדות + פרוטוקולים (M03)
- [008_tenders_contracts.sql](digitek-platform/supabase/migrations/008_tenders_contracts.sql) — הסכמים, ערבויות, ביטוח, PO (M07, M08)
- [009_tenders_execution.sql](digitek-platform/supabase/migrations/009_tenders_execution.sql) — אבני דרך, חשבוניות, הערכת ספק (M09, M10)
- [010_tenders_workflow.sql](digitek-platform/supabase/migrations/010_tenders_workflow.sql) — Approvals, SLA, Notifications + 6 RPCs (M05, M11)

**מודול TypeScript חדש** ב-[src/modules/tenders/](digitek-platform/src/modules/tenders/):
- [types.ts](digitek-platform/src/modules/tenders/types.ts) — types לכל 19 הישויות + Enums + payloads
- [stateMachine.ts](digitek-platform/src/modules/tenders/stateMachine.ts) — FSM של 12 שלבים, `canAdvance`, מעברים קדימה + return loops
- [data/personas.ts](digitek-platform/src/modules/tenders/data/personas.ts) — 13 פרסונות עם תיאורים, הרשאות, מסכים, KPIs
- [data/stagesBaseline.ts](digitek-platform/src/modules/tenders/data/stagesBaseline.ts) — 12 שלבים עם משכים, אבני דרך, נתיב קריטי
- [data/gateways.ts](digitek-platform/src/modules/tenders/data/gateways.ts) — G1-G11 + פונקציות evaluator טהורות
- [data/riskMatrix.ts](digitek-platform/src/modules/tenders/data/riskMatrix.ts) — 11 סיכונים
- [data/kpis.ts](digitek-platform/src/modules/tenders/data/kpis.ts) — 10 KPIs
- [index.ts](digitek-platform/src/modules/tenders/index.ts) — re-exports

### אימות
- ✅ `npx tsc --noEmit` עבר נקי (Exit 0)
- ✅ כל 5 ה-migrations הופעלו ב-digitek-dev (project_id: `ildwyncxoytvallkrqjo`) ללא שגיאות
- ✅ `SELECT public.tender_stats()` מחזיר JSON עם 19 קאונטרים = 0 — כל הטבלאות קיימות
- ✅ Foreign keys ל-`briefs`/`calculations` הקיימים תקינים

### עוד לא בוצע (פאזות 2-6 — לעתיד)
- [ ] **פאזה 2**: Workflow & SLA Engine (לוח שנה ישראלי, escalations, mock notifications)
- [ ] **פאזה 3**: Core UI — Wizard פתיחת הליך, Tender 360 (6 Tabs), TenderListPage (החלפת `/approvals`)
- [ ] **פאזה 4**: מסכי מודול — ועדות, מסמכים, חוזים, אבני דרך, הערכת ספק
- [ ] **פאזה 5**: אינטגרציות (מערכת תיחורים, אלמ"ה, ERP, חתימה דיגיטלית, פורטל ספקים)
- [ ] **פאזה 6**: דשבורדים, דוחות KPI, פאנל אדמין מורחב

### הערות שמורות
- RLS בסיסי (owner + admin); חידוד פר persona ב-`tender_personas` יקרה בפאזה 2
- חתימה דיגיטלית (Comsign/DocuSign) דורש חשבון בתשלום — abstraction בלבד עד אישור מפורש
- ה-stub הקיים [ApprovalsPage.tsx](digitek-platform/src/pages/ApprovalsPage.tsx) ב-`/approvals` יוחלף ב-`TenderListPage` בפאזה 3

---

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
