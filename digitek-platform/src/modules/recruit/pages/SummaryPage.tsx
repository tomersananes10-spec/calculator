import { useMemo, useState } from 'react';
import { supabase } from '../../../lib/supabaseRecruit';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import {
  avg, calcTotal, effScores, weightedScore, referencesAvg, combinedInterview,
  IV_CRITERIA, REC_LABELS, FINAL_VERDICT_LABELS,
} from '../lib/calc';
import { customStageValue, customStagePassed } from '../lib/stages';
import WithdrawToggle from '../components/WithdrawToggle';
import type { FinalVerdict } from '../types';

export default function SummaryPage() {
  const { profile, session } = useAuth();
  const data = useData();
  const isAdmin = profile?.role === 'admin';
  const threshold = data.tender?.pass_threshold ?? 70;
  const [showAll, setShowAll] = useState(false);
  const [wDraft, setWDraft] = useState<{ mapal: number; tests: number; interview: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const weights = wDraft ?? data.tender?.stage_weights ?? { mapal: 40, tests: 30, interview: 30 };

  const rows = useMemo(() => {
    const list = data.candidates.map(c => {
      const sc = data.scores[c.id];
      const mapal = sc ? calcTotal(effScores(sc.base_scores, sc.final_scores), data.criteria) : null;
      const tests = avg(data.tests[c.id]?.scores ?? []);
      const ivs = data.interviews.filter(i => i.candidate_id === c.id);
      // ציון ראיון = override_score ?? ממוצע קריטריונים, ממוצע על פני המראיינים
      const ivScores = ivs.map(iv => iv.override_score ?? avg(IV_CRITERIA.map(([k]) => iv.scores[k]))).filter((v): v is number => v !== null);
      const interviewCriteria = ivScores.length ? Math.round(ivScores.reduce((a, b) => a + b, 0) / ivScores.length * 10) / 10 : null;
      // ממליצים מצטרפים לרכיב הראיון
      const refAvg = referencesAvg(data.references[c.id] ?? []);
      const interview = combinedInterview(interviewCriteria, refAvg);
      const recs = ivs.map(i => i.recommendation).filter(Boolean);
      // HC "לא עובר": מגייס סימן בראיון "לא עובר" — כישלון קשיח בסיכום
      const hardFail = ivs.some(i => i.recommendation === 'no');
      const withdrawn = c.withdrawn;
      // שלבים מותאמים: ערך + מעבר לכל שלב
      const custom = data.customStages.map(s => {
        const e = data.customEntries[s.id]?.[c.id];
        return { stage: s, value: customStageValue(s, e), passed: customStagePassed(s, e) };
      });
      const customGateFail = custom.find(x => x.stage.gate && x.passed === false);
      const customParts = custom.filter(x => x.stage.weighted).map(x => [x.value, x.stage.weight] as [number | null, number]);
      const final = withdrawn ? 0 : weightedScore([[mapal, weights.mapal], [tests, weights.tests], [interview, weights.interview], ...customParts]);
      const fd = data.finalDecisions[c.id];
      const manualVerdict = fd?.verdict ?? null;
      // עדיפות: הסרת מועמדות > החלטה ידנית > HC לא-עובר בראיון > כשל בשער של שלב מותאם > שקלול מול הסף
      const verdict: FinalVerdict | null =
        withdrawn ? 'fail'
        : manualVerdict ? manualVerdict
        : hardFail ? 'fail'
        : customGateFail ? 'fail'
        : final !== null ? (final >= threshold ? 'pass' : 'fail')
        : null;
      const verdictSource = withdrawn ? 'הוסרה מועמדות' : manualVerdict ? 'ידני' : hardFail ? 'לא עובר בראיון' : customGateFail ? `נכשל ב${customGateFail.stage.name}` : final !== null ? 'לפי שקלול' : '';
      const ivSummary = ivs.filter(i => i.summary).map(i => i.summary).join(' | ');
      return {
        c, mapal, tests, interview, interviewCriteria, refAvg,
        recs, hardFail, custom, customGateFail,
        final, verdict, verdictSource,
        manualVerdict, finalNote: fd?.note ?? '', ivSummary,
        mapalDecision: data.decisions[c.id]?.decision ?? null,
        ivCount: ivs.length,
      };
    });
    const vis = showAll ? list : list.filter(r => r.mapalDecision === 'go' || r.mapalDecision === 'think');
    return vis.sort((a, b) => (b.final ?? -1) - (a.final ?? -1));
  }, [data, weights, showAll, threshold]);

  const saveWeights = async () => {
    if (!data.tender || !wDraft) return;
    const { error } = await supabase.from('tenders').update({ stage_weights: wDraft }).eq('id', data.tender.id);
    if (error) alert('שמירה נכשלה: ' + error.message);
    else { setWDraft(null); await data.reload(); }
  };

  const saveFinal = async (candId: string, patch: { verdict?: FinalVerdict | null; note?: string }) => {
    const cur = data.finalDecisions[candId];
    const rec = {
      candidate_id: candId,
      verdict: patch.verdict !== undefined ? patch.verdict : (cur?.verdict ?? null),
      note: patch.note !== undefined ? patch.note : (cur?.note ?? ''),
      updated_by: session?.user.id,
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from('final_decisions').upsert(rec, { onConflict: 'candidate_id' });
    if (error) alert('שמירה נכשלה: ' + error.message);
    else await data.reload();
  };

  // באיזה שלב נפסל מי שלא עבר
  const failStage = (r: typeof rows[number]): string => {
    if (r.c.withdrawn) return 'הוסרה מועמדות';
    if (r.manualVerdict === 'fail') return 'החלטת המגייס';
    if (data.requirements.length > 0 && data.hrScreenings[r.c.id]?.hr_status === 'rejected') return 'תנאי סף';
    if (r.mapalDecision === 'no' || (r.mapal !== null && r.mapal < threshold && r.mapalDecision !== 'go')) return 'מפ"ל';
    if (!data.interviewIds.includes(r.c.id)) return 'מבחנים';
    if (r.hardFail || (r.interview !== null && r.interview < threshold)) return 'ראיון';
    if (r.customGateFail) return r.customGateFail.stage.name;
    return 'שקלול כולל';
  };

  const verdictPill = (v: FinalVerdict | null) =>
    v ? <span className={`pill ${v === 'pass' ? 'pass' : v === 'fail' ? 'fail' : 'warn'}`}>{FINAL_VERDICT_LABELS[v]}</span> : <span className="dim">—</span>;

  const copyTsv = async () => {
    const head = ['#', 'שם', 'חברה', 'מפ"ל', 'מבחנים', 'ראיון+ממליצים', 'ציון כולל', 'החלטה סופית', 'הערות'].join('\t');
    const lines = rows.map((r, i) => [
      i + 1, r.c.name, r.c.vendor, r.mapal ?? '', r.tests ?? '', r.interview ?? '',
      r.final ?? '', r.verdict ? FINAL_VERDICT_LABELS[r.verdict] : '', (r.finalNote || r.ivSummary).replace(/\t|\n/g, ' '),
    ].join('\t'));
    await navigator.clipboard.writeText([head, ...lines].join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (data.loading) return <div className="loadingWrap">טוען נתונים...</div>;

  return (
    <div>
      <div className="panel">
        <h3>🏁 סיכום כולל</h3>
        <div className="controls" style={{ marginBottom: 0 }}>
          {(['mapal', 'tests', 'interview'] as const).map(k => (
            <label key={k} style={{ fontSize: 13, fontWeight: 700 }}>
              {k === 'mapal' ? 'מפ"ל' : k === 'tests' ? 'מבחנים' : 'ראיון+ממליצים'}:
              <input type="number" min={0} max={100} disabled={!isAdmin} value={weights[k]}
                onChange={e => setWDraft({ ...weights, [k]: parseInt(e.target.value || '0', 10) || 0 })}
                style={{ width: 60, marginRight: 4, padding: 6, border: '1px solid var(--border2)', borderRadius: 8, textAlign: 'center' }} />%
            </label>
          ))}
          {isAdmin && wDraft && <button className="btn small" onClick={() => void saveWeights()}>שמור משקולות</button>}
          <small className="dim" style={{ display: 'inline' }}>רכיב שטרם הוזן לא נספר · ציוני ממליצים מצטרפים לרכיב הראיון</small>
          <label style={{ marginRight: 'auto', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <input type="checkbox" checked={showAll} onChange={e => setShowAll(e.target.checked)} />
            הצג את כל המועמדים
          </label>
        </div>
      </div>

      {(() => {
        const passed = rows.filter(r => r.verdict === 'pass');
        const pending = rows.filter(r => r.verdict === 'think' || r.verdict === null);
        const failed = rows.filter(r => r.verdict === 'fail');

        const renderRow = (r: typeof rows[number], i: number, medals: boolean) => {
          const open = openId === r.c.id;
          const medal = medals && i < 3 && r.final !== null;
          return (
            <FragmentRow key={r.c.id}>
              <tr style={medal ? { background: '#fffbeb', cursor: 'pointer' } : { cursor: 'pointer' }}
                className={open ? 'open' : ''} onClick={() => setOpenId(open ? null : r.c.id)}>
                <td style={{ textAlign: 'center', fontWeight: 900 }}>{medal ? ['🥇', '🥈', '🥉'][i] : i + 1}</td>
                <td><span className="chev">◀</span> <b>{r.c.name}</b>{r.c.withdrawn && <span className="pill fail" style={{ marginRight: 6 }}>🚫 הוסרה</span>}<small className="dim">{r.c.vendor}</small></td>
                <td className="score">{r.mapal ?? '—'}</td>
                <td className="score">{r.tests ?? '—'}</td>
                <td className="score">
                  {r.interview ?? '—'}
                  {r.refAvg !== null && <small className="dim">כולל ממליצים {r.refAvg}</small>}
                </td>
                <td>{r.recs.length ? r.recs.map((x, j) => <span key={j} className="pill purple" style={{ marginLeft: 4 }}>{REC_LABELS[x]}</span>) : '—'}</td>
                <td className="total" style={{ color: (r.final ?? 0) >= threshold ? 'var(--green)' : 'var(--red)' }}>{r.final ?? '—'}</td>
                <td style={{ textAlign: 'center' }}>
                  {verdictPill(r.verdict)}
                  {r.verdict === 'fail'
                    ? <small className="dim">נפסל/ה בשלב: <b>{failStage(r)}</b></small>
                    : r.verdict && <small className="dim">{r.verdictSource}</small>}
                </td>
              </tr>
              {open && (
                <tr>
                  <td colSpan={8}>
                    <div className="dwrap" onClick={e => e.stopPropagation()}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 13 }}>
                        <span>מפ"ל: <b>{r.mapal ?? '—'}</b></span>
                        <span>מבחנים: <b>{r.tests ?? '—'}</b></span>
                        <span>ראיון (קריטריונים): <b>{r.interviewCriteria ?? '—'}</b></span>
                        <span>ממליצים: <b>{r.refAvg ?? '—'}</b></span>
                        <span>רכיב ראיון משולב: <b>{r.interview ?? '—'}</b></span>
                        {r.custom.filter(x => x.value !== null || x.passed !== null).map(x => (
                          <span key={x.stage.id}>{x.stage.icon} {x.stage.name}: <b>{x.stage.scoring === 'passfail' ? (x.passed ? 'עבר' : 'לא עבר') : (x.value ?? '—')}</b>{x.stage.weighted ? ` (${x.stage.weight}%)` : ''}</span>
                        ))}
                        <span>ציון כולל משוקלל: <b>{r.final ?? '—'}</b> (סף {threshold})</span>
                      </div>
                      {r.hardFail && !r.manualVerdict && (
                        <div className="flagbox" style={{ marginTop: 10 }}>
                          ✖ המגייס סימן "לא עובר" בראיון — נחשב ככישלון בסיכום ללא תלות בשקלול.
                        </div>
                      )}
                      {r.ivSummary && (
                        <div style={{ marginTop: 10 }}>
                          <b style={{ fontSize: 13 }}>סיכום מהראיון:</b>
                          <p style={{ fontSize: 13, color: 'var(--text2)', marginTop: 4 }}>{r.ivSummary}</p>
                        </div>
                      )}

                      <div style={{ marginTop: 12 }}><WithdrawToggle candidate={r.c} /></div>

                      {isAdmin ? (
                        <div className="mynotes" style={{ marginTop: 12 }}>
                          <h4 style={{ marginTop: 0 }}>🏁 החלטה סופית של המגייס — דורסת את השקלול</h4>
                          <div className="decbtns">
                            {(['pass', 'fail', 'think'] as FinalVerdict[]).map(v => (
                              <button key={v} className={`dbtn ${v === 'pass' ? 'go' : v === 'fail' ? 'no' : 'think'} ${r.manualVerdict === v ? 'on' : ''}`}
                                onClick={() => void saveFinal(r.c.id, { verdict: v })}>{FINAL_VERDICT_LABELS[v]}</button>
                            ))}
                            {r.manualVerdict && <button className="dbtn" onClick={() => void saveFinal(r.c.id, { verdict: null })}>↩ בטל קביעה ידנית (חזרה לשקלול)</button>}
                          </div>
                          <textarea
                            style={{ marginTop: 8 }}
                            placeholder="הערות להחלטה הסופית..."
                            value={noteDrafts[r.c.id] ?? r.finalNote}
                            onChange={e => setNoteDrafts(d => ({ ...d, [r.c.id]: e.target.value }))}
                            onBlur={e => { if (e.target.value !== r.finalNote) void saveFinal(r.c.id, { note: e.target.value }); }}
                          />
                          <small className="dim" style={{ marginTop: 4 }}>
                            ללא קביעה ידנית — ההחלטה נגזרת אוטומטית: "לא עובר" בראיון = כישלון, אחרת לפי הציון הכולל מול הסף.
                          </small>
                        </div>
                      ) : r.finalNote && (
                        <div className="mynotes" style={{ marginTop: 12 }}><b>הערות ההחלטה:</b> {r.finalNote}</div>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </FragmentRow>
          );
        };

        const section = (title: string, cls: string, group: typeof rows, medals: boolean) => (
          <div className="sumSection">
            <h3 className={`sumSectionHead ${cls}`}>{title} <span className="pill">{group.length}</span></h3>
            {group.length === 0 ? <div className="emptyState">אין מועמדים</div> : (
              <div className="tblwrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>#</th><th>מועמד/ת</th><th>מפ"ל ({weights.mapal}%)</th><th>מבחנים ({weights.tests}%)</th>
                      <th>ראיון+ממליצים ({weights.interview}%)</th><th>המלצות ראיון</th><th>ציון כולל</th><th>החלטה סופית</th>
                    </tr>
                  </thead>
                  <tbody>{group.map((r, i) => renderRow(r, i, medals))}</tbody>
                </table>
              </div>
            )}
          </div>
        );

        return (
          <>
            {rows.length === 0 && <div className="emptyState">אין מועמדים להצגה</div>}
            {section('✅ עברו', 'pass', passed, true)}
            {pending.length > 0 && section('🤔 בחשיבה / טרם הוכרע', 'warn', pending, false)}
            {section('❌ לא עברו', 'fail', failed, false)}
          </>
        );
      })()}

      <div style={{ marginTop: 12 }}>
        <button className="btn" onClick={() => void copyTsv()}>{copied ? '✓ הועתק!' : '📋 העתק טבלה לאקסל'}</button>
      </div>
    </div>
  );
}

function FragmentRow({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
