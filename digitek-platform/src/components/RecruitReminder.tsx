import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import styles from './RecruitReminder.module.css'

// עמודים שבהם קיימים כפתורי המחשבון הצפים (autofill בתחתית, advisor מעליו).
// שם בועת הגיוס מתיישבת מעליהם (lane 148) כדי לא לחפוף; בשאר העמודים — בתחתית.
const FAB_PAGES = /^\/(calculator|briefs|brief-generator)(\/|$)/

/**
 * Floating "you have an active recruitment" reminder, mobile-notification style.
 * Shown globally in LIBA (AppLayout) — never inside /recruit (which bypasses AppLayout).
 * Collapsed = a small pink circle with an unread count badge (non-intrusive).
 * On site open it briefly stretches rightward into a capsule showing the latest
 * recruitment name ("גיוס: …"), then collapses back to a circle; hover re-stretches.
 * "Active" = a recruit tender whose status is not 'closed'. RLS limits visibility to
 * recruit participants, so non-recruit users get 0 and see nothing.
 */
export function RecruitReminder() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [count, setCount] = useState(0)
  const [name, setName] = useState('')
  const [intro, setIntro] = useState(false)
  const [hover, setHover] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const { data, count: n } = await supabase
          .schema('recruit')
          .from('tenders')
          .select('id, title, role_title', { count: 'exact' })
          .neq('status', 'closed')
          .order('created_at', { ascending: false })
          .limit(1)
        if (cancelled) return
        if (typeof n === 'number') setCount(n)
        const row = data?.[0]
        if (row) {
          setName(row.role_title || row.title || 'גיוס')
          setIntro(true) // auto-stretch once on mount
        }
      } catch {
        /* no access / offline — stay hidden */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  // Auto-collapse the intro peek after a few seconds (hover keeps it stretched).
  useEffect(() => {
    if (!intro) return
    const t = setTimeout(() => setIntro(false), 3400)
    return () => clearTimeout(t)
  }, [intro])

  if (count <= 0 || !name) return null

  const open = intro || hover
  // בעמודי המחשבון/בריף יש כפתורים צפים בתחתית — הבועה עולה מעליהם (lane 148).
  const bottom = FAB_PAGES.test(pathname) ? 148 : 20

  return (
    <div
      className={`${styles.wa} ${open ? styles.on : ''}`}
      style={{ bottom }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <button
        className={styles.cap}
        onClick={() => navigate('/recruit')}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        aria-label={`תהליכי גיוס פעילים: ${count}`}
        title="המשך לתהליך הגיוס"
      >
        <span className={styles.ic}>
          <span className={styles.icon}>🎯</span>
        </span>
        <span className={styles.pad}>
          <b>גיוס: {name}</b>
        </span>
      </button>
      {/* badge lives on the wrapper (not inside .cap) so overflow:hidden — needed
          to clip the revealing label during the stretch — doesn't clip it. */}
      {count > 1 && <span className={styles.badge}>{count}</span>}
    </div>
  )
}
