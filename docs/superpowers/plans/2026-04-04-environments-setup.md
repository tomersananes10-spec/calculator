# Environments Setup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** הגדרת שתי סביבות מובחנות — dev (לוקאלי מול Supabase חדש) ו-test (Vercel auto-deploy מול Supabase הנוכחי).

**Architecture:** Branch `develop` מחובר ל-Vercel auto-deploy. בעת ריצה לוקאלית `.env.local` מכסה את `.env` (Vite נותן עדיפות לו). Vercel env vars מחזיקים את ה-credentials של test Supabase.

**Tech Stack:** Vite, React, TypeScript, Supabase JS SDK v2, Vercel, GitHub

---

## File Map

| קובץ | פעולה | תפקיד |
|------|--------|--------|
| `digitek-platform/.env.example` | יצירה | תיעוד כל משתני סביבה נדרשים — ללא ערכים |
| `digitek-platform/.env.local` | יצירה (לא לcommit) | credentials של dev Supabase לריצה לוקאלית |
| `digitek-platform/.gitignore` | קריאה בלבד | כבר מוחרג `.env.local` — אין צורך בשינוי |

---

## Task 1: יצירת .env.example

**Files:**
- Create: `digitek-platform/.env.example`

- [ ] **Step 1: צור את הקובץ**

```
# Supabase
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>

# Anthropic (אופציונלי)
VITE_ANTHROPIC_API_KEY=
```

שמור כ-`digitek-platform/.env.example`.

- [ ] **Step 2: ודא שהקובץ אינו ב-.gitignore**

```bash
cd digitek-platform
grep ".env.example" .gitignore
```

Expected: אין פלט — `.env.example` **לא** מוחרג ונכנס ל-git.

- [ ] **Step 3: Commit**

```bash
git add digitek-platform/.env.example
git commit -m "chore: add .env.example with required environment variables"
```

---

## Task 2: יצירת branch develop

**Files:** אין שינויי קבצים — פעולות git

- [ ] **Step 1: צור branch develop מ-main**

```bash
git checkout -b develop
```

Expected: `Switched to a new branch 'develop'`

- [ ] **Step 2: Push ל-GitHub**

```bash
git push -u origin develop
```

Expected:
```
Branch 'develop' set up to track remote branch 'develop' from 'origin'.
```

- [ ] **Step 3: ודא שה-branch קיים ב-remote**

```bash
git branch -r | grep develop
```

Expected: `origin/develop`

---

## Task 3: יצירת פרויקט Supabase לסביבת dev

**זהו שלב ידני בממשק Supabase.**

- [ ] **Step 1: פתח את Supabase Dashboard**

