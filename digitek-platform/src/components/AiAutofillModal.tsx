import { useEffect, useRef, useState } from 'react'
import { runAutofill } from '../lib/aiAutofill'
import type { AutofillModule, AutofillPreview } from '../lib/autofillModule'
import s from './AiAutofillModal.module.css'

interface Props<T> {
  module: AutofillModule<T>
  open: boolean
  onClose: () => void
  /** Called after the user confirms and state is applied (e.g. jump a wizard step). */
  onApplied?: () => void
}

type Phase = 'input' | 'loading' | 'preview'

export function AiAutofillModal<T>({ module, open, onClose, onApplied }: Props<T>) {
  const [phase, setPhase] = useState<Phase>('input')
  const [describe, setDescribe] = useState('')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<AutofillPreview | null>(null)
  const dataRef = useRef<T | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  // Abort any in-flight request when the modal closes or unmounts.
  useEffect(() => {
    if (!open) {
      abortRef.current?.abort()
      abortRef.current = null
      // reset for next open
      setPhase('input')
      setError('')
      setPreview(null)
      dataRef.current = null
    }
    return () => { abortRef.current?.abort() }
  }, [open])

  if (!open) return null

  async function analyze() {
    if (!describe.trim()) return
    setPhase('loading')
    setError('')
    setPreview(null)
    dataRef.current = null

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    const result = await runAutofill<unknown>({
      describe,
      systemPrompt: module.systemPrompt(),
      responseSchema: module.responseSchema,
      thinkingBudget: module.thinkingBudget,
      signal: controller.signal,
    })

    // Ignore a stale response if the modal was closed meanwhile.
    if (controller.signal.aborted) return

    if (!result.ok || result.data === undefined) {
      setError(result.error ?? 'שגיאה לא ידועה')
      setPhase('input')
      return
    }

    try {
      const validated = module.validate(result.data)
      dataRef.current = validated
      setPreview(module.buildPreview(validated))
      setPhase('preview')
    } catch {
      setError('לא הצלחנו לנתח את התשובה, נסה שוב')
      setPhase('input')
    }
  }

  function applyFill() {
    if (!dataRef.current) return
    module.applyToState(dataRef.current)
    onApplied?.()
    onClose()
  }

  function backToInput() {
    setPhase('input')
    setPreview(null)
    dataRef.current = null
  }

  return (
    <div className={s.overlay} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className={s.modal}>
        <div className={s.head}>
          <h2>✨ {module.title}</h2>
          <button className={s.close} onClick={onClose} aria-label="סגור">✕</button>
        </div>

        <div className={s.body}>
          {(phase === 'input' || phase === 'loading') && (
            <>
              <div className={s.field}>
                <label className={s.label}>תאר את הפרויקט שלך — וה-AI ימלא עבורך</label>
                <textarea
                  className={s.textarea}
                  placeholder={module.placeholder}
                  value={describe}
                  onChange={e => setDescribe(e.target.value)}
                  rows={4}
                  disabled={phase === 'loading'}
                />
              </div>
              <button
                className={s.analyze}
                disabled={!describe.trim() || phase === 'loading'}
                onClick={analyze}
              >
                {phase === 'loading'
                  ? <><span className={s.spinner} /> מנתח וממלא...</>
                  : '✨ מלא לי את הטופס'}
              </button>
              {error && <div className={s.error}>{error}</div>}
            </>
          )}

          {phase === 'preview' && preview && (
            <div className={s.results}>
              <p className={s.resultsTitle}>תצוגה מקדימה — מה ימולא</p>
              {preview.summary && <div className={s.summary}>{preview.summary}</div>}

              {preview.isEmpty ? (
                <div className={s.empty}>לא זוהו נתונים למילוי מהתיאור. נסה לפרט יותר.</div>
              ) : (
                preview.groups.map((g, gi) => g.rows.length > 0 && (
                  <div key={gi} className={s.group}>
                    <div className={s.groupTitle}>{g.title}</div>
                    <div className={s.rows}>
                      {g.rows.map((r, ri) => (
                        <div key={ri} className={s.row}>
                          <div className={s.rowInfo}>
                            <div className={s.rowLabel}>{r.label}</div>
                            {r.note && <div className={s.rowNote}>{r.note}</div>}
                          </div>
                          <div className={s.rowValue}>{r.value}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}

              <div className={s.footer}>
                {!preview.isEmpty && (
                  <button className={s.fillBtn} onClick={applyFill}>✓ מלא את הטופס</button>
                )}
                <button className={s.editBtn} onClick={backToInput}>↩ ערוך תיאור</button>
                <button className={s.cancelBtn} onClick={onClose}>בטל</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
