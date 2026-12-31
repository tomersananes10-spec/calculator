import { Link } from 'react-router-dom'
import type { ProjectArtifacts, ArtifactRef } from './types'
import styles from './Projects.module.css'

interface Stage {
  key: string
  label: string
  icon: string
  iconClass: string
  artifact: ArtifactRef | null
  href: string
  /** suppliers is a catalog link, not a saveable artifact — never "empty". */
  catalog?: boolean
}

/** Mockup-A pipeline: brief → takam → impl-plan → suppliers → tender. */
export function ProjectPipeline({ artifacts }: { artifacts: ProjectArtifacts }) {
  const stages: Stage[] = [
    { key: 'brief',     label: 'בריף',         icon: '📄',  iconClass: styles.icBrief,  artifact: artifacts.briefs[0] ?? null,       href: '/briefs' },
    { key: 'takam',     label: 'חישוב תכ״ם',    icon: '🧮',  iconClass: styles.icTakam,  artifact: artifacts.calculations[0] ?? null, href: '/calculator' },
    { key: 'impl',      label: 'תכנית יישום',   icon: '🗺️',  iconClass: styles.icImpl,   artifact: artifacts.implPlans[0] ?? null,    href: '/implementation-plan' },
    { key: 'suppliers', label: 'ספקים זוכים',   icon: '🏢',  iconClass: styles.icSup,    artifact: null,                              href: '/suppliers', catalog: true },
    { key: 'tender',    label: 'הליך מכרז',     icon: '⚖️',  iconClass: styles.icTender, artifact: artifacts.tenders[0] ?? null,      href: '/tenders' },
  ]

  return (
    <div className={styles.pipe}>
      {stages.map(s => {
        const linked = !!s.artifact
        return (
          <div key={s.key} className={`${styles.stage} ${linked ? styles.stageDone : ''}`}>
            <div className={`${styles.sIcon} ${s.iconClass}`}>{s.icon}</div>
            <div className={styles.sName}>{s.label}</div>
            <div className={styles.sVal}>{s.artifact ? s.artifact.name : s.catalog ? 'קטלוג ספקים' : '—'}</div>
            <span className={`${styles.sStatus} ${linked ? styles.stDone : s.catalog ? styles.stActive : styles.stEmpty}`}>
              {linked ? '✓ קיים' : s.catalog ? 'עיון' : 'טרם נפתח'}
            </span>
            <Link to={s.href} className={`${styles.sBtn} ${linked || s.catalog ? styles.sBtnGhost : styles.sBtnPrimary}`}>
              {linked ? 'פתח' : s.catalog ? 'עיין' : 'צור'}
            </Link>
          </div>
        )
      })}
    </div>
  )
}
