# בר ניווט אחיד (פירורי־לחם + כפתור חזרה) — תכנית יישום

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** להוסיף בר עליון אחיד בכל מסכי ליבה המוגנים — פירורי־לחם (התמצאות + חזרה לכל אב) וכפתור "→ חזרה" דינמי — כך שבכל מסך ברור איפה המשתמש ואיך הוא חוזר.

**Architecture:** פונקציה טהורה `buildCrumbs(pathname, titleOverride?)` גוזרת את שרשרת הפירורים ואת יעד החזרה ממפת `navMap` (route→`{label,parent}`). רכיב `NavBar` מרנדר את התוצאה ומשובץ פעם אחת ב-`AppLayout` מעל `.main` → חל על כל הדפים. context דק `NavTitle` מאפשר לדפי פירוט (`/tenders/:id`, `/projects/:id`) להזריק את שם הישות לפירור הנוכחי.

**Tech Stack:** React 19 + TypeScript + react-router-dom v7 (`matchPath`) + CSS Modules + theme.css. טסטים: vitest + @testing-library/react (כדפוס `Topbar.test.tsx`).

**Spec:** `digitek-platform/docs/superpowers/specs/2027-01-01-nav-breadcrumbs-design.md`

## Global Constraints
- RTL, עברית, פונט Heebo בלבד. חץ החזרה מצביע ימינה (`→`).
- Styling: CSS Modules + משתני theme.css בלבד — אין קידוד צבעים ישיר.
- **אסור overflow≠visible על אב של הבר** — שובר `position:sticky` בכל הצאצאים (לקח 06.08). ב-v1 הבר in-flow (לא sticky).
- מובייל: הבר חייב לעבוד ב-390px בלי גלישה אופקית — הפירורים יורדים לשורה שנייה. אימות Playwright חובה.
- אין שינוי DB, אין שינוי ב-routing או ב-Sidebar.
- מסכים ציבוריים (`/approve`, `/share/layer5`, `/login`) ומודול הגיוס (`/recruit/*`, תחת `RecruitApp` ולא `AppLayout`) **לא** מקבלים את הבר.

## Review Focus
- **route לא ממופה** (לא קיים ב-navMap) → fallback: פירור בית בלבד, בלי קריסה. ← Task 1.
- **מסך רמה-ראשונה** (parent = `/`) → כפתור "חזרה" מוסתר, הבית מופיע רק בפירור. ← Task 1.
- **`/` עצמו** → פירור בית יחיד, ללא כפתור חזרה, והבית כ-`current` (לא קישור מת). ← Task 1.
- **`:id` ללא titleOverride** → תווית גנרית ("הליך"/"פרויקט"/"בדיקה"), בלי קריסה. ← Task 1.
- **תוויות ארוכות ב-390px** → שבירה לשורה שנייה, אפס scroll אופקי. ← Task 4 (Playwright).

---

## Task 1: `navMap` + `buildCrumbs` (לוגיקה טהורה)

**Files:**
- Create: `digitek-platform/src/components/nav/navMap.ts`
- Create: `digitek-platform/src/components/nav/buildCrumbs.ts`
- Test: `digitek-platform/src/test/components/buildCrumbs.test.ts`

**Interfaces:**
- Produces:
  - `type Crumb = { label: string; href?: string }` (ללא `href` = הנוכחי)
  - `type BackTarget = { label: string; href: string }`
  - `type NavEntry = { label: string; parent?: string; dynamicFallback?: string }`
  - `const navMap: Record<string, NavEntry>` — keys הם route patterns (כולל `:id`).
  - `function buildCrumbs(pathname: string, titleOverride?: string): { crumbs: Crumb[]; back?: BackTarget }`

- [ ] **Step 1: כתוב את הטסטים הנכשלים** ב-`buildCrumbs.test.ts`:

```ts
// בית: פירור יחיד, בלי חזרה, הבית הוא current (אין href)
test('root → single home crumb, no back', () => {
  const r = buildCrumbs('/')
  expect(r.crumbs).toEqual([{ label: 'מרכז ידע' }])
  expect(r.back).toBeUndefined()
})

// רמה-ראשונה: בית(קישור)+נוכחי, בלי חזרה
test('level-1 → home link + current, no back', () => {
  const r = buildCrumbs('/tenders')
  expect(r.crumbs).toEqual([{ label: 'מרכז ידע', href: '/' }, { label: 'מכרזים' }])
  expect(r.back).toBeUndefined()
})

// עומק: חזרה לאב (לא לבית)
test('detail → back points to parent, not home', () => {
  const r = buildCrumbs('/tenders/abc-123')
  expect(r.crumbs.map(c => c.label)).toEqual(['מרכז ידע', 'מכרזים', 'הליך'])
  expect(r.back).toEqual({ label: 'חזרה למכרזים', href: '/tenders' })
})

// titleOverride מחליף את התווית הגנרית של :id
test('detail with titleOverride', () => {
  const r = buildCrumbs('/tenders/abc-123', 'אפיון BI')
  expect(r.crumbs.at(-1)).toEqual({ label: 'אפיון BI' })
})

// route לא ממופה → בית בלבד
test('unmapped route → home only', () => {
  const r = buildCrumbs('/nope/xyz')
  expect(r.crumbs).toEqual([{ label: 'מרכז ידע' }])
  expect(r.back).toBeUndefined()
})
```

