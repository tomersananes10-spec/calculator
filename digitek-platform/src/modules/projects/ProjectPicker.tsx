import { useState } from 'react'
import { useProjects } from './useProjects'
import styles from './ProjectPicker.module.css'

interface PickerProps {
  value: string | null
  projectNameHint: string
  onChange(projectId: string | null): void
}

/** Choose an existing project, create one from the hint, or none. */
export function ProjectPicker({ value, projectNameHint, onChange }: PickerProps) {
  const { projects, createProject } = useProjects()
  const [busy, setBusy] = useState(false)
  const hint = projectNameHint.trim()

  async function handleCreate() {
    if (!hint || busy) return
    setBusy(true)
    try {
      const p = await createProject(hint)
      onChange(p.id)
    } catch {
      /* RLS/offline — leave selection as-is */
    } finally {
      setBusy(false)
    }
  }

  const hintExists = projects.some(p => p.name === hint)

  return (
    <div className={styles.list}>
      <button
        type="button"
        className={`${styles.opt} ${value === null ? styles.on : ''}`}
        onClick={() => onChange(null)}
      >
        ללא פרויקט
      </button>
      {projects.map(p => (
        <button
          type="button"
          key={p.id}
          className={`${styles.opt} ${value === p.id ? styles.on : ''}`}
          onClick={() => onChange(p.id)}
        >
          📁 {p.name}{p.ministry ? ` · ${p.ministry}` : ''}
        </button>
      ))}
      {hint && !hintExists && (
        <button type="button" className={`${styles.opt} ${styles.new}`} disabled={busy} onClick={handleCreate}>
          ＋ צור פרויקט חדש: "{hint}"
        </button>
      )}
    </div>
  )
}

interface ModalProps {
  open: boolean
  projectNameHint: string
  initialValue: string | null
  onConfirm(projectId: string | null): void
  onClose(): void
}

/** Save-to-project dialog shown when saving a calculation/brief/plan. */
export function SaveToProjectModal({ open, projectNameHint, initialValue, onConfirm, onClose }: ModalProps) {
  const [value, setValue] = useState<string | null>(initialValue)
  if (!open) return null
  return (
    <div className={styles.overlay} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className={styles.modal}>
        <h3 className={styles.title}>שמירת החישוב</h3>
        <p className={styles.sub}>בחר לאיזה פרויקט לשייך — או צור חדש (אופציונלי).</p>
        <ProjectPicker value={value} projectNameHint={projectNameHint} onChange={setValue} />
        <div className={styles.actions}>
          <button type="button" className={styles.save} onClick={() => onConfirm(value)}>שמור</button>
          <button type="button" className={styles.cancel} onClick={onClose}>ביטול</button>
        </div>
      </div>
    </div>
  )
}
