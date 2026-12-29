import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import styles from './RecruitReminder.module.css'

/**
 * Floating "you have an active recruitment" reminder, mobile-notification style.
 * Shown globally in LIBA (AppLayout) — never inside /recruit (which bypasses AppLayout).
 * Collapsed = a small pink circle with an unread count badge (non-intrusive).
 * On site open it briefly expands (intro), then collapses; hovering re-opens the
 * panel that lists which recruitment processes are open.
 * "Active" = a recruit tender whose status is not 'closed'. RLS limits visibility to
 * recruit participants, so non-recruit users get 0 and see nothing.
 */
interface ActiveTender {
  id: string
  name: string
  source_label: string
}

export function RecruitReminder() {
  const navigate = useNavigate()
  const [count, setCount] = useState(0)
  const [list, setList] = useState<ActiveTender[]>([])
  const [intro, setIntro] = useState(false)
  const [hover, setHover] = useState(false)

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
          .limit(6)
        if (cancelled) return
        if (typeof n === 'number') setCount(n)
        if (data?.length) {
          setList(
            data.map((r) => ({
              id: r.id,
              name: r.role_title || r.title || 'גיוס',
              source_label: r.source_label || '',
            })),
          )
          setIntro(true) // auto-expand once on mount
        }
      } catch {
        /* no access / offline — stay hidden */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  // Auto-collapse the intro peek after a few seconds (hover keeps it open).
  useEffect(() => {
    if (!intro) return
    const t = setTimeout(() => setIntro(false), 3400)
    return () => clearTimeout(t)
  }, [intro])

  if (count <= 0 || list.length === 0) return null

  const open = intro || hover

  return (
    <div
      className={styles.wrap}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {open && (
        <div className={styles.panel}>
          <div className={styles.head}>
            תהליכי גיוס פעילים{count > 1 ? ` · ${count}` : ''}
          </div>
          <ul className={styles.items}>
            {list.map((it) => (
              <li
                key={it.id}
                className={styles.item}
                onClick={() => navigate('/recruit')}
                role="button"
                tabIndex={0}
              >
                <b>{it.name}</b>
                {it.source_label && <span>↳ {it.source_label}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        className={styles.fab}
        onClick={() => navigate('/recruit')}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        aria-label={`תהליכי גיוס פעילים: ${count}`}
        title="המשך לתהליך הגיוס"
      >
        <span className={styles.icon}>🎯</span>
        <span className={styles.dot} />
        {count > 0 && <span className={styles.badge}>{count}</span>}
      </button>
    </div>
  )
}
