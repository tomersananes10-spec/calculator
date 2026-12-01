// לוגיקת החישוב של "תכנית יישום" — פונקציות טהורות בלבד (ללא React).
// מקור נוסחאות: ה-HTML שתומר בנה לשירות התעסוקה + מחשבוני תכ"ם/AI-ML.

import type { ImplPlanState, ProductLine } from './types'

/** סה"כ שורת תוצר = מחיר יחידה × (בסיס + נוספת) */
export function lineTotal(l: ProductLine): number {
  return Math.round(l.unitPrice * (l.base + l.extra))
}

export interface BudgetBreakdown {
  perBrief: Record<1 | 2 | 3, number>
  suppliersBase: number       // סכום כל שורות התוצר
  matchingAdj: number         // הפחתת מאצ'ינג (שלילי אם פעיל)
  risk: number                // ריזרב / סיכון
  suppliersTotal: number      // ספקים כולל ריזרב ומאצ'ינג
  cloudTotal: number          // ענן (קבוע + רישוי + משתנה) ב-₪ אחרי הנחה
  otherTotal: number          // עלויות נוספות
  preVat: number
  vat: number
  grand: number
}

/** פירוק תקציב מלא מתוך ה-state */
export function computeBudget(state: ImplPlanState): BudgetBreakdown {
  const { productLines, params, cloud } = state

  const perBrief: Record<1 | 2 | 3, number> = { 1: 0, 2: 0, 3: 0 }
  for (const l of productLines) perBrief[l.briefKey] += lineTotal(l)

  const suppliersBase = perBrief[1] + perBrief[2] + perBrief[3]
  const matchingAdj = params.matchingOn
    ? -Math.round(suppliersBase * (params.matchingPct / 100))
    : 0
  const afterMatching = suppliersBase + matchingAdj
  const risk = Math.round(afterMatching * (params.riskPct / 100))
  const suppliersTotal = afterMatching + risk

  const disc = 1 - params.nimbusDisc / 100
  const fixedIls = cloud.fixed
    .filter(f => f.on)
    .reduce((s, f) => s + f.usd * params.fx * Math.max(0, state.meta.durationMonths - f.fromM) * disc, 0)
  const licenseIls = cloud.licenses.reduce((s, l) => s + l.usd * params.fx * disc, 0)
  const variableIls = cloud.variable.reduce((s, v) => s + v.monthly.reduce((a, b) => a + b, 0), 0)
  const cloudTotal = Math.round(fixedIls + licenseIls + variableIls)

  const otherTotal = cloud.other.reduce((s, o) => s + (o.val || 0), 0)

  const preVat = suppliersTotal + cloudTotal + otherTotal
  const vat = Math.round(preVat * (params.vat / 100))
  const grand = preVat + vat

  return { perBrief, suppliersBase, matchingAdj, risk, suppliersTotal, cloudTotal, otherTotal, preVat, vat, grand }
}

/** תזרים חודשי של עלויות הספק — פריסת כל שורה על פני חודשי הפעילות שלה.
 *  index 0 = שלב הכנה, 1..durationMonths = חודשי עבודה. */
export function monthlyCashflow(state: ImplPlanState): number[] {
  const n = state.meta.durationMonths
  const arr = new Array(n + 1).fill(0)
  for (const l of state.productLines) {
    const total = lineTotal(l)
    const s = Math.max(0, Math.min(n, l.startM))
    const e = Math.max(s, Math.min(n, l.endM || l.startM))
    const span = e - s + 1
    const per = total / span
    for (let m = s; m <= e; m++) arr[m] += per
  }
  return arr.map(v => Math.round(v))
}

/** התפלגות עלות הספק לפי שכבה */
export function layerDistribution(state: ImplPlanState): { layer: string; total: number }[] {
  const map = new Map<string, number>()
  for (const l of state.productLines) {
    const key = l.layer || 'other'
    map.set(key, (map.get(key) || 0) + lineTotal(l))
  }
  return [...map.entries()]
    .map(([layer, total]) => ({ layer, total }))
    .sort((a, b) => b.total - a.total)
}

/** שינוי אורך מערך תוך שמירת ערכים קיימים (לפריסת FTE מחדש כשמשך משתנה) */
export function resizeArray(arr: number[], len: number, fill = 0): number[] {
  const out = new Array(len).fill(fill)
  for (let i = 0; i < Math.min(arr.length, len); i++) out[i] = arr[i]
  return out
}

/** סכום FTE לכל חודש על פני כל התפקידים (index 0 = הכנה, 1..N = חודשי עבודה) */
export function fteTotals(state: ImplPlanState): number[] {
  const n = state.meta.durationMonths
  const arr = new Array(n + 1).fill(0)
  for (const r of state.roles) {
    for (let m = 0; m <= n; m++) arr[m] += r.fte[m] || 0
  }
  return arr.map(v => Math.round(v * 100) / 100)
}

// ---- formatting ----

export function fmtIls(n: number): string {
  return '₪' + Math.round(n).toLocaleString('he-IL')
}

/** תצוגה קומפקטית לאריחים: ₪4.53M / ₪660K / ₪0 */
export function fmtCompact(n: number): string {
  const abs = Math.abs(n)
  if (abs >= 1_000_000) return '₪' + (n / 1_000_000).toFixed(2) + 'M'
  if (abs >= 1_000) return '₪' + Math.round(n / 1_000) + 'K'
  return '₪' + Math.round(n)
}
