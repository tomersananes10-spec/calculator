import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import styles from './RecruitReminder.module.css'

/**
 * Floating "you have an active recruitment" reminder, WhatsApp-unread style.
 * Shown globally in LIBA (AppLayout) — never inside /recruit (which bypasses AppLayout).
 * "Active" = a recruit tender whose status is not 'closed'. RLS limits visibility to
 * recruit participants, so non-recruit users get 0 and see nothing.
 */
interface LatestTender {
  id: string
  name: string
  source_label: string
}

export function RecruitReminder() {
  const navigate = useNavigate()
  const [count, setCount] = useState(0)
  const [latest, setLatest] = useState<LatestTender | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const { data, count: n } = await supabase
          .schema('recruit')
          .from('tenders')
          .select('id, title, role_title, source_label', { count: 'exact' })
          .neq('status', 'closed')
          .order('created_at', { ascending: false })
          .limit(1)
        if (cancelled) return
        if (typeof n === 'number') setCount(n)
        const row = data?.[0]
        if (row) setLatest({ id: row.id, name: row.role_title || row.title || 'גיוס', source_label: row.source_label || '' })
      } catch { /* no access / offline — stay hidden */ }
    })()
    return () => { cancelled = true }
  }, [])

  if (count <= 0 || !latest) return null

  // Sub-line: prefer the LIBA origin ("↳ מתוך חישוב תכ"ם: …"); fall back to the
  // generic continue copy when the tender wasn't born from an ecosystem deep-link.
  const extra = count - 1
  const sub = latest.source_label
    ? `↳ ${latest.source_label}${extra > 0 ? ` · +${extra} נוספים` : ''}`
    : (extra > 0 ? `ועוד ${extra} גיוסים פעילים` : 'לחץ להמשיך מאיפה שהפסקת')

  return (
    <div
      className={styles.bubble}
      onClick={() => navigate('/recruit')}
      role="button"
      tabIndex={0}
      title="המשך לתהליך הגיוס"
    >
      <div className={styles.ic}>🎯<span className={styles.dot} /></div>
      <div className={styles.tx}>
        <b>גיוס: {latest.name}</b>
        <span>{sub}</span>
      </div>
      {count > 1 && <div className={styles.badge}>{count}</div>}
    </div>
  )
}
