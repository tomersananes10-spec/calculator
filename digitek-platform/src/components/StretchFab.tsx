import type { CSSProperties } from 'react'
import styles from './StretchFab.module.css'

export type FabVariant = 'teal' | 'slate' | 'pink'

interface Props {
  icon: string
  label: string
  variant: FabVariant
  /** distance from the bottom in px — the stacking "lane" (e.g. 20, 84, 148). */
  bottom: number
  /** width of the open capsule in px — size to fit the label. */
  openWidth?: number
  onClick: () => void
  badge?: number
  title?: string
}

/**
 * Floating action bubble: a circle that stretches into a labeled capsule on
 * hover/focus. Multiple fabs stack in the bottom-left corner by passing distinct
 * `bottom` lanes, so they never overlap. Mirrors the RecruitReminder motion.
 */
export function StretchFab({ icon, label, variant, bottom, openWidth = 220, onClick, badge, title }: Props) {
  const style = { bottom, ['--open-w' as keyof CSSProperties]: `${openWidth}px` } as CSSProperties
  return (
    <div className={styles.wa} style={style}>
      <button className={styles.cap} onClick={onClick} title={title ?? label} aria-label={label}>
        <span className={`${styles.ic} ${styles[variant]}`}>
          <span className={styles.icon}>{icon}</span>
        </span>
        <span className={styles.pad}>
          <b>{label}</b>
        </span>
      </button>
      {typeof badge === 'number' && badge > 1 && <span className={styles.badge}>{badge}</span>}
    </div>
  )
}
