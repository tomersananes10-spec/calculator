import { useMemo, useState, type ReactNode } from 'react';
import { supabase } from '../../../lib/supabaseRecruit';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { avg, finalScore } from '../lib/calc';
import type { Candidate, PanelMember } from '../types';

const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי'];
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17];

/** תחילת השבוע (יום ראשון) של היום + offset שבועות */
function weekStart(offset: number): Date {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() + offset * 7);
  return d;
}

function slotDate(start: Date, dayIdx: number, hour: number): Date {
  return new Date(start.getFullYear(), start.getMonth(), start.getDate() + dayIdx, hour, 0, 0);
}

function fmtDay(d: Date): string {
  return d.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });
}

/** ניגוד עניינים: החברה המפנה של המועמד מול חברת חבר צוות (התאמה גמישה דו-כיוונית) */
function conflictsWith(candidateVendor: string, panel: PanelMember[]): PanelMember[] {
  const v = candidateVendor.trim().toLowerCase();
  if (!v || v === 'לא זוהה בקובץ') return [];
  return panel.filter(p => {
    const c = p.company.trim().toLowerCase();
    return c.length > 1 && (v.includes(c) || c.includes(v));
  });
}

export default function InterviewScheduler({ candidates, children, team = true, calendar = true }: { candidates: Candidate[]; children?: ReactNode; team?: boolean; calendar?: boolean }) {
  const { profile } = useAuth();
  const data = useData();
  const isAdmin = profile?.role === 'admin';
  const [weekOffset, setWeekOffset] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [showPanelForm, setShowPanelForm] = useState(false);
  const [calOpen, setCalOpen] = useState(true);
  const [pm, setPm] = useState({ first_name: '', last_name: '', role_title: '', phone: '', email: '', company: '' });

  const start = weekStart(weekOffset);
  const byCand = data.slots;

  const currentScore = (c: Candidate): number | null => {
    const finalTest = avg(data.tests[c.id]?.scores ?? []);
    if (finalTest !== null) return finalTest;
    const s = data.scores[c.id];
    const mapal = s ? Math.round(data.criteria.reduce((a, cr) =>
      a + (((s.final_scores ?? s.base_scores)[cr.key] ?? 0) * (cr.weight / 100)), 0) * 100) / 100 : null;
    const rec = data.examReviews[c.id]?.recommended_total ?? null;
    const w = data.tender?.stage_weights ?? { mapal: 40, tests: 30, interview: 30 };
    return finalScore(mapal, rec, null, w);
  };

  const unscheduled = useMemo(() => candidates.filter(c => !byCand[c.id]), [candidates, byCand]);

  const slotAt = (dayIdx: number, hour: number) => {
    const t = slotDate(start, dayIdx, hour).getTime();
    return candidates.filter(c => {
      const s = byCand[c.id];
      return s && new Date(s.scheduled_at).getTime() === t;
    });
  };

  const place = async (candId: string, dayIdx: number, hour: number) => {
    if (!isAdmin) return;
    const when = slotDate(start, dayIdx, hour);
    const { error } = await supabase.from('interview_slots').upsert({
      candidate_id: candId, scheduled_at: when.toISOString(), updated_at: new Date().toISOString(),
    });
    if (error) alert('שיבוץ נכשל: ' + error.message);
    else { setPickedId(null); await data.reload(); }
  };

  const unschedule = async (candId: string) => {
    if (!isAdmin) return;
    const { error } = await supabase.from('interview_slots').delete().eq('candidate_id', candId);
    if (error) alert('הסרה נכשלה: ' + error.message);
    else await data.reload();
  };

  const addPanel = async () => {
    if (!data.tender || !pm.first_name.trim()) return;
    const { error } = await supabase.from('panel_members').insert({ ...pm, tender_id: data.tender.id });
    if (error) alert('הוספה נכשלה: ' + error.message);
    else {
      setPm({ first_name: '', last_name: '', role_title: '', phone: '', email: '', company: '' });
      setShowPanelForm(false);
      await data.reload();
    }
  };

  const removePanel = async (id: string) => {
    if (!confirm('להסיר את חבר הצוות מהראיונות?')) return;
    const { error } = await supabase.from('panel_members').delete().eq('id', id);
    if (error) alert('הסרה נכשלה: ' + error.message);
    else await data.reload();
  };

  const candById = (id: string) => candidates.find(c => c.id === id);

  return (
    <>
      {/* ——— צוות המראיינים ——— */}
      {team && (
      <div className="panel">
        <h3>🧑‍💼 צוות המראיינים{data.panel.length > 0 && ` (${data.panel.length + 1})`}</h3>
        <div className="pmGrid">
          <div className="pmCard me">
            <b>{profile?.full_name || profile?.email}</b>
            <span>מנהל תהליך הגיוס · יחידת הדאטה וה-AI</span>
          </div>
          {data.panel.map(p => {
            const clash = candidates.filter(c => conflictsWith(c.vendor, [p]).length > 0);
            return (
              <div className={`pmCard ${clash.length ? 'clash' : ''}`} key={p.id}>
                <b>{p.first_name} {p.last_name}</b>
                <span>{[p.role_title, p.company].filter(Boolean).join(' · ') || '—'}</span>
                <span className="pmContact">{[p.phone, p.email].filter(Boolean).join(' · ')}</span>
                {clash.length > 0 && (
                  <span className="pmClash" title={clash.map(c => c.name).join(', ')}>
                    ⚠ ניגוד עניינים אפשרי: {p.company} מפנה את {clash.map(c => c.name).join(', ')}
                  </span>
                )}
                {isAdmin && <button className="fbtn pmDel" onClick={() => void removePanel(p.id)}>✕</button>}
              </div>
            );
          })}
          {isAdmin && !showPanelForm && (
            <button className="pmAdd" onClick={() => setShowPanelForm(true)}>+ הוסף מראיין/ת</button>
          )}
        </div>
        {isAdmin && showPanelForm && (
          <div className="pmForm">
            <input placeholder="שם פרטי *" value={pm.first_name} onChange={e => setPm({ ...pm, first_name: e.target.value })} />
            <input placeholder="שם משפחה" value={pm.last_name} onChange={e => setPm({ ...pm, last_name: e.target.value })} />
            <input placeholder="תפקיד" value={pm.role_title} onChange={e => setPm({ ...pm, role_title: e.target.value })} />
            <input placeholder="חברה" value={pm.company} onChange={e => setPm({ ...pm, company: e.target.value })} />
            <input placeholder="טלפון" value={pm.phone} onChange={e => setPm({ ...pm, phone: e.target.value })} />
            <input placeholder="אימייל" value={pm.email} onChange={e => setPm({ ...pm, email: e.target.value })} />
            <button className="btn small" disabled={!pm.first_name.trim()} onClick={() => void addPanel()}>הוסף</button>
            <button className="btn small secondary" onClick={() => setShowPanelForm(false)}>ביטול</button>
          </div>
        )}
        {data.panel.length === 0 && !showPanelForm && (
          <small className="dim">הוסף את מי שמראיין איתך — שם, תפקיד, טלפון, מייל וחברה. אם החברה של מראיין תואמת לחברה המפנה של מועמד — תוצג התראת ניגוד עניינים.</small>
        )}
      </div>
      )}

      {children}

      {/* ——— לוח שיבוץ ——— */}
      {calendar && (
      <div className="panel">
        <div className="calHead">
          <button className="calToggle" onClick={() => setCalOpen(o => !o)}
            title={calOpen ? 'מזער לוח' : 'הצג לוח'} aria-expanded={calOpen}>
            <span className={`calChevron ${calOpen ? 'open' : ''}`}>▾</span>
            <h3 style={{ marginBottom: 0 }}>📅 שיבוץ ראיונות</h3>
          </button>
          {calOpen && (
            <div className="calNav">
              <button className="fbtn" onClick={() => setWeekOffset(w => w - 1)}>→ שבוע קודם</button>
              <b>{fmtDay(start)} – {fmtDay(slotDate(start, 4, 0))}</b>
              <button className="fbtn" onClick={() => setWeekOffset(w => w + 1)}>שבוע הבא ←</button>
              {weekOffset !== 0 && <button className="fbtn" onClick={() => setWeekOffset(0)}>היום</button>}
            </div>
          )}
        </div>

        {calOpen && (<>
        {isAdmin && unscheduled.length > 0 && (
          <div className="unschedRow">
            <small className="dim" style={{ display: 'inline' }}>ממתינים לשיבוץ — {pickedId ? 'עכשיו לחץ על משבצת בלוח:' : 'גרור לתא, או לחץ על שם ואז על משבצת:'}</small>
            <div className="unschedChips">
              {unscheduled.map(c => {
                const sc = currentScore(c);
                return (
                  <button key={c.id}
                    className={`ivChip ${pickedId === c.id ? 'picked' : ''}`}
                    draggable
                    onDragStart={e => e.dataTransfer.setData('text/candidate', c.id)}
                    onClick={() => setPickedId(p => p === c.id ? null : c.id)}>
                    <b>{c.name}</b>
                    <span className="chipMeta">{c.vendor}{sc !== null && <> · <b className={sc >= 70 ? 'ok' : 'low'}>{sc}</b></>}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="calScroll">
          <table className="calTbl">
            <thead>
              <tr>
                <th className="calHour"></th>
                {DAYS.map((d, i) => <th key={d}>{d}<small>{fmtDay(slotDate(start, i, 0))}</small></th>)}
              </tr>
            </thead>
            <tbody>
              {HOURS.map(h => (
                <tr key={h}>
                  <td className="calHour">{String(h).padStart(2, '0')}:00</td>
                  {DAYS.map((_, di) => {
                    const here = slotAt(di, h);
                    return (
                      <td key={di}
                        className={`calCell ${pickedId ? 'target' : ''}`}
                        onClick={() => { if (pickedId) void place(pickedId, di, h); }}
                        onDragOver={e => { if (isAdmin) e.preventDefault(); }}
                        onDrop={e => {
                          const id = e.dataTransfer.getData('text/candidate');
                          if (id) { e.preventDefault(); void place(id, di, h); }
                        }}>
                        {here.map(c => {
                          const clash = conflictsWith(c.vendor, data.panel);
                          const sc = currentScore(c);
                          return (
                            <div key={c.id} className={`calEvent ${clash.length ? 'clash' : ''}`}
                              draggable={isAdmin}
                              onDragStart={e => e.dataTransfer.setData('text/candidate', c.id)}
                              title={clash.length ? `⚠ ניגוד עניינים: ${clash.map(p => `${p.first_name} ${p.last_name} (${p.company})`).join(', ')}` : c.vendor}>
                              <b>{c.name}</b>
                              <span className="calMeta">{c.vendor}{sc !== null && <> · <b className={sc >= 70 ? 'ok' : 'low'}>{sc}</b></>}</span>
                              {clash.length > 0 && <span className="calClash">⚠ ניגוד עניינים</span>}
                              {isAdmin && <button className="calX" onClick={e => { e.stopPropagation(); void unschedule(c.id); }}>✕</button>}
                            </div>
                          );
                        })}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(() => {
          const cand = pickedId ? candById(pickedId) : null;
          return cand ? <div className="hpHint" style={{ marginTop: 8 }}>משבץ את <b>{cand.name}</b> — לחץ על משבצת פנויה בלוח</div> : null;
        })()}
        </>)}
      </div>
      )}
    </>
  );
}
