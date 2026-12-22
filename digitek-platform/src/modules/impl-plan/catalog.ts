// עוזרי קטלוג ל"תכנית יישום" — ממחזר את תעריפי תכ"ם ואת קטלוג AI/ML הקיימים.
// כך שורת תוצר יכולה להיגזר מ-3 מקורות עם תמחור אוטומטי.

import { ROLES_DATA, LEVEL_LABELS, ALL_LEVELS } from '../takam-calculator/data'
import { AIML_ITEMS } from '../aiml-calculator/data'
import type { LineSource, PlanSize, ProductLine, ImplPlanState } from './types'

export { ROLES_DATA, LEVEL_LABELS, ALL_LEVELS, AIML_ITEMS }

let seq = 0
function newId(): string {
  seq += 1
  return `pl_${Date.now().toString(36)}_${seq}`
}

/** הדרגות הזמינות לתפקיד תכ"ם מסוים */
export function levelsForRole(roleId: string): string[] {
  const role = ROLES_DATA.find(r => r.id === roleId)
  if (!role) return []
  return ALL_LEVELS.filter(l => role.rates[l] != null)
}

/** מחיר יחידה מחושב משורה (₪). עבור תכ"ם: תעריף × שעות-חודש = עלות תקן חודשי. */
export function priceForLine(
  source: LineSource, catId: string, size: PlanSize, level: string | undefined,
  hoursPerMonth: number,
): number {
  if (source === 'aiml') {
    const item = AIML_ITEMS.find(i => i.id === catId)
    return item ? item.prices[size] : 0
  }
  if (source === 'takam') {
    const role = ROLES_DATA.find(r => r.id === catId)
    const lv = (level || levelsForRole(catId)[0]) as keyof typeof LEVEL_LABELS
    const rate = role?.rates[lv as 'a' | 'b' | 'c' | 'd'] ?? 0
    return Math.round(rate * hoursPerMonth)
  }
  return 0 // custom — מחיר ידני
}

/** יחידת המדידה לפי מקור (לכותרות טבלה) */
export function unitLabel(source: LineSource): string {
  if (source === 'takam') return 'חודשי-תקן'
  if (source === 'aiml') return 'תוצרים'
  return 'יחידות'
}

/** יצירת שורת תוצר חדשה עם ברירות מחדל שפויות לכל מקור */
export function makeLine(
  briefKey: 1 | 2 | 3, source: LineSource, hoursPerMonth: number,
): ProductLine {
  const base: ProductLine = {
    id: newId(), briefKey, source, catId: '', name: '',
    size: 'medium', unitPrice: 0, base: 1, extra: 0,
    startM: 1, endM: 3, layer: 'l3', dev: true, note: '',
  }
  if (source === 'aiml') {
    const first = AIML_ITEMS[0]
    base.catId = first.id
    base.name = first.name
    base.unitPrice = priceForLine('aiml', first.id, 'medium', undefined, hoursPerMonth)
  } else if (source === 'takam') {
    const first = ROLES_DATA.find(r => r.id === '2.3') ?? ROLES_DATA[0]
    base.catId = first.id
    base.name = first.name
    base.level = levelsForRole(first.id)[0]
    base.unitPrice = priceForLine('takam', first.id, 'medium', base.level, hoursPerMonth)
  } else {
    base.name = 'תוצר מותאם'
  }
  return base
}

/** 4 שכבות ברירת מחדל לתצוגת "שכבות נתונים" (שלב 5 ירחיב) */
export function seedDataLayers(): ImplPlanState['dataLayers'] {
  return [
    { id: 'tier_l3',    key: 'l3',    title: 'שכבה 3 — אפליקציה / Web / AI', accountable: 'מנהל מוצר', builder: 'ספק אפליקציה', flow: 'חשיפת API ותצוגות למשתמשים', note: '' },
    { id: 'tier_l2',    key: 'l2',    title: 'שכבה 2 — סמנטית',              accountable: 'Data Owner',  builder: 'ספק דאטה',      flow: 'נתונים מאוחדים ומושמעים',    note: '' },
    { id: 'tier_l1',    key: 'l1',    title: 'שכבה 1 — אגם מידע',            accountable: 'Data Owner',  builder: 'ספק דאטה',      flow: 'קליטה (ETL) ממקורות',         note: '' },
    { id: 'tier_infra', key: 'infra', title: 'בסיס — תשתית ענן',             accountable: 'הארגון',      builder: 'DevOps',         flow: 'Landing Zone · CI/CD · סייבר', note: '' },
  ]
}
