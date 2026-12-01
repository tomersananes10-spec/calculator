import { useEffect, useRef, useState } from 'react'
import { useImplPlans } from '../../hooks/useImplPlans'
import { PLAN_TABS, emptyPlanState } from './types'
import type { ImplPlanState, PlanTabKey } from './types'
import styles from './ImplPlanBuilder.module.css'

interface Props {
  planId: string
  initialState?: ImplPlanState
  onClose: () => void
}

// placeholder לסקשנים שייבנו בשלבים הבאים (ליבה פיננסית → גאנט → סיכונים → שכבות)
const PENDING: Record<string, { phase: string; desc: string }> = {
  brief:      { phase: 'שלב 2 — ליבה פיננסית', desc: 'בחירת תוצרים מקטלוגי תכ"ם / AI-ML / מותאם, תמחור חי לכל בריף.' },
  budget:     { phase: 'שלב 2 — ליבה פיננסית', desc: 'סיכום בריפים + ריזרב, ענן, רישוי, מע"מ ותזרים חודשי.' },
  gantt:      { phase: 'שלב 3 — ציר זמן', desc: 'גאנט, תלויות, נתיב קריטי + heatmap תקני כוח אדם חודשי.' },
  milestones: { phase: 'שלב 4 — ניהול סיכון', desc: 'אבני דרך, תנאי מעבר, מטריצת סיכונים ותלויות בין-בריפים.' },
  layers:     { phase: 'שלב 5 — ארכיטקטורה', desc: 'תצוגת שכבות הנתונים — אחריות, מבצע וזרימה בין שכבות.' },
}

export function ImplPlanBuilder({ planId, initialState, onClose }: Props) {
  const { loadPlan, savePlan } = useImplPlans()
  const [state, setState] = useState<ImplPlanState>(initialState ?? emptyPlanState())
  const [tab, setTab] = useState<PlanTabKey>('overview')
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [ready, setReady] = useState(!!initialState)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mounted = useRef(false)

  // load existing plan state
  useEffect(() => {
    if (initialState) return
    let cancelled = false
    loadPlan(planId).then(rec => {
      if (cancelled) return
      if (rec?.state && (rec.state as ImplPlanState).version) setState(rec.state as ImplPlanState)
      setReady(true)
    })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planId])

  // debounced auto-save
  useEffect(() => {
    if (!ready) return
    if (!mounted.current) { mounted.current = true; return }
    setSaveStatus('saving')
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(async () => {
      try { await savePlan(planId, state, { title: state.meta.title }); setSaveStatus('saved') }
      catch { setSaveStatus('idle') }
    }, 500)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, ready])

  function patchMeta(p: Partial<ImplPlanState['meta']>) {
    setState(s => ({ ...s, meta: { ...s.meta, ...p } }))
  }
  function patchParam(p: Partial<ImplPlanState['params']>) {
    setState(s => ({ ...s, params: { ...s.params, ...p } }))
  }

  const saveLabel = saveStatus === 'saving' ? '💾 שומר…' : saveStatus === 'saved' ? '✓ נשמר' : ''

  return (
    <div className={styles.page}>
      <div className={styles.topbar}>
        <div className={styles.tbRow}>
          <div className={styles.tbTitleWrap}>
            <span className={styles.tbIc}>🗺️</span>
            <div>
              <input
                className={styles.tbTitleInput}
                value={state.meta.title}
                onChange={e => patchMeta({ title: e.target.value })}
                placeholder="שם התכנית"
                aria-label="שם התכנית"
              />
              <div className={styles.tbSub}>
                {state.meta.ministry || 'ללא משרד'} · {state.meta.durationMonths} חודשי ספק · טיוטה
              </div>
            </div>
          </div>
          <div className={styles.tbActions}>
            {saveLabel && <span className={styles.save}>{saveLabel}</span>}
            <button className={`${styles.btn} ${styles.btnSoft}`} disabled title="בשלב מאוחר">📥 ייבא</button>
            <button className={`${styles.btn} ${styles.btnGhost}`} onClick={onClose}>← התכניות שלי</button>
          </div>
        </div>
        <div className={styles.tabs}>
          {PLAN_TABS.map(t => (
            <button
              key={t.key}
              className={`${styles.tab} ${tab === t.key ? styles.tabOn : ''}`}
              onClick={() => { setTab(t.key); window.scrollTo(0, 0) }}
            >
              <span>{t.icon}</span>{t.label}
            </button>
          ))}
        </div>
      </div>

      <main className={styles.main}>
        {tab === 'overview' ? (
          <div className={styles.stack}>
            <div className={styles.imp}>
              💡 התחלה מהירה: בשלב הבא תוכל לייבא תוצרים וסכומים מבריף, מחישוב תכ"ם או מחישוב AI/ML שמור — או לבנות ידנית מהקטלוג.
            </div>
            <div className={styles.card}>
              <div className={styles.h2}>הגדרות התכנית</div>
              <div className={styles.grid4} style={{ marginTop: 10 }}>
                <label className={styles.field}>שם הפרויקט
                  <input className={styles.input} value={state.meta.title} onChange={e => patchMeta({ title: e.target.value })} />
                </label>
                <label className={styles.field}>משרד / יחידה
                  <input className={styles.input} value={state.meta.ministry} onChange={e => patchMeta({ ministry: e.target.value })} />
                </label>
                <label className={styles.field}>תאריך תחילה (YYYY-MM)
                  <input className={styles.input} value={state.meta.projectStart} onChange={e => patchMeta({ projectStart: e.target.value })} />
                </label>
                <label className={styles.field}>משך (חודשי ספק)
                  <input className={styles.input} type="number" min={1} max={60} value={state.meta.durationMonths}
                    onChange={e => patchMeta({ durationMonths: Math.max(1, Math.min(60, +e.target.value || 1)) })} />
                </label>
              </div>
            </div>
            <div className={styles.card}>
              <div className={styles.h2}>פרמטרים כלכליים</div>
              <div className={styles.grid4} style={{ marginTop: 10 }}>
                <label className={styles.field}>ריזרב / סיכון %
                  <input className={styles.input} type="number" min={0} max={100} value={state.params.riskPct}
                    onChange={e => patchParam({ riskPct: +e.target.value || 0 })} />
                </label>
                <label className={styles.field}>מע"מ %
                  <input className={styles.input} type="number" min={0} max={100} value={state.params.vat}
                    onChange={e => patchParam({ vat: +e.target.value || 0 })} />
                </label>
                <label className={styles.field}>תחזוקה %
                  <input className={styles.input} type="number" min={0} max={100} value={state.params.maintPct}
                    onChange={e => patchParam({ maintPct: +e.target.value || 0 })} />
                </label>
                <label className={styles.field}>שער $ (FX)
                  <input className={styles.input} type="number" min={0} step={0.01} value={state.params.fx}
                    onChange={e => patchParam({ fx: +e.target.value || 0 })} />
                </label>
              </div>
            </div>
          </div>
        ) : (
          <div className={styles.card}>
            <div className={styles.ph}>
              <div className={styles.phIc}>{PLAN_TABS.find(t => t.key === tab)?.icon}</div>
              <div className={styles.phTitle}>{PLAN_TABS.find(t => t.key === tab)?.label}</div>
              <div className={styles.note} style={{ marginTop: 6, maxWidth: '46ch', marginInline: 'auto' }}>
                {PENDING[tab]?.desc}
              </div>
              <span className={styles.phTag}>⏳ {PENDING[tab]?.phase}</span>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
