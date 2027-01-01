import { useState } from 'react'
import { Pencil, Tags, Settings, Calculator, Plus, RefreshCw } from 'lucide-react'
import type { Requirement, KeywordGroup, ScoringFormula } from '../engine/types'
import { Modal } from '../../components/ui/Modal'
import { KeywordGroupEditor } from './KeywordGroupEditor'
import s from './RequirementEditor.module.css'

interface Props {
  requirement: Requirement
  isOpen: boolean
  onSave: (updated: Requirement) => void
  onClose: () => void
}

function initGroups(req: Requirement): KeywordGroup[] {
  if (req.keywordGroups && req.keywordGroups.length > 0) {
    return req.keywordGroups.map(g => ({ ...g, keywords: [...g.keywords] }))
  }
  return [{
    id: 'default',
    name: 'כללי',
    keywords: [...req.keywords],
  }]
}

export function RequirementEditor({ requirement, isOpen, onSave, onClose }: Props) {
  const [groups, setGroups] = useState<KeywordGroup[]>(() => initGroups(requirement))
  const [minScore, setMinScore] = useState(requirement.minScore)
  const [weight, setWeight] = useState(requirement.weight)
  const [hardRule, setHardRule] = useState(requirement.hardRule)
  const [formula, setFormula] = useState<ScoringFormula>(requirement.scoringFormula ?? 'all_keywords')

  function updateGroup(index: number, updated: KeywordGroup) {
    setGroups(prev => prev.map((g, i) => i === index ? updated : g))
  }

  function deleteGroup(index: number) {
    setGroups(prev => prev.filter((_, i) => i !== index))
  }

  function addGroup() {
    setGroups(prev => [...prev, {
      id: `group-${Date.now()}`,
      name: 'קבוצה חדשה',
      keywords: [],
    }])
  }

  function handleSave() {
    const allKeywords = groups.flatMap(g => g.keywords)
    onSave({
      ...requirement,
      keywords: allKeywords,
      keywordGroups: groups,
      scoringFormula: formula,
      minScore,
      weight,
      hardRule,
    })
  }

  const footer = (
    <>
      <button className={s.saveBtn} onClick={handleSave}>
        <RefreshCw size={14} />
        הרץ מחדש
      </button>
      <button className={s.cancelBtn} onClick={onClose}>ביטול</button>
    </>
  )

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={<><Pencil size={16} /> עריכת דרישה: {requirement.label}</>}
      footer={footer}
    >
      <div className={s.section}>
        <div className={s.sectionTitle}>
          <Tags size={14} />
          מילות מפתח
        </div>
        <div className={s.groups}>
          {groups.map((group, i) => (
            <KeywordGroupEditor
              key={group.id}
              group={group}
              canDelete={groups.length > 1}
              onChange={updated => updateGroup(i, updated)}
              onDelete={() => deleteGroup(i)}
            />
          ))}
        </div>
        <button className={s.addGroupBtn} onClick={addGroup}>
          <Plus size={14} />
          הוסף קבוצה חדשה
        </button>
      </div>

      <div className={s.section}>
        <div className={s.sectionTitle}>
          <Settings size={14} />
          הגדרות ניקוד
        </div>
        <div className={s.settingsGrid}>
          <div className={s.settingRow}>
            <span className={s.settingLabel}>ציון מינימלי</span>
            <input
              className={s.settingSlider}
              type="range"
              min={0}
              max={100}
              value={minScore}
              onChange={e => setMinScore(Number(e.target.value))}
            />
            <span className={s.settingValue}>{minScore}%</span>
          </div>
          <div className={s.settingRow}>
            <span className={s.settingLabel}>משקל דרישה</span>
            <input
              className={s.settingSlider}
              type="range"
              min={1}
              max={10}
              value={weight}
              onChange={e => setWeight(Number(e.target.value))}
            />
            <span className={s.settingValue}>{weight}</span>
          </div>
          <label className={s.checkboxRow}>
            <input
              className={s.checkbox}
              type="checkbox"
              checked={hardRule}
              onChange={e => setHardRule(e.target.checked)}
            />
            <span className={s.checkboxLabel}>דרישת סף (חובה)</span>
          </label>
        </div>
      </div>

      <div className={s.section}>
        <div className={s.sectionTitle}>
          <Calculator size={14} />
          נוסחת חישוב
        </div>
        <div className={s.radioGroup}>
          <label className={s.radioOption}>
            <input
              className={s.radio}
              type="radio"
              name="formula"
              checked={formula === 'all_keywords'}
              onChange={() => setFormula('all_keywords')}
            />
            <span className={s.radioLabel}>מתוך כל המילים</span>
          </label>
          <div className={s.radioDesc}>ציון = מילים שנמצאו / סך מילים (ברירת מחדל)</div>

          <label className={s.radioOption}>
            <input
              className={s.radio}
              type="radio"
              name="formula"
              checked={formula === 'best_group'}
              onChange={() => setFormula('best_group')}
            />
            <span className={s.radioLabel}>הקבוצה הטובה ביותר (OR)</span>
          </label>
          <div className={s.radioDesc}>מחשב כל קבוצה בנפרד, לוקח את הציון הגבוה ביותר</div>

          <label className={s.radioOption}>
            <input
              className={s.radio}
              type="radio"
              name="formula"
              checked={formula === 'one_per_group'}
              onChange={() => setFormula('one_per_group')}
            />
            <span className={s.radioLabel}>לפחות מילה מכל קבוצה (AND)</span>
          </label>
          <div className={s.radioDesc}>דורש התאמה אחת לפחות מכל קבוצה</div>
        </div>
      </div>
    </Modal>
  )
}
