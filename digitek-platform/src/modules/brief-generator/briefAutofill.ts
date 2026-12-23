import type { AutofillModule, AutofillPreview, PreviewRow } from '../../lib/autofillModule'

// The free-text content fields the AI is allowed to fill. Each is a dot-path
// into WizardState consumed by BriefWizard's onChange/setPath. Structured
// sections (deliverables/timeline/SLA/cloud rows) are intentionally excluded
// from the POC — they are list/number editors, not free text.
const FIELDS: { path: string; label: string; group: string }[] = [
  { group: 'זיהוי', path: 'identification.projectName', label: 'שם הפרויקט' },
  { group: 'זיהוי', path: 'identification.ministry', label: 'משרד / גוף מזמין' },
  { group: 'זיהוי', path: 'identification.tenderNumber', label: 'מספר מכרז / פנייה' },
  { group: 'מצב קיים', path: 'currentSituation.businessProblem', label: 'הבעיה העסקית' },
  { group: 'מצב קיים', path: 'currentSituation.existingSystems', label: 'מערכות קיימות' },
  { group: 'מצב קיים', path: 'currentSituation.infrastructure', label: 'תשתיות' },
  { group: 'מצב קיים', path: 'currentSituation.dataVolumes', label: 'נפחי נתונים' },
  { group: 'מצב קיים', path: 'currentSituation.mainGaps', label: 'פערים עיקריים' },
  { group: 'ארכיטקטורה קיימת', path: 'existingArchitecture.cloudProvider', label: 'ספק ענן' },
  { group: 'ארכיטקטורה קיימת', path: 'existingArchitecture.techStack', label: 'מחסנית טכנולוגית' },
  { group: 'ארכיטקטורה קיימת', path: 'existingArchitecture.databases', label: 'בסיסי נתונים' },
  { group: 'ארכיטקטורה קיימת', path: 'existingArchitecture.externalInterfaces', label: 'ממשקים חיצוניים' },
  { group: 'תיאור הפרויקט', path: 'projectDescription.general', label: 'תיאור כללי' },
  { group: 'תיאור הפרויקט', path: 'projectDescription.requestedDeliverables', label: 'תוצרים מבוקשים' },
  { group: 'תיאור הפרויקט', path: 'projectDescription.technicalCharacteristics', label: 'מאפיינים טכניים' },
  { group: 'תיאור הפרויקט', path: 'projectDescription.expectedBenefits', label: 'תועלות צפויות' },
  { group: 'תיאור הפרויקט', path: 'projectDescription.targetAudience', label: 'קהל יעד' },
  { group: 'תיאור הפרויקט', path: 'projectDescription.usersCount', label: 'מספר משתמשים' },
  { group: 'יעדים', path: 'goals.kpis', label: 'מדדי הצלחה (KPIs)' },
  { group: 'יעדים', path: 'goals.successCriteria', label: 'קריטריוני הצלחה' },
]

const ALLOWED = new Set(FIELDS.map(f => f.path))
const GROUP_ORDER = ['זיהוי', 'מצב קיים', 'ארכיטקטורה קיימת', 'תיאור הפרויקט', 'יעדים']

export interface BriefFill {
  summary: string
  fields: Record<string, string>
}

function buildSystemPrompt(): string {
  const list = FIELDS.map(f => `${f.path} | [${f.group}] ${f.label}`).join('\n')
  return `אתה יועץ בכיר לכתיבת מסמכי דרישה (בריפים) לרכש ממשלתי ישראלי, לפי תקני LIBA ותכ"ם.
על בסיס תיאור הפרויקט של המשתמש, מלא עבורו את שדות הבריף בתוכן מקצועי, ענייני ומדויק.

## השדות הזמינים למילוי (path | [קבוצה] שם השדה)
${list}

## כללים
1. מלא רק שדות שאתה יכול להסיק באופן סביר מתיאור המשתמש. אל תמציא עובדות שלא נרמזו.
2. כתוב תוכן מקצועי וקונקרטי בעברית תקנית — לא סיסמאות ולא placeholder.
3. "תיאור כללי" — 3-5 משפטים שמסבירים את מהות הפרויקט והיקפו.
4. "הבעיה העסקית" — מה הצורך/הכאב שהפרויקט בא לפתור.
5. "פערים עיקריים" / "מערכות קיימות" / "תשתיות" — רק אם המשתמש רמז עליהם; אחרת השאר ריק (אל תכלול את השדה).
6. "מדדי הצלחה" ו"קריטריוני הצלחה" — מדידים וברורים.
7. ספק ענן / מחסנית / בסיסי נתונים — רק אם צוינו או משתמעים בבירור.
8. מספר משתמשים — אם צוין, רשום מספר/טווח.

החזר ב-summary משפט-שניים שמסכמים מה מילאת ועל מה שמת דגש.
עבור כל שדה שמילאת, החזר אובייקט { path, value } עם ה-path המדויק מהרשימה בלבד.`
}

const responseSchema = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    fields: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          path: { type: 'string', enum: [...ALLOWED] },
          value: { type: 'string' },
        },
        required: ['path', 'value'],
      },
    },
  },
  required: ['summary', 'fields'],
}

export function createBriefAutofill(
  applyFields: (fields: Record<string, string>) => void,
): AutofillModule<BriefFill> {
  return {
    key: 'brief',
    title: 'מילוי חכם — מחולל בריפים',
    placeholder: 'למשל: הקמת מערכת לניהול פניות ציבור במשרד הפנים, מבוססת ענן, עם צ׳אטבוט ודשבורד ניהולי, כ-2000 משתמשים...',
    thinkingBudget: 0,
    systemPrompt: buildSystemPrompt,
    responseSchema,

    validate(raw: unknown): BriefFill {
      const r = (raw ?? {}) as Record<string, unknown>
      const rawFields = Array.isArray(r.fields) ? r.fields : []
      const fields: Record<string, string> = {}
      for (const item of rawFields) {
        const fi = (item ?? {}) as Record<string, unknown>
        const path = String(fi.path ?? '')
        if (!ALLOWED.has(path)) continue // whitelist — drops anything unexpected
        const value = String(fi.value ?? '').trim()
        if (!value) continue
        fields[path] = value
      }
      return { summary: String(r.summary ?? ''), fields }
    },

    buildPreview(data: BriefFill): AutofillPreview {
      const groups = GROUP_ORDER.map(group => {
        const rows: PreviewRow[] = FIELDS
          .filter(f => f.group === group && data.fields[f.path] !== undefined)
          .map(f => ({ label: f.label, value: '✓ מולא', note: data.fields[f.path] }))
        return { title: group, rows }
      }).filter(g => g.rows.length > 0)

      const filledCount = Object.keys(data.fields).length
      return {
        summary: data.summary,
        groups,
        isEmpty: filledCount === 0,
      }
    },

    applyToState(data: BriefFill): void {
      applyFields(data.fields)
    },
  }
}
