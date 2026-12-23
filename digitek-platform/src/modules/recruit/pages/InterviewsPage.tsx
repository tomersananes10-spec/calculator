import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../lib/supabaseRecruit';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { avg, finalScore, IV_CRITERIA, REC_LABELS, STABILITY_LABELS } from '../lib/calc';
import InterviewScheduler from '../components/InterviewScheduler';
import WithdrawToggle from '../components/WithdrawToggle';
import ExamReviewModal from '../components/ExamReviewModal';
import type { Interview, Recommendation } from '../types';

const STEP_LABELS = ['מי ראיין', 'ציוני הראיון', 'המלצה וסיכום'];

export default function InterviewsPage() {
  const { profile, session } = useAuth();
  const nav = useNavigate();
  const data = useData();
  const role = profile!.role;
  const myUid = session!.user.id;
  const canScore = role === 'admin' || role === 'interviewer';
  const seesAll = role === 'admin' || role === 'viewer';

  const [selId, setSelId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ scores: Record<string, number | null>; summary: string; rec: Recommendation; override: number | null } | null>(null);
  const [step, setStep] = useState(1);
  const [showExam, setShowExam] = useState(false);

  const decOrder = (id: string) => {
    if (!seesAll) return 1;
    const d = data.decisions[id]?.decision;
    return d === 'go' ? 0 : d === 'think' ? 1 : d === 'no' ? 3 : 2;
  };

  // הציון שנכנס לראיונות (ממוצע מבחן, אחרת שקלול מפ"ל+המלצה). למראיין עיוור — null
  const incomingScore = (id: string): number | null => {
    const finalTest = avg(data.tests[id]?.scores ?? []);
    if (finalTest !== null) return finalTest;
    const s = data.scores[id];
    const mapal = s ? Math.round(data.criteria.reduce((a, cr) =>
      a + (((s.final_scores ?? s.base_scores)[cr.key] ?? 0) * (cr.weight / 100)), 0) * 100) / 100 : null;
    const rec = data.examReviews[id]?.recommended_total ?? null;
    const w = data.tender?.stage_weights ?? { mapal: 40, tests: 30, interview: 30 };
    return finalScore(mapal, rec, null, w);
  };

  // ציון הראיון עצמו (override_score ?? ממוצע קריטריונים), ממוצע על פני המראיינים
  const interviewScoreOf = (id: string): number | null => {
    const ivs = data.interviews.filter(i => i.candidate_id === id);
    const vals = ivs.map(iv => iv.override_score ?? avg(IV_CRITERIA.map(([k]) => iv.scores[k])))
      .filter((v): v is number => v !== null);
    return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10 : null;
  };

  const passedList = useMemo(() =>
    data.candidates
      .filter(c => data.interviewIds.includes(c.id))
      .sort((a, b) => decOrder(a.id) - decOrder(b.id) || a.name.localeCompare(b.name, 'he')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.candidates, data.decisions, data.interviewIds]);

  // מסך הראיונות מציג אך ורק את מי שעבר את שלב המבחנים (הקוהורט הרלוונטי)
  const list = passedList;

  const selectCandidate = (id: string) => { setSelId(id); setDraft(null); setStep(1); };

  // ברירת מחדל: המועמד הראשון ברשימה פתוח
  useEffect(() => {
    if (!selId && list.length) selectCandidate(list[0].id);
  }, [selId, list]);

  const sel = data.candidates.find(c => c.id === selId) ?? null;
  const myInterview = (cid: string): Interview | undefined =>
    data.interviews.find(i => i.candidate_id === cid && i.interviewer_id === myUid);
  const othersInterviews = sel ? data.interviews.filter(i => i.candidate_id === sel.id && i.interviewer_id !== myUid) : [];

  const userName = (uid: string) => data.users.find(u => u.user_id === uid)?.full_name
    || data.users.find(u => u.user_id === uid)?.email || 'מראיין';

  const curDraft = sel ? (draft ?? {
    scores: { ...(myInterview(sel.id)?.scores ?? {}) },
    summary: myInterview(sel.id)?.summary ?? '',
    rec: (myInterview(sel.id)?.recommendation ?? '') as Recommendation,
    override: myInterview(sel.id)?.override_score ?? null,
  }) : null;

  const save = async () => {
    if (!sel || !curDraft) return;
    const existing = myInterview(sel.id);
    const rec = {
      candidate_id: sel.id,
      interviewer_id: myUid,
      scores: curDraft.scores,
      summary: curDraft.summary,
      recommendation: curDraft.rec,
      override_score: curDraft.override,
      updated_at: new Date().toISOString(),
    };
    const { error } = existing
      ? await supabase.from('interviews').update(rec).eq('id', existing.id)
      : await supabase.from('interviews').insert(rec);
    if (error) alert('שמירה נכשלה: ' + error.message);
    else { setDraft(null); await data.reload(); }
  };

  const openCv = async (path: string) => {
    const { data: signed } = await supabase.storage.from('recruit-cvs').createSignedUrl(path, 3600);
    if (signed) window.open(signed.signedUrl, '_blank');
  };

  const togglePanelist = async (candId: string, memberId: string, on: boolean) => {
    const q = on
      ? supabase.from('interview_panelists').delete().eq('candidate_id', candId).eq('panel_member_id', memberId)
      : supabase.from('interview_panelists').insert({ candidate_id: candId, panel_member_id: memberId });
    const { error } = await q;
    if (error) alert('שמירה נכשלה: ' + error.message);
    else await data.reload();
  };

  const toggleSelf = async (candId: string, on: boolean) => {
    const q = on
      ? supabase.from('interview_panelists').delete().eq('candidate_id', candId).eq('user_id', myUid)
      : supabase.from('interview_panelists').insert({ candidate_id: candId, user_id: myUid });
    const { error } = await q;
    if (error) alert('שמירה נכשלה: ' + error.message);
    else await data.reload();
  };

  const myName = profile?.full_name || profile?.email || 'אני';

  if (data.loading) return <div className="loadingWrap">טוען נתונים...</div>;

  const ivAvg = curDraft ? avg(IV_CRITERIA.map(([k]) => curDraft.scores[k])) : null;
  const finalIv = curDraft ? (curDraft.override ?? ivAvg) : null;
  const panelCount = sel ? ((data.panelists[sel.id] ?? []).length + (data.panelistUsers[sel.id] ?? []).length) : 0;
  const stepDone = (i: number): boolean => {
    if (!curDraft) return false;
    if (i === 1) return panelCount > 0;
    if (i === 2) return ivAvg !== null || curDraft.override !== null;
    if (i === 3) return !!curDraft.rec;
    return false;
  };

  // תגית סטטוס אחת וברורה לכל מועמד
  const statusPill = (c: typeof data.candidates[number]): { label: string; cls: string } => {
    if (c.withdrawn) return { label: '🚫 הוסרה', cls: 'fail' };
    if (!data.interviewIds.includes(c.id)) return { label: 'לא הגיע/ה לראיון', cls: 'fail' };
    const ivs = data.interviews.filter(i => i.candidate_id === c.id);
    const iv = myInterview(c.id) ?? ivs[0];
    const interviewed = !!(iv && (iv.recommendation || iv.override_score !== null || Object.values(iv.scores).some(v => v !== null)));
    if (!interviewed) return { label: '⏳ טרם רואיין/ה', cls: 'warn' };
    if (iv?.recommendation === 'yes') return { label: '✔ עובר', cls: 'pass' };
    if (iv?.recommendation === 'no') return { label: '✖ לא עובר', cls: 'fail' };
    if (iv?.recommendation === 'maybe') return { label: '🤔 בחשיבה', cls: 'warn' };
    return { label: '✓ רואיין/ה', cls: 'blue' };
  };

  return (
    <div>
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
      <button className="btn secondary" onClick={() => nav('/recruit/interviews/schedule')}>📅 שיבוץ ראיונות</button>
    </div>
    <InterviewScheduler candidates={passedList} calendar={false}>
    <div className="ivLayout">
      <div>
      <div className="ivListHead">🎤 מועמדים לראיון <span className="pill blue">{passedList.length}</span></div>
      <div className="ivList">
        {list.map(c => {
          const incoming = seesAll ? incomingScore(c.id) : null;
          const ivScore = seesAll ? interviewScoreOf(c.id) : null;
          const st = statusPill(c);
          return (
            <div key={c.id} className={`ivItem ${selId === c.id ? 'sel' : ''} ${c.withdrawn ? 'gone' : ''}`} onClick={() => selectCandidate(c.id)}>
              <div style={{ minWidth: 0 }}>
                <b>{c.name}</b>
                <small className="dim">{c.vendor}{c.exp ? ` · ${c.exp}` : ''}</small>
                {data.slots[c.id] && (
                  <small className="dim" style={{ color: 'var(--primary)', fontWeight: 700 }}>
                    📅 {new Date(data.slots[c.id].scheduled_at).toLocaleDateString('he-IL', { weekday: 'short', day: 'numeric', month: 'numeric' })} · {new Date(data.slots[c.id].scheduled_at).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
                  </small>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center', flexShrink: 0 }}>
                {!c.withdrawn && (ivScore !== null
                  ? <span className="ivScoreTag"><b style={{ fontSize: 15, color: ivScore >= 70 ? 'var(--green)' : 'var(--red)' }}>🎤 {ivScore}</b><small className="dim">ציון ראיון</small></span>
                  : incoming !== null && <span className="ivScoreTag"><b className="dim" style={{ fontSize: 14 }}>{incoming}</b><small className="dim">נכנס</small></span>)}
                <span className={`pill ${st.cls}`}>{st.label}</span>
              </div>
            </div>
          );
        })}
        {list.length === 0 && <div className="emptyState">אין מועמדים בפילטר זה</div>}
      </div>
      </div>

      {!sel ? (
        <div className="panel emptyState">בחר מועמד/ת מהרשימה כדי להתחיל ראיון</div>
      ) : (
        <div>
          {/* כרטיס פרטי מועמד */}
          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>{sel.name} <small className="dim" style={{ display: 'inline' }}>· {sel.vendor} · {sel.exp}</small>
                {sel.withdrawn && <span className="pill fail" style={{ marginRight: 8 }}>🚫 הוסרה מועמדות</span>}</h3>
              <WithdrawToggle candidate={sel} />
            </div>
            <div className="flagbox" style={{ background: 'var(--primary-bg)', marginTop: 8 }}>
              <b>📅 יציבות — {STABILITY_LABELS[sel.stability_level]}:</b> {sel.stability_note}
            </div>
            {sel.flags && <div className="flagbox"><b>🚩 דגלים:</b> {sel.flags}</div>}
            {sel.interview_questions.length > 0 && (
              <details style={{ marginTop: 8 }}>
                <summary style={{ cursor: 'pointer', fontWeight: 700, color: 'var(--navy)' }}>שאלות מומלצות לראיון ({sel.interview_questions.length})</summary>
                <ul style={{ paddingRight: 20, marginTop: 6 }}>{sel.interview_questions.map((q, i) => <li key={i}>{q}</li>)}</ul>
              </details>
            )}
            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              {sel.cv_path && <button className="btn secondary small" onClick={() => void openCv(sel.cv_path!)}>📄 פתח קורות חיים</button>}
              {seesAll && data.examReviews[sel.id] && <button className="btn secondary small" onClick={() => setShowExam(true)}>📝 פתח את המבחן</button>}
            </div>
          </div>

          {canScore && curDraft ? (
            <div className="panel">
              {/* סטפר */}
              <div className="ivSteps">
                {[1, 2, 3].map(i => (
                  <button key={i} className={`ivStep ${step === i ? 'active' : ''} ${stepDone(i) && step !== i ? 'done' : ''}`} onClick={() => setStep(i)}>
                    <span className="ivStepN">{stepDone(i) && step !== i ? '✓' : i}</span>{STEP_LABELS[i - 1]}
                  </button>
                ))}
              </div>

              {step === 1 && (() => {
                const selfOn = (data.panelistUsers[sel.id] ?? []).includes(myUid);
                const memberIds = data.panelists[sel.id] ?? [];
                const teamNames = [
                  ...(selfOn ? [`${myName} (אני)`] : []),
                  ...data.panel.filter(p => memberIds.includes(p.id)).map(p => [p.first_name, p.last_name].filter(Boolean).join(' ')),
                ];
                return (
                  <div>
                    <h4 style={{ marginBottom: 6 }}>🧑‍💼 מי ראיין את {sel.name}?</h4>
                    <div className="ivPanelChips">
                      <button className={`fbtn ${selfOn ? 'on' : ''}`} onClick={() => void toggleSelf(sel.id, selfOn)}>
                        {selfOn ? '✓ ' : ''}{myName} (אני)
                      </button>
                      {data.panel.map(p => {
                        const on = memberIds.includes(p.id);
                        const label = [p.first_name, p.last_name].filter(Boolean).join(' ') + (p.company ? ` · ${p.company}` : '');
                        return (
                          <button key={p.id} className={`fbtn ${on ? 'on' : ''}`} onClick={() => void togglePanelist(sel.id, p.id, on)}>
                            {on ? '✓ ' : ''}{label}
                          </button>
                        );
                      })}
                    </div>
                    {data.panel.length === 0 && <small className="dim" style={{ display: 'block', marginTop: 6 }}>להוספת מראיינים נוספים — כרטיס "צוות המראיינים" למעלה.</small>}
                    <div className="ivActualTeam">
                      <b>צוות המראיין בפועל:</b> {teamNames.length ? teamNames.join(' · ') : <span className="dim">טרם סומן מי ראיין</span>}
                    </div>
                  </div>
                );
              })()}

              {step === 2 && (
                <div>
                  <h4 style={{ marginBottom: 6 }}>🎤 ציוני הראיון</h4>
                  {IV_CRITERIA.map(([k, label]) => (
                    <div className="ivCritRow" key={k}>
                      <span>{label}</span>
                      <input type="number" min={0} max={100} placeholder="—"
                        value={curDraft.scores[k] ?? ''}
                        onChange={e => {
                          const v = e.target.value === '' ? null : Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0));
                          setDraft({ ...curDraft, scores: { ...curDraft.scores, [k]: v } });
                        }} />
                    </div>
                  ))}
                  <div className="ivScoreBox">
                    <label style={{ fontWeight: 700 }}>ציון ראיון סופי:</label>
                    <input type="number" min={0} max={100} className="ivOverrideInput"
                      value={(curDraft.override ?? ivAvg) ?? ''} placeholder="—"
                      onChange={e => {
                        const raw = e.target.value;
                        if (raw === '') { setDraft({ ...curDraft, override: null }); return; }
                        setDraft({ ...curDraft, override: Math.max(0, Math.min(100, parseInt(raw, 10) || 0)) });
                      }} />
                    {curDraft.override !== null
                      ? <button type="button" className="fbtn" onClick={() => setDraft({ ...curDraft, override: null })}>↺ סנכרן עם הממוצע{ivAvg !== null ? ` (${ivAvg})` : ''}</button>
                      : <small className="dim" style={{ display: 'inline' }}>מסונכרן עם ממוצע הקריטריונים · ערוך כדי לקבוע ציון ידני</small>}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <h4 style={{ marginBottom: 6 }}>המלצה וסיכום</h4>
                  <div className="recBtns">
                    {(['yes', 'no', 'maybe'] as Recommendation[]).map(rv => (
                      <button key={rv} className={`fbtn ${curDraft.rec === rv ? 'active' : ''}`}
                        onClick={() => setDraft({ ...curDraft, rec: curDraft.rec === rv ? '' : rv })}>
                        {REC_LABELS[rv]}
                      </button>
                    ))}
                  </div>
                  <div className="field" style={{ marginTop: 10 }}>
                    <label>סיכום התרשמות</label>
                    <textarea rows={3} value={curDraft.summary} onChange={e => setDraft({ ...curDraft, summary: e.target.value })} />
                  </div>
                  <div className="ivSummaryLine">
                    ציון ראיון <b>{finalIv ?? '—'}</b> · המלצה <b>{curDraft.rec ? REC_LABELS[curDraft.rec] : '—'}</b> · {panelCount} מראיינים סומנו
                  </div>
                </div>
              )}

              <div className="ivNavRow">
                {step > 1
                  ? <button className="fbtn" onClick={() => setStep(s => Math.max(1, s - 1))}>→ הקודם</button>
                  : <span />}
                {step < 3
                  ? <button className="btn" onClick={() => setStep(s => Math.min(3, s + 1))}>הבא ←</button>
                  : <button className="btn" onClick={() => void save()} disabled={!draft}>💾 שמור ראיון</button>}
              </div>
            </div>
          ) : !canScore && (
            <div className="panel"><small className="dim">צפייה בלבד — אין לך הרשאת ניקוד ראיון.</small></div>
          )}

          {seesAll && othersInterviews.length > 0 && (
            <div className="panel">
              <h3>ראיונות של מראיינים אחרים</h3>
              {othersInterviews.map(iv => (
                <div key={iv.id} className="evbox" style={{ marginBottom: 8 }}>
                  <b>{userName(iv.interviewer_id)} — {iv.override_score !== null
                    ? <>ציון קובע {iv.override_score}</>
                    : <>ממוצע {avg(IV_CRITERIA.map(([k]) => iv.scores[k])) ?? '—'}</>} — {REC_LABELS[iv.recommendation]}</b>
                  <span>{IV_CRITERIA.map(([k, l]) => `${l}: ${iv.scores[k] ?? '—'}`).join(' · ')}</span>
                  {iv.summary && <span style={{ display: 'block', marginTop: 4 }}>{iv.summary}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
    </InterviewScheduler>
    {showExam && sel && (
      <ExamReviewModal
        candidateName={sel.name}
        review={data.examReviews[sel.id]}
        test={data.tests[sel.id]}
        onClose={() => setShowExam(false)}
      />
    )}
    </div>
  );
}