כנס ל-[https://supabase.com/dashboard](https://supabase.com/dashboard) וצור פרויקט חדש:
- **Name:** `digitek-dev`
- **Region:** Central EU (Frankfurt) — אותו region כמו `kkiuclzqnptebtssjleu`
- **Password:** בחר סיסמה חזקה ושמור אותה

- [ ] **Step 2: המתן לאתחול הפרויקט (~2 דקות)**

הפרויקט החדש יקבל Project Reference ID חדש (לדוגמה: `abcdefghijklmno`).

- [ ] **Step 3: שמור credentials**

לאחר יצירה — לחץ על Project Settings → API, ושמור:
```
Project URL: https://<new-project-ref>.supabase.co
anon public key: eyJ...
```

---

## Task 4: הרצת migrations על dev Supabase

**זהו שלב ידני בממשק Supabase — SQL Editor.**

- [ ] **Step 1: פתח SQL Editor בפרויקט dev החדש**

בממשק Supabase → SQL Editor → New Query

- [ ] **Step 2: הרץ את migration 001_profiles.sql**

העתק והרץ את כל תוכן הקובץ `digitek-platform/supabase/migrations/001_profiles.sql`:

```sql
-- Profiles: extends auth.users
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  full_name text,
  avatar_url text,
  created_at timestamptz default now()
);

-- Enable RLS
alter table public.profiles enable row level security;

-- Users can read their own profile
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

-- Users can update their own profile
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

- [ ] **Step 3: ודא שהטבלה נוצרה**

בSQL Editor הרץ:
```sql
select table_name from information_schema.tables
where table_schema = 'public';
```

Expected: תוצאה כוללת `profiles`

---

## Task 5: יצירת .env.local עם credentials של dev

**Files:**
- Create: `digitek-platform/.env.local` (לא נכנס ל-git — כבר ב-.gitignore)

- [ ] **Step 1: צור את הקובץ עם ה-credentials מ-Task 3**

החלף `<new-project-ref>` ו-`<new-anon-key>` בערכים שקיבלת:

```
# DEV environment — local only, do not commit
VITE_SUPABASE_URL=https://<new-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<new-anon-key>

VITE_ANTHROPIC_API_KEY=
```

שמור כ-`digitek-platform/.env.local`.

- [ ] **Step 2: ודא ש-.env.local אינו ב-git**

```bash
cd digitek-platform
git status .env.local
```

Expected: הקובץ לא מופיע (מוחרג על ידי .gitignore)

- [ ] **Step 3: ודא ש-Vite טוען את .env.local**

```bash
npm run dev
```

פתח את הדפדפן ב-http://localhost:5173 וודא שהאפליקציה עולה ללא שגיאות console.

---

## Task 6: חיבור Vercel ל-branch develop

**זהו שלב ידני בממשק Vercel.**

- [ ] **Step 1: פתח את הפרויקט ב-Vercel Dashboard**

כנס ל-vercel.com → הפרויקט שלך → Settings → Git

- [ ] **Step 2: הוסף Production Branch**

ב-"Production Branch" ודא שרק `main` מוגדר כ-production.

ב-"Preview Branches": ודא ש-`develop` יקבל auto-deploy (ב-Vercel כל branch שאינו production מקבל preview deployment אוטומטית).

> **הערה:** ב-Vercel כל push ל-branch שאינו production מקבל Preview URL אוטומטי. אין צורך בהגדרה מיוחדת.

- [ ] **Step 3: ודא שה-Preview URL פעיל**

לאחר ה-push מ-Task 2, בדוק ב-Vercel Dashboard → Deployments שיש deployment לbranch `develop`.

---

## Task 7: הגדרת Vercel Environment Variables לסביבת test

**זהו שלב ידני בממשק Vercel.**

- [ ] **Step 1: פתח Vercel → Settings → Environment Variables**

- [ ] **Step 2: הוסף/עדכן את המשתנים הבאים לסביבת Preview (ולא Production)**

הגדר את `Environment` כ-**Preview** עבור כל אחד:

| שם משתנה | ערך |
|----------|-----|
| `VITE_SUPABASE_URL` | `https://kkiuclzqnptebtssjleu.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtraXVjbHpxbnB0ZWJ0c3NqbGV1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ5NzY4NjMsImV4cCI6MjA5MDU1Mjg2M30.K3SSL4tbhvzhAAsUuqyK5BxJa_yvccrRAAGWm0oKlRo` |
| `VITE_ANTHROPIC_API_KEY` | (ריק לעת עתה) |

- [ ] **Step 3: Redeploy**

Vercel → Deployments → הdeploy האחרון של `develop` → ⋯ → Redeploy

---

## Task 8: בדיקת end-to-end

- [ ] **Step 1: ודא dev עובד לוקאלית**

```bash
cd digitek-platform
npm run dev
```

פתח http://localhost:5173 — האפליקציה עולה, אין שגיאות console.

- [ ] **Step 2: ודא שdev מחובר לפרויקט Supabase הנכון**

בsrc/lib/supabase.ts ה-URL שנטען הוא של dev (הפרויקט החדש).

ניתן לבדוק בconsole של הדפדפן:
```javascript
// ב-browser console:
import('/src/lib/supabase.ts').then(m => console.log(m.supabase.supabaseUrl))
```

Expected: מחזיר את ה-URL של dev הפרויקט החדש.

- [ ] **Step 3: ודא test deploy ב-Vercel**

```bash
git push origin develop
```

עקוב אחרי Vercel Dashboard — צריך להיות deployment חדש בתוך ~2 דקות.
פתח את ה-Preview URL ובדוק שהאפליקציה עולה.

- [ ] **Step 4: הרץ tests**

```bash
cd digitek-platform
npm run test:run
```

Expected: כל הtests עוברים.

---

## סיכום: מצב לאחר ביצוע התכנית

| סביבה | Branch | Supabase | איך מגיעים |
|--------|--------|----------|------------|
| dev | develop (לוקאלי) | פרויקט חדש (dev) | `npm run dev` |
| test | develop (Vercel) | kkiuclzqnptebtssjleu | push → Vercel Preview URL |
| prod | main (עתידי) | טרם הוגדר | עתידי |
