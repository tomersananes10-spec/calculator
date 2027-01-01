import { Link, useLocation } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import s from './Topbar.module.css'

const NAV_ITEMS = [
  { href: '/', label: 'בית' },
  { href: '/check/new', label: 'בדיקה' },
  { href: '/history', label: 'היסטוריה' },
  { href: '/settings', label: 'הגדרות' },
]

export function Topbar() {
  const { pathname } = useLocation()
  const { user, signOut } = useAuth()

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || ''
  const initial = displayName.charAt(0).toUpperCase()

  return (
    <header className={s.topbar}>
      <div className={s.right}>
        <span className={s.brand}>✦ Eligibility</span>
        <nav className={s.nav}>
          {NAV_ITEMS.map(item => {
            const isActive = item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                to={item.href}
                className={isActive ? s.navItemActive : s.navItem}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>
      </div>
      <div className={s.userArea}>
        <span className={s.userName}>{displayName}</span>
        <div className={s.avatar}>{initial}</div>
        <button className={s.logoutBtn} onClick={signOut} title="יציאה">
          <LogOut size={16} />
        </button>
      </div>
    </header>
  )
}
