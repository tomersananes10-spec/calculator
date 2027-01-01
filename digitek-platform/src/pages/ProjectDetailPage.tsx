import { useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useProject, projectArtifactCount } from '../modules/projects/useProjects'
import { useNavTitle } from '../components/nav/NavTitleContext'
import { projectBudget } from '../modules/projects/budget'
import { ProjectPipeline } from '../modules/projects/ProjectPipeline'
import type { ProjectStatus } from '../modules/projects/types'
import styles from '../modules/projects/Projects.module.css'

const STATUS_LABEL: Record<ProjectStatus, string> = {
  active: 'פעיל', completed: 'הושלם', archived: 'בארכיון',
}
const STATUS_CLASS: Record<ProjectStatus, string> = {
  active: styles.stActive, completed: styles.stDone, archived: styles.stArchived,
}

function fmtDate(iso: string): string {
  try { return new Date(iso).toLocaleDateString('he-IL') } catch { return '' }
}
function fmtIls(n: number): string {
  return '₪' + Math.round(n).toLocaleString('he-IL')
}

export function ProjectDetailPage() {
  const { id = '' } = useParams()
  const { project, artifacts, loading } = useProject(id)

  // שם הפרויקט לחוליית הפירור הנוכחית בבר הניווט (fallback ל"פרויקט" כשאין)
  const { setTitle } = useNavTitle()
  useEffect(() => {
    setTitle(project?.name ?? null)
    return () => setTitle(null)
  }, [project?.name, setTitle])

  if (loading) {
    return <div className={styles.page}><p className={styles.muted}>טוען…</p></div>
  }
  if (!project) {
    return (
      <div className={styles.page}>
        <Link to="/projects" className={styles.crumb}>← כל הפרויקטים</Link>
        <p className={styles.muted}>הפרויקט לא נמצא.</p>
      </div>
    )
  }

  const budget = projectBudget(artifacts)
  const count = projectArtifactCount(artifacts)

  return (
    <div className={styles.page}>
      <Link to="/projects" className={styles.crumb}>← כל הפרויקטים</Link>
      <div className={styles.dHead}>
        <div>
          <h1 className={styles.title}>{project.name}</h1>
          <p className={styles.sub}>{project.ministry || 'ללא משרד'} · נפתח {fmtDate(project.created_at)}</p>
        </div>
        <span className={`${styles.stPill} ${STATUS_CLASS[project.status]}`}>{STATUS_LABEL[project.status]}</span>
      </div>

      <div className={styles.kpis}>
        <div className={styles.kpi}><div className={styles.kL}>תקציב מצטבר</div><div className={styles.kV}>{fmtIls(budget)}</div></div>
        <div className={styles.kpi}><div className={styles.kL}>תוצרים</div><div className={styles.kV}>{count}</div></div>
        <div className={styles.kpi}><div className={styles.kL}>סטטוס</div><div className={styles.kV}>{STATUS_LABEL[project.status]}</div></div>
      </div>

      <div className={styles.secTitle}>🔗 האקו-סיסטם של הפרויקט</div>
      <ProjectPipeline artifacts={artifacts} />
    </div>
  )
}
