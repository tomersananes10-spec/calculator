import type { AutofillModule, AutofillPreview } from '../../lib/autofillModule'
import type { AimlState, AimlSize, AimlPeriod } from './types'
import type { AimlDispatch } from './useAimlCalculator'
import { AIML_ITEMS, AIML_SIZE_LABELS } from './data'

interface AimlFillItem { itemId: string; size: AimlSize; baseQty: number; extraQty: number; reason?: string }

export interface AimlFill {
  summary: string
  project?: { name?: string; ministry?: string }
  period?: AimlPeriod
  matching?: { on: boolean; pct: number }
  riskPct?: number
  items: AimlFillItem[]
}

const SIZES: AimlSize[] = ['small', 'medium', 'large']

function buildSystemPrompt(): string {
  const list = AIML_ITEMS.map(item => {
    const sizes = SIZES
      .map(sz => `${AIML_SIZE_LABELS[sz]}=${item.prices[sz]}₪ (${item.scope[sz]})`)
      .join(' | ')
    return `${item.id} | ${item.name} | ${sizes}`
  }).join('\n')

  return `אתה יועץ בכיר לתמחור פרויקטי AI/ML עבור גופים ממשלתיים ישראליים, מתמחה בסעיף 3.16 (ייעוץ ויישום AI/ML בענן) של מכרזי LIBA.
על בסיס תיאור הפרויקט של המשתמש, מלא עבורו את טופס המחשבון: תוצרים, גדלים, כמויות, ופרמטרים כלליים.

## תוצרי AI/ML הזמינים בסעיף 3.16
${list}

## גדלים — היגיון בחירה
- קטן: POC/פיילוט או יישום מצומצם. דאטה בסיסי, מודלים מעטים, ללא אינטגרציה מורכבת.
- בינוני: יישום ארגוני בקנה מידה מוגבל. דאטה בינוני, פייפליין מסודר, תיעוד מלא.
- גדול: יישום ארגוני רחב, נתונים מורכבים/זורמים, אינטגרציות, ניהול מודולרי וגרסאות.

## כללי המלצה
1. מסמך אפיון מפורט — כמעט תמיד כשלב פתיחה לפרויקט AI/ML משמעותי.
2. תאם תוצר לבעיה: אל תמליץ על LLM+RAG אם הצורך הוא ראייה ממוחשבת. התאמה סמנטית מדויקת.
3. גודל לפי מורכבות: פיילוט ⇒ קטן, יישום ארגוני ⇒ בינוני, קריטי/דאטה זורם ⇒ גדול.
4. MLOps + FINOps + ניטור — לפרויקטים גדולים שעולים לפרודקשן.
5. UI/UX ("פיתוח הנגשת משתמש") — אם יש אינטראקציה אנושית.
6. GenAI/LLM+RAG — רק כשמתאים (בוטים, סיכומים, אנליזת מסמכים). לא לסיווג רגיל.
7. baseQty לרוב 1, יותר רק אם יש סיבה ברורה (multi-domain/multi-tenant). extraQty 0 כברירת מחדל.

## פרמטרים כלליים (הסק מהתיאור אם אפשר)
- period: משך ההתקשרות בחודשים — 6, 12 או 24 בלבד.
- matching: מאצ'ינג — בדרך כלל כבוי בפרויקטי AI/ML. הפעל רק אם צוין במפורש (pct ברירת מחדל 10).
- riskPct: אחוז רזרבה — ברירת מחדל 0, הצע רק אם המשתמש רומז על אי-ודאות.
- project.name, project.ministry: אם מופיעים בתיאור.

כלול ב-summary ניתוח של 3-4 משפטים: אתגרי ה-AI/ML שזוהו, מדוע נבחרו התוצרים, והדגשים.
בכל item תן reason ספציפי להקשר הפרויקט. ענה תמיד בעברית.`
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
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          itemId: { type: 'string' },
          size: { type: 'string' },
          baseQty: { type: 'integer' },
          extraQty: { type: 'integer' },
          reason: { type: 'string' },
        },
        required: ['itemId', 'size', 'baseQty', 'extraQty'],
      },
    },
  },
  required: ['summary', 'items'],
}

