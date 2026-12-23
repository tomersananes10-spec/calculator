import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import type { KeywordGroup } from '../engine/types'
import s from './KeywordGroupEditor.module.css'

interface Props {
  group: KeywordGroup
  canDelete: boolean
  onChange: (updated: KeywordGroup) => void
  onDelete: () => void
}

export function KeywordGroupEditor({ group, canDelete, onChange, onDelete }: Props) {
  const [newKw, setNewKw] = useState('')

  function addKeyword() {
    const kw = newKw.trim()
    if (!kw || group.keywords.includes(kw)) return
    onChange({ ...group, keywords: [...group.keywords, kw] })
    setNewKw('')
  }

  function removeKeyword(keyword: string) {
    onChange({ ...group, keywords: group.keywords.filter(k => k !== keyword) })
  }

  function handleNameChange(name: string) {
    onChange({ ...group, name })
  }

  return (
    <div className={s.group}>
      <div className={s.groupHeader}>
        <input
          className={s.groupName}
          value={group.name}
          onChange={e => handleNameChange(e.target.value)}
          dir="auto"
        />
        <div className={s.groupActions}>
          {group.baseScore != null && (
            <label className={s.baseScoreLabel} title="ציון בסיס כשנמצאה התאמה">
              ציון:
              <input
                className={s.baseScoreInput}
                type="number"
                min={0}
                max={100}
                value={group.baseScore}
                onChange={e => onChange({ ...group, baseScore: Number(e.target.value) })}
              />
              %
            </label>
          )}
          {canDelete && (
            <button className={s.deleteGroupBtn} onClick={onDelete} title="מחק קבוצה">
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      <div className={s.tags}>
        {group.keywords.map(kw => (
          <span key={kw} className={s.tag}>
            {kw}
            <button className={s.tagRemove} onClick={() => removeKeyword(kw)}>×</button>
          </span>
        ))}
      </div>

      <div className={s.addRow}>
        <input
          className={s.addInput}
          value={newKw}
          onChange={e => setNewKw(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addKeyword()}
          placeholder="הוסיפו מילה..."
          dir="auto"
        />
        <button className={s.addBtn} onClick={addKeyword}>+</button>
      </div>
    </div>
  )
}
