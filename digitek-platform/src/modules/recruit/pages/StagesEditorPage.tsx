import { useMemo, useState } from 'react';
import { supabase } from '../../../lib/supabaseRecruit';
import { useData } from '../hooks/useData';
import { BUILTIN_STAGES, stageLabel, buildPipeline } from '../lib/stages';
import type { CustomScoring, CustomCriterion, CustomStage } from '../types';

const ICONS = ['📁', '📎', '📊', '📝', '🎤', '⭐', '🏆', '💼', '🧩', '📋', '🎨', '💻', '🔍', '🗂️', '📈', '🧠', '🎯', '🛠️'];
const SCORING: { id: CustomScoring; ic: string; t: string; desc: string; ex: string }[] = [
  { id: 'score', ic: '🔢', t: 'ציון מספרי (0–100)', desc: 'מספר אחד בין 0 ל-100. כמו ציון מבחן.', ex: '92' },
  { id: 'criteria', ic: '📊', t: 'ניקוד לפי כמה נושאים', desc: 'כמה היבטים בנפרד (0–100 כל אחד) והמערכת מחשבת ממוצע.', ex: 'איכות 90 · יצירתיות 80 → ממוצע 85' },
  { id: 'passfail', ic: '✅', t: 'עבר / לא עבר', desc: 'רק סימון עבר/לא עבר, בלי מספרים.', ex: 'עבר' },
  { id: 'none', ic: '—', t: 'ללא ציון', desc: 'רק מצרפים קובץ/הערה, בלי הערכה מספרית.', ex: 'קובץ + הערה בלבד' },
];

type Draft = {
  id?: string; name: string; icon: string; attach_file: boolean; has_notes: boolean;
  scoring: CustomScoring; criteria: CustomCriterion[]; gate: boolean; weighted: boolean;
  weight: number; threshold: number; after_key: string;
};
const emptyDraft = (after_key: string): Draft => ({
  name: '', icon: '', attach_file: true, has_notes: true, scoring: 'criteria',
  criteria: [{ key: 'c1', label: '', weight: 50 }, { key: 'c2', label: '', weight: 50 }],
  gate: true, weighted: false, weight: 15, threshold: 70, after_key,
});

