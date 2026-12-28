import { useRef } from 'react'
import type { AimlState } from './types'
import type { AimlDispatch } from './useAimlCalculator'
import { AIML_ITEMS, AIML_SIZE_LABELS } from './data'
import { AIML_SIZES, computeBreakdown, fmtCurrency, countSelected } from './calc'
import s from '../takam-calculator/TakamCalculator.module.css'
import aiml from './AimlCalculator.module.css'
import { RecruitNudge } from '../../components/RecruitNudge'

interface Props {
  state: AimlState
  dispatch: AimlDispatch
}

interface ResultRow {
  icon: string
  name: string
  sizeLabel: string
  baseQty: number
  extraQty: number
  unitPrice: number
  total: number
}

function buildRows(state: AimlState): ResultRow[] {
  const rows: ResultRow[] = []
  AIML_ITEMS.forEach(item => {
    const entry = state.entries[item.id]
    if (!entry?.checked) return
    AIML_SIZES.forEach(size => {
      const q = entry.qty[size]
      const qty = q ? q.base + q.extra : 0
      if (qty === 0) return
      rows.push({
        icon: item.icon,
        name: item.name,
        sizeLabel: AIML_SIZE_LABELS[size],
        baseQty: q.base,
        extraQty: q.extra,
        unitPrice: item.prices[size],
        total: qty * item.prices[size],
      })
    })
  })
  return rows
}

