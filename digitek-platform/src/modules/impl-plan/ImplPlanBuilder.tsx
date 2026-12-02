import { useEffect, useMemo, useRef, useState } from 'react'
import { useImplPlans } from '../../hooks/useImplPlans'
import {
  PLAN_TABS, LAYER_LABEL, LAYER_COLOR, emptyPlanState,
} from './types'
import type { ImplPlanState, PlanTabKey } from './types'
import {
  computeBudget, monthlyCashflow, layerDistribution, fmtIls, fmtCompact,
} from './calc'
import { SuperBriefTab } from './components/SuperBriefTab'
import { GanttTab } from './components/GanttTab'
import { MilestonesTab } from './components/MilestonesTab'
import { LayersTab } from './components/LayersTab'
import { downloadPlanHtml, exportPlanPdf } from './exportHtml'
import styles from './ImplPlanBuilder.module.css'

interface Props {
  planId: string
  initialState?: ImplPlanState
  onClose: () => void
}

const BRIEF_KEYS: (1 | 2 | 3)[] = [1, 2, 3]

export function ImplPlanBuilder({ planId, initialState, onClose }: Props) {
  const { loadPlan, savePlan } = useImplPlans()
  const [state, setState] = useState<ImplPlanState>(initialState ?? emptyPlanState())
  const [tab, setTab] = useState<PlanTabKey>('overview')
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [ready, setReady] = useState(!!initialState)
  const [exportOpen, setExportOpen] = useState(false)
  const [pdfBusy, setPdfBusy] = useState(false)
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

  const budget = useMemo(() => computeBudget(state), [state])

  // debounced auto-save (grand_total מתעדכן חי)
  useEffect(() => {
    if (!ready) return
    if (!mounted.current) { mounted.current = true; return }
    setSaveStatus('saving')
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(async () => {
      try {
        await savePlan(planId, state, { title: state.meta.title, grandTotal: budget.grand })
        setSaveStatus('saved')
      } catch { setSaveStatus('idle') }
    }, 500)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, ready])

  function patchMeta(p: Partial<ImplPlanState['meta']>) {
    setState(s => ({ ...s, meta: { ...s.meta, ...p } }))
  }
  function patchParam(p: Partial<ImplPlanState['params']>) {
    setState(s => ({ ...s, params: { ...s.params, ...p } }))
  }

  // ---- cloud / other ----
  function addCloudFixed() {
    setState(s => ({ ...s, cloud: { ...s.cloud, fixed: [...s.cloud.fixed, { id: `cf_${Date.now()}`, name: 'שירות ענן', usd: 0, fromM: 1, on: true, why: '' }] } }))
  }
  function updCloudFixed(id: string, patch: Partial<ImplPlanState['cloud']['fixed'][number]>) {
    setState(s => ({ ...s, cloud: { ...s.cloud, fixed: s.cloud.fixed.map(f => f.id === id ? { ...f, ...patch } : f) } }))
  }
  function rmCloudFixed(id: string) {
    setState(s => ({ ...s, cloud: { ...s.cloud, fixed: s.cloud.fixed.filter(f => f.id !== id) } }))
  }
  function addOther() {
    setState(s => ({ ...s, cloud: { ...s.cloud, other: [...s.cloud.other, { id: `oc_${Date.now()}`, name: 'עלות נוספת', val: 0, open: false, note: '' }] } }))
  }
  function updOther(id: string, patch: Partial<ImplPlanState['cloud']['other'][number]>) {
    setState(s => ({ ...s, cloud: { ...s.cloud, other: s.cloud.other.map(o => o.id === id ? { ...o, ...patch } : o) } }))
  }
  function rmOther(id: string) {
    setState(s => ({ ...s, cloud: { ...s.cloud, other: s.cloud.other.filter(o => o.id !== id) } }))
  }

  const saveLabel = saveStatus === 'saving' ? '💾 שומר…' : saveStatus === 'saved' ? '✓ נשמר' : ''
  const linesCount = state.productLines.length
  const activeBriefs = new Set(state.productLines.map(l => l.briefKey)).size
  const layerDist = layerDistribution(state)
  const cashflow = monthlyCashflow(state)
  const maxFlow = Math.max(1, ...cashflow)
  const highRisks = state.risks.filter(r => r.sev === 'high').length
  const msCount = state.gantt.filter(g => g.type === 'ms').length

  // ניווט אשף — מעבר רציף בין 6 הטאבים
  const tabIdx = PLAN_TABS.findIndex(t => t.key === tab)
  const isFirstStep = tabIdx === 0
  const isLastStep = tabIdx === PLAN_TABS.length - 1
  function goStep(delta: number) {
    const next = PLAN_TABS[tabIdx + delta]
    if (next) { setTab(next.key); window.scrollTo(0, 0) }
  }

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
                <span className={styles.betaTag}>BETA</span> {state.meta.ministry || 'ללא משרד'} · {state.meta.durationMonths} חודשי ספק · {fmtCompact(budget.grand)} כולל מע"מ
              </div>
            </div>
          </div>
          <div className={styles.tbActions}>
            {saveLabel && <span className={styles.save}>{saveLabel}</span>}
            <div className={styles.exportWrap}>
              <button className={`${styles.btn} ${styles.btnSoft}`} onClick={() => setExportOpen(o => !o)}>⬇ ייצוא</button>
              {exportOpen && (
                <div className={styles.exportMenu}>
                  <button className={styles.exportItem} onClick={() => { downloadPlanHtml(state); setExportOpen(false) }}>📄 HTML עצמאי</button>
                  <button className={styles.exportItem} disabled={pdfBusy}
                    onClick={async () => { setPdfBusy(true); try { await exportPlanPdf(state) } finally { setPdfBusy(false); setExportOpen(false) } }}>
                    {pdfBusy ? '🖨️ מכין PDF…' : '🖨️ PDF'}
                  </button>
                </div>
              )}
            </div>
            <button className={`${styles.btn} ${styles.btnGhost}`} onClick={onClose}>← התכניות שלי</button>
          </div>
        </div>
        <div className={styles.tabs}>
          {PLAN_TABS.map(t => {
            const cnt = t.key === 'brief' ? linesCount : null
            return (
              <button
                key={t.key}
                className={`${styles.tab} ${tab === t.key ? styles.tabOn : ''}`}
                onClick={() => { setTab(t.key); window.scrollTo(0, 0) }}
              >
                <span>{t.icon}</span>{t.label}
                {cnt != null && cnt > 0 && <span className={styles.cnt}>{cnt}</span>}
              </button>
            )
          })}
        </div>
      </div>

      <main className={styles.main}>
        {/* ===== OVERVIEW ===== */}
        {tab === 'overview' && (
          <div className={styles.stack}>
            <div className={styles.grid4}>
              <div className={styles.tile}>
                <div className={styles.tileK}>תקציב כולל (כולל מע"מ)</div>
                <div className={styles.tileV}>{fmtCompact(budget.grand)}</div>
                <div className={styles.tileD}>לפני מע"מ {fmtCompact(budget.preVat)}</div>
              </div>
              <div className={styles.tile}>
                <div className={styles.tileK}>משך</div>
                <div className={styles.tileV}>{state.meta.durationMonths} ח'</div>
                <div className={styles.tileD}>תחילה {state.meta.projectStart || '—'}</div>
              </div>
              <div className={styles.tile}>
                <div className={styles.tileK}>בריפים · שורות תוצר</div>
                <div className={styles.tileV}>{activeBriefs} · {linesCount}</div>
                <div className={styles.tileD}>ספקים {fmtCompact(budget.suppliersTotal)}</div>
              </div>
              <div className={styles.tile}>
                <div className={styles.tileK}>אבני דרך · סיכונים גבוהים</div>
                <div className={styles.tileV}>{msCount} · {highRisks}</div>
                <div className={styles.tileD}>יורחב בשלבים 3–4</div>
              </div>
            </div>

            <div className={styles.grid2}>
              <div className={styles.card}>
                <div className={styles.h2}>התפלגות לפי שכבה</div>
                {layerDist.length === 0 ? (
                  <div className={styles.note} style={{ marginTop: 8 }}>אין עדיין שורות תוצר. עבור ל"סופר בריף" כדי להתחיל.</div>
                ) : (
                  <>
                    <div className={styles.distBar}>
                      {layerDist.map(d => (
                        <div key={d.layer} title={`${LAYER_LABEL[d.layer] || d.layer} · ${fmtIls(d.total)}`}
                          style={{ flex: Math.max(1, d.total), background: LAYER_COLOR[d.layer] || '#94a3b8' }} />
                      ))}
                    </div>
                    <table className={styles.table}>
                      <tbody>
                        {layerDist.map(d => (
                          <tr key={d.layer}>
                            <td><span className={styles.sw} style={{ background: LAYER_COLOR[d.layer] || '#94a3b8' }} />{LAYER_LABEL[d.layer] || d.layer}</td>
                            <td className={styles.n}>{fmtIls(d.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
              </div>

              <div className={styles.card}>
                <div className={styles.h2}>הגדרות התכנית</div>
                <div className={styles.grid2in} style={{ marginTop: 10 }}>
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
            </div>
          </div>
        )}

        {/* ===== SUPER BRIEF ===== */}
        {tab === 'brief' && <SuperBriefTab state={state} setState={setState} planId={planId} />}

        {/* ===== BUDGET ===== */}
        {tab === 'budget' && (
          <div className={styles.stack}>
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
                <label className={styles.field}>שער $ (FX)
                  <input className={styles.input} type="number" min={0} step={0.01} value={state.params.fx}
                    onChange={e => patchParam({ fx: +e.target.value || 0 })} />
                </label>
                <label className={styles.field}>הנחת נימבוס % (ענן)
                  <input className={styles.input} type="number" min={0} max={100} value={state.params.nimbusDisc}
                    onChange={e => patchParam({ nimbusDisc: +e.target.value || 0 })} />
                </label>
              </div>
              <label className={styles.checkRow}>
                <input type="checkbox" checked={state.params.matchingOn}
                  onChange={e => patchParam({ matchingOn: e.target.checked })} />
                התאמת מחיר (מאצ'ינג)
                {state.params.matchingOn && (
                  <input className={styles.inputSm} type="number" min={0} max={100} value={state.params.matchingPct}
                    onChange={e => patchParam({ matchingPct: +e.target.value || 0 })} />
                )}
                {state.params.matchingOn && <span className={styles.note}>% הפחתה מהספקים</span>}
              </label>
            </div>

            <div className={styles.grid2}>
              <div className={styles.card}>
                <div className={styles.h2}>סיכום תקציב</div>
                <table className={styles.table} style={{ marginTop: 8 }}>
                  <tbody>
                    {BRIEF_KEYS.filter(bk => budget.perBrief[bk] > 0).map(bk => (
                      <tr key={bk}><td>בריף {bk}</td><td className={styles.n}>{fmtIls(budget.perBrief[bk])}</td></tr>
                    ))}
                    {budget.matchingAdj !== 0 && (
                      <tr><td>התאמת מחיר (מאצ'ינג)</td><td className={styles.n}>{fmtIls(budget.matchingAdj)}</td></tr>
                    )}
                    <tr><td>ריזרב / סיכון {state.params.riskPct}%</td><td className={styles.n}>{fmtIls(budget.risk)}</td></tr>
                    <tr className={styles.tot}><td>סה"כ ספקים</td><td className={styles.n}>{fmtIls(budget.suppliersTotal)}</td></tr>
                    {budget.cloudTotal > 0 && <tr><td>ענן + רישוי</td><td className={styles.n}>{fmtIls(budget.cloudTotal)}</td></tr>}
                    {budget.otherTotal > 0 && <tr><td>עלויות נוספות</td><td className={styles.n}>{fmtIls(budget.otherTotal)}</td></tr>}
                    <tr className={styles.tot}><td>סה"כ לפני מע"מ</td><td className={styles.n}>{fmtIls(budget.preVat)}</td></tr>
                    <tr><td>מע"מ {state.params.vat}%</td><td className={styles.n}>{fmtIls(budget.vat)}</td></tr>
                    <tr className={styles.tot}><td>סה"כ כולל מע"מ</td><td className={styles.n}>{fmtIls(budget.grand)}</td></tr>
                  </tbody>
                </table>
              </div>

              <div className={styles.card}>
                <div className={styles.h2}>תזרים חודשי (ספק)</div>
                <div className={styles.note} style={{ marginTop: 2 }}>לפי פריסת שורות התוצר על חודשי הפעילות.</div>
                <div className={styles.flow}>
                  {cashflow.map((v, m) => (
                    <div key={m} className={styles.flowCol} title={`חודש ${m}: ${fmtIls(v)}`}>
                      <div className={styles.flowBar} style={{ height: `${(v / maxFlow) * 100}%` }} />
                      <span className={styles.flowLbl}>{m}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* cloud + other editors */}
            <div className={styles.grid2}>
              <div className={styles.card}>
                <div className={styles.briefHead}>
                  <div className={styles.h2}>ענן ורישוי</div>
                  <button className={styles.chip} onClick={addCloudFixed}>➕ שירות</button>
                </div>
                <div className={styles.note}>עלות חודשית ב-$ · מומרת ב-₪ לפי FX, מוכפלת בחודשים הפעילים, אחרי הנחת נימבוס.</div>
                {state.cloud.fixed.length === 0 && <div className={styles.note} style={{ marginTop: 8 }}>אין שירותי ענן.</div>}
                {state.cloud.fixed.map(f => (
                  <div key={f.id} className={styles.miniRow}>
                    <input className={styles.input} value={f.name} onChange={e => updCloudFixed(f.id, { name: e.target.value })} placeholder="שם שירות" />
                    <label className={styles.miniF}>$/חודש
                      <input className={styles.inputSm} type="number" min={0} value={f.usd} onChange={e => updCloudFixed(f.id, { usd: +e.target.value || 0 })} />
                    </label>
                    <label className={styles.miniF}>מחודש
                      <input className={styles.inputSm} type="number" min={0} value={f.fromM} onChange={e => updCloudFixed(f.id, { fromM: +e.target.value || 0 })} />
                    </label>
                    <label className={styles.miniChk}><input type="checkbox" checked={f.on} onChange={e => updCloudFixed(f.id, { on: e.target.checked })} />פעיל</label>
                    <button className={styles.del} onClick={() => rmCloudFixed(f.id)}>✕</button>
                  </div>
                ))}
              </div>

              <div className={styles.card}>
                <div className={styles.briefHead}>
                  <div className={styles.h2}>עלויות נוספות</div>
                  <button className={styles.chip} onClick={addOther}>➕ עלות</button>
                </div>
                <div className={styles.note}>סכום חד-פעמי ב-₪ (חומרה, הדרכות, רכש ישיר וכו').</div>
                {state.cloud.other.length === 0 && <div className={styles.note} style={{ marginTop: 8 }}>אין עלויות נוספות.</div>}
                {state.cloud.other.map(o => (
                  <div key={o.id} className={styles.miniRow}>
                    <input className={styles.input} value={o.name} onChange={e => updOther(o.id, { name: e.target.value })} placeholder="שם" />
                    <label className={styles.miniF}>₪
                      <input className={styles.inputSm} type="number" min={0} value={o.val} onChange={e => updOther(o.id, { val: +e.target.value || 0 })} />
                    </label>
                    <button className={styles.del} onClick={() => rmOther(o.id)}>✕</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ===== GANTT & FTE ===== */}
        {tab === 'gantt' && <GanttTab state={state} setState={setState} />}

        {/* ===== MILESTONES & RISKS ===== */}
        {tab === 'milestones' && <MilestonesTab state={state} setState={setState} />}

        {/* ===== DATA LAYERS ===== */}
        {tab === 'layers' && <LayersTab state={state} setState={setState} />}

        {/* ===== ניווט אשף ===== */}
        <div className={styles.wizNav}>
          <button className={`${styles.btn} ${styles.btnGhost}`} disabled={isFirstStep} onClick={() => goStep(-1)}>
            → השלב הקודם
          </button>
          <span className={styles.wizStep}>
            שלב {tabIdx + 1} מתוך {PLAN_TABS.length} · {PLAN_TABS[tabIdx]?.label}
          </span>
          {isLastStep ? (
            <button className={styles.btn} onClick={onClose}>סיום ✓</button>
          ) : (
            <button className={styles.btn} onClick={() => goStep(1)}>השלב הבא ←</button>
          )}
        </div>
      </main>
    </div>
  )
}
