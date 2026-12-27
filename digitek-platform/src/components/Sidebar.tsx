import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import styles from './Sidebar.module.css'

type BadgeKey = 'briefs' | 'calculator' | 'tenders' | 'implPlans'

interface NavItem {
  href: string
  label: string
  icon: string
  badgeKey?: BadgeKey
  beta?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { href: '/',           label: 'מרכז ידע',   icon: '💡' },
  { href: '/calculator', label: 'מחשבון',     icon: '🧮', badgeKey: 'calculator' },
  { href: '/briefs',     label: 'בריפים',     icon: '📋', badgeKey: 'briefs' },
  { href: '/tenders',    label: 'מורשי חתימה', icon: '✅', badgeKey: 'tenders' },
  // מודול הגיוס (SmartItur) הוסר מהתפריט — מגיעים אליו קונטקסטואלית אחרי בריף/מחשבון (RecruitNudge)
  { href: '/expertise',  label: 'אשכולות והתמחויות', icon: '🧩' },
  { href: '/layer5',     label: 'רובד 5',      icon: '⚖️' },
  { href: '/suppliers',  label: 'ספקים זוכים דיגיטק', icon: '🏢' },
  // { href: '/projects',   label: 'פרויקטים',   icon: '📊' },
  // פריטי BETA — מופרדים מתחת לתפריט הפרודקשן, מעל "ניהול מערכת"
  { href: '/implementation-plan', label: 'תכנית יישום', icon: '🗺️', badgeKey: 'implPlans', beta: true },
  { href: '/eligibility', label: 'בדיקת זכאות', icon: '🔍', beta: true },
]

interface Props {
  isOpen: boolean
  onClose: () => void
}

export function Sidebar({ isOpen, onClose }: Props) {
  const { user, isAdmin } = useAuth()
  const fullName = user?.user_metadata?.full_name ?? user?.email ?? 'משתמש'
  const avatarUrl = user?.user_metadata?.avatar_url
  const initial = fullName[0]?.toUpperCase() ?? '?'

  const [briefsCount, setBriefsCount] = useState<number | null>(null)
  const [calcCount, setCalcCount] = useState<number | null>(null)
  const [tendersCount, setTendersCount] = useState<number | null>(null)
  const [implPlansCount, setImplPlansCount] = useState<number | null>(null)

  useEffect(() => {
    if (!user) return
    let cancelled = false

    const fetchCount = async (table: string, setter: (n: number) => void) => {
      const { count, error } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true })
      if (!cancelled && !error) setter(count ?? 0)
      else if (!cancelled) setter(0)
    }

    fetchCount('briefs', setBriefsCount)
    fetchCount('calculations', setCalcCount)
    fetchCount('tenders', setTendersCount)
    fetchCount('implementation_plans', setImplPlansCount)

    return () => { cancelled = true }
  }, [user])

  const badges: Record<BadgeKey, number | null> = {
    briefs: briefsCount,
    calculator: calcCount,
    tenders: tendersCount,
    implPlans: implPlansCount,
  }

  return (
    <aside className={`${styles.sidebar} ${isOpen ? styles.sidebarOpen : ''}`}>
      {/* Mobile close button */}
      <button className={styles.closeBtn} onClick={onClose} aria-label="סגור תפריט">
        ✕
      </button>

      {/* Org / Brand */}
      <NavLink to="/" className={styles.brand} onClick={onClose}>
        <div className={styles.brandIcon}>🏛️</div>
        <div className={styles.brandText}>
          <div className={styles.brandName}>LIBA</div>
          <div className={styles.brandSub}>המערכת שתתמוך בליבה שלך</div>
        </div>
      </NavLink>

      {/* Navigation */}
      <nav className={styles.nav}>
        {NAV_ITEMS.map((item, i) => {
          const badge = item.badgeKey ? badges[item.badgeKey] : null
          const isFirstBeta = item.beta && !NAV_ITEMS[i - 1]?.beta
          return (
            <div key={item.href} style={{ display: 'contents' }}>
              {isFirstBeta && <div className={styles.betaSep}>בפיתוח</div>}
            <NavLink
              to={item.href}
              end={item.href === '/'}
              state={{ fromSidebar: true, ts: Date.now() }}
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
              }
              onClick={onClose}
            >
              <span className={styles.navIcon}>{item.icon}</span>
              <span className={styles.navLabel}>{item.label}</span>
              {item.beta && <span className={styles.navBeta}>BETA</span>}
              {badge !== null && (
                <span className={styles.navBadge}>{badge}</span>
              )}
            </NavLink>
            </div>
          )
        })}
      </nav>

      {/* Admin link — only for admins */}
      {isAdmin && (
        <NavLink
          to="/admin"
          className={({ isActive }) =>
            `${styles.navItem} ${styles.adminLink} ${isActive ? styles.navItemActive : ''}`
          }
          onClick={onClose}
        >
          <span className={styles.navIcon}>🛡️</span>
          <span className={styles.navLabel}>ניהול מערכת</span>
        </NavLink>
      )}

      {/* Bottom section */}
      <div className={styles.bottom}>
        <NavLink to="/profile" className={styles.userSection} onClick={onClose}>
          {avatarUrl ? (
            <img src={avatarUrl} alt="" className={styles.userAvatarImg} />
          ) : (
            <div className={styles.userAvatar}>{initial}</div>
          )}
          <div className={styles.userInfo}>
            <div className={styles.userName}>{fullName}</div>
          </div>
        </NavLink>
      </div>
    </aside>
  )
}
