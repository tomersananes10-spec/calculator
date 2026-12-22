import type { Dispatch, SetStateAction } from 'react'
import type { ImplPlanState, DataLayerTier } from '../types'
import { LAYER_COLOR } from '../types'
import { layerDistribution, fmtIls } from '../calc'
import { seedDataLayers } from '../catalog'
import styles from '../ImplPlanBuilder.module.css'

interface Props {
  state: ImplPlanState
  setState: Dispatch<SetStateAction<ImplPlanState>>
}

export function LayersTab({ state, setState }: Props) {
  const tiers = state.dataLayers
  const dist = layerDistribution(state)
  const costByLayer = new Map(dist.map(d => [d.layer, d.total]))

  function loadTemplate() {
    setState(s => ({ ...s, dataLayers: seedDataLayers() }))
  }
  function addTier() {
    setState(s => ({
      ...s,
      dataLayers: [...s.dataLayers, {
        id: `tier_${Date.now()}`, key: 'other', title: 'שכבה חדשה',
        accountable: '', builder: '', flow: '', note: '',
      }],
    }))
  }
  function updTier(id: string, patch: Partial<DataLayerTier>) {
    setState(s => ({ ...s, dataLayers: s.dataLayers.map(t => t.id === id ? { ...t, ...patch } : t) }))
  }
  function rmTier(id: string) {
    setState(s => ({ ...s, dataLayers: s.dataLayers.filter(t => t.id !== id) }))
  }
  function move(id: string, dir: -1 | 1) {
    setState(s => {
      const arr = [...s.dataLayers]
      const i = arr.findIndex(t => t.id === id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= arr.length) return s
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
      return { ...s, dataLayers: arr }
    })
  }

  return (
    <div className={styles.stack}>
      <div className={styles.imp}>🗂️ תצוגת שכבות הנתונים — מי אחראי, מי בונה ומה עובר בין שכבה לשכבה. העלות מחושבת אוטומטית מהשכבה שהוקצתה לשורות התוצר בסופר-בריף.</div>

      {tiers.length === 0 ? (
        <div className={styles.card}>
          <div className={styles.ph}>
            <div className={styles.phIc}>🗂️</div>
            <div className={styles.phTitle}>אין עדיין שכבות</div>
            <div className={styles.note} style={{ marginTop: 6, maxWidth: '44ch', marginInline: 'auto' }}>
              טען תבנית שכבתית (אפליקציה → סמנטית → אגם → תשתית) ועבור לעריכה, או התחל מריק.
            </div>
            <div className={styles.addMenu} style={{ justifyContent: 'center', marginTop: 14 }}>
              <button className={`${styles.btn} ${styles.btnSoft}`} onClick={loadTemplate}>📋 טען תבנית</button>
              <button className={styles.chip} onClick={addTier}>➕ שכבה ריקה</button>
            </div>
          </div>
        </div>
      ) : (
        <div className={styles.card}>
          <div className={styles.briefHead}>
            <div className={styles.h2}>שכבות הנתונים</div>
            <button className={styles.chip} onClick={addTier}>➕ שכבה</button>
          </div>
          <div style={{ marginTop: 12 }}>
            {tiers.map((t, i) => {
              const cost = costByLayer.get(t.key) || 0
              const color = LAYER_COLOR[t.key] || '#94a3b8'
              return (
                <div key={t.id}>
                  {i > 0 && <div className={styles.flowArr}>↑ {tiers[i - 1].flow || 'זרימה לשכבה מעל'}</div>}
                  <div className={styles.tier} style={{ borderInlineStartColor: color }}>
                    <div className={styles.tierHead}>
                      <input className={styles.tierTitle} value={t.title} onChange={e => updTier(t.id, { title: e.target.value })} />
                      <div className={styles.tierRight}>
                        {cost > 0 && <span className={styles.tierCost}>{fmtIls(cost)}</span>}
                        <button className={styles.del} onClick={() => move(t.id, 1)} title="מטה">↓</button>
                        <button className={styles.del} onClick={() => move(t.id, -1)} title="מעלה">↑</button>
                        <button className={styles.del} onClick={() => rmTier(t.id)}>✕</button>
                      </div>
                    </div>
                    <div className={styles.tierCols}>
                      <label className={styles.tierBox}><b>אחראי</b>
                        <input className={styles.inputCell} value={t.accountable} onChange={e => updTier(t.id, { accountable: e.target.value })} placeholder="מי אחראי" />
                      </label>
                      <label className={styles.tierBox}><b>מי בונה</b>
                        <input className={styles.inputCell} value={t.builder} onChange={e => updTier(t.id, { builder: e.target.value })} placeholder="ספק / גורם" />
                      </label>
                      <label className={styles.tierBox}><b>מה עובר לשכבה מעל</b>
                        <input className={styles.inputCell} value={t.flow} onChange={e => updTier(t.id, { flow: e.target.value })} placeholder="מה זורם למעלה" />
                      </label>
                      <label className={styles.tierBox}><b>הערה</b>
                        <input className={styles.inputCell} value={t.note} onChange={e => updTier(t.id, { note: e.target.value })} placeholder="אבן דרך / תכולה" />
                      </label>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          <div className={styles.note} style={{ marginTop: 10 }}>הסדר מלמעלה למטה = מהשכבה הגבוהה (משתמש) לנמוכה (תשתית). העלות פר שכבה נגזרת משיוך השכבה בשורות התוצר.</div>
        </div>
      )}
    </div>
  )
}
