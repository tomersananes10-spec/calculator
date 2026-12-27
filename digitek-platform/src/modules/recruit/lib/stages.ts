import type { CustomStage, CustomStageEntry, RecruitRole } from '../types';

export interface BuiltinStage {
  key: string;
  icon: string;
  label: string;
  path: string;
  disableable: boolean;
  roles: RecruitRole[];
}

/** השלבים המובנים של צינור הגיוס (לפי הסדר) */
export const BUILTIN_STAGES: BuiltinStage[] = [
  { key: 'hr', icon: '🗂️', label: '🗂️ תנאי סף', path: '/recruit/hr', disableable: true, roles: ['admin', 'viewer'] },
  { key: 'mapal', icon: '📊', label: '📊 מפ"ל', path: '/recruit/mapal', disableable: true, roles: ['admin', 'viewer'] },
  { key: 'tests', icon: '📝', label: '📝 מבחנים', path: '/recruit/tests', disableable: true, roles: ['admin', 'viewer'] },
  { key: 'interviews', icon: '🎤', label: '🎤 ראיונות', path: '/recruit/interviews', disableable: false, roles: ['admin', 'interviewer', 'viewer'] },
  { key: 'references', icon: '👥', label: '👥 ממליצים', path: '/recruit/references', disableable: true, roles: ['admin', 'viewer'] },
  { key: 'summary', icon: '🏁', label: '🏁 סיכום', path: '/recruit/summary', disableable: false, roles: ['admin', 'viewer'] },
];

export const BUILTIN_LABEL: Record<string, string> = {
  hr: 'תנאי סף', mapal: 'מפ"ל', tests: 'מבחנים', interviews: 'ראיונות', references: 'ממליצים', summary: 'סיכום',
};

/** שם התצוגה של שלב מובנה — override פר-גיוס (stage_labels) אם קיים, אחרת ברירת המחדל */
export function stageLabel(key: string, labels?: Record<string, string>): string {
  const override = labels?.[key]?.trim();
  return override || BUILTIN_LABEL[key] || key;
}

export type PipelineItem =
  | { type: 'builtin'; key: string; label: string; path: string; roles: RecruitRole[] }
  | { type: 'custom'; key: string; label: string; path: string; roles: RecruitRole[]; stage: CustomStage };

/** בונה את צינור הגיוס בפועל: שלבים מובנים (פרט למושבתים) + שלבים מותאמים במיקומם.
 *  labels — override שמות פר-גיוס (tender.stage_labels); אם לא סופק, שמות ברירת המחדל. */
export function buildPipeline(customStages: CustomStage[], disabled: string[], labels?: Record<string, string>): PipelineItem[] {
  const out: PipelineItem[] = [];
  for (const b of BUILTIN_STAGES) {
    if (!disabled.includes(b.key)) {
      out.push({ type: 'builtin', key: b.key, label: `${b.icon} ${stageLabel(b.key, labels)}`, path: b.path, roles: b.roles });
    }
    customStages
      .filter(c => c.after_key === b.key)
      .sort((a, b2) => a.ord - b2.ord)
      .forEach(c => out.push({
        type: 'custom', key: c.id, label: `${c.icon ? c.icon + ' ' : ''}${c.name}`,
        path: `/recruit/stage/${c.id}`, roles: ['admin', 'interviewer', 'viewer'], stage: c,
      }));
  }
  return out;
}

/** הציון המספרי של מועמד בשלב מותאם (עבר/לא-עבר → 100/0) */
export function customStageValue(stage: CustomStage, entry: CustomStageEntry | undefined): number | null {
  if (!entry) return null;
  if (stage.scoring === 'score') return entry.score;
  if (stage.scoring === 'criteria') {
    const vals = stage.criteria.map(c => entry.scores[c.key]).filter((v): v is number => typeof v === 'number');
    return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10 : null;
  }
  if (stage.scoring === 'passfail') return entry.verdict === 'pass' ? 100 : entry.verdict === 'fail' ? 0 : null;
  return null;
}

/** האם המועמד עבר את השלב המותאם (true/false/null=טרם הוזן) */
export function customStagePassed(stage: CustomStage, entry: CustomStageEntry | undefined): boolean | null {
  if (!entry) return null;
  if (stage.scoring === 'passfail') return entry.verdict === 'pass' ? true : entry.verdict === 'fail' ? false : null;
  if (stage.scoring === 'none') return (entry.file_ref || entry.notes.trim()) ? true : null;
  const v = customStageValue(stage, entry);
  return v === null ? null : v >= stage.threshold;
}

export const SCORING_LABEL: Record<string, string> = {
  score: 'ציון מספרי (0–100)',
  criteria: 'ניקוד לפי כמה נושאים',
  passfail: 'עבר / לא עבר',
  none: 'ללא ציון',
};
