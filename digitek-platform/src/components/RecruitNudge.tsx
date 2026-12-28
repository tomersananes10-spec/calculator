import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import styles from './RecruitNudge.module.css'

type NudgeState = 'unset' | 'dismissed' | 'clicked'

const STORAGE_KEY = 'liba:recruitNudge'
const SHOW_DELAY_MS = 1500

function readState(): NudgeState {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    if (v === 'dismissed' || v === 'clicked') return v
  } catch { /* localStorage blocked — treat as unset */ }
  return 'unset'
}

interface Props {
  /** which module surfaced the nudge — reserved for future per-source copy/analytics */
  source: 'takam' | 'aiml' | 'brief'
  /** context carried into the recruit "new tender" form (ecosystem deep-link pre-fill) */
  prefill?: {
    title?: string
    ministry?: string
    /** איזו ישות בליבה — נשמרת על הגיוס כדי לקשר אותו חזרה לתהליך */
    sourceKind?: 'takam' | 'aiml' | 'brief' | 'journey'
    /** מזהה הישות בליבה כשהיא שמורה (אופציונלי) */
    sourceId?: string | null
    /** תווית קריאה של המקור, למשל "חישוב תכ"ם: מנהל מוצר" */
    sourceLabel?: string
  }
}

/** Build the recruit destination — with deep-link pre-fill params when we have context. */
function recruitUrl(prefill?: Props['prefill']) {
  const title = prefill?.title?.trim()
  if (!title) return '/recruit'
  const p = new URLSearchParams({ new: '1', title })
  const ministry = prefill?.ministry?.trim()
  if (ministry) p.set('ministry', ministry)
  if (prefill?.sourceKind) p.set('skind', prefill.sourceKind)
  if (prefill?.sourceId) p.set('sid', prefill.sourceId)
  const label = prefill?.sourceLabel?.trim()
  if (label) p.set('slabel', label)
  return `/recruit/home?${p.toString()}`
}

export function RecruitNudge({ prefill }: Props) {
  const navigate = useNavigate()
  const [state, setState] = useState<NudgeState>(readState)
  const [showToast, setShowToast] = useState(false)

  useEffect(() => {
    if (state !== 'unset') return
    const t = setTimeout(() => setShowToast(true), SHOW_DELAY_MS)
    return () => clearTimeout(t)
  }, [state])

  function persist(v: NudgeState) {
    try { localStorage.setItem(STORAGE_KEY, v) } catch { /* ignore */ }
    setState(v)
  }

  function goToRecruit() {
    persist('clicked')
    navigate(recruitUrl(prefill))
  }

  // After the one-time toast was seen (dismissed OR already visited recruit),
  // keep a subtle WhatsApp-unread-style reminder on every results screen —
  // fresh or saved — so the recruit entry is always one click away.
  if (state === 'dismissed' || state === 'clicked') {
    return (
      <div className={styles.waReminder} onClick={() => navigate(recruitUrl(prefill))} role="button" tabIndex={0} title="המשך למודול הגיוס">
        <div className={styles.waIcon}>🎯<span className={styles.waDot} /></div>
        <div className={styles.waTx}>
          <b>מודול הגיוס מחכה</b>
          <span>המשך לגייס לפרויקט שהגדרת ←</span>
        </div>
      </div>
    )
  }

  // state === 'unset'
  if (!showToast) return null

  return (
    <div className={styles.toast}>
      <button className={styles.closeX} onClick={() => persist('dismissed')} aria-label="סגור">×</button>
      <div className={styles.head}>
        <div className={styles.recIcon}>🎯</div>
        <div>
          <div className={styles.nTitle}>נמשיך לגיוס?</div>
          <div className={styles.nText}>
            מודול <b>SmartItur</b> יעזור לגייס את האנשים לפרויקט שהגדרת — סינון מועמדים חכם, השוואה וניהול תהליך.
          </div>
        </div>
      </div>
      <div className={styles.nActions}>
        <button className={styles.btnPrimary} onClick={goToRecruit}>למודול הגיוס →</button>
        <button className={styles.btnGhost} onClick={() => persist('dismissed')}>מאוחר יותר</button>
      </div>
    </div>
  )
}
