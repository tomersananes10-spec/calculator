import { Link, useLocation } from 'react-router-dom'
import { Fragment } from 'react'
import { buildCrumbs } from './buildCrumbs'
import { useNavTitle } from './NavTitleContext'
import styles from './NavBar.module.css'

/**
 * בר ניווט אחיד: כפתור "→ חזרה" דינמי (מוצג רק כשיש אב שאינו הבית) + פירורי־לחם.
 * In-flow (לא sticky) כדי לא לשבור position:sticky של צאצאים.
 */
export function NavBar() {
  const { pathname } = useLocation()
  const { title } = useNavTitle()
  const { crumbs, back } = buildCrumbs(pathname, title ?? undefined)

  return (
    <div className={styles.navbar}>
      {back && (
        <Link to={back.href} className={styles.back}>→ {back.label}</Link>
      )}
      <nav className={styles.crumbs} aria-label="פירורי לחם">
        {crumbs.map((c, i) => {
          const isFirst = i === 0
          return (
            <Fragment key={i}>
              {i > 0 && <span className={styles.sep}>›</span>}
              {c.href ? (
                <Link to={c.href} className={`${styles.crumb} ${isFirst ? styles.home : ''}`}>
                  {isFirst ? `🏛️ ${c.label}` : c.label}
                </Link>
              ) : (
                <span className={`${styles.current} ${isFirst ? styles.home : ''}`}>
                  {isFirst ? `🏛️ ${c.label}` : c.label}
                </span>
              )}
            </Fragment>
          )
        })}
      </nav>
      <div className={styles.spacer} />
    </div>
  )
}