export function Step4AimlResults({ state, dispatch }: Props) {
  const rows = buildRows(state)
  const b = computeBreakdown(state, AIML_ITEMS)
  const printRef = useRef<HTMLDivElement>(null)

  function bumpRisk(delta: number) {
    dispatch({ type: 'SET_RISK_PCT', payload: state.riskPct + delta })
  }
  function bumpMatching(delta: number) {
    dispatch({ type: 'SET_MATCHING_PCT', payload: state.matchingPct + delta })
  }

  async function downloadPDF() {
    if (!printRef.current) return
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const html2pdf = (await import('html2pdf.js' as any)).default
    html2pdf().set({
      margin: 10,
      filename: `aiml-${state.project.name || 'report'}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    }).from(printRef.current).save()
  }

  async function downloadExcel() {
    const XLSX = await import('xlsx')
    const aoa: (string | number)[][] = [
      ['מחשבון תוצרי AI/ML — סעיף 3.16'],
      ['פרויקט', state.project.name || ''],
      ['משרד', state.project.ministry || ''],
      [],
      ['תוצר', 'גודל', 'כמות בסיס', 'כמות נוספת', 'מחיר ליחידה (₪)', 'סה"כ (₪)'],
      ...rows.map(r => [r.name, r.sizeLabel, r.baseQty, r.extraQty, r.unitPrice, r.total]),
      [],
      ['סכום בסיס', '', '', '', '', Math.round(b.subtotal)],
    ]
    if (state.matchingOn && b.matchingDelta > 0) {
      aoa.push([`מאצ'ינג (${state.matchingPct}%)`, '', '', '', '', Math.round(b.matchingDelta)])
    }
    if (b.riskDelta > 0) {
      aoa.push([`תוספת סיכון (${state.riskPct}%)`, '', '', '', '', Math.round(b.riskDelta)])
    }
    aoa.push(
      ['סה"כ לפני מע"מ', '', '', '', '', Math.round(b.beforeVat)],
      ['מע"מ (18%)', '', '', '', '', Math.round(b.vat)],
      ['סה"כ כולל מע"מ', '', '', '', '', Math.round(b.withVat)],
      [`פריסה ל-${state.period} חודשים`, '', '', '', '', Math.round(b.perMonth)],
    )
    const ws = XLSX.utils.aoa_to_sheet(aoa)
    ws['!cols'] = [{ wch: 40 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 16 }, { wch: 16 }]
    const wb = XLSX.utils.book_new()
    wb.Workbook = { Views: [{ RTL: true }] }
    XLSX.utils.book_append_sheet(wb, ws, 'AI-ML')
    XLSX.writeFile(wb, `aiml-${state.project.name || 'report'}.xlsx`)
  }

  return (
    <div ref={printRef}>
    <div className={s.twoCol}>
      {/* LEFT: detailed breakdown */}
      <div className={s.leftPanel}>
        <div className={s.stepHeader}>
          <h2>תוצאות החישוב</h2>
          <p>פירוט מלא לפי תוצרים, גדלים וכמויות — סעיף 3.16</p>
        </div>

        <div className={s.panel}>
          <div className={s.panelHeader}>
            <h3 className={s.panelTitle}>פירוט תוצרי AI/ML</h3>
            <button
              className={s.editBtn}
              onClick={() => dispatch({ type: 'GO_STEP', payload: 3 })}
            >
              ערוך
            </button>
          </div>

          {rows.length === 0 ? (
            <div className={s.emptyMsg}>לא נבחרו תוצרים</div>
          ) : (
            <div className={s.tableWrap}>
              <table className={s.dataTable}>
                <thead>
                  <tr>
                    <th>תוצר</th>
                    <th>גודל</th>
                    <th>כמות בסיס</th>
                    <th>כמות נוספת</th>
                    <th>מחיר ליחידה</th>
                    <th>סה"כ</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td>{r.icon} {r.name}</td>
                      <td>
                        <span className={s.levelBadge}>{r.sizeLabel}</span>
                      </td>
                      <td>{r.baseQty}</td>
                      <td>{r.extraQty > 0 ? `+${r.extraQty}` : '—'}</td>
                      <td>{fmtCurrency(r.unitPrice)}</td>
                      <td className={s.costCell}>{fmtCurrency(r.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Matching + Risk controls */}
        <div className={s.panel}>
          <div className={s.panelHeader}>
            <h3 className={s.panelTitle}>תוספות חישוב</h3>
          </div>

          <div className={s.controlsGrid}>
            <div className={s.toggleRow}>
              <div className={s.toggleInfo}>
                <span className={s.toggleName}>מאצ'ינג מערך</span>
                <span className={s.toggleSub}>תוספת אחוז לכיסוי תקורות / רכש משלים</span>
              </div>
              <button
                type="button"
                className={`${s.sw} ${state.matchingOn ? s.swOn : ''}`}
                onClick={() => dispatch({ type: 'TOGGLE_MATCHING' })}
                aria-label="הפעל מאצ'ינג"
              />
            </div>

            {state.matchingOn && (
              <div className={s.controlItem}>
                <span className={s.controlLabel}>אחוז מאצ'ינג</span>
                <div className={s.pctStepper}>
                  <button className={s.stepBtn} onClick={() => bumpMatching(-5)} aria-label="הפחת">−</button>
                  <div className={s.pctInputWrap}>
                    <input
                      className={s.pctInput}
                      type="number"
                      min={0}
                      max={100}
                      value={state.matchingPct}
                      onChange={e => dispatch({ type: 'SET_MATCHING_PCT', payload: +e.target.value || 0 })}
                    />
                    <span className={s.pctSign}>%</span>
                  </div>
                  <button className={s.stepBtn} onClick={() => bumpMatching(5)} aria-label="הוסף">+</button>
                </div>
              </div>
            )}

            <div className={s.controlItem}>
              <span className={s.controlLabel}>תוספת סיכון</span>
              <div className={s.pctStepper}>
                <button className={s.stepBtn} onClick={() => bumpRisk(-5)} aria-label="הפחת">−</button>
                <div className={s.pctInputWrap}>
                  <input
                    className={s.pctInput}
                    type="number"
                    min={0}
                    max={100}
                    value={state.riskPct}
                    onChange={e => dispatch({ type: 'SET_RISK_PCT', payload: +e.target.value || 0 })}
                  />
                  <span className={s.pctSign}>%</span>
                </div>
                <button className={s.stepBtn} onClick={() => bumpRisk(5)} aria-label="הוסף">+</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT: summary card */}
      <div className={s.rightPanel}>
        <div className={s.summaryCard}>
          <div className={s.summaryTitle}>סה"כ עלות הפרויקט</div>
          <div className={s.summaryGrand}>{fmtCurrency(b.beforeVat)}</div>

          <div className={s.summaryBreakdown}>
            <div className={s.summaryRow}>
              <span>תוצרים נבחרים</span>
              <span>{countSelected(state)}</span>
            </div>
            <div className={s.summaryRow}>
              <span>סכום בסיס</span>
              <span>{fmtCurrency(b.subtotal)}</span>
            </div>
            {state.matchingOn && b.matchingDelta > 0 && (
              <div className={s.summaryRow}>
                <span>מאצ'ינג ({state.matchingPct}%)</span>
                <span>+{fmtCurrency(b.matchingDelta)}</span>
              </div>
            )}
            {b.riskDelta > 0 && (
              <div className={s.summaryRow}>
                <span>סיכון ({state.riskPct}%)</span>
                <span>+{fmtCurrency(b.riskDelta)}</span>
              </div>
            )}
            <div className={s.summaryRow}>
              <span>פריסה ל-{state.period} חודשים</span>
              <span>{fmtCurrency(b.perMonth)} / חודש</span>
            </div>
          </div>

          <div className={s.summaryDivider} />

          <div className={s.summaryVAT}>
            <span>מע"מ (18%)</span>
            <span>{fmtCurrency(b.vat)}</span>
          </div>
          <div className={s.summaryTotal}>
            <span>סה"כ כולל מע"מ</span>
            <span>{fmtCurrency(b.withVat)}</span>
          </div>

          {state.budgetTarget > 0 && (
            <div className={aiml.budgetBlock} style={{ marginBottom: 16 }}>
              <div className={aiml.budgetBarWrap}>
                <div
                  className={`${aiml.budgetBarFill} ${
                    b.beforeVat > state.budgetTarget
                      ? aiml.budgetOver
                      : (b.beforeVat / state.budgetTarget) * 100 > 85
                        ? aiml.budgetWarn
                        : ''
                  }`}
                  style={{ width: `${Math.min(100, (b.beforeVat / state.budgetTarget) * 100)}%` }}
                />
              </div>
              <div className={aiml.budgetStatus}>
                {b.beforeVat > state.budgetTarget
                  ? `⚠ חריגה של ${fmtCurrency(b.beforeVat - state.budgetTarget)} מהתקציב (${fmtCurrency(state.budgetTarget)})`
                  : `✓ בתקציב — נותרו ${fmtCurrency(state.budgetTarget - b.beforeVat)} מתוך ${fmtCurrency(state.budgetTarget)}`}
              </div>
            </div>
          )}

          <div className={s.summaryActions} data-html2canvas-ignore>
            <button className={s.summaryBtn} onClick={downloadPDF}>📥 ייצוא PDF</button>
            <button className={s.summaryBtn} onClick={downloadExcel}>📊 ייצוא Excel</button>
            <button
              className={s.summaryBtn}
              onClick={() => dispatch({ type: 'GO_STEP', payload: 3 })}
            >
              ערוך גדלים וכמויות
            </button>
            <button
              className={s.summaryBtnGhost}
              onClick={() => {
                if (confirm('לאפס את כל הבחירות?')) {
                  dispatch({ type: 'RESET' })
                  dispatch({ type: 'GO_STEP', payload: 1 })
                }
              }}
            >
              חישוב חדש
            </button>
          </div>
        </div>
      </div>
    </div>

    <RecruitNudge source="aiml" prefill={{
      title: state.project.name,
      ministry: state.project.ministry,
      sourceKind: 'aiml',
      sourceId: state.calculationId,
      sourceLabel: `חישוב AI/ML: ${state.project.name || 'ללא שם'}`,
    }} />
    </div>
  )
}
