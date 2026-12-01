// מודל ה-state של "תכנית יישום". כל התכנית נשמרת כאובייקט יחיד (JSONB)
// בעמודת state של implementation_plans. ממפה את 6 הסקשנים של המודול:
// סקירה · סופר בריף · תקציב · גאנט + תקני כ"א · אבני דרך/סיכונים · שכבות נתונים.
// שלב ה-scaffold מגדיר את המבנה המלא; העורכים לכל סקשן נבנים בשלבים הבאים.

export type PlanSize = 'small' | 'medium' | 'large'
export type LineSource = 'takam' | 'aiml' | 'custom'
export type RiskSeverity = 'low' | 'medium' | 'high'
export type GanttRowType = 'group' | 'task' | 'ms'

/** פרמטרים כלכליים גלובליים */
export interface PlanParams {
  hoursPerMonth: number   // 180 כברירת מחדל
  riskPct: number         // ריזרב/סיכון, 0-100
  vat: number             // מע"מ, 0-100
  maintPct: number        // תחזוקה, 0-100
  fx: number              // שער $→₪ לענן
  matchingOn: boolean
  matchingPct: number
  nimbusDisc: number      // הנחת נימבוס על ענן, 0-100
}

/** שורת תוצר בסופר-בריף (מתומחרת מקטלוג תכ"ם / AI-ML / מותאם) */
export interface ProductLine {
  id: string              // uuid מקומי לשורה
  briefKey: 1 | 2 | 3     // לאיזה בריף שייך
  source: LineSource
  catId: string           // מזהה בקטלוג המקור
  name: string
  size: PlanSize
  level?: string          // דרגה א/ב/ג/ד — רק עבור source='takam'
  unitPrice: number
  base: number
  extra: number
  startM: number          // חודש התחלה (0 = שלב הכנה)
  endM: number
  layer: string           // מפתח שכבה (l1/l2/l3/infra/mgmt)
  dev: boolean            // נכלל בבסיס התחזוקה
  note: string
}

/** שורת תפקיד ב-heatmap תקני כוח אדם */
export interface RoleLine {
  id: string
  roleId: string          // מזהה תפקיד מקטלוג תכ"ם
  code: string            // קוד נספח (למשל "2.1")
  name: string
  level: string           // דרגה א/ב/ג/ד
  rate: number            // ₪/שעה
  layer: string
  fte: number[]           // FTE לכל חודש (אורך = משך התכנית)
}

/** שורה בגאנט — קבוצה / משימה / אבן דרך */
export interface GanttRow {
  type: GanttRowType
  id: string
  name: string
  s: number               // חודש התחלה
  e: number               // חודש סיום
  owner: string
  exe: string             // מבצע (ספק/גורם)
  layer: string
  dep: string[]           // תלויות (ids)
  crit: boolean           // נתיב קריטי
  open: string | null     // הערת "פתוח/לא סגור"
  gate: string | null     // תנאי מעבר (לאבן דרך)
}

export interface CloudFixed { id: string; name: string; usd: number; fromM: number; on: boolean; why: string }
export interface CloudVar   { id: string; name: string; monthly: number[] }  // ₪ לחודש
export interface License    { id: string; name: string; usd: number; fromM: number }
export interface OtherCost  { id: string; name: string; val: number; open: boolean; note: string }

export interface RiskRow { id: string; title: string; sev: RiskSeverity; mitigation: string }
export interface DependencyRow { id: string; from: string; to: string; what: string }
export interface GovRow { id: string; name: string; org: string; fte: number; note: string }
export interface MaintTask { id: string; title: string; q: [number, number, number, number] }
export interface MaintRole { roleId: string; fte: number }

/** שכבה בתצוגת הארכיטקטורה */
export interface DataLayerTier {
  id: string
  key: string             // l1/l2/l3/infra
  title: string
  accountable: string
  builder: string
  flow: string            // מה עובר לשכבה מעל
  note: string
}

/** מקור הבריף בסלוט: ממחולל / העלאה / חדש (רגיל או סופר) */
export type BriefSourceType = 'generator' | 'upload' | 'new'

export interface BriefSlot {
  key: 1 | 2 | 3
  source: BriefSourceType | null  // null = עדיין לא נבחר מקור
  kind?: 'regular' | 'super'      // רק כש-source='new'
  briefId?: string                // generator: id של בריף שמור
  title?: string                  // שם לתצוגה (שם בריף / שם קובץ)
  cluster?: string                // אשכול (תצוגה)
  docName?: string                // שם הקובץ (upload)
  docPath?: string                // נתיב ב-Storage (upload)
}

