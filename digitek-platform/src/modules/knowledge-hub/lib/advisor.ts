import { buildGeminiPayload } from './promptBuilder'
import { SUPPLIER_CLUSTERS } from './moduleCatalog'
import { EXPERTISE_TO_SUPPLIER_CLUSTER, domainLabel } from '../../expertise/clusterMapping'
import type { AdvisorResponse } from '../types'

const VALID_SUPPLIER_SLUGS = new Set<string>(SUPPLIER_CLUSTERS.map(c => c.slug))

// שולף את אובייקט ה-JSON הראשון המאוזן מתוך תשובת המודל, גם אם עטוף
// ב-``` fences או טקסט חופשי. רשת ביטחון כמו ב-roved5Chat.
function extractJsonObject(text: string): string | null {
  const cleaned = text.replace(/```json?/gi, '').replace(/```/g, '')
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) return null
  return cleaned.slice(start, end + 1)
}

// Gemini לא תמיד בוחר את אשכול הספקים הנכון (הוא נטה להעתיק אשכול מדוגמה).
// מיישרים דטרמיניסטית: אם יש שלב brief/expertise עם cluster_id, אשכול הספקים
// (וגם הכותרת/תיאור) נגזרים ממנו דרך המיפוי אשכול→אשכול. כך היעד תמיד תואם
// לאשכול שהמשתמש באמת ביקש.
function normalizeSupplierClusters(resp: AdvisorResponse): AdvisorResponse {
  const hintStep = resp.steps.find(
    s => (s.module_key === 'brief' || s.module_key === 'expertise') &&
         s.prefill_params?.cluster_id != null,
  )
  const hintId = hintStep ? Number(hintStep.prefill_params.cluster_id) : null
  const mapped = hintId ? EXPERTISE_TO_SUPPLIER_CLUSTER[hintId] : null

  for (const step of resp.steps) {
    if (step.module_key !== 'suppliers') continue
    const p = step.prefill_params ?? (step.prefill_params = {})
    if (mapped) {
      p.cluster = mapped.clusterSlug
      step.title = `הכר ספקים זוכים באשכול ${mapped.clusterName}`
      step.description = `ספקים שזכו באשכול ${mapped.clusterName} (${domainLabel(mapped.domain)}) במכרז דיגיטק 07/2023`
    } else if (typeof p.cluster === 'string' && !VALID_SUPPLIER_SLUGS.has(p.cluster)) {
      // slug לא תקין מה-AI — עדיף להציג את כל הספקים מאשר לשלוח לאשכול שגוי
      delete p.cluster
    }
    // כשיש אשכול מדויק, search/specialization מהמשאלה רק מסננים יתר על המידה
    // (טקסט חופשי כמו "מנהל מוצר" לא תואם לשמות הספקים → 0 תוצאות). האשכול מספיק.
    if (typeof p.cluster === 'string' && VALID_SUPPLIER_SLUGS.has(p.cluster)) {
      delete p.search
      delete p.specialization
    }
  }
  return resp
}

// שגיאה שכדאי לנסות עליה שוב (תשובת Gemini נחתכה/לא-תקינה — לא-דטרמיניסטי).
class RetryableError extends Error {}

// ניסיון בודד: fetch + parse ל-AdvisorResponse גולמי. זורק RetryableError
// כשהתשובה נחתכה (MAX_TOKENS) או לא ניתנת לפענוח — כדי שה-caller ינסה שוב.
async function attemptOnce(payload: unknown, signal?: AbortSignal): Promise<AdvisorResponse> {
  const res = await fetch('/api/ai-advisor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  })

  if (!res.ok) {
    const t = await res.text().catch(() => '')
    throw new RetryableError(`Gemini error ${res.status}: ${t.slice(0, 200)}`)
  }

  const data = await res.json()
  const finish: string | undefined = data?.candidates?.[0]?.finishReason
  const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) {
    throw new RetryableError('תגובה ריקה מ-Gemini')
  }
  // Gemini קיצץ את התשובה באמצע — ה-JSON כמעט בוודאות שבור. נסה שוב.
  if (finish === 'MAX_TOKENS') {
    throw new RetryableError('תשובת Gemini נחתכה (MAX_TOKENS)')
  }

  try {
    return JSON.parse(text) as AdvisorResponse
  } catch {
    const jsonStr = extractJsonObject(text)
    if (jsonStr) {
      try {
        return JSON.parse(jsonStr) as AdvisorResponse
      } catch { /* נפל גם אחרי חילוץ — ניסיון חוזר */ }
    }
    throw new RetryableError('לא הצלחתי לפענח את תשובת Gemini')
  }
}

export async function fetchAdvisorResponse(wish: string, signal?: AbortSignal): Promise<AdvisorResponse> {
  const trimmed = wish.trim()
  if (!trimmed) {
    throw new Error('בקשה ריקה')
  }

  const payload = buildGeminiPayload(trimmed)

  // ניסיונות חוזרים: כשל הפענוח של Gemini לא-דטרמיניסטי (לפעמים מקשקש עד
  // חיתוך, לפעמים תמציתי ותקין), אז ניסיון שני/שלישי כמעט תמיד מצליח.
  let parsed: AdvisorResponse | null = null
  let lastErr: Error | null = null
  for (let attempt = 0; attempt < 3; attempt++) {
    if (signal?.aborted) throw new Error('הבקשה בוטלה')
    try {
      parsed = await attemptOnce(payload, signal)
      break
    } catch (err) {
      if (signal?.aborted || (err as Error)?.name === 'AbortError') throw err
      lastErr = err as Error
      if (!(err instanceof RetryableError)) throw err
    }
  }
  if (!parsed) {
    throw new Error(`לא הצלחתי לקבל תשובה תקינה מ-Gemini${lastErr ? ` (${lastErr.message})` : ''}. נסה לנסח שוב.`)
  }

  // Backward-compat: older responses had no "kind". If steps exist → journey.
  if (parsed.kind !== 'answer' && parsed.kind !== 'journey') {
    parsed.kind = Array.isArray(parsed.steps) && parsed.steps.length > 0 ? 'journey' : 'answer'
  }
  if (!Array.isArray(parsed.steps)) parsed.steps = []

  if (parsed.kind === 'journey') {
    if (parsed.steps.length === 0) {
      throw new Error('Gemini החזיר מסע ללא שלבים')
    }
    return normalizeSupplierClusters(parsed)
  }

  // answer: no steps required; must have some answer text
  if (!parsed.answer || !parsed.answer.trim()) {
    parsed.answer = parsed.summary || 'לא הצלחתי להפיק תשובה לבקשה הזו.'
  }
  if (!Array.isArray(parsed.resources)) parsed.resources = []
  return parsed
}