export default function StagesEditorPage() {
  const data = useData();
  const tender = data.tender;
  const disabled = tender?.disabled_stages ?? [];

  const [draft, setDraft] = useState<Draft | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [iconOpen, setIconOpen] = useState(false);
  const [warnStage, setWarnStage] = useState<{ builtin: boolean; key: string; name: string; nextName?: string } | null>(null);
  const [renameKey, setRenameKey] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');

  const saveRename = async (key: string) => {
    if (!tender) { setRenameKey(null); return; }
    const v = renameVal.trim();
    const labels = { ...(tender.stage_labels ?? {}) };
    if (v && v !== stageLabel(key)) labels[key] = v; else delete labels[key];
    const { error } = await supabase.from('tenders').update({ stage_labels: labels }).eq('id', tender.id);
    if (error) alert('שינוי השם נכשל: ' + error.message); else await data.reload();
    setRenameKey(null);
  };

  const pipeline = useMemo(() => buildPipeline(data.customStages, disabled, tender?.stage_labels), [data.customStages, disabled, tender?.stage_labels]);

  const openNew = (afterKey: string) => { setEditId(null); setDraft(emptyDraft(afterKey)); setStep(1); setIconOpen(false); };
  const openEdit = (s: CustomStage) => {
    setEditId(s.id);
    setDraft({ id: s.id, name: s.name, icon: s.icon, attach_file: s.attach_file, has_notes: s.has_notes,
      scoring: s.scoring, criteria: s.criteria?.length ? s.criteria : [{ key: 'c1', label: '', weight: 100 }],
      gate: s.gate, weighted: s.weighted, weight: s.weight, threshold: s.threshold, after_key: s.after_key });
    setStep(1); setIconOpen(false);
  };

  const saveStage = async () => {
    if (!tender || !draft) return;
    const sameSeg = data.customStages.filter(c => c.after_key === draft.after_key && c.id !== editId);
    const ord = editId
      ? (data.customStages.find(c => c.id === editId)?.ord ?? sameSeg.length)
      : (sameSeg.reduce((m, c) => Math.max(m, c.ord), -1) + 1);
    const row = {
      tender_id: tender.id, name: draft.name.trim(), icon: draft.icon,
      attach_file: draft.attach_file, has_notes: draft.has_notes, scoring: draft.scoring,
      criteria: draft.scoring === 'criteria' ? draft.criteria.filter(c => c.label.trim()) : [],
      gate: draft.gate, weighted: draft.weighted, weight: draft.weight, threshold: draft.threshold,
      after_key: draft.after_key, ord,
    };
    const { error } = editId
      ? await supabase.from('custom_stages').update(row).eq('id', editId)
      : await supabase.from('custom_stages').insert(row);
    if (error) { alert('שמירה נכשלה: ' + error.message); return; }
    setDraft(null); setEditId(null); await data.reload();
  };

  const doDelete = async () => {
    if (!warnStage || !tender) return;
    if (warnStage.builtin) {
      const next = Array.from(new Set([...disabled, warnStage.key]));
      const { error } = await supabase.from('tenders').update({ disabled_stages: next }).eq('id', tender.id);
      if (error) alert('שגיאה: ' + error.message);
    } else {
      const { error } = await supabase.from('custom_stages').delete().eq('id', warnStage.key);
      if (error) alert('שגיאה: ' + error.message);
    }
    setWarnStage(null); await data.reload();
  };

  const enableBuiltin = async (key: string) => {
    if (!tender) return;
    const { error } = await supabase.from('tenders').update({ disabled_stages: disabled.filter(k => k !== key) }).eq('id', tender.id);
    if (error) alert('שגיאה: ' + error.message); else await data.reload();
  };

  if (data.loading) return <div className="loadingWrap">טוען נתונים...</div>;

  const hiddenBuiltins = BUILTIN_STAGES.filter(b => disabled.includes(b.key));
  const canNext = step > 1 || !!draft?.name.trim();

  return (
    <div>
      <div className="panel">
        <h3>🧱 עורך שלבים — {tender?.title}</h3>
        <small className="dim">בנה שלבים משלך (למשל "תיק עבודות"), שנה מיקום, או הסתר שלב מובנה. השינויים חלים על הגיוס הזה בלבד.</small>
      </div>

      <div className="panel">
        <h4 style={{ marginBottom: 8 }}>צינור הגיוס — לחץ ➕ להוספת שלב</h4>
        <div className="seFlow">
          {pipeline.map((it, i) => (
            <div key={it.key} style={{ display: 'contents' }}>
              {i > 0 && <button className="seAdd" title="הוסף שלב כאן" onClick={() => openNew(prevBuiltinKey(pipeline, i))}>＋</button>}
              <div className={`seNode ${it.type === 'custom' ? 'custom' : ''}`}>
                <span className="seDel" title={it.type === 'builtin' ? 'הסתר שלב' : 'מחק שלב'}
                  onClick={() => setWarnStage({ builtin: it.type === 'builtin', key: it.key, name: it.type === 'custom' ? it.stage.name : stageLabel(it.key, tender?.stage_labels), nextName: pipeline[i + 1]?.label })}>🗑</span>
                {it.type === 'custom' && <span className="seEdit" title="ערוך" onClick={() => openEdit(it.stage)}>✎</span>}
                {it.type === 'builtin' && renameKey !== it.key && <span className="seEdit" title="שנה שם" onClick={() => { setRenameKey(it.key); setRenameVal(stageLabel(it.key, tender?.stage_labels)); }}>✎</span>}
                {renameKey === it.key ? (
                  <input className="seRenameInput" autoFocus value={renameVal}
                    onChange={e => setRenameVal(e.target.value)}
                    onBlur={() => void saveRename(it.key)}
                    onKeyDown={e => { if (e.key === 'Enter') void saveRename(it.key); if (e.key === 'Escape') setRenameKey(null); }} />
                ) : (
                  <div className="seNodeName">{it.label}</div>
                )}
                <small className="dim">{it.type === 'builtin' ? 'שלב מובנה' : customMeta(it.stage)}</small>
              </div>
            </div>
          ))}
        </div>

        {hiddenBuiltins.length > 0 && (
          <div style={{ marginTop: 14 }}>
            <small className="dim">שלבים מובנים שהוסתרו:</small>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
              {hiddenBuiltins.map(b => (
                <button key={b.key} className="fbtn" onClick={() => void enableBuiltin(b.key)}>↩ החזר: {stageLabel(b.key, tender?.stage_labels)}</button>
              ))}
            </div>
          </div>
        )}
      </div>

      {draft && (
        <WizardModal
          draft={draft} setDraft={setDraft} step={step} setStep={setStep}
          iconOpen={iconOpen} setIconOpen={setIconOpen} editId={editId} canNext={canNext}
          labels={tender?.stage_labels}
          onCancel={() => { setDraft(null); setEditId(null); }} onSave={() => void saveStage()}
        />
      )}

      {warnStage && (
        <div className="modalOverlay" onClick={() => setWarnStage(null)}>
          <div className="warnCard" onClick={e => e.stopPropagation()}>
            <h3 style={{ color: 'var(--red)' }}>🗑 {warnStage.builtin ? 'הסתרת שלב מובנה' : 'מחיקת שלב'} — "{warnStage.name}"</h3>
            {warnStage.builtin ? (
              <div className="warnBox">
                <b>⚠️ זהו שלב מובנה.</b> הסתרתו תשפיע על הגיוס:
                <ul style={{ margin: '6px 20px 0' }}>
                  <li>השלב ייעלם מהתפריט של הגיוס והנתונים שבו לא ייספרו בצינור.</li>
                  <li>הסינון ישתנה — מי שהיה עובר דרך "{warnStage.name}" ימשיך ישירות הלאה.</li>
                  <li>אפשר להחזיר אותו בכל רגע דרך "שלבים שהוסתרו" (הנתונים נשמרים).</li>
                </ul>
              </div>
            ) : (
              <div className="warnBox">מחיקת שלב מותאם זה תסיר אותו ואת כל הנתונים שנאספו בו — פעולה בלתי הפיכה.</div>
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn" style={{ background: 'var(--red)' }} onClick={() => void doDelete()}>{warnStage.builtin ? 'הסתר בכל זאת' : 'מחק בכל זאת'}</button>
              <button className="fbtn" onClick={() => setWarnStage(null)}>ביטול</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function prevBuiltinKey(pipeline: ReturnType<typeof buildPipeline>, idx: number): string {
  for (let i = idx - 1; i >= 0; i--) if (pipeline[i].type === 'builtin') return pipeline[i].key;
  return pipeline[idx - 1]?.type === 'custom' ? (pipeline[idx - 1] as { stage: CustomStage }).stage.after_key : 'hr';
}

function customMeta(s: CustomStage): string {
  const parts = [SCORING.find(x => x.id === s.scoring)?.t, s.attach_file ? 'קובץ' : null, s.gate ? 'שער' : null, s.weighted ? s.weight + '%' : null].filter(Boolean);
  return parts.join(' · ') || 'שלב מותאם';
}

function WizardModal({ draft, setDraft, step, setStep, iconOpen, setIconOpen, editId, canNext, labels, onCancel, onSave }: {
  draft: Draft; setDraft: (d: Draft) => void; step: number; setStep: (n: number) => void;
  iconOpen: boolean; setIconOpen: (b: boolean) => void; editId: string | null; canNext: boolean;
  labels?: Record<string, string>; onCancel: () => void; onSave: () => void;
}) {
  const LBL = ['שם השלב', 'מה עושים בשלב', 'מיקום והשפעה', 'סיכום'];
  const upd = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });
  const setCrit = (i: number, patch: Partial<CustomCriterion>) => {
    const c = draft.criteria.map((x, j) => j === i ? { ...x, ...patch } : x);
    upd({ criteria: c });
  };
  return (
    <div className="modalOverlay" onClick={onCancel}>
      <div className="seWizard" onClick={e => e.stopPropagation()}>
        <div className="seSteps">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className={`seStep ${step === i ? 'active' : step > i ? 'done' : ''}`}>{step > i ? '✓ ' : ''}{LBL[i - 1]}</div>
          ))}
        </div>

        {step === 1 && (
          <div>
            <p className="dim">תן שם ברור לשלב — מה שיופיע בתפריט.</p>
            <div className="field" style={{ marginTop: 10 }}><label>שם השלב</label>
              <input value={draft.name} placeholder="לדוגמה: תיק עבודות" onChange={e => upd({ name: e.target.value })} /></div>
            <button className="fbtn" onClick={() => setIconOpen(!iconOpen)}>{draft.icon ? draft.icon + ' ' : '🏷️ '}אייקון (אופציונלי) {iconOpen ? '▲' : '▼'}</button>
            {iconOpen && (
              <div className="iconGrid" style={{ marginTop: 10 }}>
                <button className={`iconOpt ${!draft.icon ? 'sel' : ''}`} onClick={() => upd({ icon: '' })}>∅</button>
                {ICONS.map(ic => <button key={ic} className={`iconOpt ${draft.icon === ic ? 'sel' : ''}`} onClick={() => { upd({ icon: ic }); setIconOpen(false); }}>{ic}</button>)}
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div>
            <p className="dim">אפשר לשלב — למשל תיק עבודות (קובץ) יחד עם ציון.</p>
            <label className="seGroupLabel">מה מצרפים? (אופציונלי)</label>
            <label className="seCheck"><input type="checkbox" checked={draft.attach_file} onChange={e => upd({ attach_file: e.target.checked })} /> 📎 <b>קובץ או קישור</b> — תיק עבודות</label>
            <label className="seCheck"><input type="checkbox" checked={draft.has_notes} onChange={e => upd({ has_notes: e.target.checked })} /> 📝 <b>הערות</b> — טקסט חופשי</label>
            <label className="seGroupLabel">איך נותנים ציון?</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {SCORING.map(t => (
                <div key={t.id} className={`typeCard2 ${draft.scoring === t.id ? 'sel' : ''}`} onClick={() => upd({ scoring: t.id })}>
                  <div className="ic">{t.ic}</div>
                  <div style={{ flex: 1 }}><b>{t.t}</b><div className="desc">{t.desc}</div>{t.id !== 'none' && <div className="example">כך זה ייראה: {t.ex}</div>}</div>
                </div>
              ))}
            </div>
            {draft.scoring === 'criteria' && (
              <div className="field" style={{ marginTop: 12 }}>
                <label>נושאים לניקוד (משקל %)</label>
                {draft.criteria.map((c, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                    <input style={{ flex: 1 }} value={c.label} placeholder="שם הנושא" onChange={e => setCrit(i, { label: e.target.value })} />
                    <input style={{ width: 90 }} type="number" value={c.weight} onChange={e => setCrit(i, { weight: +e.target.value })} />
                    {draft.criteria.length > 1 && <button className="fbtn" onClick={() => upd({ criteria: draft.criteria.filter((_, j) => j !== i) })}>✕</button>}
                  </div>
                ))}
                <button className="fbtn" onClick={() => upd({ criteria: [...draft.criteria, { key: 'c' + (draft.criteria.length + 1), label: '', weight: 0 }] })}>+ נושא</button>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div>
            <div className="field"><label>ייכנס אחרי השלב:</label>
              <select value={draft.after_key} onChange={e => upd({ after_key: e.target.value })}>
                {BUILTIN_STAGES.map(b => <option key={b.key} value={b.key}>{stageLabel(b.key, labels)}</option>)}
              </select>
            </div>
            <label className="seCheck"><input type="checkbox" checked={draft.gate} onChange={e => upd({ gate: e.target.checked })} /> <span><b>שער מעבר</b> — רק מי שעובר את השלב ימשיך לשלב הבא</span></label>
            <label className="seCheck"><input type="checkbox" checked={draft.weighted} onChange={e => upd({ weighted: e.target.checked })} /> <span><b>נספר בציון הסופי</b> — הציון מהשלב ישתקלל בסיכום</span></label>
            {draft.weighted && <div className="field" style={{ maxWidth: 160 }}><label>כמה אחוז מהציון הסופי?</label><input type="number" value={draft.weight} onChange={e => upd({ weight: +e.target.value })} /></div>}
            {(draft.scoring === 'score' || draft.scoring === 'criteria') && <div className="field" style={{ maxWidth: 160 }}><label>ציון מינימלי למעבר</label><input type="number" value={draft.threshold} onChange={e => upd({ threshold: +e.target.value })} /></div>}
          </div>
        )}

        {step === 4 && (() => {
          const ty = SCORING.find(t => t.id === draft.scoring)!;
          const attach = [draft.attach_file ? 'קובץ/קישור' : null, draft.has_notes ? 'הערות' : null].filter(Boolean).join(' + ') || 'ללא';
          return (
            <div>
              <p>{editId ? 'עדכון שלב:' : 'נוצר שלב חדש:'}</p>
              <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--purple)', margin: '8px 0' }}>{draft.icon} {draft.name}</div>
              <ul style={{ margin: '0 20px', lineHeight: 1.9 }}>
                <li>מצורף: <b>{attach}</b></li>
                <li>שיטת הערכה: <b>{ty.t}</b></li>
                <li>מיקום: אחרי <b>{stageLabel(draft.after_key, labels)}</b></li>
                <li>{draft.gate ? '✅ שער מעבר' : '⬜ ללא שער'} · {draft.weighted ? 'נספר בציון (' + draft.weight + '%)' : 'לא נספר בציון'}</li>
              </ul>
            </div>
          );
        })()}

        <div className="seNav">
          {step > 1 ? <button className="fbtn" onClick={() => setStep(step - 1)}>→ הקודם</button> : <span />}
          {step < 4
            ? <button className="btn" disabled={!canNext} onClick={() => setStep(step + 1)}>הבא ←</button>
            : <button className="btn" onClick={onSave}>{editId ? '💾 שמור שינויים' : '✅ צור שלב'}</button>}
        </div>
      </div>
    </div>
  );
}
