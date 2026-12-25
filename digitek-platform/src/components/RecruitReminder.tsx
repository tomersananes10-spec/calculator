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
export function RecruitReminder() {
  const navigate = useNavigate()
  const [count, setCount] = useState(0)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const { count: n } = await supabase
          .schema('recruit')
          .from('tenders')
          .select('id', { count: 'exact', head: true })
          .neq('status', 'closed')
        if (!cancelled && typeof n === 'number') setCount(n)
      } catch { /* no access / offline — stay hidden */ }
    })()
    return () => { cancelled = true }
  }, [])

  if (count <= 0) return null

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
        <b>תהליך גיוס פעיל</b>
        <span>לחץ להמשיך מאיפה שהפסקת</span>
      </div>
      <div className={styles.badge}>{count}</div>
    </div>
  )
}