- [ ] **Step 2: הרץ כדי לוודא כישלון** — `npx vitest run src/test/components/buildCrumbs.test.ts` · צפוי FAIL ("buildCrumbs is not a function").

- [ ] **Step 3: מלא את `navMap.ts`** — entry לכל route מוגן, `label` מתוך מוסכמות הסיידבר, `parent` היררכי, ו-`dynamicFallback` לתבניות `:id`:

ערכים מחייבים: `/`→`מרכז ידע` (ללא parent) · `/calculator`→`מחשבון תכ"ם`,parent`/` · `/briefs`+`/brief-generator`→`בריפים`,parent`/` · `/tenders`→`מכרזים`,parent`/` · `/tenders/new`→`הליך חדש`,parent`/tenders` · `/tenders/dashboard`→`דשבורד מכרזים`,parent`/tenders` · `/tenders/:id`→fallback`הליך`,parent`/tenders` · `/vendor-portal`→`פורטל ספקים`,parent`/` · `/suppliers`→`ספקים זוכים`,parent`/` · `/expertise`→`אשכולות והתמחויות`,parent`/` · `/layer5`→`רובד 5`,parent`/` · `/implementation-plan`→`תכנית יישום`,parent`/` · `/eligibility`→`בדיקת זכאות`,parent`/` · `/eligibility/check/new`→`בדיקה חדשה`,parent`/eligibility` · `/eligibility/check/:id`→fallback`בדיקה`,parent`/eligibility` · `/eligibility/history`→`היסטוריית בדיקות`,parent`/eligibility` · `/projects`→`פרויקטים`,parent`/` · `/projects/:id`→fallback`פרויקט`,parent`/projects` · `/profile`→`פרופיל`,parent`/` · `/admin`→`ניהול מערכת`,parent`/`.

- [ ] **Step 4: מלא את `buildCrumbs.ts`** — מצא entry תואם ל-pathname (`matchPath` מ-react-router-dom על מפתחות ה-navMap; אם אין התאמה → החזר `{ crumbs: [{ label: 'מרכז ידע' }] }`). בנה את שרשרת הפירורים ע"י טיפוס מה-parent עד השורש; כל חוליה שאינה הנוכחית מקבלת `href` (מפתח ה-pattern שלה; ל-`:id` משתמשים ב-parent שהוא קבוע), הנוכחית בלי `href`. התווית הנוכחית = `titleOverride ?? dynamicFallback ?? label`. `back` מוגדר רק כש-`parent` קיים **ו-`parent !== '/'`**, עם `label: 'חזרה ל' + <תווית האב>` ו-`href: parent`.

- [ ] **Step 5: הרץ ואמת מעבר** — `npx vitest run src/test/components/buildCrumbs.test.ts` · צפוי PASS (5/5).

- [ ] **Step 6: Commit**

```bash
git add digitek-platform/src/components/nav/navMap.ts digitek-platform/src/components/nav/buildCrumbs.ts digitek-platform/src/test/components/buildCrumbs.test.ts
git commit -m "feat(nav): navMap + buildCrumbs pure logic for breadcrumb bar"
```

---

## Task 2: רכיב `NavBar` + context `NavTitle` + שילוב ב-`AppLayout`

**Files:**
- Create: `digitek-platform/src/components/nav/NavBar.tsx`
- Create: `digitek-platform/src/components/nav/NavBar.module.css`
- Create: `digitek-platform/src/components/nav/NavTitleContext.tsx`
- Modify: `digitek-platform/src/components/AppLayout.tsx`
- Test: `digitek-platform/src/test/components/NavBar.test.tsx`

**Interfaces:**
- Consumes: `buildCrumbs`, `Crumb`, `BackTarget` (Task 1).
- Produces:
  - `function NavBar(): JSX.Element` — קורא `useLocation().pathname` + `useNavTitle()`, מריץ `buildCrumbs`, מרנדר.
  - `NavTitleProvider` + `useNavTitle(): { title: string | null; setTitle: (t: string | null) => void }` (ברירת מחדל `null`).

- [ ] **Step 1: כתוב טסט render נכשל** ב-`NavBar.test.tsx` (כדפוס `Topbar.test.tsx`, עטוף ב-`MemoryRouter initialEntries={['/tenders/abc']}` + `NavTitleProvider`):

