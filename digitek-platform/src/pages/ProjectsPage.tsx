import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useProjects } from '../modules/projects/useProjects'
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

export function ProjectsPage() {
  const { projects, loading, createProject } = useProjects()
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleCreate() {
    const n = name.trim()
    if (!n || busy) return
    setBusy(true)
    try {
      await createProject(n)
      setName(''); setCreating(false)
    } catch { /* RLS/offline — stay in form */ }
    finally { setBusy(false) }
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>פרויקטים</h1>
          <p className={styles.sub}>כל פרויקט מרכז את הבריף, חישוב התכ״ם, תכנית היישום והמכרז שלו</p>
        </div>
        {!creating && (
          <button className={styles.newBtn} onClick={() => setCreating(true)}>＋ פרויקט חדש</button>
        )}
      </div>

      {creating && (
        <div className={styles.createRow}>
          <input
            className={styles.createInput}
            placeholder="שם הפרויקט…"
            value={name}
            autoFocus
            onChange={e => setName(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleCreate(); if (e.key === 'Escape') { setCreating(false); setName('') } }}
          />
          <button className={styles.newBtn} disabled={!name.trim() || busy} onClick={handleCreate}>צור</button>
          <button className={styles.ghostBtn} onClick={() => { setCreating(false); setName('') }}>ביטול</button>
        </div>
      )}

      {loading ? (
        <p className={styles.muted}>טוען…</p>
      ) : projects.length === 0 ? (
        <div className={styles.empty}>
          עדיין אין פרויקטים. <b onClick={() => setCreating(true)}>צור את הראשון</b> — ואז שמור אליו חישובים, בריפים ומכרזים.
        </div>
      ) : (
        <div className={styles.grid}>
          {projects.map(p => (
            <Link key={p.id} to={`/projects/${p.id}`} className={styles.card}>
              <div className={styles.cardTop}>
                <span className={styles.cardIcon}>📁</span>
                <span className={`${styles.stPill} ${STATUS_CLASS[p.status]}`}>{STATUS_LABEL[p.status]}</span>
              </div>
              <div className={styles.cardName}>{p.name}</div>
              <div className={styles.cardMeta}>{p.ministry || 'ללא משרד'}</div>
              <div className={styles.cardFoot}>עודכן {fmtDate(p.updated_at)} <span className={styles.cardOpen}>פתח ←</span></div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
