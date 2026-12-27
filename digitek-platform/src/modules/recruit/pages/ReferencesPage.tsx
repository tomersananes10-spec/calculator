import { useMemo, useState } from 'react';
import { supabase } from '../../../lib/supabaseRecruit';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { avg, referencesAvg, combinedInterview, IV_CRITERIA } from '../lib/calc';
import WithdrawToggle from '../components/WithdrawToggle';
import type { CandidateReference } from '../types';

type RefDraft = {
  ref_name: string; ref_role: string; ref_company: string;
  relationship: string; phone: string; email: string;
  score: number | null; note: string;
};

const EMPTY: RefDraft = { ref_name: '', ref_role: '', ref_company: '', relationship: '', phone: '', email: '', score: null, note: '' };

export default function ReferencesPage() {
  const { profile, session } = useAuth();
  const data = useData();
  const isAdmin = profile?.role === 'admin';

  const [selId, setSelId] = useState<string | null>(null);
  const [draft, setDraft] = useState<[RefDraft, RefDraft] | null>(null);
  const [saving, setSaving] = useState(false);

  const threshold = data.tender?.pass_threshold ?? 70;

  // עבר את הראיון = לא הוסר, רואיין, לא "לא עובר", ו-(המלצה "עובר" או ציון ≥ סף)
  const passedInterview = (cid: string): boolean => {
    const ivs = data.interviews.filter(i => i.candidate_id === cid);
    if (!ivs.length) return false;
    if (ivs.some(i => i.recommendation === 'no')) return false;
    if (ivs.some(i => i.recommendation === 'yes')) return true;
    const vals = ivs.map(iv => iv.override_score ?? avg(IV_CRITERIA.map(([k]) => iv.scores[k])))
      .filter((v): v is number => v !== null);
    const sc = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    return sc !== null && sc >= threshold;
  };

  // ממליצים = רק מי שעבר את שלב הראיון (סינון לפי השלב הקודם)
  const list = useMemo(() =>
    data.candidates
      .filter(c => !c.withdrawn && data.interviewIds.includes(c.id) && passedInterview(c.id))
      .sort((a, b) => a.name.localeCompare(b.name, 'he')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.candidates, data.interviewIds, data.interviews, threshold]);

  const sel = data.candidates.find(c => c.id === selId) ?? null;

  const refsOf = (cid: string): CandidateReference[] => data.references[cid] ?? [];
  const refCount = (cid: string) => refsOf(cid).filter(r => r.ref_name.trim()).length;

  // ממוצע ציוני הראיון של המועמד (override_score ?? ממוצע קריטריונים), ממוצע על פני המראיינים
  const interviewScore = (cid: string): number | null => {
    const ivs = data.interviews.filter(i => i.candidate_id === cid);
    const vals = ivs.map(iv => iv.override_score ?? avg(IV_CRITERIA.map(([k]) => iv.scores[k])))
      .filter((v): v is number => v !== null);
    return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10 : null;
  };

  const loadDraft = (cid: string): [RefDraft, RefDraft] => {
    const rows = refsOf(cid);
    const bySlot = (s: number) => rows.find(r => r.slot === s);
    const from = (r?: CandidateReference): RefDraft => r ? {
      ref_name: r.ref_name, ref_role: r.ref_role, ref_company: r.ref_company,
      relationship: r.relationship, phone: r.phone, email: r.email, score: r.score, note: r.note,
    } : { ...EMPTY };
    return [from(bySlot(1)), from(bySlot(2))];
  };

  const select = (cid: string) => { setSelId(cid); setDraft(loadDraft(cid)); };

  const cur = sel && draft ? draft : null;

  const setRef = (i: 0 | 1, patch: Partial<RefDraft>) => {
    if (!cur) return;
    const next: [RefDraft, RefDraft] = [{ ...cur[0] }, { ...cur[1] }];
    next[i] = { ...next[i], ...patch };
    setDraft(next);
  };

  const save = async () => {
    if (!sel || !cur) return;
    setSaving(true);
    const rows = ([1, 2] as const).map((slot, i) => ({
      candidate_id: sel.id,
      slot,
      ...cur[i],
      updated_by: session?.user.id,
      updated_at: new Date().toISOString(),
    }));
    const { error } = await supabase.from('candidate_references').upsert(rows, { onConflict: 'candidate_id,slot' });
    setSaving(false);
    if (error) alert('שמירה נכשלה: ' + error.message);
    else await data.reload();
  };

  if (data.loading) return <div className="loadingWrap">טוען נתונים...</div>;

  const ivAvg = sel ? interviewScore(sel.id) : null;
  const rAvg = cur ? referencesAvg([{ score: cur[0].score }, { score: cur[1].score }]) : null;
  const comb = combinedInterview(ivAvg, rAvg);

  return (
    <div>
      <div className="panel" style={{ marginBottom: 14 }}>
        <h3>👥 ממליצים</h3>
        <small className="dim">מוצגים רק מועמדים ש<b>עברו את הראיון</b>. כל אחד נדרש ל-2 ממליצים; ממוצע ציוני הממליצים מצטרף לרכיב הראיון בסיכום.</small>
      </div>

      <div className="refLayout">
        <div className="refCandList">
          {list.map(c => (
            <div key={c.id} className={`refCandItem ${selId === c.id ? 'sel' : ''}`} onClick={() => select(c.id)}>
              <div style={{ minWidth: 0 }}>
                <b>{c.name}</b>
                <small className="dim">{c.vendor}</small>
              </div>
              {c.withdrawn
                ? <span className="pill fail">🚫 הוסרה</span>
                : (() => { const n = refCount(c.id); return (
                  <span className={`pill ${n >= 2 ? 'pass' : n === 1 ? 'warn' : 'neutral'}`}>{n}/2</span>
                ); })()}
            </div>
          ))}
          {list.length === 0 && <div className="emptyState">אין עדיין מועמדים שעברו את הראיון</div>}
        </div>

        {!sel || !cur ? (
          <div className="panel emptyState">בחר מועמד/ת מהרשימה כדי להזין ממליצים</div>
        ) : (
          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>{sel.name} <small className="dim" style={{ display: 'inline' }}>· {sel.vendor}</small>
                {sel.withdrawn && <span className="pill fail" style={{ marginRight: 8 }}>🚫 הוסרה מועמדות</span>}</h3>
              <WithdrawToggle candidate={sel} />
            </div>
            <div className="refCardGrid">
              {([0, 1] as const).map(i => {
                const r = cur[i];
                const done = r.ref_name.trim() !== '' && typeof r.score === 'number';
                return (
                  <div key={i} className={`refCard ${done ? 'done' : ''}`}>
                    <h4>ממליץ {i + 1} {done ? <span className="pill pass">✓</span> : <span className="pill warn">חסר</span>}</h4>
                    <div className="field"><label>שם</label>
                      <input disabled={!isAdmin} value={r.ref_name} onChange={e => setRef(i, { ref_name: e.target.value })} /></div>
                    <div className="refRow2">
                      <div className="field"><label>תפקיד</label>
                        <input disabled={!isAdmin} value={r.ref_role} onChange={e => setRef(i, { ref_role: e.target.value })} /></div>
                      <div className="field"><label>חברה</label>
                        <input disabled={!isAdmin} value={r.ref_company} onChange={e => setRef(i, { ref_company: e.target.value })} /></div>
                    </div>
                    <div className="refRow2">
                      <div className="field"><label>קשר למועמד</label>
                        <input disabled={!isAdmin} value={r.relationship} onChange={e => setRef(i, { relationship: e.target.value })} /></div>
                      <div className="field"><label>טלפון</label>
                        <input disabled={!isAdmin} value={r.phone} onChange={e => setRef(i, { phone: e.target.value })} /></div>
                    </div>
                    <div className="field"><label>המלצה / התרשמות</label>
                      <textarea rows={2} disabled={!isAdmin} value={r.note} onChange={e => setRef(i, { note: e.target.value })} /></div>
                    <div className="field"><label>ציון ממליץ (0–100)</label>
                      <input type="number" min={0} max={100} className="scoreInput" disabled={!isAdmin}
                        value={r.score ?? ''}
                        onChange={e => setRef(i, { score: e.target.value === '' ? null : Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0)) })} /></div>
                  </div>
                );
              })}
            </div>

            <div className="refScoreBox">
              <div className="line"><span>ממוצע ציוני הראיון</span><span>{ivAvg ?? '—'}</span></div>
              <div className="line"><span>ממוצע ממליצים ({[cur[0].score, cur[1].score].filter(s => typeof s === 'number').length})</span><span>{rAvg ?? '—'}</span></div>
              <div className="line total"><span>רכיב ראיון משולב →</span><span>{comb ?? '—'}</span></div>
            </div>

            {isAdmin && (
              <button className="btn" style={{ marginTop: 14 }} onClick={() => void save()} disabled={saving}>
                {saving ? 'שומר...' : '💾 שמור ממליצים'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