```ts
test('renders breadcrumbs and back button for a detail route', () => {
  render(
    <MemoryRouter initialEntries={['/tenders/abc']}>
      <NavTitleProvider><NavBar /></NavTitleProvider>
    </MemoryRouter>
  )
  expect(screen.getByText('מכרזים')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /מרכז ידע/ })).toBeInTheDocument()
  expect(screen.getByText('→ חזרה למכרזים')).toBeInTheDocument()
})

test('hides back button on a level-1 route', () => {
  render(
    <MemoryRouter initialEntries={['/tenders']}>
      <NavTitleProvider><NavBar /></NavTitleProvider>
    </MemoryRouter>
  )
  expect(screen.queryByText(/→ חזרה/)).not.toBeInTheDocument()
})
```

- [ ] **Step 2: הרץ כדי לוודא כישלון** — `npx vitest run src/test/components/NavBar.test.tsx` · צפוי FAIL.

- [ ] **Step 3: מלא `NavTitleContext.tsx`** — `createContext` עם `{title,setTitle}`, `NavTitleProvider` שמחזיק `useState<string|null>(null)`, hook `useNavTitle`.

- [ ] **Step 4: מלא `NavBar.tsx` + `NavBar.module.css`** — הבר (in-flow, לא sticky) עם: כפתור חזרה בולט (`<Link to={back.href}>`, מוצג רק אם `back`), פירורים (חוליות עם `href` כ-`<Link>`, הנוכחית כ-`<span>` מודגש), ו-`spacer`. עיצוב לפי `final.html`: כפתור חזרה primary pill, חוליית בית ברקע `--primary-bg`, מפרידים `›`. מובייל (`@media max-width:640px`): `flex-wrap`, הפירורים `flex-basis:100%` בשורה שנייה. **אין sticky, אין overflow על הבר.**

- [ ] **Step 5: שלב ב-`AppLayout.tsx`** — עטוף את התוכן ב-`<NavTitleProvider>`, והוסף `<NavBar />` בתוך `.mainWrapper` מיד אחרי ה-`mobileTopbar` ולפני `<main>` (כך הבר מופיע גם בדסקטופ וגם מתחת לבר המובייל הכהה).

- [ ] **Step 6: הרץ ואמת מעבר** — `npx vitest run src/test/components/NavBar.test.tsx` (PASS) + `npx tsc --noEmit` (Exit 0).

- [ ] **Step 7: Commit**

```bash
git add digitek-platform/src/components/nav/ digitek-platform/src/components/AppLayout.tsx digitek-platform/src/test/components/NavBar.test.tsx
git commit -m "feat(nav): NavBar component + NavTitle context wired into AppLayout"
```

---

## Task 3: הזרקת שם ישות בדפי פירוט (`:id`)

**Files:**
- Modify: `digitek-platform/src/pages/TenderDetailPage.tsx`
- Modify: `digitek-platform/src/pages/ProjectDetailPage.tsx`

**Interfaces:**
- Consumes: `useNavTitle` (Task 2).

- [ ] **Step 1: TenderDetailPage** — בתוך `useEffect` (תלוי בישות הטעונה), קרא `setTitle(tender.title)` כשהישות זמינה, ו-`setTitle(null)` ב-cleanup (unmount). אם `useTender` עדיין טוען → אל תזריק (fallback "הליך" נשאר).

- [ ] **Step 2: ProjectDetailPage** — אותו דפוס עם שם הפרויקט; `setTitle(null)` ב-cleanup.

- [ ] **Step 3: אמת** — `npx tsc --noEmit` (Exit 0).

- [ ] **Step 4: Commit**

```bash
git add digitek-platform/src/pages/TenderDetailPage.tsx digitek-platform/src/pages/ProjectDetailPage.tsx
git commit -m "feat(nav): inject entity name into breadcrumb on tender/project detail"
```

---

## Task 4: אימות חי (desktop + מובייל) + merge

**Files:** אין (אימות בלבד).

- [ ] **Step 1:** `npx vitest run` — כל הסוויטה ירוקה (הטסטים הקיימים + החדשים).
- [ ] **Step 2:** `npx tsc --noEmit` — Exit 0.
- [ ] **Step 3: Playwright** — הרץ את האפליקציה (BYPASS/preview) ואמת: (א) מסך רמה-ראשונה (`/tenders`) — פירורים בלי כפתור חזרה; (ב) מסך פירוט (`/tenders/:id`) — כפתור "→ חזרה למכרזים" מנווט ל-`/tenders`, ושם ההליך מופיע כפירור נוכחי; (ג) לחיצה על חוליית "מרכז ידע" → `/`; (ד) `/recruit` — **אין** בר כפול; (ה) **390px** — הפירורים בשורה שנייה, אפס גלילה אופקית, 0 שגיאות קונסול.
- [ ] **Step 4:** עדכן שורת היסטוריה ב-`CLAUDE.md` + סקשן "שיחה אחרונה" (לפי נוהל הפרויקט).
- [ ] **Step 5: Commit + sync ל-develop**

```bash
git add -A && git commit -m "docs(nav): CLAUDE.md history + session log for breadcrumb bar"
git push origin develop
```
