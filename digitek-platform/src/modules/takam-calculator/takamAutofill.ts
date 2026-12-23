import type { Dispatch } from 'react'
import type { AutofillModule, AutofillPreview } from '../../lib/autofillModule'
import type { CalcState, CalcAction, Level } from './types'

interface TakamFillRole { id: string; level: Level; scope: number; reason?: string }

export interface TakamFill {
  summary: string
  project?: { name?: string; ministry?: string }
  period?: 6 | 12 | 24
  matching?: { on: boolean; pct: number }
  riskPct?: number
  roles: TakamFillRole[]
}

const LEVEL_NAMES: Record<Level, string> = { a: 'בסיסי', b: 'מתקדם', c: 'מומחה', d: 'בכיר' }
const LEVELS: Level[] = ['a', 'b', 'c', 'd']

function buildSystemPrompt(rolesData: CalcState['rolesData']): string {
  const list = rolesData
    .filter(r => !r.custom)
    .map(r => `${r.id} | ${r.name} | קטגוריה: ${r.cat} | רמות: ${Object.keys(r.rates).join('/')} | ${r.desc}`)
    .join('\n')

  return `אתה יועץ בכיר לתמהיל משאבי IT (תכ"ם) לפרויקטים ממשלתיים ישראליים.
יש לך ניסיון עמוק בבניית תמהילי כוח אדם למכרזי LIBA ורכש ממשלתי.
על בסיס תיאור הפרויקט של המשתמש, מלא עבורו את טופס המחשבון: תפקידים, רמות, אחוזי משרה, ופרמטרים כלליים.

## תפקידי תכ"ם הזמינים
${list}

## רמות מקצועיות
- a = בסיסי (ג׳וניור, 0-3 שנות ניסיון)
- b = מתקדם (מידלבל, 3-6 שנות ניסיון)
- c = מומחה (סניור, 6-10 שנות ניסיון)
- d = בכיר (מוביל/ראש צוות, 10+ שנות ניסיון)
השתמש אך ורק ברמות הקיימות לתפקיד (ראה "רמות" בכל שורה).

## scope — אחוז משרה
25% = יעוץ נקודתי · 50% = חצי משרה · 75% = כמעט מלאה · 100% = מלאה.

## כללים לבניית תמהיל
1. כל פרויקט צריך לפחות PMO או אחראי פרויקט. פרויקט גדול (3+ צוותים) — שניהם.
2. על כל 3-4 מפתחים — QA אחד לפחות.
3. פרויקט עם ענן/תשתיות — DevOps. גדול — גם סיסטם ותפעול ענן.
4. כל פרויקט ממשלתי — לפחות מיישם הגנת סייבר. מידע רגיש — גם מומחה מתודולוגיות.
5. פרויקט BI/דאטה — הנדסת נתונים + אנליטיקה. AI/ML — גם מדע הנתונים.
6. פרויקט עם ממשק משתמש — אפיון UX/UI.
7. פרויקט עם משתמשי קצה — מדריך/מטמיע, ולעיתים תמיכה.
8. פרויקט מורכב (מערכות/אינטגרציות) — ארכיטקט פתרונות או ראשי.
9. ERP/SAP — רק אם צוין במפורש.
10. התאם רמה ו-scope למורכבות. קטן — רוב ב-50-75%. גדול — רוב ב-100%.

## גודל וכמות תפקידים
קטן (עד 5): 3-5 תפקידים · בינוני (5-15): 5-10 · גדול (15+): 8-15.

## פרמטרים כלליים (הסק מהתיאור אם אפשר)
- period: משך ההתקשרות בחודשים — 6, 12 או 24 בלבד.
- matching: האם נדרש מאצ'ינג (ברירת מחדל on=true, pct=30).
- riskPct: אחוז רזרבה (ברירת מחדל 18).
- project.name, project.ministry: אם מופיעים בתיאור.

כלול ב-summary ניתוח של 3-4 משפטים: הלוגיקה מאחורי התמהיל, אתגרים שזוהו, והדגשים.
בכל role תן reason ספציפי להקשר הפרויקט. ענה תמיד בעברית.`
}

const responseSchema = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    project: {
      type: 'object',
      properties: { name: { type: 'string' }, ministry: { type: 'string' } },
    },
    period: { type: 'integer' },
    matching: {
      type: 'object',
      properties: { on: { type: 'boolean' }, pct: { type: 'integer' } },
    },
    riskPct: { type: 'integer' },
    roles: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          level: { type: 'string' },
          scope: { type: 'integer' },
          reason: { type: 'string' },
        },
        required: ['id', 'level', 'scope'],
      },
    },
  },
  required: ['summary', 'roles'],
}