const clampPct = (n: unknown, fallback = 0): number => {
  const v = Math.round(Number(n))
  if (!Number.isFinite(v)) return fallback
  return Math.min(100, Math.max(0, v))
}

export function createAimlAutofill(
  state: AimlState,
  dispatch: AimlDispatch,
): AutofillModule<AimlFill> {
  return {
    key: 'aiml',
    title: 'מילוי חכם — מחשבון תוצרי AI/ML',
    placeholder: 'למשל: מערכת ניתוח מסמכים משרדית עם NLP, צ׳אטבוט מבוסס RAG על תקנות, ויכולות OCR לסריקת טפסים...',
    thinkingBudget: 0,
    systemPrompt: buildSystemPrompt,
    responseSchema,

    validate(raw: unknown): AimlFill {
      const r = (raw ?? {}) as Record<string, unknown>

      // Items: drop unknown ids / invalid sizes, floor qty. Protects data.ts.
      const rawItems = Array.isArray(r.items) ? r.items : []
      const items: AimlFillItem[] = []
      for (const item of rawItems) {
        const ri = (item ?? {}) as Record<string, unknown>
        const itemId = String(ri.itemId ?? '')
        if (!AIML_ITEMS.some(it => it.id === itemId)) continue
        const size = String(ri.size ?? '') as AimlSize
        if (!SIZES.includes(size)) continue
        items.push({
          itemId,
          size,
          baseQty: Math.max(0, Math.floor(Number(ri.baseQty) || 0)),
          extraQty: Math.max(0, Math.floor(Number(ri.extraQty) || 0)),
          reason: ri.reason ? String(ri.reason) : undefined,
        })
      }

      const out: AimlFill = { summary: String(r.summary ?? ''), items }

      const proj = (r.project ?? {}) as Record<string, unknown>
      if (proj.name || proj.ministry) {
        out.project = {
          name: proj.name ? String(proj.name) : undefined,
          ministry: proj.ministry ? String(proj.ministry) : undefined,
        }
      }

      const period = Math.round(Number(r.period))
      if ([6, 12, 24].includes(period)) out.period = period as AimlPeriod

      const m = (r.matching ?? {}) as Record<string, unknown>
      if (typeof m.on === 'boolean' || m.pct !== undefined) {
        out.matching = { on: m.on === true, pct: clampPct(m.pct, 10) }
      }

      if (r.riskPct !== undefined) out.riskPct = clampPct(r.riskPct, 0)

      return out
    },

    buildPreview(data: AimlFill): AutofillPreview {
      const generalRows = []
      if (data.project?.name) generalRows.push({ label: 'שם הפרויקט', value: data.project.name })
      if (data.project?.ministry) generalRows.push({ label: 'משרד', value: data.project.ministry })
      if (data.period) generalRows.push({ label: 'משך התקשרות', value: `${data.period} חודשים` })
      if (data.matching) generalRows.push({ label: 'מאצ\'ינג', value: data.matching.on ? `כן · ${data.matching.pct}%` : 'לא' })
      if (data.riskPct !== undefined && data.riskPct > 0) generalRows.push({ label: 'רזרבה', value: `${data.riskPct}%` })

      const itemRows = data.items.map(it => {
        const item = AIML_ITEMS.find(x => x.id === it.itemId)
        const total = (item?.prices[it.size] ?? 0) * (it.baseQty + it.extraQty)
        const qtyLabel = it.extraQty > 0 ? `${it.baseQty} + ${it.extraQty}` : String(it.baseQty)
        return {
          label: `${item?.icon ?? ''} ${item?.name ?? it.itemId}`.trim(),
          value: `${AIML_SIZE_LABELS[it.size]} · ×${qtyLabel} · ₪${total.toLocaleString('he-IL')}`,
          note: it.reason,
        }
      })

      return {
        summary: data.summary,
        groups: [
          { title: 'פרטי פרויקט ופרמטרים', rows: generalRows },
          { title: `תוצרים נבחרים (${itemRows.length})`, rows: itemRows },
        ],
        isEmpty: itemRows.length === 0 && generalRows.length === 0,
      }
    },

    applyToState(data: AimlFill): void {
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
          items: data.items.map(({ itemId, size, baseQty, extraQty }) => ({ itemId, size, baseQty, extraQty })),
          mode: 'replace',
        },
      })
    },
  }
}
