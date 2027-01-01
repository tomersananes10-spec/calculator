# Spec: סביבות פיתוח וטסט

**תאריך:** 2026-04-04  
**סטטוס:** מאושר

---

## מטרה

הגדרת שתי סביבות עבודה מובחנות:
- **dev** — פיתוח לוקאלי, מסד נתונים נפרד
- **test** — Vercel deploy, מסד הנתונים הנוכחי

---

## ארכיטקטורה מאושרת

### Branch Strategy

```
develop  →  auto-deploy → Vercel (test environment)
main     →  פרודקשן (עתידי)
```

- Branch `develop` מחובר ל-Vercel וכל push גורם ל-deploy אוטומטי
- Branch `main` שמור לפרודקשן (עתידי)
- עבודה שוטפת ב-`develop`

### Supabase

| סביבה | פרויקט Supabase | URL |
|--------|-----------------|-----|
| test   | kkiuclzqnptebtssjleu (קיים) | ה-URL הנוכחי |
| dev    | פרויקט חדש (ליצור) | URL חדש |

### משתני סביבה

**dev (לוקאלי):**
- `.env.local` — לא נכנס ל-git, מוגדר ידנית על המכונה
- מצביע לפרויקט Supabase החדש (dev)

**test (Vercel):**
- Vercel Environment Variables — מוגדר בממשק Vercel
- מצביע לפרויקט Supabase הנוכחי (kkiuclzqnptebtssjleu)

---

## קבצים שיושפעו

- `.env.local` — יצירה (לא לcommit)
- `.env.example` — יצירה/עדכון לתיעוד משתני סביבה נדרשים
- `.gitignore` — וידוא שה-.env.local מוחרג
- `vercel.json` — הגדרת branch לdeploy (אם נדרש)
- קבצי ה-app — שימוש במשתני סביבה במקום hardcoded values

---

## משתני סביבה נדרשים

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

---

## קריטריוני הצלחה

- [ ] `develop` branch קיים ומחובר ל-Vercel auto-deploy
- [ ] פרויקט Supabase חדש קיים לdev
- [ ] `.env.local` עובד לוקאלית מול dev Supabase
- [ ] Vercel env vars מוגדרים לטסט Supabase
- [ ] `.env.local` לא ב-git
- [ ] `.env.example` מתועד ומחובר

---

## מה לא בסקופ

- הגדרת סביבת פרודקשן (עתידי)
- CI/CD pipeline מורכב
- feature flags בין סביבות
