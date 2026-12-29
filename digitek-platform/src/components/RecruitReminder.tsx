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
  total: number // non-withdrawn candidates
  passed: number // candidates that cleared the threshold (תנאי סף)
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
          // One light query: candidate counts + how many cleared the threshold,
          // per tender. `threshold_status` lives on the candidate row, so no join.
          const ids = data.map((r) => r.id)
          const { data: cands } = await supabase
            .schema('recruit')
            .from('candidates')
            .select('tender_id, withdrawn, threshold_status')
            .in('tender_id', ids)
          if (cancelled) return
          const agg = new Map<string, { total: number; passed: number }>()
          for (const c of cands ?? []) {
            if (c.withdrawn) continue
            const a = agg.get(c.tender_id) || { total: 0, passed: 0 }
            a.total += 1
            if (c.threshold_status === 'pass') a.passed += 1
            agg.set(c.tender_id, a)
          }
          setList(
            data.map((r) => {
              const a = agg.get(r.id) || { total: 0, passed: 0 }
              return {
                id: r.id,
                name: r.role_title || r.title || 'גיוס',
                source_label: r.source_label || '',
                total: a.total,
                passed: a.passed,
              }
            }),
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
            {list.map((it) => {
              const pct = it.total ? Math.round((it.passed / it.total) * 100) : 0
              return (
                <li
                  key={it.id}
                  className={styles.item}
                  onClick={() => navigate('/recruit')}
                  role="button"
                  tabIndex={0}
                >
                  <div className={styles.itemTop}>
                    <b>{it.name}</b>
                    <span
                      className={`${styles.pill} ${it.total === 0 ? styles.pillAmber : ''}`}
                    >
                      {it.total === 0 ? 'איסוף מועמדים' : `${it.total} מועמדים`}
                    </span>
                  </div>
                  {it.source_label && <div className={styles.src}>↳ {it.source_label}</div>}
                  <div
                    className={styles.bar}
                    title={it.total ? `${it.passed}/${it.total} עברו תנאי סף` : 'אין מועמדים עדיין'}
                  >
                    <i style={{ width: `${pct}%` }} />
                  </div>
                </li>
              )
            })}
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
