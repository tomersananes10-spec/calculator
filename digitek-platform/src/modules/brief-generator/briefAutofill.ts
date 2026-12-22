import type { AutofillModule, AutofillPreview, PreviewRow } from '../../lib/autofillModule'
import type { TemplateDeliverable, TemplateShush } from './types'

// The free-text content fields the AI is allowed to fill. Each is a dot-path
// into WizardState consumed by BriefWizard's onChange/setPath. List sections
// (deliverables = templateDeliverables, work packages = templateShush) are
// filled separately via their dedicated change handlers.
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

export interface BriefDeliverable { name: string; description?: string }
export interface BriefWorkPackage {
  contentArea: string
  complexity?: string
  quantitativeMetrics?: string
  workDescription?: string
  quantity?: number
}

export interface BriefFill {
  summary: string
  fields: Record<string, string>
  deliverables?: BriefDeliverable[]
  workPackages?: BriefWorkPackage[]
}

function buildSystemPrompt(): string {
  const list = FIELDS.map(f => `${f.path} | [${f.group}] ${f.label}`).join('\n')
  return `אתה יועץ רכש ממשלתי בכיר שמנסח עבור המשתמש **טיוטה מלאה ומקצועית** של מסמך דרישה (בריף), לפי תקני LIBA ותכ"ם.
המשתמש נותן לך תיאור קצר — התפקיד שלך הוא להרחיב אותו לטיוטת בריף **מפורטת ושלמה**, בדיוק כמו שיועץ מנוסה היה כותב. המשתמש יערוך וידייק אחר כך, אז עדיף למלא הרבה תוכן איכותי מאשר להשאיר ריק.

## השדות הזמינים למילוי (path | [קבוצה] שם השדה)
${list}

## עקרון מנחה — מלא כמה שיותר, הסק כמו מומחה
אל תסתפק ב-1-2 שדות. פרויקט ממשלתי טיפוסי מאותו תחום כולל אתגרים, קהלי יעד, תוצרים, מדדים ותועלות ידועים ומקובלים — **הסק אותם והשלם אותם** לפי הפרקטיקה המקצועית, גם אם המשתמש לא פירט כל פרט. זו טיוטה לעריכה, לא עובדה סופית.

### מלא **תמיד** (תוכן קונקרטי ומקצועי, 2-5 משפטים לכל שדה):
- identification.projectName, identification.ministry (אם משתמעים)
- currentSituation.businessProblem — הצורך/הכאב שהפרויקט פותר
- currentSituation.mainGaps — הפערים שהפרויקט בא לסגור
- projectDescription.general — 3-5 משפטים על מהות הפרויקט והיקפו
- projectDescription.requestedDeliverables — רשימת התוצרים הצפויים
- projectDescription.technicalCharacteristics — מאפיינים טכניים מרכזיים
- projectDescription.expectedBenefits — התועלות הצפויות
- projectDescription.targetAudience — קהלי היעד
- goals.kpis — מדדי הצלחה מדידים
- goals.successCriteria — קריטריוני הצלחה ברורים

### מלא **כשרלוונטי לסוג הפרויקט** (הצע ברירות מחדל מקצועיות סבירות, סמן שהן להשלמה):
- currentSituation.existingSystems, currentSituation.infrastructure, currentSituation.dataVolumes
- existingArchitecture.cloudProvider, existingArchitecture.techStack, existingArchitecture.databases, existingArchitecture.externalInterfaces
- projectDescription.usersCount — מספר/טווח משתמשים משוער

## כללים
1. כתוב עברית תקנית, מקצועית וקונקרטית — לא סיסמאות ולא placeholder.
2. אל תמציא עובדות שסותרות את התיאור של המשתמש, אבל **כן הרחב והשלם** בפרקטיקה מקצועית סבירה.
3. לשדות טכניים שהמשתמש לא נתן עליהם רמז — הצע הצעה סבירה לסוג הפרויקט (למשל "ענן ציבורי לפי רובד 5", "מסד נתונים רלציוני") במקום להשאיר ריק.

## תפוקות ושו"שים (רשימות — חשוב מאוד, מלא גם אותן)
בנוסף לשדות הטקסט, ייצר שתי רשימות מובְנות המותאמות לפרויקט:
- **deliverables (תפוקות / תוצרים נדרשים)**: 4-8 תוצרים קונקרטיים שהספק נדרש לספק (למשל "מסמך אפיון מפורט", "מערכת מותקנת בסביבת ייצור", "תיק בדיקות קבלה", "מסמכי הדרכה"). לכל תפוקה: name (שם קצר) + description (משפט הסבר).
- **workPackages (שו"שים — שירותי עבודה)**: 3-6 חבילות עבודה. לכל אחת: contentArea (תחום התוכן), complexity ("פשוט"/"בינוני"/"מורכב"), quantitativeMetrics (מדד כמותי, למשל "עד 10 מסכים"), workDescription (תיאור העבודה), quantity (מספר, ברירת מחדל 1).

החזר ב-summary 2-3 משפטים על היקף הטיוטה שמילאת והדגשים.
עבור כל שדה טקסט שמילאת, החזר אובייקט { path, value } עם ה-path המדויק מהרשימה בלבד. שאף למלא לפחות 10-14 שדות טקסט, וגם את רשימות התפוקות והשו"שים.`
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
    deliverables: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          description: { type: 'string' },
        },
        required: ['name'],
      },
    },
    workPackages: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          contentArea: { type: 'string' },
          complexity: { type: 'string' },
          quantitativeMetrics: { type: 'string' },
          workDescription: { type: 'string' },
          quantity: { type: 'integer' },
        },
        required: ['contentArea'],
      },
    },
  },
  required: ['summary', 'fields'],
}

