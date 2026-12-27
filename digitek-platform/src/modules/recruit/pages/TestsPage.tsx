import { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from '../../../lib/supabaseRecruit';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { avg } from '../lib/calc';
import WithdrawToggle from '../components/WithdrawToggle';
import type { ExamReview } from '../types';

const AI_BADGE: Record<ExamReview['ai_level'], { label: string; cls: string }> = {
  low: { label: '🟢 חשד AI נמוך', cls: 'ok' },
  medium: { label: '🟡 חשד AI בינוני', cls: 'warn' },
  high: { label: '🔴 חשד AI גבוה', cls: 'fail' },
};

export default function TestsPage() {
  const { profile } = useAuth();
  const data = useData();
  const isAdmin = profile?.role === 'admin';
  const [showAll, setShowAll] = useState(false);
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const [nameDrafts, setNameDrafts] = useState<string[] | null>(null);
  const [drafts, setDrafts] = useState<Record<string, { scores: (number | null)[]; note: string }>>({});

  const testNames = nameDrafts ?? data.tender?.test_names ?? [];

  const rows = useMemo(() => {
    const list = data.candidates.map(c => ({
      c,
      dec: data.decisions[c.id]?.decision ?? null,
      review: data.examReviews[c.id] as ExamReview | undefined,
    }));
    const vis = showAll ? list : list.filter(r => r.dec === 'go' || r.dec === 'think' || r.review);
    return vis.sort((a, b) =>
      (b.review?.recommended_total ?? -1) - (a.review?.recommended_total ?? -1)
      || a.c.name.localeCompare(b.c.name, 'he'));
  }, [data.candidates, data.decisions, data.examReviews, showAll]);

  // הציון המשוקלל הסופי של המפ"ל (final ?? base), בדיוק של 2 ספרות — תואם למקור הרשמי
  const mapalOf = (id: string): number | null => {
    const s = data.scores[id];
    if (!s) return null;
    const eff = s.final_scores ?? s.base_scores;
    const sum = data.criteria.reduce((a, c) => a + (eff[c.key] ?? 0) * (c.weight / 100), 0);
    return Math.round(sum * 100) / 100;
  };

  const rowState = (id: string) => drafts[id] ?? {
    scores: (data.tests[id]?.scores ?? [null, null, null]).slice(),
    note: data.tests[id]?.note ?? '',
  };

  const saveRow = async (id: string, override?: { scores: (number | null)[]; note: string }) => {
    const st = override ?? rowState(id);
    const prev = data.tests[id];
    // הפעולה האחרונה קובעת: שינוי ציון מאפס החלטה ידנית קודמת (שלא תגבור בטעות על ציון חדש)
    const scoresChanged = JSON.stringify(st.scores) !== JSON.stringify(prev?.scores ?? [null, null, null]);
    const { error } = await supabase.from('test_scores').upsert({
      candidate_id: id, scores: st.scores, note: st.note,
      decision: scoresChanged ? null : (prev?.decision ?? null),
      updated_at: new Date().toISOString(),
    });
    if (error) alert('שמירה נכשלה: ' + error.message);
    else { setDrafts(d => { const n = { ...d }; delete n[id]; return n; }); await data.reload(); }
  };

  const saveDecision = async (id: string, decision: 'go' | 'think' | 'no' | null) => {
    const st = rowState(id);
    const { error } = await supabase.from('test_scores').upsert({
      candidate_id: id, scores: st.scores, note: st.note, decision, updated_at: new Date().toISOString(),
    });
    if (error) alert('שמירה נכשלה: ' + error.message);
    else await data.reload();
  };

  const adoptRecommendation = async (id: string, review: ExamReview) => {
    const st = rowState(id);
    const sc = st.scores.slice();
    sc[0] = Math.round(review.recommended_total);
    await saveRow(id, { ...st, scores: sc });
  };

  const updateTestNames = async (names: string[]) => {
    if (!data.tender) return;
    const { error } = await supabase.from('tenders').update({ test_names: names }).eq('id', data.tender.id);
    if (error) alert('שמירה נכשלה: ' + error.message);
    else { setNameDrafts(null); await data.reload(); }
  };

  const removeTest = (i: number) => {
    const hasScores = Object.values(data.tests).some(t => t.scores[i] !== null && t.scores[i] !== undefined);
    if (hasScores && !confirm(`למבחן "${testNames[i]}" כבר הוזנו ציונים — להסיר את העמודה בכל זאת? (הציונים יישמרו ב-DB ויחזרו אם תוסיף מבחן)`)) return;
    void updateTestNames(testNames.filter((_, j) => j !== i));
  };

  const exportExcel = () => {
    const exportRows = rows.map(({ c, review }) => {
      const t = data.tests[c.id];
      const a = avg(t?.scores ?? []);
      const dec = t?.decision;
      const status = dec === 'go' ? 'עובר לראיונות' : dec === 'no' ? 'נפסל' : dec === 'think' ? 'בחשיבה'
        : a !== null ? (a >= 70 ? 'עובר לראיונות' : 'נפסל') : review ? 'ממתין לציון סופי' : '—';
      const row: Record<string, string | number> = {
        'מועמד/ת': c.name,
        'חברה מפנה': c.vendor,
        'סינון': status,
        'מפ"ל — סופי': mapalOf(c.id) ?? '',
        'המלצת Claude': review ? Number(review.recommended_total) : '',
        'חשד AI': review ? AI_BADGE[review.ai_level].label : '',
      };
      testNames.forEach((n, i) => { row[`${n} — סופי`] = t?.scores?.[i] ?? ''; });
      row['ממוצע סופי'] = a ?? '';
      row['הערות'] = t?.note ?? '';
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(exportRows);
    ws['!cols'] = [{ wch: 20 }, { wch: 18 }, { wch: 16 }, { wch: 11 }, { wch: 13 }, { wch: 16 }, ...testNames.map(() => ({ wch: 14 })), { wch: 11 }, { wch: 60 }];
    const wb = XLSX.utils.book_new();
    wb.Workbook = { Views: [{ RTL: true }] };
    XLSX.utils.book_append_sheet(wb, ws, 'מבחנים');
    XLSX.writeFile(wb, `מבחנים-${data.tender?.number ?? 'גיוס'}-${new Date().toLocaleDateString('he-IL').replace(/\./g, '-')}.xlsx`);
  };

  const toggleOpen = (id: string) => setOpenIds(s => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });

  const reviewed = rows.filter(r => r.review).length;
  const highAi = rows.filter(r => r.review?.ai_level === 'high').length;
  // מעבר לראיונות נקבע אך ורק ע"י המנהל: החלטה ידנית גוברת, אחרת ציון סופי שנשמר
  const passing = rows.filter(r => {
    const t = data.tests[r.c.id];
    if (t?.decision) return t.decision === 'go';
    const a = avg(t?.scores ?? []);
    return a !== null && a >= 70;
  }).length;

  if (data.loading) return <div className="loadingWrap">טוען נתונים...</div>;

  return (
    <div>
      <div className="cardsRow">
        <div className="statCard"><b>{reviewed}</b><span>מבחנים שנבדקו</span></div>
        <div className="statCard"><b style={{ color: 'var(--green)' }}>{passing}</b><span>עוברים לראיונות (70+)</span></div>
        <div className="statCard"><b style={{ color: 'var(--red)' }}>{highAi}</b><span>🔴 חשד AI גבוה</span></div>
        <div className="statCard"><b>{rows.filter(r => rowState(r.c.id).scores[0] !== null && !drafts[r.c.id]).length}</b><span>ציון סופי נקבע</span></div>
      </div>

      <div className="panel">
        <h3>📝 שלב 2 — מבחנים</h3>
        <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 10 }}>
          ההמלצה של Claude נבנתה מול מחוון שנגזר מהמבחן המושלם של אריאל גלעד (דגימת AI ידועה). לחיצה על שורה פותחת את הפירוק פר-שאלה. הציון הסופי — שלך: הזן ידנית או "אמץ המלצה". <b>סינון</b>: המעבר לראיונות נקבע רק לפי ציון סופי שאתה קובע (ידנית או "אמץ המלצה") — 70 ומעלה עובר.
        </p>
        <div className="controls" style={{ marginBottom: 0 }}>
          {testNames.map((n, i) => (
            <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <input value={n} disabled={!isAdmin}
                onChange={e => setNameDrafts(d => { const arr = (d ?? testNames).slice(); arr[i] = e.target.value; return arr; })}
                style={{ padding: '7px 12px', border: '1px solid var(--border2)', borderRadius: 8, width: 150 }} />
              {isAdmin && testNames.length > 1 && (
                <button className="fbtn" title="הסר מבחן" onClick={() => removeTest(i)} style={{ padding: '4px 9px' }}>✕</button>
              )}
            </span>
          ))}
          {isAdmin && nameDrafts && <button className="btn small" onClick={() => void updateTestNames(nameDrafts)}>שמור שמות</button>}
          {isAdmin && !nameDrafts && (
            <button className="fbtn" onClick={() => {
              const name = prompt('שם המבחן החדש:', `מבחן ${testNames.length + 1}`);
              if (name?.trim()) void updateTestNames([...testNames, name.trim()]);
            }}>+ הוסף מבחן</button>
          )}
          <label style={{ marginRight: 'auto', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <input type="checkbox" checked={showAll} onChange={e => setShowAll(e.target.checked)} />
            הצג גם מועמדים ללא מבחן
          </label>
          <button className="fbtn greenBtn" onClick={exportExcel}>📊 ייצוא לאקסל</button>
        </div>
      </div>

      <div className="tblwrap">
        <table className="data">
          <thead>
            <tr>
              <th>מועמד/ת</th><th>סינון</th>
              <th>מפ"ל — סופי</th>
              <th>המלצת Claude</th><th>חשד AI</th>
              {testNames.map((n, i) => <th key={i}>{n} — סופי</th>)}
              <th>ממוצע סופי</th><th>הערות</th>{isAdmin && <th></th>}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ c, review }) => {
              const st = rowState(c.id);
              const a = avg(st.scores);
              const dirty = !!drafts[c.id];
              const open = openIds.has(c.id);
              return (
                <RowGroup key={c.id}>
                  <tr className={`mainrow ${open ? 'open' : ''}`} onClick={() => toggleOpen(c.id)} style={{ cursor: 'pointer' }}>
                    <td style={{ minWidth: 140 }}>
                      <span className="chev">◀</span><b>{c.name}</b><small className="dim">{c.vendor}</small>
                    </td>
                    <td>{(() => {
                      if (c.withdrawn) return <span className="pill fail">🚫 הוסרה</span>;
                      const dec = data.tests[c.id]?.decision;
                      if (dec === 'go') return <span className="pill pass" title="החלטה ידנית שלך">▶ עובר לראיונות</span>;
                      if (dec === 'no') return <span className="pill fail" title="החלטה ידנית שלך">✖ נפסל</span>;
                      if (dec === 'think') return <span className="pill warn" title="החלטה ידנית שלך">🤔 בחשיבה</span>;
                      if (a !== null) {
                        return a >= 70
                          ? <span className="pill pass" title="לפי הציון הסופי שקבעת">▶ עובר לראיונות</span>
                          : <span className="pill fail" title="לפי הציון הסופי שקבעת">✖ נפסל</span>;
                      }
                      if (review) return <span className="pill warn" title="הסינון ייקבע רק אחרי שתזין ציון סופי (או תאמץ את ההמלצה)">⏳ ממתין לציון סופי</span>;
                      return '—';
                    })()}</td>
                    <td className="total" style={{ color: (() => { const m = mapalOf(c.id); return m === null ? 'var(--text2)' : m >= 70 ? 'var(--green)' : 'var(--red)'; })() }}>
                      {mapalOf(c.id) ?? '—'}
                    </td>
                    <td className="total" style={{ color: review ? ((review.recommended_total >= 70) ? 'var(--green)' : 'var(--red)') : 'var(--text2)' }}>
                      {review ? review.recommended_total : '—'}
                    </td>
                    <td>{review ? <span className={`pill ${AI_BADGE[review.ai_level].cls}`}>{AI_BADGE[review.ai_level].label}</span> : '—'}</td>
                    {testNames.map((_, i) => (
                      <td key={i} style={{ width: 90 }} onClick={e => e.stopPropagation()}>
                        <input type="number" min={0} max={100} disabled={!isAdmin}
                          value={st.scores[i] ?? ''}
                          placeholder="—"
                          onChange={e => {
                            const v = e.target.value === '' ? null : Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0));
                            setDrafts(d => { const cur = rowState(c.id); const sc = cur.scores.slice(); sc[i] = v; return { ...d, [c.id]: { ...cur, scores: sc } }; });
                          }}
                          style={{ width: '100%', padding: 7, border: '1px solid var(--border2)', borderRadius: 8, textAlign: 'center', fontWeight: 700 }} />
                      </td>
                    ))}
                    <td className="total" style={{ color: a === null ? 'var(--text2)' : a >= 70 ? 'var(--green)' : 'var(--red)' }}>{a ?? '—'}</td>
                    <td style={{ minWidth: 140 }} onClick={e => e.stopPropagation()}>
                      <input disabled={!isAdmin} value={st.note} placeholder={isAdmin ? 'הערה...' : ''}
                        onChange={e => setDrafts(d => ({ ...d, [c.id]: { ...rowState(c.id), note: e.target.value } }))}
                        style={{ width: '100%', padding: 7, border: '1px solid var(--border2)', borderRadius: 8 }} />
                    </td>
                    {isAdmin && (
                      <td onClick={e => e.stopPropagation()} style={{ whiteSpace: 'nowrap' }}>
                        {dirty && <button className="btn small" onClick={() => void saveRow(c.id)}>💾</button>}
                        {review && st.scores[0] === null && !dirty &&
                          <button className="btn small secondary" title="ממלא את ציון המבחן בהמלצת Claude — עדיין ניתן לעריכה"
                            onClick={() => void adoptRecommendation(c.id, review)}>אמץ המלצה</button>}
                      </td>
                    )}
                  </tr>
                  {open && (
                    <tr>
                      <td colSpan={8 + testNames.length + (isAdmin ? 1 : 0)}>
                        <div className="dwrap">
                          {review ? (
                            <>
                              <h4 style={{ marginTop: 0 }}>פירוק ההמלצה — {review.recommended_total}/100</h4>
                              <div className="evgrid">
                                {review.per_question.map(pq => (
                                  <div className="evbox" key={pq.q}>
                                    <b>שאלה {pq.q} — {pq.title}: {pq.score}/{pq.weight}</b>
                                    <span>{pq.reasoning}</span>
                                  </div>
                                ))}
                              </div>
                              <div className="flagbox">
                                <b>{AI_BADGE[review.ai_level].label}:</b> {review.ai_evidence}
                              </div>
                              {review.notes && (
                                <div className="mynotes"><b>💬 הערת Claude:</b> {review.notes}</div>
                              )}
                            </>
                          ) : (
                            <div className="flagbox">לא הוגש מבחן / טרם נבדק.</div>
                          )}
                          {isAdmin && (
                            <div className="decbtns" onClick={e => e.stopPropagation()}>
                              <button className={`dbtn go ${data.tests[c.id]?.decision === 'go' ? 'on' : ''}`} onClick={() => void saveDecision(c.id, 'go')}>✔ ממשיך לראיון</button>
                              <button className={`dbtn think ${data.tests[c.id]?.decision === 'think' ? 'on' : ''}`} onClick={() => void saveDecision(c.id, 'think')}>🤔 בחשיבה</button>
                              <button className={`dbtn no ${data.tests[c.id]?.decision === 'no' ? 'on' : ''}`} onClick={() => void saveDecision(c.id, 'no')}>✖ פסילה שלי</button>
                              {data.tests[c.id]?.decision && <button className="dbtn" onClick={() => void saveDecision(c.id, null)}>איפוס החלטה</button>}
                              <WithdrawToggle candidate={c} />
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </RowGroup>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <div className="emptyState">אין מבחנים להצגה</div>}
      </div>
    </div>
  );
}

function RowGroup({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
