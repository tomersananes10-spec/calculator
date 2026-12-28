# הוספת מועמדים ב-3 מסלולים — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Goal:** לאפשר הכנסת מועמדים בגיוס ב-3 דרכים — ידני [קיים], קו"ח בכמות עם חילוץ AI, ואקסל — עם טבלת אישור לפני כתיבה ל-DB.

**Architecture:** 2 מודולי lib טהורים (`cvExtract`, `excelImport`) + שכתוב `CandidatesPage` ל-3 מסלולים. חילוץ מקו"ח: `parseCvFile` (טקסט) → Gemini; קו"ח סרוק → pdfjs→תמונה → Gemini vision. הכל דרך `/api/ai-advisor` הקיים. אין שינוי DB.

**Tech Stack:** React 19 + TS, Supabase (schema `recruit`), pdfjs-dist, mammoth, xlsx, Gemini (`/api/ai-advisor`).

**Spec:** [docs/superpowers/specs/2026-12-28-recruit-candidate-import-design.md](../specs/2026-12-28-recruit-candidate-import-design.md)

## Global Constraints
- כל UI בעברית, RTL, צבעי theme בלבד. DB דרך `supabaseRecruit`.
- **אין שינוי DB** — `candidates` (name/vendor/phone/email/cv_path) + bucket `recruit-cvs` קיימים.
- חילוץ = 4 שדות: name/phone/email/company. **שם = מינימום** — מועמד בלי שם לא נוצר.
- עד 150 קבצים, 10MB/קובץ (`CV_MAX_MB`). AI ב-batches של ≈5.
- verification = `npx tsc --noEmit` + Playwright; AI נבדק חי בפריוויו (מאחורי auth → QA ע"י המשתמש).

## Review Focus
- **קו"ח סרוק (טקסט ריק)** → vision fallback; נכשל → שורה עם שם ריק לעריכה + תג, לא קריסה. Task 1.
- **AI מחזיר JSON פגום / 200 עם טקסט לא-JSON** → לא לקרוס; שורה עם מה שחולץ (אולי ריק). Task 1 (דפוס `extractJsonObject` מ-roved5).
- **batch של 150 קבצים** → concurrency מוגבל (≈5), לא לפתוח 150 fetch בו-זמנית. Task 1.
- **אקסל בלי עמודת שם מזוהה** → `guessColumns` מחזיר `name:null`, המשתמש ממפה ידנית, לא לקרוס. Task 2.
- **כפילות שם בגיוס** → השורה מסומנת "כבר קיים" בטבלה (לא חוסם, המשתמש מחליט). Task 3.

---

### Task 1: lib/cvExtract — חילוץ פרטים מקו"ח (טקסט + vision)

**Files:**
- Create: `src/modules/recruit/lib/cvExtract.ts`
- Modify: `src/modules/recruit/lib/fileParser.ts` — הוספת `renderPdfFirstPageImage`
- Test: `src/test/recruit/cvExtract.test.ts`

**Interfaces:**
- Produces: `extractFromCv(file: File): Promise<CvExtract>` כאשר `CvExtract = { name: string; phone: string; email: string; company: string; source: 'text' | 'vision' | 'failed'; file: File }`.
- Produces: `parseExtractResponse(raw: string): { name; phone; email; company }` — ממיר תגובת Gemini ל-4 שדות, לעולם לא זורק (ריק כברירת מחדל).
- Produces (fileParser): `renderPdfFirstPageImage(file: File): Promise<string>` — dataURL PNG של עמוד 1 (pdfjs → canvas).

- [ ] **Step 1:** test `parseExtractResponse` — קלט JSON תקין `{"name":"דנה כהן","phone":"050","email":"a@b.com","company":"X"}` → 4 השדות; קלט טקסט לא-JSON → כל השדות `''` (לא זורק). (pure, ללא רשת.)
- [ ] **Step 2:** הרץ `npx vitest run src/test/recruit/cvExtract.test.ts` → FAIL (אין מודול).
- [ ] **Step 3:** `cvExtract.ts` — `parseExtractResponse` עם `extractJsonObject` fallback (דפוס `roved5AI`/`aiAutofill`). `callGemini(parts)` פנימי → POST ל-`/api/ai-advisor` עם `contents:[{parts}]` + `generationConfig: { responseMimeType:'application/json', responseSchema, thinkingConfig:{thinkingBudget:0} }`; prompt עברי: "חלץ שם מלא, טלפון, אימייל, חברה מפנה מקורות החיים. אם שדה חסר — החזר ''". `extractFromCv`: `parseCvFile` → אם `text.trim().length >= 40` → `callGemini([{text: prompt+text}])` עם `source:'text'`; אחרת (סרוק) → `renderPdfFirstPageImage` → `callGemini([{text:prompt},{inline_data:{mime_type:'image/png',data:base64}}])` עם `source:'vision'`; אם אין name אחרי שניהם → `source:'failed'`. לעולם לא זורק (try/catch → שדות ריקים).
- [ ] **Step 4:** `fileParser.ts` — `renderPdfFirstPageImage` דרך `loadPdfjs` הקיים: `getPage(1)` → `render` ל-canvas בסקייל ~1.5 → `canvas.toDataURL('image/png')` → מחזיר את ה-base64 (אחרי הפסיק).
- [ ] **Step 5:** הרץ vitest → PASS. ואז `npx tsc --noEmit` → Exit 0.
- [ ] **Step 6:** Commit — `feat(recruit): lib/cvExtract — חילוץ שם/טלפון/אימייל/חברה מקו"ח (טקסט+vision)`.

---

### Task 2: lib/excelImport — פרסור אקסל + זיהוי עמודות

**Files:**
- Create: `src/modules/recruit/lib/excelImport.ts`
- Test: `src/test/recruit/excelImport.test.ts`

**Interfaces:**
- Produces: `guessColumns(headers: string[]): { name: number|null; company: number|null; phone: number|null; email: number|null }` — התאמת כותרת→שדה לפי מילות מפתח (שם/name, חברה/מפנה/company, טלפון/נייד/phone, מייל/אימייל/mail), case-insensitive, trim; מחזיר אינדקס עמודה או null.
- Produces: `parseCandidatesXlsx(file: File): Promise<{ headers: string[]; rows: string[][] }>` — קריאת הגיליון הראשון כ-`header:1` (xlsx), שורה 1 = headers, השאר = rows.

- [ ] **Step 1:** test `guessColumns` — `['שם מועמד','חברה','נייד','מייל']` → `{name:0,company:1,phone:2,email:3}`; `['Full Name','Phone','Email']` → `{name:0,phone:1,email:2,company:null}`; `['עמודה1','עמודה2']` → הכל `null` (pure).
- [ ] **Step 2:** הרץ `npx vitest run src/test/recruit/excelImport.test.ts` → FAIL.
- [ ] **Step 3:** `excelImport.ts` — `guessColumns` (מילון מילות-מפתח → `findIndex` עם `includes`), `parseCandidatesXlsx` (`XLSX.read(arrayBuffer)` → `sheet_to_json(ws,{header:1,blankrows:false})` → headers + rows, מסנן שורות ריקות).
- [ ] **Step 4:** vitest → PASS. `npx tsc --noEmit` → Exit 0.
- [ ] **Step 5:** Commit — `feat(recruit): lib/excelImport — פרסור אקסל + זיהוי עמודות`.

---

### Task 3: CandidatesPage — 3 מסלולים + טבלת תצוגה מקדימה

**Files:**
- Modify: `src/modules/recruit/pages/CandidatesPage.tsx`
- Modify: `src/modules/recruit/styles/theme.css`

**Interfaces:**
- Consumes: `extractFromCv`, `CvExtract` (Task 1); `guessColumns`, `parseCandidatesXlsx` (Task 2); `isCvFileSupported`, `CV_MAX_MB` (fileParser קיים).

- [ ] **Step 1:** state חדש: `route: 'manual'|'cv'|'excel'` (default `'cv'`), `preview: DraftCand[]` (`{name;company;phone;email;file?:File;source;exists:boolean}`), `busy:{done,total}|null`. הטופס הידני הקיים + רשימת "קורות חיים (N)" הקיימת נשארים (תחת מסלול manual / תמיד למטה).
- [ ] **Step 2:** בוחר 3 מסלולים (כרטיסים, כמו המוקאפ — classes `route`/`reco`). מסלול manual = הטופס הקיים.
- [ ] **Step 3:** מסלול **cv** — dropzone (`<input multiple accept=CV_ACCEPT>`); על בחירה: סינון לפי `isCvFileSupported` + גודל ≤`CV_MAX_MB`, ואז `extractFromCv` לכל קובץ **ב-batches של 5** (`for` על chunks, `Promise.all`), עדכון `busy` + מילוי `preview` (כל שורה `exists = data.candidates.some(c => norm(c.name)===norm(row.name))`). פס התקדמות מ-`busy`.
- [ ] **Step 4:** מסלול **excel** — dropzone (`.xlsx,.xls,.csv`) → `parseCandidatesXlsx` → `guessColumns(headers)` → UI מיפוי (select פר-שדה, ברירת מחדל מה-guess) → "צור" בונה `preview` מהשורות לפי המיפוי (בלי file/source).
- [ ] **Step 5:** **טבלת תצוגה מקדימה** משותפת (cv+excel): שורה פר `preview[]`, תאים עריכים (name/company/phone/email), תג מקור (`source`), תג "כבר קיים" אם `exists`, שם קובץ אם `file`, 🗑 להסרה. שם ריק → שורה מודגשת. כפתור "✓ צור N מועמדים" — `disabled` אם אין שורה עם שם.
- [ ] **Step 6:** `createFromPreview()` — לכל שורה עם `name.trim()`: `insert candidates` (tender_id + 4 שדות) → `select id` → `insert scores` ריק (כמו `addCandidate` הקיים) → אם `file`: `uploadCv(id, file)` (הפונקציה הקיימת, או inline). flash סיכום + `reload` + ניקוי preview.
- [ ] **Step 7:** CSS ב-theme.css — `route`/`reco`/`routePane`/`dz`/preview-table (פורט מהמוקאפ, צבעי theme). responsive 640px.
- [ ] **Step 8:** `npx tsc --noEmit` → Exit 0. אם Playwright זמין — אמת בוחר מסלולים + טבלה (mock extract). אחרת תעד ל-QA.
- [ ] **Step 9:** Commit — `feat(recruit): מסך מועמדים ב-3 מסלולים (ידני/קו"ח bulk/אקסל) + טבלת אישור`.

---

## הערות ביצוע
- commit = commit + sync ל-develop + עדכון alias.
- בסיום: self-review (Review Focus), עדכון CLAUDE.md, ו**לא** merge ל-main עד QA של המשתמש בפריוויו (ה-AI חייב בדיקה חיה).