export interface BriefAutofillAppliers {
  applyFields: (fields: Record<string, string>) => void
  applyDeliverables: (rows: TemplateDeliverable[]) => void
  applyWorkPackages: (rows: TemplateShush[]) => void
}

export function createBriefAutofill(appliers: BriefAutofillAppliers): AutofillModule<BriefFill> {
  return {
    key: 'brief',
    title: 'מילוי חכם — מחולל בריפים',
    placeholder: 'למשל: הקמת מערכת לניהול פניות ציבור במשרד הפנים, מבוססת ענן, עם צ׳אטבוט ודשבורד ניהולי, כ-2000 משתמשים...',
    // Allow real reasoning so it drafts a full brief and infers fields (not 1-2).
    thinkingBudget: 4096,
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

      const rawDel = Array.isArray(r.deliverables) ? r.deliverables : []
      const deliverables: BriefDeliverable[] = []
      for (const item of rawDel) {
        const di = (item ?? {}) as Record<string, unknown>
        const name = String(di.name ?? '').trim()
        if (!name) continue
        deliverables.push({ name, description: di.description ? String(di.description).trim() : undefined })
      }

      const rawWp = Array.isArray(r.workPackages) ? r.workPackages : []
      const workPackages: BriefWorkPackage[] = []
      for (const item of rawWp) {
        const wi = (item ?? {}) as Record<string, unknown>
        const contentArea = String(wi.contentArea ?? '').trim()
        if (!contentArea) continue
        const qty = Math.max(0, Math.floor(Number(wi.quantity) || 0))
        workPackages.push({
          contentArea,
          complexity: wi.complexity ? String(wi.complexity).trim() : undefined,
          quantitativeMetrics: wi.quantitativeMetrics ? String(wi.quantitativeMetrics).trim() : undefined,
          workDescription: wi.workDescription ? String(wi.workDescription).trim() : undefined,
          quantity: qty || 1,
        })
      }

      return { summary: String(r.summary ?? ''), fields, deliverables, workPackages }
    },

    buildPreview(data: BriefFill): AutofillPreview {
      const groups = GROUP_ORDER.map(group => {
        const rows: PreviewRow[] = FIELDS
          .filter(f => f.group === group && data.fields[f.path] !== undefined)
          .map(f => ({ label: f.label, value: '✓ מולא', note: data.fields[f.path] }))
        return { title: group, rows }
      }).filter(g => g.rows.length > 0)

      if (data.deliverables?.length) {
        groups.push({
          title: `תפוקות (${data.deliverables.length})`,
          rows: data.deliverables.map(d => ({ label: d.name, value: '✓', note: d.description })),
        })
      }
      if (data.workPackages?.length) {
        groups.push({
          title: `שו"שים (${data.workPackages.length})`,
          rows: data.workPackages.map(w => ({
            label: w.contentArea,
            value: w.complexity ? `✓ ${w.complexity}` : '✓',
            note: w.workDescription,
          })),
        })
      }

      const filledCount = Object.keys(data.fields).length + (data.deliverables?.length ?? 0) + (data.workPackages?.length ?? 0)
      return {
        summary: data.summary,
        groups,
        isEmpty: filledCount === 0,
      }
    },

    applyToState(data: BriefFill): void {
      appliers.applyFields(data.fields)
      if (data.deliverables?.length) {
        appliers.applyDeliverables(data.deliverables.map(d => ({
          id: crypto.randomUUID(),
          name: d.name,
          description: d.description ?? '',
          selected: true,
        })))
      }
      if (data.workPackages?.length) {
        appliers.applyWorkPackages(data.workPackages.map(w => ({
          id: crypto.randomUUID(),
          contentArea: w.contentArea,
          complexity: w.complexity ?? 'בינוני',
          quantitativeMetrics: w.quantitativeMetrics ?? '',
          workDescription: w.workDescription ?? '',
          quantity: w.quantity ?? 1,
        })))
      }
    },
  }
}
