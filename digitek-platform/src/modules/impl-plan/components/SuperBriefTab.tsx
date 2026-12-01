import { useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import {
  PLAN_LAYERS, SIZE_LABELS, SOURCE_LABELS, emptyBriefSlots,
} from '../types'
import type { ImplPlanState, ProductLine, LineSource, PlanSize, BriefSlot, BriefSourceType } from '../types'
import { lineTotal, fmtIls } from '../calc'
import {
  ROLES_DATA, LEVEL_LABELS, AIML_ITEMS, levelsForRole, priceForLine, makeLine, unitLabel,
} from '../catalog'
import { fetchSavedBriefs, uploadBriefDoc } from '../briefSources'
import type { SavedBrief } from '../briefSources'
import styles from '../ImplPlanBuilder.module.css'

interface Props {
  state: ImplPlanState
  setState: Dispatch<SetStateAction<ImplPlanState>>
  planId: string
}

const BRIEF_KEYS: (1 | 2 | 3)[] = [1, 2, 3]

function slotMeta(slot: BriefSlot): { icon: string; title: string; meta: string } | null {
  if (!slot.source) return null
  if (slot.source === 'generator') return { icon: '📄', title: slot.title || 'בריף', meta: `יובא ממחולל הבריפים${slot.cluster ? ` · אשכול ${slot.cluster}` : ''}` }
  if (slot.source === 'upload') return { icon: '📎', title: slot.docName || slot.title || 'קובץ', meta: `קובץ שהועלה${slot.cluster ? ` · אשכול ${slot.cluster}` : ''}` }
  return { icon: '✨', title: slot.kind === 'super' ? 'סופר בריף (חדש)' : 'בריף רגיל (חדש)', meta: slot.kind === 'super' ? 'מאגד כמה תתי-נושאים' : 'ממוקד לנושא אחד' }
}

export function SuperBriefTab({ state, setState, planId }: Props) {
  const slots = state.briefSlots ?? emptyBriefSlots()
  const [openSrc, setOpenSrc] = useState<{ slot: number; src: BriefSourceType } | null>(null)
  const [saved, setSaved] = useState<SavedBrief[] | null>(null)
  const [addMenuFor, setAddMenuFor] = useState<number | null>(null)
  const [uploadBusy, setUploadBusy] = useState<number | null>(null)
  const [uploadErr, setUploadErr] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement | null>(null)
  const pendingUploadSlot = useRef<number | null>(null)

  function patchSlots(key: 1 | 2 | 3, patch: Partial<BriefSlot>) {
    setState(s => {
      const base = s.briefSlots ?? emptyBriefSlots()
      return { ...s, briefSlots: base.map(sl => sl.key === key ? { ...sl, ...patch } : sl) }
    })
  }
  function clearSlot(key: 1 | 2 | 3) {
    setState(s => {
      const base = s.briefSlots ?? emptyBriefSlots()
      return { ...s, briefSlots: base.map(sl => sl.key === key ? { key, source: null } : sl) }
    })
  }

  async function openPanel(slot: number, src: BriefSourceType) {
    setOpenSrc({ slot, src })
    setUploadErr(null)
    if (src === 'generator' && saved === null) {
      setSaved(await fetchSavedBriefs())
    }
    if (src === 'upload') {
      pendingUploadSlot.current = slot
      fileInput.current?.click()
    }
  }

  function chooseGenerator(key: 1 | 2 | 3, b: SavedBrief) {
    patchSlots(key, { source: 'generator', briefId: b.id, title: b.title, cluster: b.cluster })
    setOpenSrc(null)
  }
  function chooseNew(key: 1 | 2 | 3, kind: 'regular' | 'super') {
    patchSlots(key, { source: 'new', kind })
    setOpenSrc(null)
  }
  async function onFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    const slot = pendingUploadSlot.current as 1 | 2 | 3 | null
    e.target.value = ''
    if (!file || !slot) return
    setUploadBusy(slot); setUploadErr(null)
    try {
      const { path, name } = await uploadBriefDoc(planId, slot, file)
      patchSlots(slot, { source: 'upload', docName: name, docPath: path, title: name })
      setOpenSrc(null)
    } catch (err) {
      setUploadErr(`העלאה נכשלה: ${(err as Error).message}`)
      setOpenSrc({ slot, src: 'upload' })
    } finally {
      setUploadBusy(null)
    }
  }

  // ---- product lines ----
  function addLine(briefKey: 1 | 2 | 3, source: LineSource) {
    setState(s => ({ ...s, productLines: [...s.productLines, makeLine(briefKey, source, s.params.hoursPerMonth)] }))
    setAddMenuFor(null)
  }
  function removeLine(id: string) {
    setState(s => ({ ...s, productLines: s.productLines.filter(l => l.id !== id) }))
  }
  function updateLine(id: string, patch: Partial<ProductLine>) {
    setState(s => ({
      ...s,
      productLines: s.productLines.map(l => {
        if (l.id !== id) return l
        const next = { ...l, ...patch }
        const repriceKeys = ['catId', 'size', 'level'] as const
        if (next.source !== 'custom' && repriceKeys.some(k => k in patch)) {
          next.unitPrice = priceForLine(next.source, next.catId, next.size, next.level, s.params.hoursPerMonth)
        }
        return next
      }),
    }))
  }

  return (
    <div className={styles.stack}>
      <input ref={fileInput} type="file" accept=".pdf,.doc,.docx" style={{ display: 'none' }} onChange={onFilePicked} />
      <div className={styles.imp}>📋 לכל בריף בחר מקור — ייבוא ממחולל הבריפים, העלאת קובץ, או בריף חדש (רגיל/סופר) — והוסף שורות תוצר מתומחרות לתקציב.</div>

      {BRIEF_KEYS.map(bk => {
        const slot = slots.find(s => s.key === bk) ?? { key: bk, source: null }
        const lines = state.productLines.filter(l => l.briefKey === bk)
        const subtotal = lines.reduce((s, l) => s + lineTotal(l), 0)
        const meta = slotMeta(slot)
        const panelOpen = openSrc?.slot === bk

        return (
          <div key={bk} className={styles.card}>
            <div className={styles.briefHead}>
              <div className={styles.h2}>בריף {bk}</div>
              <div className={styles.briefSub}>{lines.length} שורות · <b>{fmtIls(subtotal)}</b></div>
            </div>

            {/* ---- brief source ---- */}
            {meta ? (
              <div className={styles.docChip}>
                <span className={styles.docIc}>{meta.icon}</span>
                <div className={styles.docTxt}>
                  <div className={styles.docNm}>{meta.title}</div>
                  <div className={styles.docMt}>{meta.meta}</div>
                </div>
                <button className={styles.del} onClick={() => clearSlot(bk)} title="הסר מקור">✕</button>
              </div>
            ) : (
              <>
                <div className={styles.note} style={{ margin: '4px 0 10px' }}>בחר מאיפה להביא את הבריף:</div>
                <div className={styles.srcRow}>
                  <button className={styles.srcBtn} onClick={() => openPanel(bk, 'generator')}>
                    <span className={styles.srcIc}>📋</span><span className={styles.srcT}>ממחולל הבריפים</span><span className={styles.srcD}>בריף שמור קיים</span>
                  </button>
                  <button className={styles.srcBtn} onClick={() => openPanel(bk, 'upload')}>
                    <span className={styles.srcIc}>📤</span><span className={styles.srcT}>העלאת קובץ</span><span className={styles.srcD}>PDF / Word משלך</span>
                  </button>
                  <button className={styles.srcBtn} onClick={() => openPanel(bk, 'new')}>
                    <span className={styles.srcIc}>✨</span><span className={styles.srcT}>בריף חדש כאן</span><span className={styles.srcD}>רגיל או סופר</span>
                  </button>
                </div>

                {panelOpen && openSrc?.src === 'generator' && (
                  <div className={styles.srcPanel}>
                    <div className={styles.note} style={{ marginBottom: 8 }}>בחר בריף שמור — יקושר כמקור הבריף:</div>
                    {saved === null ? <div className={styles.note}>טוען…</div>
                      : saved.length === 0 ? <div className={styles.note}>אין בריפים שמורים. בנה בריף במודול הבריפים או בחר "בריף חדש כאן".</div>
                      : <div className={styles.pickList}>
                          {saved.map(b => (
                            <button key={b.id} className={styles.pItem} onClick={() => chooseGenerator(bk, b)}>
                              <span className={styles.pNm}>{b.title}</span>
                              {b.cluster && <span className={styles.clusterPill}>{b.cluster}</span>}
                            </button>
                          ))}
                        </div>}
                  </div>
                )}

                {panelOpen && openSrc?.src === 'upload' && (
                  <div className={styles.srcPanel}>
                    {uploadBusy === bk ? <div className={styles.note}>מעלה קובץ…</div>
                      : <div className={styles.drop} onClick={() => { pendingUploadSlot.current = bk; fileInput.current?.click() }}>
                          לחץ לבחירת קובץ PDF / Word
                        </div>}
                    {uploadErr && <div className={styles.errNote}>{uploadErr}</div>}
                  </div>
                )}

                {panelOpen && openSrc?.src === 'new' && (
                  <div className={styles.srcPanel}>
                    <div className={styles.note} style={{ marginBottom: 8 }}>איזה בריף חדש לבנות?</div>
                    <div className={styles.kindCards}>
                      <button className={styles.kind} onClick={() => chooseNew(bk, 'regular')}>
                        <div className={styles.kindT}>📄 בריף רגיל</div>
                        <div className={styles.kindD}>ממוקד לנושא אחד — שורות תוצר מהקטלוג</div>
                      </button>
                      <button className={styles.kind} onClick={() => chooseNew(bk, 'super')}>
                        <div className={styles.kindT}>📚 סופר בריף</div>
                        <div className={styles.kindD}>מאגד כמה תתי-נושאים/מודולים לבקשה אחת</div>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ---- product lines ---- */}
            {lines.map(l => (
              <LineRow key={l.id} line={l} onChange={p => updateLine(l.id, p)} onRemove={() => removeLine(l.id)} />
            ))}

            <div className={styles.addWrap}>
              {addMenuFor === bk ? (
                <div className={styles.addMenu}>
                  <span className={styles.note}>הוסף שורה מ:</span>
                  <button className={styles.chip} onClick={() => addLine(bk, 'takam')}>🧮 תכ"ם</button>
                  <button className={styles.chip} onClick={() => addLine(bk, 'aiml')}>🤖 AI/ML</button>
                  <button className={styles.chip} onClick={() => addLine(bk, 'custom')}>✏️ מותאם</button>
                  <button className={`${styles.chip} ${styles.chipX}`} onClick={() => setAddMenuFor(null)}>ביטול</button>
                </div>
              ) : (
                <button className={`${styles.btn} ${styles.btnSoft}`} onClick={() => setAddMenuFor(bk)}>➕ הוסף תוצר</button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ---- line row sub-component ----
function LineRow({ line, onChange, onRemove }: {
  line: ProductLine
  onChange: (p: Partial<ProductLine>) => void
  onRemove: () => void
}) {
  const total = lineTotal(line)
  return (
    <div className={styles.lineRow}>
      <div className={styles.lineMain}>
        <span className={`${styles.srcBadge} ${line.source === 'takam' ? styles.srcTakam : line.source === 'aiml' ? styles.srcAiml : styles.srcCustom}`}>{SOURCE_LABELS[line.source]}</span>
        {line.source === 'takam' ? (
          <select className={styles.input} value={line.catId}
            onChange={e => {
              const role = ROLES_DATA.find(r => r.id === e.target.value)
              onChange({ catId: e.target.value, name: role?.name ?? '', level: levelsForRole(e.target.value)[0] })
            }}>
            {ROLES_DATA.map(r => <option key={r.id} value={r.id}>{r.id} · {r.name}</option>)}
          </select>
        ) : line.source === 'aiml' ? (
          <select className={styles.input} value={line.catId}
            onChange={e => {
              const it = AIML_ITEMS.find(i => i.id === e.target.value)
              onChange({ catId: e.target.value, name: it?.name ?? '' })
            }}>
            {AIML_ITEMS.map(i => <option key={i.id} value={i.id}>{i.icon} {i.name}</option>)}
          </select>
        ) : (
          <input className={styles.input} value={line.name} onChange={e => onChange({ name: e.target.value })} placeholder="שם התוצר" />
        )}
      </div>

      <div className={styles.lineCtl}>
        {line.source === 'aiml' && (
          <label className={styles.lf} data-label="גודל">
            <select className={styles.inputSm} value={line.size} onChange={e => onChange({ size: e.target.value as PlanSize })}>
              {(['small', 'medium', 'large'] as PlanSize[]).map(sz => <option key={sz} value={sz}>{SIZE_LABELS[sz]}</option>)}
            </select>
          </label>
        )}
        {line.source === 'takam' && (
          <label className={styles.lf} data-label="דרגה">
            <select className={styles.inputSm} value={line.level ?? ''} onChange={e => onChange({ level: e.target.value })}>
              {levelsForRole(line.catId).map(lv => <option key={lv} value={lv}>{LEVEL_LABELS[lv]}</option>)}
            </select>
          </label>
        )}
        <label className={styles.lf} data-label={`₪/${unitLabel(line.source)}`}>
          <input className={styles.inputSm} type="number" min={0} value={line.unitPrice}
            onChange={e => onChange({ unitPrice: +e.target.value || 0 })} />
        </label>
        <label className={styles.lf} data-label="בסיס">
          <input className={styles.inputSm} type="number" min={0} value={line.base}
            onChange={e => onChange({ base: Math.max(0, +e.target.value || 0) })} />
        </label>
        <label className={styles.lf} data-label="נוספת">
          <input className={styles.inputSm} type="number" min={0} value={line.extra}
            onChange={e => onChange({ extra: Math.max(0, +e.target.value || 0) })} />
        </label>
        <label className={styles.lf} data-label="שכבה">
          <select className={styles.inputSm} value={line.layer} onChange={e => onChange({ layer: e.target.value })}>
            {PLAN_LAYERS.map(l => <option key={l.key} value={l.key}>{l.label}</option>)}
          </select>
        </label>
        <label className={styles.lf} data-label="חודשים">
          <span className={styles.months}>
            <input className={styles.inputTiny} type="number" min={0} value={line.startM} onChange={e => onChange({ startM: +e.target.value || 0 })} />
            <span>–</span>
            <input className={styles.inputTiny} type="number" min={0} value={line.endM} onChange={e => onChange({ endM: +e.target.value || 0 })} />
          </span>
        </label>
        <div className={styles.lineTotal}>{fmtIls(total)}</div>
        <button className={styles.del} onClick={onRemove} title="מחק שורה">✕</button>
      </div>
    </div>
  )
}
