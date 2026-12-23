import type { Dispatch, SetStateAction } from 'react'
import type { ImplPlanState, GanttRow, RiskRow, DependencyRow, RiskSeverity } from '../types'
import styles from '../ImplPlanBuilder.module.css'

interface Props {
  state: ImplPlanState
  setState: Dispatch<SetStateAction<ImplPlanState>>
}

const SEV_LABEL: Record<RiskSeverity, string> = { low: 'נמוך', medium: 'בינוני', high: 'גבוה' }
const SEV_CLASS: Record<RiskSeverity, string> = { low: styles.pillGood, medium: styles.pillWarn, high: styles.pillBad }

export function MilestonesTab({ state, setState }: Props) {
  const milestones = state.gantt.filter(g => g.type === 'ms')

  // ---- milestones (gantt ms rows) ----
  function addMilestone() {
    const row: GanttRow = {
      type: 'ms', id: `g_${Date.now()}`, name: 'אבן דרך', s: 1, e: 1,
      owner: '', exe: '', layer: 'mgmt', dep: [], crit: false, open: null, gate: '',
    }
    setState(s => ({ ...s, gantt: [...s.gantt, row] }))
  }
  function updMs(id: string, patch: Partial<GanttRow>) {
    setState(s => ({ ...s, gantt: s.gantt.map(g => g.id === id ? { ...g, ...patch } : g) }))
  }
  function rmMs(id: string) {
    setState(s => ({ ...s, gantt: s.gantt.filter(g => g.id !== id) }))
  }

  // ---- risks ----
  function addRisk() {
    setState(s => ({ ...s, risks: [...s.risks, { id: `rk_${Date.now()}`, title: 'סיכון חדש', sev: 'medium', mitigation: '' }] }))
  }
  function updRisk(id: string, patch: Partial<RiskRow>) {
    setState(s => ({ ...s, risks: s.risks.map(r => r.id === id ? { ...r, ...patch } : r) }))
  }
  function rmRisk(id: string) {
    setState(s => ({ ...s, risks: s.risks.filter(r => r.id !== id) }))
  }

  // ---- dependencies ----
  function addDep() {
    setState(s => ({ ...s, dependencies: [...s.dependencies, { id: `dp_${Date.now()}`, from: '', to: '', what: '' }] }))
  }
  function updDep(id: string, patch: Partial<DependencyRow>) {
    setState(s => ({ ...s, dependencies: s.dependencies.map(d => d.id === id ? { ...d, ...patch } : d) }))
  }
  function rmDep(id: string) {
    setState(s => ({ ...s, dependencies: s.dependencies.filter(d => d.id !== id) }))
  }

  return (
    <div className={styles.stack}>
      <div className={styles.imp}>🎯 אבני דרך נגזרות מרכיבי "אבן דרך" שבגאנט — כאן מגדירים את תנאי המעבר לכל אחת. מטריצת הסיכונים והתלויות מנהלים את הסיכון לאורך ההליך.</div>

      {/* ===== milestones ===== */}
      <div className={styles.card}>
        <div className={styles.briefHead}>
          <div className={styles.h2}>אבני דרך</div>
          <button className={styles.chip} onClick={addMilestone}>➕ אבן דרך</button>
        </div>
        {milestones.length === 0 ? (
          <div className={styles.note} style={{ marginTop: 8 }}>אין אבני דרך. הוסף כאן או בטאב הגאנט.</div>
        ) : (
          <div className={styles.scroll}>
            <table className={styles.table} style={{ minWidth: 560 }}>
              <thead>
                <tr>
                  <th className={styles.thL}>אבן דרך</th>
                  <th className={styles.thL} style={{ width: 90 }}>חודש</th>
                  <th className={styles.thL}>תנאי מעבר</th>
                  <th className={styles.thL} style={{ width: 40 }} />
                </tr>
              </thead>
              <tbody>
                {milestones.map(m => (
                  <tr key={m.id}>
                    <td><span className={styles.dia}>◆</span> <input className={styles.inputCell} value={m.name} onChange={e => updMs(m.id, { name: e.target.value })} /></td>
                    <td><input className={styles.inputTiny} type="number" min={0} value={m.s} onChange={e => updMs(m.id, { s: +e.target.value || 0 })} /></td>
                    <td><input className={styles.inputCell} value={m.gate ?? ''} onChange={e => updMs(m.id, { gate: e.target.value })} placeholder="מה נדרש כדי לעבור?" /></td>
                    <td><button className={styles.del} onClick={() => rmMs(m.id)}>✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className={styles.grid2}>
        {/* ===== risks ===== */}
        <div className={styles.card}>
          <div className={styles.briefHead}>
            <div className={styles.h2}>מטריצת סיכונים</div>
            <button className={styles.chip} onClick={addRisk}>➕ סיכון</button>
          </div>
          {state.risks.length === 0 ? (
            <div className={styles.note} style={{ marginTop: 8 }}>אין סיכונים מתועדים.</div>
          ) : (
            <div className={styles.scroll}>
              <table className={styles.table} style={{ minWidth: 420 }}>
                <thead>
                  <tr><th className={styles.thL}>סיכון</th><th className={styles.thL} style={{ width: 100 }}>חומרה</th><th className={styles.thL}>מענה</th><th className={styles.thL} style={{ width: 40 }} /></tr>
                </thead>
                <tbody>
                  {state.risks.map(r => (
                    <tr key={r.id}>
                      <td><input className={styles.inputCell} value={r.title} onChange={e => updRisk(r.id, { title: e.target.value })} /></td>
                      <td>
                        <select className={`${styles.sevSel} ${SEV_CLASS[r.sev]}`} value={r.sev} onChange={e => updRisk(r.id, { sev: e.target.value as RiskSeverity })}>
                          {(['high', 'medium', 'low'] as RiskSeverity[]).map(s => <option key={s} value={s}>{SEV_LABEL[s]}</option>)}
                        </select>
                      </td>
                      <td><input className={styles.inputCell} value={r.mitigation} onChange={e => updRisk(r.id, { mitigation: e.target.value })} placeholder="דרך התמודדות" /></td>
                      <td><button className={styles.del} onClick={() => rmRisk(r.id)}>✕</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ===== dependencies ===== */}
        <div className={styles.card}>
          <div className={styles.briefHead}>
            <div className={styles.h2}>תלויות בין-בריפים</div>
            <button className={styles.chip} onClick={addDep}>➕ תלות</button>
          </div>
          {state.dependencies.length === 0 ? (
            <div className={styles.note} style={{ marginTop: 8 }}>אין תלויות מתועדות.</div>
          ) : (
            <div className={styles.scroll}>
              <table className={styles.table} style={{ minWidth: 420 }}>
                <thead>
                  <tr><th className={styles.thL} style={{ width: 90 }}>מ-</th><th className={styles.thL} style={{ width: 90 }}>אל</th><th className={styles.thL}>מה עובר</th><th className={styles.thL} style={{ width: 40 }} /></tr>
                </thead>
                <tbody>
                  {state.dependencies.map(d => (
                    <tr key={d.id}>
                      <td><input className={styles.inputCell} value={d.from} onChange={e => updDep(d.id, { from: e.target.value })} placeholder="בריף 2" /></td>
                      <td><input className={styles.inputCell} value={d.to} onChange={e => updDep(d.id, { to: e.target.value })} placeholder="בריף 1" /></td>
                      <td><input className={styles.inputCell} value={d.what} onChange={e => updDep(d.id, { what: e.target.value })} placeholder="מה עובר ביניהם" /></td>
                      <td><button className={styles.del} onClick={() => rmDep(d.id)}>✕</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