const clampPct = (n: unknown, fallback = 0): number => {
  const v = Math.round(Number(n))
  if (!Number.isFinite(v)) return fallback
  return Math.min(100, Math.max(0, v))
}

export function createTakamAutofill(
  state: CalcState,
  dispatch: Dispatch<CalcAction>,
): AutofillModule<TakamFill> {
  return {
    key: 'takam',
    title: 'מילוי חכם — מחשבון תכ"ם',
    placeholder: 'למשל: מערכת BI ממשלתית במשרד הבריאות, 18 חודשים, 3 צוותים, כולל פיתוח, דאטה, תשתיות ואבטחת מידע...',
    thinkingBudget: 0,
    systemPrompt: () => buildSystemPrompt(state.rolesData),
    responseSchema,

    validate(raw: unknown): TakamFill {
      const r = (raw ?? {}) as Record<string, unknown>

      // Roles: drop unknown ids, coerce level to one the role actually offers,
      // clamp scope. This is what protects the locked data.ts catalog.
      const rawRoles = Array.isArray(r.roles) ? r.roles : []
      const roles: TakamFillRole[] = []
      for (const item of rawRoles) {
        const rr = (item ?? {}) as Record<string, unknown>
        const id = String(rr.id ?? '')
        const role = state.rolesData.find(rd => rd.id === id)
        if (!role) continue
        const available = Object.keys(role.rates) as Level[]
        let level = String(rr.level ?? '').toLowerCase() as Level
        if (!LEVELS.includes(level) || !available.includes(level)) {
          level = available[0] ?? 'b'
        }
        const scope = Math.min(100, Math.max(1, Math.round(Number(rr.scope) || 100)))
        roles.push({ id, level, scope, reason: rr.reason ? String(rr.reason) : undefined })
      }

      const out: TakamFill = { summary: String(r.summary ?? ''), roles }

      const proj = (r.project ?? {}) as Record<string, unknown>
      if (proj.name || proj.ministry) {
        out.project = {
          name: proj.name ? String(proj.name) : undefined,
          ministry: proj.ministry ? String(proj.ministry) : undefined,
        }
      }

      const period = Math.round(Number(r.period))
      if ([6, 12, 24].includes(period)) out.period = period as 6 | 12 | 24

      const m = (r.matching ?? {}) as Record<string, unknown>
      if (typeof m.on === 'boolean' || m.pct !== undefined) {
        out.matching = { on: m.on !== false, pct: clampPct(m.pct, 30) }
      }

      if (r.riskPct !== undefined) out.riskPct = clampPct(r.riskPct, 18)

      return out
    },

    buildPreview(data: TakamFill): AutofillPreview {
      const generalRows = []
      if (data.project?.name) generalRows.push({ label: 'שם הפרויקט', value: data.project.name })
      if (data.project?.ministry) generalRows.push({ label: 'משרד', value: data.project.ministry })
      if (data.period) generalRows.push({ label: 'משך התקשרות', value: `${data.period} חודשים` })
      if (data.matching) generalRows.push({ label: 'מאצ\'ינג', value: data.matching.on ? `כן · ${data.matching.pct}%` : 'לא' })
      if (data.riskPct !== undefined) generalRows.push({ label: 'רזרבה', value: `${data.riskPct}%` })

      const roleRows = data.roles.map(role => {
        const rd = state.rolesData.find(x => x.id === role.id)
        return {
          label: rd?.name ?? role.id,
          value: `רמה ${LEVEL_NAMES[role.level]} · ${role.scope}%`,
          note: role.reason,
        }
      })

      return {
        summary: data.summary,
        groups: [
          { title: 'פרטי פרויקט ופרמטרים', rows: generalRows },
          { title: `תמהיל תפקידים (${roleRows.length})`, rows: roleRows },
        ],
        isEmpty: roleRows.length === 0 && generalRows.length === 0,
      }
    },

    applyToState(data: TakamFill): void {
      dispatch({
        type: 'APPLY_AI_FILL',
        payload: {
          project: data.project
            ? { name: data.project.name ?? state.project.name, ministry: data.project.ministry ?? state.project.ministry }
            : undefined,
          period: data.period,
          matchingOn: data.matching?.on,
          matchingPct: data.matching?.pct,
          riskPct: data.riskPct,
          roles: data.roles.map(({ id, level, scope }) => ({ id, level, scope })),
          mode: 'replace',
        },
      })
    },
  }
}
