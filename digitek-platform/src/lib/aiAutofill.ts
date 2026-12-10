// Generic AI autofill transport — module-agnostic, no React.
// Calls the /api/ai-advisor Gemini proxy with structured output (responseSchema)
// so the model is forced to return valid, correctly-escaped JSON. This is the
// hardened path proven in roved5AI.ts (roved5Chat) — far more robust than the
// regex-strip-fences approach the older advisor modals use.

export interface AutofillRequest {
  /** Free-text project description typed by the user. */
  describe: string
  /** System instruction built from the module's catalog (e.g. data.ts). */
  systemPrompt: string
  /** Gemini responseSchema describing the expected JSON shape of T. */
  responseSchema: Record<string, unknown>
  /** 0 = fast extraction (~2s); omit to let the model think. Default 0. */
  thinkingBudget?: number
  /** Default 0.4. */
  temperature?: number
  /** External abort (e.g. user closed the modal). Merged with a 30s timeout. */
  signal?: AbortSignal
}

export interface AutofillResult<T> {
  ok: boolean
  data?: T
  /** Hebrew, user-facing message when ok === false. */
  error?: string
}

// Pull the first balanced {...} JSON object out of a model response that may
// still include ``` fences or surrounding prose (defensive fallback).
function extractJsonObject(text: string): string | null {
  const cleaned = text.replace(/```json?/gi, '').replace(/```/g, '')
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) return null
  return cleaned.slice(start, end + 1)
}

/**
 * Runs a single structured-output autofill call. Never throws — all failures
 * are returned as { ok: false, error } with a Hebrew message.
 */
export async function runAutofill<T>(req: AutofillRequest): Promise<AutofillResult<T>> {
  const { describe, systemPrompt, responseSchema } = req
  if (!describe.trim()) return { ok: false, error: 'נא לתאר את הפרויקט לפני המילוי' }

  const internalController = new AbortController()
  const timeoutId = setTimeout(() => internalController.abort(), 30000)
  if (req.signal) {
    if (req.signal.aborted) internalController.abort()
    else req.signal.addEventListener('abort', () => internalController.abort(), { once: true })
  }

  try {
    const res = await fetch('/api/ai-advisor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: describe.trim() }] }],
        systemInstruction: { parts: [{ text: systemPrompt }] },
        generationConfig: {
          temperature: req.temperature ?? 0.4,
          thinkingConfig: { thinkingBudget: req.thinkingBudget ?? 0 },
          responseMimeType: 'application/json',
          responseSchema,
        },
      }),
      signal: internalController.signal,
    })
    clearTimeout(timeoutId)

    if (!res.ok) {
      if (res.status === 429) return { ok: false, error: 'חרגת ממגבלת הבקשות, נסה שוב בעוד דקה' }
      return { ok: false, error: `שגיאת שרת (${res.status})` }
    }

    const data = await res.json()
    if (data.error) {
      return { ok: false, error: data.error?.message ?? 'שגיאה בשירות ה-AI' }
    }

    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    const jsonStr = extractJsonObject(raw)
    if (!jsonStr) return { ok: false, error: 'לא הצלחנו לנתח את התשובה, נסה שוב' }

    try {
      const parsed = JSON.parse(jsonStr) as T
      return { ok: true, data: parsed }
    } catch {
      return { ok: false, error: 'לא הצלחנו לנתח את התשובה, נסה שוב' }
    }
  } catch (err) {
    clearTimeout(timeoutId)
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, error: 'הבקשה בוטלה או שפג הזמן — נסה שוב' }
    }
    return { ok: false, error: 'שגיאת חיבור, בדוק אינטרנט ונסה שוב' }
  }
}