export function emptyBriefSlots(): BriefSlot[] {
  return [1, 2, 3].map(k => ({ key: k as 1 | 2 | 3, source: null }))
}

export interface ImplPlanState {
  version: 1
  meta: {
    title: string
    ministry: string
    projectStart: string  // "YYYY-MM"
    durationMonths: number
  }
  params: PlanParams
  briefSlots?: BriefSlot[]  // מקור כל בריף (אופציונלי — תכניות ישנות ללא השדה)
  productLines: ProductLine[]
  roles: RoleLine[]
  gantt: GanttRow[]
  cloud: { fixed: CloudFixed[]; variable: CloudVar[]; licenses: License[]; other: OtherCost[] }
  risks: RiskRow[]
  dependencies: DependencyRow[]
  governance: GovRow[]
  maintenance: { tasks: MaintTask[]; roles: MaintRole[] }
  dataLayers: DataLayerTier[]
}

/** רשומה כפי שהיא בטבלה implementation_plans */
export interface ImplPlanRecord {
  id: string
  user_id: string
  title: string
  ministry: string | null
  state: ImplPlanState
  is_draft: boolean
  grand_total: number
  current_step: number
  journey_step_id: string | null
  created_at: string
  updated_at: string
}

export const DEFAULT_PARAMS: PlanParams = {
  hoursPerMonth: 180,
  riskPct: 18,
  vat: 18,
  maintPct: 12,
  fx: 3.1,
  matchingOn: false,
  matchingPct: 0,
  nimbusDisc: 0,
}

export function emptyPlanState(): ImplPlanState {
  return {
    version: 1,
    meta: { title: 'טיוטה ללא שם', ministry: '', projectStart: '2027-01', durationMonths: 12 },
    params: { ...DEFAULT_PARAMS },
    briefSlots: emptyBriefSlots(),
    productLines: [],
    roles: [],
    gantt: [],
    cloud: { fixed: [], variable: [], licenses: [], other: [] },
    risks: [],
    dependencies: [],
    governance: [],
    maintenance: { tasks: [], roles: [] },
    dataLayers: [],
  }
}

/** 6 הסקשנים (טאבים) של הבונה */
export const PLAN_TABS = [
  { key: 'overview',   label: 'סקירה',               icon: '📊' },
  { key: 'brief',      label: 'סופר בריף',           icon: '📋' },
  { key: 'budget',     label: 'תקציב',               icon: '💰' },
  { key: 'gantt',      label: 'גאנט & תקנים',        icon: '📅' },
  { key: 'milestones', label: 'אבני דרך & סיכונים',  icon: '🎯' },
  { key: 'layers',     label: 'שכבות נתונים',        icon: '🗂️' },
] as const

export type PlanTabKey = typeof PLAN_TABS[number]['key']

/** שכבות התכנית — משמשות לשיוך שורות תוצר ולהתפלגות העלות */
export const PLAN_LAYERS = [
  { key: 'l3',    label: 'שכבה 3 — אפליקציה / Web / AI', cssVar: '#d97706' },
  { key: 'l2',    label: 'שכבה 2 — סמנטית',              cssVar: '#0f8b8d' },
  { key: 'l1',    label: 'שכבה 1 — אגם מידע',            cssVar: '#2563eb' },
  { key: 'infra', label: 'תשתית / ענן',                 cssVar: '#64748b' },
  { key: 'mgmt',  label: 'ניהול ורוחבי',                cssVar: '#334155' },
  { key: 'other', label: 'אחר',                         cssVar: '#94a3b8' },
] as const

export const LAYER_LABEL: Record<string, string> =
  Object.fromEntries(PLAN_LAYERS.map(l => [l.key, l.label]))
export const LAYER_COLOR: Record<string, string> =
  Object.fromEntries(PLAN_LAYERS.map(l => [l.key, l.cssVar]))

export const SIZE_LABELS: Record<PlanSize, string> = {
  small: 'קטן', medium: 'בינוני', large: 'גדול',
}

export const SOURCE_LABELS: Record<LineSource, string> = {
  takam: 'תכ"ם', aiml: 'AI/ML', custom: 'מותאם',
}
