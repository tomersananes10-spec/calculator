import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../../../lib/supabaseRecruit';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { avg, calcTotal, effScores, IV_CRITERIA } from '../lib/calc';
import { stageLabel } from '../lib/stages';
import WithdrawToggle from '../components/WithdrawToggle';
import type { CustomStageEntry } from '../types';

type Draft = {
  score: number | null; scores: Record<string, number | null>; verdict: 'pass' | 'fail' | null;
  file_ref: string; file_is_link: boolean; notes: string;
};

export default function CustomStagePage() {
  const { id } = useParams<{ id: string }>();
  const { profile, session } = useAuth();
  const data = useData();
  const isAdmin = profile?.role === 'admin';
  const canScore = profile?.role === 'admin' || profile?.role === 'interviewer';
  const threshold = data.tender?.pass_threshold ?? 70;

  const [selId, setSelId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  const stage = data.customStages.find(s => s.id === id) ?? null;
  const entries = (stage && data.customEntries[stage.id]) || {};

  // עבר את השלב הקודם (לפי after_key)
  const passedPrev = (cid: string): boolean => {
    const c = data.candidates.find(x => x.id === cid);
    if (!c || c.withdrawn) return false;
    switch (stage?.after_key) {
      case 'hr':
        return data.requirements.length === 0 || data.hrScreenings[cid]?.hr_status === 'approved';
      case 'mapal': {
        const sc = data.scores[cid];
        const m = sc ? calcTotal(effScores(sc.base_scores, sc.final_scores), data.criteria) : null;
        return data.decisions[cid]?.decision === 'go' || (m !== null && m >= threshold);
      }
      case 'tests':
        return data.interviewIds.includes(cid);
      case 'interviews':
      case 'references': {
        const ivs = data.interviews.filter(i => i.candidate_id === cid);
        if (!ivs.length) return false;
        if (ivs.some(i => i.recommendation === 'no')) return false;
        if (ivs.some(i => i.recommendation === 'yes')) return true;
        const vals = ivs.map(iv => iv.override_score ?? avg(IV_CRITERIA.map(([k]) => iv.scores[k]))).filter((v): v is number => v !== null);
        const s = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
        return s !== null && s >= threshold;
      }
      default:
        return true;
    }
  };

  const list = useMemo(() =>
    data.candidates.filter(c => !c.withdrawn && passedPrev(c.id)).sort((a, b) => a.name.localeCompare(b.name, 'he')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, stage, threshold]);

  const sel = data.candidates.find(c => c.id === selId) ?? null;

  const entryScore = (e: CustomStageEntry | undefined): number | null => {
    if (!e || !stage) return null;
    if (stage.scoring === 'score') return e.score;
    if (stage.scoring === 'criteria') return avg(stage.criteria.map(cr => e.scores[cr.key]));
    return null;
  };
  const passed = (cid: string): boolean | null => {
    if (!stage) return null;
    const e = entries[cid];
    if (!e) return null;
    if (stage.scoring === 'passfail') return e.verdict === 'pass';
    if (stage.scoring === 'none') return !!(e.file_ref || e.notes.trim());
    const s = entryScore(e);
    return s === null ? null : s >= stage.threshold;
  };

  const loadDraft = (cid: string): Draft => {
    const e = entries[cid];
    return {
      score: e?.score ?? null, scores: { ...(e?.scores ?? {}) }, verdict: e?.verdict ?? null,
      file_ref: e?.file_ref ?? '', file_is_link: e?.file_is_link ?? true, notes: e?.notes ?? '',
    };
  };
  const select = (cid: string) => { setSelId(cid); setDraft(loadDraft(cid)); };
  const cur = sel && draft ? draft : null;

  const uploadFile = async (file: File) => {
    if (!stage || !sel) return;
    const path = `custom/${stage.id}/${sel.id}-${file.name}`;
    const { error } = await supabase.storage.from('recruit-cvs').upload(path, file, { upsert: true });
    if (error) { alert('העלאה נכשלה: ' + error.message); return; }
    setDraft({ ...cur!, file_ref: path, file_is_link: false });
  };
  const openFile = async (ref: string, isLink: boolean) => {
    if (isLink) {
      let u: URL;
      try { u = new URL(ref); } catch { alert('קישור לא תקין'); return; }
      if (u.protocol !== 'https:' && u.protocol !== 'http:') { alert('קישור לא תקין'); return; }
      window.open(u.href, '_blank', 'noopener,noreferrer');
      return;
    }
    const { data: signed } = await supabase.storage.from('recruit-cvs').createSignedUrl(ref, 3600);
    if (signed) window.open(signed.signedUrl, '_blank');
  };

  const save = async () => {
    if (!stage || !sel || !cur) return;
    setSaving(true);
    const { error } = await supabase.from('custom_stage_entries').upsert({
      stage_id: stage.id, candidate_id: sel.id,
      score: stage.scoring === 'score' ? cur.score : null,
      scores: stage.scoring === 'criteria' ? cur.scores : {},
      verdict: stage.scoring === 'passfail' ? cur.verdict : null,
      file_ref: cur.file_ref || null, file_is_link: cur.file_is_link,
      notes: cur.notes, updated_by: session?.user.id, updated_at: new Date().toISOString(),
    }, { onConflict: 'stage_id,candidate_id' });
    setSaving(false);
    if (error) alert('שמירה נכשלה: ' + error.message); else await data.reload();
  };

  if (data.loading) return <div className="loadingWrap">טוען נתונים...</div>;
  if (!stage) return <div className="emptyState">השלב לא נמצא</div>;

  const critAvg = cur && stage.scoring === 'criteria' ? avg(stage.criteria.map(cr => cur.scores[cr.key])) : null;

  return (
    <div>
      <div className="panel" style={{ marginBottom: 14 }}>
        <h3>{stage.icon} {stage.name}</h3>
        <small className="dim">
          שלב מותאם · מוצגים מי שעברו את השלב הקודם ({stageLabel(stage.after_key, data.tender?.stage_labels)}).
          {stage.gate && ' · שער מעבר פעיל'}{stage.weighted && ` · ${stage.weight}% מהציון הסופי`}
        </small>
      </div>

      <div className="refLayout">
        <div className="refCandList">
          {list.map(c => {
            const p = passed(c.id);
            const e = entries[c.id];
            const done = !!e && (entryScore(e) !== null || e.verdict !== null || !!e.file_ref || !!e.notes.trim());
            return (
              <div key={c.id} className={`refCandItem ${selId === c.id ? 'sel' : ''}`} onClick={() => select(c.id)}>
                <div style={{ minWidth: 0 }}><b>{c.name}</b><small className="dim">{c.vendor}</small></div>
                {!done ? <span className="pill neutral">טרם</span>
                  : p === true ? <span className="pill pass">✔ עבר</span>
                  : p === false ? <span className="pill fail">✖ לא עבר</span>
                  : <span className="pill blue">✓ הוזן</span>}
              </div>
            );
          })}
          {list.length === 0 && <div className="emptyState">אין מועמדים בשלב זה</div>}
        </div>

        {!sel || !cur ? (
          <div className="panel emptyState">בחר מועמד/ת מהרשימה</div>
        ) : (
          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>{sel.name} <small className="dim" style={{ display: 'inline' }}>· {sel.vendor}</small></h3>
              <WithdrawToggle candidate={sel} />
            </div>

            {stage.attach_file && (
              <div className="field" style={{ marginTop: 12 }}>
                <label>📎 קובץ או קישור (תיק עבודות)</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input style={{ flex: 1, minWidth: 180 }} placeholder="הדבק קישור (Behance/GitHub/Drive)..."
                    value={cur.file_is_link ? cur.file_ref : ''} disabled={!canScore || (!cur.file_is_link && !!cur.file_ref)}
                    onChange={e => setDraft({ ...cur, file_ref: e.target.value, file_is_link: true })} />
                  {canScore && <label className="btn secondary small" style={{ cursor: 'pointer' }}>
                    ⬆ העלה קובץ<input type="file" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && void uploadFile(e.target.files[0])} />
                  </label>}
                  {cur.file_ref && <button className="btn small" onClick={() => void openFile(cur.file_ref, cur.file_is_link)}>פתח</button>}
                </div>
                {cur.file_ref && !cur.file_is_link && <small className="dim">קובץ הועלה ✓</small>}
              </div>
            )}

            {stage.scoring === 'score' && (
              <div className="ivScoreBox"><label style={{ fontWeight: 700 }}>ציון (0–100):</label>
                <input type="number" min={0} max={100} className="ivOverrideInput" disabled={!canScore} value={cur.score ?? ''}
                  onChange={e => setDraft({ ...cur, score: e.target.value === '' ? null : Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0)) })} />
                <small className="dim" style={{ display: 'inline' }}>סף מעבר: {stage.threshold}</small>
              </div>
            )}

            {stage.scoring === 'criteria' && (
              <div style={{ marginTop: 8 }}>
                {stage.criteria.map(cr => (
                  <div className="ivCritRow" key={cr.key}>
                    <span>{cr.label} <small className="dim">({cr.weight}%)</small></span>
                    <input type="number" min={0} max={100} disabled={!canScore} value={cur.scores[cr.key] ?? ''}
                      onChange={e => setDraft({ ...cur, scores: { ...cur.scores, [cr.key]: e.target.value === '' ? null : Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0)) } })} />
                  </div>
                ))}
                <div className="ivScoreBox"><b>ממוצע: {critAvg ?? '—'}</b> <small className="dim" style={{ display: 'inline' }}>סף מעבר: {stage.threshold}</small></div>
              </div>
            )}

            {stage.scoring === 'passfail' && (
              <div className="recBtns" style={{ marginTop: 12 }}>
                {(['pass', 'fail'] as const).map(v => (
                  <button key={v} className={`fbtn ${cur.verdict === v ? 'active' : ''}`} disabled={!canScore}
                    onClick={() => setDraft({ ...cur, verdict: cur.verdict === v ? null : v })}>{v === 'pass' ? '✔ עבר' : '✖ לא עבר'}</button>
                ))}
              </div>
            )}

            {stage.has_notes && (
              <div className="field" style={{ marginTop: 12 }}><label>הערות</label>
                <textarea rows={3} disabled={!canScore} value={cur.notes} onChange={e => setDraft({ ...cur, notes: e.target.value })} /></div>
            )}

            {canScore && <button className="btn" style={{ marginTop: 12 }} onClick={() => void save()} disabled={saving}>{saving ? 'שומר...' : '💾 שמור'}</button>}
            {isAdmin && stage.weighted && <small className="dim" style={{ display: 'block', marginTop: 8 }}>הציון בשלב זה נספר {stage.weight}% מהציון הסופי בסיכום.</small>}
          </div>
        )}
      </div>
    </div>
  );
}
