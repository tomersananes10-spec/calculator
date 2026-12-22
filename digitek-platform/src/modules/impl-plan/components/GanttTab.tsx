import type { Dispatch, SetStateAction } from 'react'
import type { ImplPlanState, GanttRow, GanttRowType, RoleLine } from '../types'
import { PLAN_LAYERS, LAYER_COLOR } from '../types'
import { fteTotals, resizeArray } from '../calc'
import { ROLES_DATA, LEVEL_LABELS, levelsForRole, priceForLine } from '../catalog'
import styles from '../ImplPlanBuilder.module.css'

interface Props {
  state: ImplPlanState
  setState: Dispatch<SetStateAction<ImplPlanState>>
}

const ROW_ICON: Record<GanttRowType, string> = { group: '📂', task: '▭', ms: '◆' }

export function GanttTab({ state, setState }: Props) {
  const n = state.meta.durationMonths
  const months = Array.from({ length: n + 1 }, (_, i) => i) // 0..n
  const totals = fteTotals(state)
  const maxFte = Math.max(1, ...totals)

  // ---- gantt rows ----
  function addGantt(type: GanttRowType) {
    const row: GanttRow = {
      type, id: `g_${Date.now()}_${Math.round(state.gantt.length)}`,
      name: type === 'group' ? 'שלב חדש' : type === 'ms' ? 'אבן דרך' : 'משימה',
      s: 1, e: type === 'ms' ? 1 : 3, owner: '', exe: '', layer: 'l3',
      dep: [], crit: false, open: null, gate: type === 'ms' ? '' : null,
    }
    setState(s => ({ ...s, gantt: [...s.gantt, row] }))
  }
  function updGantt(id: string, patch: Partial<GanttRow>) {
    setState(s => ({ ...s, gantt: s.gantt.map(g => g.id === id ? { ...g, ...patch } : g) }))
  }
  function rmGantt(id: string) {
    setState(s => ({ ...s, gantt: s.gantt.filter(g => g.id !== id) }))
  }

  // ---- roles / FTE ----
  function addRole() {
    const role = ROLES_DATA.find(r => r.id === '2.1') ?? ROLES_DATA[0]
    const level = levelsForRole(role.id)[0]
    const line: RoleLine = {
      id: `r_${Date.now()}`, roleId: role.id, code: role.id, name: role.name,
      level, rate: priceForLine('takam', role.id, 'medium', level, state.params.hoursPerMonth) / state.params.hoursPerMonth,
      layer: 'mgmt', fte: new Array(n + 1).fill(0),
    }
    setState(s => ({ ...s, roles: [...s.roles, line] }))
  }
  function updRole(id: string, patch: Partial<RoleLine>) {
    setState(s => ({ ...s, roles: s.roles.map(r => r.id === id ? { ...r, ...patch } : r) }))
  }
  function setFte(id: string, month: number, val: number) {
    setState(s => ({
      ...s,
      roles: s.roles.map(r => {
        if (r.id !== id) return r
        const fte = resizeArray(r.fte, n + 1)
        fte[month] = val
        return { ...r, fte }
      }),
    }))
  }
  function rmRole(id: string) {
    setState(s => ({ ...s, roles: s.roles.filter(r => r.id !== id) }))
  }

  return (
    <div className={styles.stack}>
      <div className={styles.imp}>📅 בנה את ציר הזמן: שלבים, משימות ואבני דרך לאורך {n} חודשי הספק. ה-heatmap למטה הוא רפרנס תקני כוח אדם בלבד.</div>

      {/* ===== gantt editor + chart ===== */}
      <div className={styles.card}>
        <div className={styles.briefHead}>
          <div className={styles.h2}>גאנט — שלב הכנה (0) + {n} חודשי ספק</div>
          <div className={styles.addMenu}>
            <button className={styles.chip} onClick={() => addGantt('group')}>➕ שלב</button>
            <button className={styles.chip} onClick={() => addGantt('task')}>➕ משימה</button>
            <button className={styles.chip} onClick={() => addGantt('ms')}>➕ אבן דרך</button>
          </div>
        </div>
        <div className={styles.note} style={{ margin: '4px 0 10px' }}><span className={styles.crit}>▲</span> נתיב קריטי · ◆ אבן דרך · הבר נצבע לפי שכבה</div>

        {state.gantt.length === 0 ? (
          <div className={styles.note}>אין עדיין רכיבים בגאנט. הוסף שלב או משימה.</div>
        ) : (
          <div className={styles.scroll}>
            <table className={styles.gantt}>
              <thead>
                <tr>
                  <th className={styles.gLbl}>רכיב</th>
                  {months.map(m => <th key={m} className={styles.gM}>{m}</th>)}
                </tr>
              </thead>
              <tbody>
                {state.gantt.map(g => (
                  <GanttRowView key={g.id} row={g} months={months}
                    onChange={p => updGantt(g.id, p)} onRemove={() => rmGantt(g.id)} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ===== FTE heatmap ===== */}
      <div className={styles.card}>
        <div className={styles.briefHead}>
          <div className={styles.h2}>תקני כוח אדם — heatmap (FTE לחודש)</div>
          <button className={styles.chip} onClick={addRole}>➕ תפקיד</button>
        </div>
        <div className={styles.note} style={{ margin: '4px 0 10px' }}>רפרנס בלבד · 1.0 = משרה מלאה ({state.params.hoursPerMonth} ש')</div>

        {state.roles.length === 0 ? (
          <div className={styles.note}>אין עדיין תפקידים. הוסף תפקיד כדי לפרוס תקנים.</div>
        ) : (
          <div className={styles.scroll}>
            <table className={styles.heat}>
              <thead>
                <tr>
                  <th className={styles.gLbl}>תפקיד</th>
                  {months.map(m => <th key={m} className={styles.gM}>{m}</th>)}
                  <th className={styles.gM}>✕</th>
                </tr>
              </thead>
              <tbody>
                {state.roles.map(r => {
                  const fte = resizeArray(r.fte, n + 1)
                  const color = LAYER_COLOR[r.layer] || '#1e40af'
                  return (
                    <tr key={r.id}>
                      <td className={styles.gLbl}>
                        <select className={styles.inputSm} value={r.roleId}
                          onChange={e => {
                            const role = ROLES_DATA.find(x => x.id === e.target.value)
                            updRole(r.id, { roleId: e.target.value, code: e.target.value, name: role?.name ?? '', level: levelsForRole(e.target.value)[0] })
                          }}>
                          {ROLES_DATA.map(x => <option key={x.id} value={x.id}>{x.id} · {x.name}</option>)}
                        </select>
                        <div className={styles.roleCtl}>
                          <select className={styles.inputTiny} value={r.level} onChange={e => updRole(r.id, { level: e.target.value })}>
                            {levelsForRole(r.roleId).map(lv => <option key={lv} value={lv}>{LEVEL_LABELS[lv]}</option>)}
                          </select>
                          <select className={styles.inputSm} value={r.layer} onChange={e => updRole(r.id, { layer: e.target.value })}>
                            {PLAN_LAYERS.map(l => <option key={l.key} value={l.key}>{l.label}</option>)}
                          </select>
                        </div>
                      </td>
                      {months.map(m => {
                        const v = fte[m] || 0
                        const alpha = Math.min(1, v / 2)
                        return (
                          <td key={m} className={styles.heatCell} style={v > 0 ? { background: hexA(color, 0.15 + alpha * 0.75), color: alpha > 0.5 ? '#fff' : 'inherit' } : undefined}>
                            <input className={styles.heatInput} type="number" min={0} step={0.25} value={v || ''}
                              onChange={e => setFte(r.id, m, Math.max(0, +e.target.value || 0))} />
                          </td>
                        )
                      })}
                      <td className={styles.gM}><button className={styles.del} onClick={() => rmRole(r.id)}>✕</button></td>
                    </tr>
                  )
                })}
                <tr className={styles.tot}>
                  <td className={styles.gLbl}>סה"כ FTE</td>
                  {totals.map((t, m) => <td key={m} className={styles.gM}>{t || ''}</td>)}
                  <td className={styles.gM} />
                </tr>
              </tbody>
            </table>
          </div>
        )}
        {state.roles.length > 0 && (
          <div className={styles.note} style={{ marginTop: 8 }}>שיא תקינה: {maxFte} FTE</div>
        )}
      </div>
    </div>
  )
}

// ---- single gantt row ----
function GanttRowView({ row, months, onChange, onRemove }: {
  row: GanttRow
  months: number[]
  onChange: (p: Partial<GanttRow>) => void
  onRemove: () => void
}) {
  const color = LAYER_COLOR[row.layer] || '#1e40af'

  if (row.type === 'group') {
    return (
      <tr className={styles.grp}>
        <td className={styles.gLbl}>
          <span className={styles.rowIc}>{ROW_ICON.group}</span>
          <input className={styles.input} value={row.name} onChange={e => onChange({ name: e.target.value })} />
        </td>
        <td className={styles.gM} colSpan={months.length}>
          <button className={styles.del} onClick={onRemove} style={{ float: 'left' }}>✕</button>
        </td>
      </tr>
    )
  }

  const isMs = row.type === 'ms'
  return (
    <tr>
      <td className={styles.gLbl}>
        <div className={styles.gRowCtl}>
          {!isMs && (
            <button className={`${styles.critBtn} ${row.crit ? styles.critOn : ''}`} title="נתיב קריטי"
              onClick={() => onChange({ crit: !row.crit })}>▲</button>
          )}
          {isMs && <span className={styles.rowIc}>◆</span>}
          <input className={styles.input} value={row.name} onChange={e => onChange({ name: e.target.value })} />
          <select className={styles.inputTiny} value={row.layer} onChange={e => onChange({ layer: e.target.value })} title="שכבה">
            {PLAN_LAYERS.map(l => <option key={l.key} value={l.key}>{l.label}</option>)}
          </select>
          <label className={styles.mLbl}>{isMs ? 'חודש' : 'מ'}<input className={styles.inputTiny} type="number" min={0} value={row.s} onChange={e => onChange({ s: +e.target.value || 0 })} /></label>
          {!isMs && <label className={styles.mLbl}>עד<input className={styles.inputTiny} type="number" min={0} value={row.e} onChange={e => onChange({ e: +e.target.value || 0 })} /></label>}
          <button className={styles.del} onClick={onRemove}>✕</button>
        </div>
      </td>
      {months.map(m => {
        if (isMs) {
          return <td key={m} className={styles.gM}>{m === row.s ? <span className={styles.dia}>◆</span> : null}</td>
        }
        const inSpan = m >= row.s && m <= Math.max(row.s, row.e)
        return (
          <td key={m} className={styles.gM}>
            {inSpan && <div className={styles.bar} style={{ background: color }} />}
          </td>
        )
      })}
    </tr>
  )
}

// hex + alpha → rgba
function hexA(hex: string, a: number): string {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return `rgba(${r},${g},${b},${a})`
}
