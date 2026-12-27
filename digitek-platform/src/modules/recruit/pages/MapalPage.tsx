import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../../lib/supabaseRecruit';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { calcTotal, effScores, fitScores, DECISION_LABELS, STABILITY_LABELS } from '../lib/calc';
import WithdrawToggle from '../components/WithdrawToggle';
import type { Candidate, Decision, ScoreMap } from '../types';

interface Row {
  c: Candidate;
  base: ScoreMap;
  final: ScoreMap | null;
  eff: ScoreMap;
  evidence: Record<string, string>;
  total: number;
  baseTotal: number;
  pass: boolean;
  edited: boolean;
  decision: Decision;
  note: string;
  rank: number;
}

type Filter = 'all' | 'pass' | 'fail' | 'warn' | 'stable' | 'unstable' | 'go' | 'think' | 'mynote';

export default function MapalPage() {
  const { profile, session } = useAuth();
  const data = useData();
  const isAdmin = profile?.role === 'admin';
  const threshold = data.tender?.pass_threshold ?? 70;

  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const [sortKey, setSortKey] = useState<string>('total');
  const [sortDir, setSortDir] = useState<-1 | 1>(-1);
  const [showApproved, setShowApproved] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, ScoreMap>>({});
  const [fitWarn, setFitWarn] = useState<Record<string, string>>({});

  const hasGate = data.requirements.length > 0;
  const gatedCandidates = useMemo(() =>
    hasGate ? data.candidates.filter(c => data.hrScreenings[c.id]?.hr_status === 'approved') : data.candidates,
    [data.candidates, data.hrScreenings, hasGate]);
  const hrPendingCount = data.candidates.length - gatedCandidates.length;

  const rows: Row[] = useMemo(() => {
    const list = gatedCandidates.map(c => {
      const sc = data.scores[c.id];
      const base = sc?.base_scores ?? {};
      const final = sc?.final_scores ?? null;
      const eff = effScores(base, final);
      const total = calcTotal(eff, data.criteria);
      const d = data.decisions[c.id];
      return {
        c, base, final, eff,
        evidence: sc?.evidence ?? {},
        total,
        baseTotal: calcTotal(base, data.criteria),
        pass: total >= threshold,
        edited: final !== null,
        decision: (d?.decision ?? null) as Decision,
        note: d?.note ?? '',
        rank: 0,
      };
    });
    [...list].sort((a, b) => b.total - a.total).forEach((r, i) => { r.rank = i + 1; });
    return list;
  }, [gatedCandidates, data.scores, data.decisions, data.criteria, threshold]);

  const filtered = useMemo(() => {
    let out = rows;
    if (filter === 'pass') out = out.filter(r => r.pass);
    if (filter === 'fail') out = out.filter(r => !r.pass);
    if (filter === 'warn') out = out.filter(r => r.c.threshold_status === 'warn');
    if (filter === 'stable') out = out.filter(r => r.c.stability_level === 'stable');
    if (filter === 'unstable') out = out.filter(r => r.c.stability_level !== 'stable');
    if (filter === 'go') out = out.filter(r => r.decision === 'go');
    if (filter === 'think') out = out.filter(r => r.decision === 'think');
    if (filter === 'mynote') out = out.filter(r => r.note.trim() !== '');
    if (query.trim()) {
      const q = query.trim();
      out = out.filter(r =>
        [r.c.name, r.c.vendor, r.c.exp, r.c.summary, r.c.flags, ...Object.values(r.evidence)]
          .join(' ').includes(q));
    }
    const dir = sortDir;
    return [...out].sort((a, b) => {
      const va = sortKey === 'name' ? a.c.name : sortKey === 'total' ? a.total : sortKey === 'rank' ? a.rank : (a.eff[sortKey] ?? 0);
      const vb = sortKey === 'name' ? b.c.name : sortKey === 'total' ? b.total : sortKey === 'rank' ? b.rank : (b.eff[sortKey] ?? 0);
      if (typeof va === 'string') return dir * va.localeCompare(vb as string, 'he');
      return dir * ((va as number) - (vb as number));
    });
  }, [rows, filter, query, sortKey, sortDir]);

  const stats = useMemo(() => ({
    pass: rows.filter(r => r.pass).length,
    fail: rows.filter(r => !r.pass).length,
    warn: rows.filter(r => r.c.threshold_status === 'warn').length,
    go: rows.filter(r => r.decision === 'go').length,
    no: rows.filter(r => r.decision === 'no').length,
    avg: rows.length ? Math.round(rows.reduce((a, r) => a + r.total, 0) / rows.length * 10) / 10 : 0,
  }), [rows]);

  const sortBy = (k: string) => {
    if (sortKey === k) setSortDir(d => (d === -1 ? 1 : -1));
    else { setSortKey(k); setSortDir(-1); }
  };

  const toggleOpen = (id: string) => setOpenIds(s => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });

  const saveDecision = async (candId: string, patch: { decision?: Decision; note?: string }) => {
    const cur = data.decisions[candId];
    const rec = {
      candidate_id: candId,
      decision: patch.decision !== undefined ? patch.decision : (cur?.decision ?? null),
      note: patch.note !== undefined ? patch.note : (cur?.note ?? ''),
      updated_by: session?.user.id,
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from('decisions').upsert(rec);
    if (error) alert('שמירה נכשלה: ' + error.message);
    else await data.reload();
  };

  const saveScores = async (candId: string, final: ScoreMap | null) => {
    const { error } = await supabase.from('scores')
      .update({ final_scores: final, updated_at: new Date().toISOString() })
      .eq('candidate_id', candId);
    if (error) alert('שמירה נכשלה: ' + error.message);
    else {
      setScoreDrafts(d => { const n = { ...d }; delete n[candId]; return n; });
      await data.reload();
    }
  };

  const openCv = async (path: string) => {
    const { data: signed, error } = await supabase.storage.from('recruit-cvs').createSignedUrl(path, 3600);
    if (error || !signed) { alert('פתיחת קו"ח נכשלה'); return; }
    window.open(signed.signedUrl, '_blank');
  };

  const approved = rows.filter(r => r.decision === 'go').sort((a, b) => b.total - a.total);

  if (data.loading) return <div className="loadingWrap">טוען נתונים...</div>;

  return (
    <div>
      {hasGate && hrPendingCount > 0 && (
        <div className="flagbox" style={{ marginBottom: 14 }}>
          🗂️ <b>{hrPendingCount} מועמדים ממתינים בשלב תנאי הסף</b> ולא מוצגים כאן — <Link to="/recruit/hr">לטיפול במסך תנאי סף</Link>
        </div>
      )}
      <div className="cardsRow">
        <div className="statCard"><b style={{ color: 'var(--green)' }}>{stats.pass}</b><span>עוברים ({threshold}+)</span></div>
        <div className="statCard"><b style={{ color: 'var(--red)' }}>{stats.fail}</b><span>נפסלים</span></div>
        <div className="statCard"><b style={{ color: 'var(--amber)' }}>{stats.warn}</b><span>דגלי תנאי סף</span></div>
        <div className="statCard"><b>{stats.avg}</b><span>ציון ממוצע</span></div>
        <div className="statCard"><b style={{ color: 'var(--primary)' }}>{stats.go}</b><span>ממשיכים לראיון</span></div>
      </div>

      <div className="controls">
        <input type="search" placeholder="🔍 חיפוש חופשי — שם, חברה, טכנולוגיה..." value={query} onChange={e => setQuery(e.target.value)} />
        <button className={`fbtn ${showFilters ? 'active' : ''}`} onClick={() => setShowFilters(s => !s)}>⚙ פילטרים מתקדמים {showFilters ? '▲' : '▼'}{filter !== 'all' ? ' •' : ''}</button>
        <button className="fbtn greenBtn" onClick={() => setShowApproved(true)}>📋 רשימת המאושרים ({approved.length})</button>
      </div>
      {showFilters && (
        <div className="controls">
          {([['all', 'הכל'], ['pass', '✅ עוברים'], ['fail', '❌ נפסלים'], ['warn', '⚠ תנאי סף'], ['stable', '📅 יציבים'], ['unstable', '📅 לא יציבים'], ['go', '▶ ממשיכים'], ['think', '🤔 בחשיבה'], ['mynote', '📝 עם הערות']] as [Filter, string][]).map(([f, l]) => (
            <button key={f} className={`fbtn ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>{l}</button>
          ))}
          <button className="fbtn" onClick={() => setOpenIds(new Set(filtered.map(r => r.c.id)))}>⤵ פתח הכל</button>
          <button className="fbtn" onClick={() => setOpenIds(new Set())}>⤴ סגור הכל</button>
        </div>
      )}

      <div className="tblwrap">
        <table className="data">
          <thead>
            <tr>
              <th onClick={() => sortBy('rank')}>#</th>
              <th onClick={() => sortBy('name')}>מועמד/ת</th>
              <th>חברה מפנה</th>
              <th>קשר</th>
              <th>תנאי סף</th>
              <th>יציבות</th>
              {data.criteria.map(cr => <th key={cr.key} onClick={() => sortBy(cr.key)} title={cr.label}>{cr.key} ({cr.weight}%)</th>)}
              <th onClick={() => sortBy('total')}>סה"כ</th>
              <th>סטטוס</th>
              <th>החלטה</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(r => {
              const open = openIds.has(r.c.id);
              const draft = scoreDrafts[r.c.id] ?? r.eff;
              const draftTotal = calcTotal(draft, data.criteria);
              const conflict = (r.decision === 'no' && r.total >= threshold) || (r.decision === 'go' && r.total < threshold);
              return (
                <FragmentRow key={r.c.id}>
                  <tr className={`mainrow ${r.pass ? '' : 'fail'} ${open ? 'open' : ''}`} onClick={() => toggleOpen(r.c.id)}>
                    <td style={{ textAlign: 'center', fontWeight: 700 }}>{r.rank}</td>
                    <td style={{ minWidth: 150, maxWidth: 210 }}>
                      <span className="chev">◀</span><b>{r.c.name}</b>
                      <small className="dim">{r.c.exp}</small>
                    </td>
                    <td style={{ maxWidth: 140, overflowWrap: 'anywhere' }}>{r.c.vendor}<small className="dim">{r.c.vendor_contact}</small></td>
                    <td style={{ minWidth: 170, maxWidth: 210, overflowWrap: 'anywhere' }}><small className="dim" style={{ whiteSpace: 'nowrap' }}>{r.c.phone}</small><small className="dim">{r.c.email}</small></td>
                    <td>{r.c.threshold_status === 'pass'
                      ? <span className="pill ok">✓ עומד</span>
                      : <span className="pill warn" title={r.c.threshold_note}>⚠ גבולי</span>}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`pill ${r.c.stability_level === 'stable' ? 'ok' : r.c.stability_level === 'low' ? 'fail' : 'warn'}`} title={r.c.stability_note}>
                        {STABILITY_LABELS[r.c.stability_level]}
                      </span>
                    </td>
                    {data.criteria.map(cr => (
                      <td key={cr.key} className={`score ${(r.eff[cr.key] ?? 0) >= threshold ? 'scoreHigh' : 'scoreLow'}`}>{r.eff[cr.key] ?? '—'}</td>
                    ))}
                    <td className="total" style={{ color: r.pass ? 'var(--green)' : 'var(--red)' }}>
                      {r.total}{r.edited && <span title={`נקבע על ידך — ההמלצה המקורית: ${r.baseTotal}`} style={{ fontSize: 11, color: 'var(--amber)' }}> ✎</span>}
                    </td>
                    <td>{r.c.withdrawn ? <span className="pill fail">🚫 הוסרה</span> : r.pass ? <span className="pill pass">✅ עובר</span> : <span className="pill fail">❌ נפסל</span>}</td>
                    <td style={{ textAlign: 'center' }}>{r.decision ? <span className={`pill ${r.decision === 'go' ? 'pass' : r.decision === 'no' ? 'fail' : 'warn'}`}>{DECISION_LABELS[r.decision]}</span> : '—'}</td>
                  </tr>
                  {open && (
                    <tr>
                      <td colSpan={9 + data.criteria.length}>
                        <div className="dwrap">
                          <p><b>נימוק:</b> {r.c.summary}</p>
                          <div className="flagbox" style={{ background: 'var(--primary-bg)' }}>
                            <b>📅 יציבות תעסוקתית — {STABILITY_LABELS[r.c.stability_level]}:</b> {r.c.stability_note}
                          </div>
                          {r.c.threshold_status === 'warn' && <div className="flagbox"><b>⚠ תנאי סף:</b> {r.c.threshold_note}</div>}
                          <h4>ראיות לפי קריטריון</h4>
                          <div className="evgrid">
                            {data.criteria.map(cr => (
                              <div className="evbox" key={cr.key}>
                                <b>{cr.label} ({cr.weight}%) — {draft[cr.key] ?? '—'}{(draft[cr.key] ?? 0) !== (r.base[cr.key] ?? 0) ? ` (המלצה: ${r.base[cr.key]})` : ''}</b>
                                <span>{r.evidence[cr.key] ?? ''}</span>
                              </div>
                            ))}
                          </div>
                          {r.c.flags && <div className="flagbox"><b>🚩 דגלים לתשומת לב:</b> {r.c.flags}</div>}
                          {r.c.interview_questions.length > 0 && (
                            <><h4>שאלות מומלצות לראיון</h4>
                              <ul style={{ paddingRight: 20 }}>{r.c.interview_questions.map((q, i) => <li key={i}>{q}</li>)}</ul></>
                          )}
                          {r.c.cv_path && (
                            <button className="btn secondary small" style={{ marginTop: 8 }} onClick={e => { e.stopPropagation(); void openCv(r.c.cv_path!); }}>
                              📄 פתח קורות חיים
                            </button>
                          )}

                          <div className="mynotes" onClick={e => e.stopPropagation()}>
                            <h4 style={{ marginTop: 0 }}>📝 הערות והחלטת המנהל</h4>
                            <textarea
                              disabled={!isAdmin}
                              placeholder={isAdmin ? 'הערות על המועמד/ת — נשמר ביציאה מהשדה...' : ''}
                              value={noteDrafts[r.c.id] ?? r.note}
                              onChange={e => setNoteDrafts(d => ({ ...d, [r.c.id]: e.target.value }))}
                              onBlur={e => { if (isAdmin && e.target.value !== r.note) void saveDecision(r.c.id, { note: e.target.value }); }}
                            />
                            {isAdmin && (
                              <div className="decbtns">
                                <button className={`dbtn go ${r.decision === 'go' ? 'on' : ''}`} onClick={() => void saveDecision(r.c.id, { decision: 'go' })}>✔ ממשיך לראיון</button>
                                <button className={`dbtn think ${r.decision === 'think' ? 'on' : ''}`} onClick={() => void saveDecision(r.c.id, { decision: 'think' })}>🤔 בחשיבה</button>
                                <button className={`dbtn no ${r.decision === 'no' ? 'on' : ''}`} onClick={() => void saveDecision(r.c.id, { decision: 'no' })}>✖ פסילה שלי</button>
                                <button className="dbtn" onClick={() => void saveDecision(r.c.id, { decision: null })}>איפוס החלטה</button>
                                <WithdrawToggle candidate={r.c} />
                              </div>
                            )}
                          </div>

                          {isAdmin && (
                            <div className="mynotes" style={{ marginTop: 10 }} onClick={e => e.stopPropagation()}>
                              <h4 style={{ marginTop: 0 }}>⚖ ציוני המפ"ל — הקביעה הסופית שלך</h4>
                              <div className="segrid">
                                {data.criteria.map(cr => (
                                  <label key={cr.key}>{cr.key} ({cr.weight}%)
                                    <input
                                      type="number" min={0} max={100}
                                      value={draft[cr.key] ?? 0}
                                      onChange={e => {
                                        const v = Math.max(0, Math.min(100, parseInt(e.target.value || '0', 10) || 0));
                                        setScoreDrafts(d => ({ ...d, [r.c.id]: { ...(d[r.c.id] ?? r.eff), [cr.key]: v } }));
                                      }}
                                    />
                                  </label>
                                ))}
                              </div>
                              <div style={{ marginTop: 8 }}>סה"כ משוקלל: <b style={{ color: draftTotal >= threshold ? 'var(--green)' : 'var(--red)' }}>{draftTotal}</b> <small className="dim" style={{ display: 'inline' }}>(סף מעבר: {threshold})</small></div>
                              {fitWarn[r.c.id] && <div className="errMsg" style={{ marginTop: 8 }}>{fitWarn[r.c.id]}</div>}
                              <div className="decbtns">
                                <button className="dbtn" onClick={() => {
                                  const same = data.criteria.every(cr => (draft[cr.key] ?? 0) === (r.base[cr.key] ?? 0));
                                  void saveScores(r.c.id, same ? null : draft);
                                }}>💾 שמור ציונים</button>
                                {conflict && (
                                  <button className="dbtn" style={{ borderColor: 'var(--amber)', color: 'var(--amber)', fontWeight: 700 }} onClick={() => {
                                    const dir = r.decision === 'no' ? 'down' : 'up';
                                    const s = fitScores(r.base, draft, data.criteria, dir);
                                    const t = calcTotal(s, data.criteria);
                                    if ((dir === 'down' && t >= threshold) || (dir === 'up' && t < threshold)) {
                                      setScoreDrafts(d => ({ ...d, [r.c.id]: s }));
                                      setFitWarn(w => ({ ...w, [r.c.id]: 'הפער גדול מדי להתאמה מאוזנת (±15 לקריטריון) — הציונים לא נשמרו. ערוך ידנית ושמור.' }));
                                    } else {
                                      setFitWarn(w => { const n = { ...w }; delete n[r.c.id]; return n; });
                                      void saveScores(r.c.id, s);
                                    }
                                  }}>🔁 התאם להחלטה שלי ({r.decision === 'no' ? 'הורדה מתחת לסף' : 'העלאה מעל הסף'})</button>
                                )}
                                {r.edited && <button className="dbtn" onClick={() => void saveScores(r.c.id, null)}>↩ החזר להמלצת Claude</button>}
                              </div>
                              <small className="dim" style={{ marginTop: 6 }}>
                                ההמלצה המקורית: <b>{data.criteria.map(cr => r.base[cr.key]).join('/')} — {r.baseTotal}</b>
                                {r.edited && <b style={{ color: 'var(--amber)' }}> · ✎ הציון הנוכחי נקבע על ידך</b>} · הקביעה הסופית שלך מחייבת — מומלץ לתעד נימוק בהערות.
                              </small>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </FragmentRow>
              );
            })}
          </tbody>
        </table>
      </div>

      {showApproved && (
        <div className="authWrap" style={{ position: 'fixed', inset: 0, background: 'rgba(15,37,71,0.5)', zIndex: 100 }} onClick={() => setShowApproved(false)}>
          <div className="authCard" style={{ maxWidth: 560, maxHeight: '80vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <h1>📋 רשימת המאושרים ({approved.length})</h1>
            <div className="sub">מסודר לפי ציון — להעתקה למערכת הרשמית</div>
            <table className="data" style={{ minWidth: 0 }}>
              <thead><tr><th>#</th><th>שם</th><th>חברה</th><th>ציון מפ"ל</th></tr></thead>
              <tbody>
                {approved.map((r, i) => (
                  <tr key={r.c.id}><td>{i + 1}</td><td><b>{r.c.name}</b></td><td>{r.c.vendor}</td><td className="total">{r.total}</td></tr>
                ))}
              </tbody>
            </table>
            <button className="btn" style={{ marginTop: 14, width: '100%' }} onClick={() => {
              const tsv = ['#\tשם\tחברה מפנה\tציון מפ"ל', ...approved.map((r, i) => `${i + 1}\t${r.c.name}\t${r.c.vendor}\t${r.total}`)].join('\n');
              void navigator.clipboard.writeText(tsv);
            }}>📋 העתק לאקסל</button>
          </div>
        </div>
      )}
    </div>
  );
}

function FragmentRow({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
