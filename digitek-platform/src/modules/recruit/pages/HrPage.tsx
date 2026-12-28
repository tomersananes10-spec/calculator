import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../lib/supabaseRecruit';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { analyzeCv } from '../lib/hrEngine';
import { parseCvFile, isCvFileSupported, CV_ACCEPT, CV_MAX_MB } from '../lib/fileParser';
import WithdrawToggle from '../components/WithdrawToggle';
import type { HrDecision, HrRequirement, HrScreening, HrStatus } from '../types';

const STATUS_LABEL: Record<HrStatus, { label: string; cls: string }> = {
  pending: { label: '⏳ ממתין להחלטה', cls: 'warn' },
  approved: { label: '✔ אושר — במפ"ל', cls: 'pass' },
  needs_docs: { label: '📎 דורש השלמה', cls: 'warn' },
  rejected: { label: '✖ נפסל בסף', cls: 'fail' },
};

const AUTO_LABEL = {
  pass: { label: 'עומד', cls: 'pass' },
  review: { label: 'לבדיקה', cls: 'warn' },
  fail: { label: 'לא עומד', cls: 'fail' },
} as const;

interface UploadProgress { name: string; state: 'working' | 'done' | 'error'; msg?: string }

export default function HrPage() {
  const { profile } = useAuth();
  const data = useData();
  const nav = useNavigate();
  const isAdmin = profile?.role === 'admin';
  const reqs = data.requirements;

  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | HrStatus>('all');
  const [uploads, setUploads] = useState<UploadProgress[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const rows = useMemo(() => {
    let out = data.candidates.map(c => ({ c, s: data.hrScreenings[c.id] as HrScreening | undefined }));
    if (filter !== 'all') out = out.filter(r => (r.s?.hr_status ?? 'pending') === filter);
    if (query.trim()) out = out.filter(r => [r.c.name, r.c.vendor].join(' ').includes(query.trim()));
    return out.sort((a, b) => (b.s?.auto_score ?? -1) - (a.s?.auto_score ?? -1) || a.c.name.localeCompare(b.c.name, 'he'));
  }, [data.candidates, data.hrScreenings, filter, query]);

  const stats = useMemo(() => {
    const all = data.candidates.map(c => data.hrScreenings[c.id]?.hr_status ?? 'pending');
    return {
      total: all.length,
      approved: all.filter(s => s === 'approved').length,
      needs: all.filter(s => s === 'needs_docs').length,
      rejected: all.filter(s => s === 'rejected').length,
      pending: all.filter(s => s === 'pending').length,
    };
  }, [data.candidates, data.hrScreenings]);

  const toggleOpen = (id: string) => setOpenIds(s => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });

  const toggleSel = (id: string) => setSelected(s => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });

  // סטטוס HR מרובה — upsert (יוצר רשומת screening אם חסרה, למשל למועמדים מיובאים)
  const bulkStatus = async (status: HrStatus) => {
    const now = new Date().toISOString();
    const upserts = [...selected].map(candidate_id => ({ candidate_id, hr_status: status, updated_at: now }));
    const { error } = await supabase.from('hr_screenings').upsert(upserts, { onConflict: 'candidate_id' });
    if (error) { alert('עדכון מרובה נכשל: ' + error.message); return; }
    setSelected(new Set());
    await data.reload();
  };

  const nameFromFile = (fileName: string) =>
    fileName.replace(/\.(pdf|docx?|PDF|DOCX?)$/, '').replace(/[_-]+/g, ' ').trim() || fileName;

  const processFiles = async (files: File[]) => {
    if (!isAdmin || !data.tender) return;
    const valid = files.filter(f => {
      if (!isCvFileSupported(f)) { setUploads(u => [...u, { name: f.name, state: 'error', msg: 'סוג קובץ לא נתמך' }]); return false; }
      if (f.size > CV_MAX_MB * 1024 * 1024) { setUploads(u => [...u, { name: f.name, state: 'error', msg: `מעל ${CV_MAX_MB}MB` }]); return false; }
      return true;
    });
    for (const f of valid) {
      setUploads(u => [...u, { name: f.name, state: 'working' }]);
      try {
        await processOne(f);
        setUploads(u => u.map(x => x.name === f.name ? { ...x, state: 'done' } : x));
      } catch (e) {
        setUploads(u => u.map(x => x.name === f.name ? { ...x, state: 'error', msg: e instanceof Error ? e.message : 'שגיאה' } : x));
      }
    }
    await data.reload();
    setTimeout(() => setUploads(u => u.filter(x => x.state === 'error')), 4000);
  };

  const processOne = async (f: File) => {
    let text = '';
    let parseErr = '';
    try { text = await parseCvFile(f); } catch (e) { parseErr = e instanceof Error ? e.message : 'חילוץ הטקסט נכשל'; }

    const { data: ins, error } = await supabase.from('candidates').insert({
      tender_id: data.tender!.id,
      name: nameFromFile(f.name),
      vendor: '', vendor_contact: '', phone: '', email: '',
      threshold_status: 'pass', threshold_note: '', exp: '', summary: '', flags: '',
      stability_level: 'mid', stability_note: '', interview_questions: [],
    }).select('id').single();
    if (error || !ins) throw new Error(error?.message ?? 'יצירת מועמד נכשלה');

    const ext = f.name.toLowerCase().endsWith('.pdf') ? '.pdf' : '.docx';
    const path = `${data.tender!.id}/${ins.id}${ext}`;
    const up = await supabase.storage.from('recruit-cvs').upload(path, f, { upsert: true });
    if (!up.error) await supabase.from('candidates').update({ cv_path: path }).eq('id', ins.id);

    const analysis = text && reqs.length ? analyzeCv(text, reqs) : null;
    const { error: se } = await supabase.from('hr_screenings').insert({
      candidate_id: ins.id,
      auto_results: analysis?.results ?? [],
      auto_score: analysis?.autoScore ?? null,
      hr_status: 'pending',
      note: parseErr ? `⚠ ${parseErr} — נדרשת בדיקה ידנית של הקובץ` : '',
    });
    if (se) throw new Error(se.message);
  };

  const saveScreening = async (candId: string, patch: Partial<HrScreening>) => {
    const { error } = await supabase.from('hr_screenings')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('candidate_id', candId);
    if (error) alert('שמירה נכשלה: ' + error.message);
    else await data.reload();
  };

  const decideReq = async (candId: string, reqId: string, d: HrDecision) => {
    const cur = data.hrScreenings[candId];
    const decisions = { ...(cur?.decisions ?? {}) };
    if (decisions[reqId] === d) delete decisions[reqId]; else decisions[reqId] = d;
    await saveScreening(candId, { decisions });
  };

  const rerun = async (candId: string) => {
    const cand = data.candidates.find(c => c.id === candId);
    if (!cand?.cv_path || !reqs.length) return;
    const { data: signed } = await supabase.storage.from('recruit-cvs').createSignedUrl(cand.cv_path, 300);
    if (!signed) { alert('הורדת הקובץ נכשלה'); return; }
    try {
      const blob = await (await fetch(signed.signedUrl)).blob();
      const file = new File([blob], cand.cv_path.split('/').pop() ?? 'cv.pdf');
      const text = await parseCvFile(file);
      const analysis = analyzeCv(text, reqs);
      await saveScreening(candId, { auto_results: analysis.results, auto_score: analysis.autoScore });
    } catch (e) {
      alert('הניתוח נכשל: ' + (e instanceof Error ? e.message : ''));
    }
  };

  const openCv = async (path: string) => {
    const { data: signed } = await supabase.storage.from('recruit-cvs').createSignedUrl(path, 3600);
    if (signed) window.open(signed.signedUrl, '_blank');
  };

  const allSelected = rows.length > 0 && rows.every(r => selected.has(r.c.id));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(rows.map(r => r.c.id)));
  const colCount = (isAdmin ? 6 : 5) + reqs.length;

  if (data.loading) return <div className="loadingWrap">טוען נתונים...</div>;

  return (
    <div>
      <div className="cardsRow">
        <div className="statCard"><b>{stats.total}</b><span>קו"ח במערכת</span></div>
        <div className="statCard"><b style={{ color: 'var(--green)' }}>{stats.approved}</b><span>עומדים בסף</span></div>
        <div className="statCard"><b style={{ color: 'var(--amber)' }}>{stats.pending}</b><span>ממתינים להחלטה</span></div>
        <div className="statCard"><b style={{ color: 'var(--amber)' }}>{stats.needs}</b><span>דורשים השלמה</span></div>
        <div className="statCard"><b style={{ color: 'var(--red)' }}>{stats.rejected}</b><span>נפסלו בסף</span></div>
      </div>

      {reqs.length === 0 && (
        <div className="flagbox" style={{ marginBottom: 14 }}>
          <b>⚠ לא הוגדרו תנאי סף לגיוס הזה.</b> קו"ח שיועלו ייקלטו ללא ניתוח אוטומטי, וכל המועמדים יעברו למפ"ל ללא שער.
          {isAdmin && ' הגדר תנאים בכפתור "⚙️ עריכת תנאי סף" למטה.'}
        </div>
      )}

      {isAdmin && (
        <div className="panel">
          <div
            className={`hrDrop ${dragOver ? 'over' : ''}`}
            onClick={() => fileRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => {
              e.preventDefault(); setDragOver(false);
              void processFiles(Array.from(e.dataTransfer.files));
            }}
          >
            <b>📄 גררו לכאן קו"ח — אפשר כמה קבצים בבת אחת — או לחצו לבחירה</b>
            <span>PDF / DOCX · עד {CV_MAX_MB}MB לקובץ · כל קובץ נשמר במערכת ונבדק אוטומטית מול תנאי הסף</span>
            <input ref={fileRef} type="file" accept={CV_ACCEPT} multiple style={{ display: 'none' }}
              onChange={e => { if (e.target.files?.length) void processFiles(Array.from(e.target.files)); e.target.value = ''; }} />
          </div>
          {uploads.length > 0 && (
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {uploads.map((u, i) => (
                <small key={i} className="dim" style={{ color: u.state === 'error' ? 'var(--red)' : u.state === 'done' ? 'var(--green)' : undefined }}>
                  {u.state === 'working' ? '⏳' : u.state === 'done' ? '✓' : '✖'} {u.name}{u.msg ? ` — ${u.msg}` : ''}
                </small>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="controls">
        <input type="search" placeholder="🔍 חיפוש — שם, חברה..." value={query} onChange={e => setQuery(e.target.value)} />
        {([['all', `הכל (${stats.total})`], ['pending', `⏳ ממתינים (${stats.pending})`], ['approved', `✔ אושרו (${stats.approved})`], ['needs_docs', `📎 השלמה (${stats.needs})`], ['rejected', `✖ נפסלו (${stats.rejected})`]] as ['all' | HrStatus, string][]).map(([f, l]) => (
          <button key={f} className={`fbtn ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>{l}</button>
        ))}
        {isAdmin && <button className="fbtn" onClick={() => setShowEditor(v => !v)}>⚙️ עריכת תנאי סף ({reqs.length})</button>}
      </div>

      {showEditor && isAdmin && <RequirementsEditor onClose={() => setShowEditor(false)} />}

      {isAdmin && selected.size > 0 && (
        <div className="bulkBar">
          <b>{selected.size} נבחרו</b>
          <button className="dbtn go" onClick={() => void bulkStatus('approved')}>✔ אשר סף → מפ"ל</button>
          <button className="dbtn think" onClick={() => void bulkStatus('needs_docs')}>📎 דורש השלמה</button>
          <button className="dbtn no" onClick={() => void bulkStatus('rejected')}>✖ פסול בסף</button>
          <button className="fbtn" onClick={() => setSelected(new Set())}>ביטול</button>
        </div>
      )}

      <div className="tblwrap">
        <table className="data" style={{ minWidth: 760 }}>
          <thead>
            <tr>
              {isAdmin && <th style={{ width: 30, textAlign: 'center' }}><input type="checkbox" checked={allSelected} onChange={toggleAll} title="בחר הכל" /></th>}
              <th></th>
              <th>מועמד/ת</th>
              <th>חברה מפנה</th>
              {reqs.map(r => <th key={r.id} title={r.description}>{r.label}</th>)}
              <th>ציון סף</th>
              <th>סטטוס HR</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ c, s }) => {
              const open = openIds.has(c.id);
              const st = STATUS_LABEL[s?.hr_status ?? 'pending'];
              return (
                <Frag key={c.id}>
                  <tr className={`mainrow ${open ? 'open' : ''}`} onClick={() => toggleOpen(c.id)}>
                    {isAdmin && <td style={{ width: 30, textAlign: 'center' }} onClick={e => e.stopPropagation()}><input type="checkbox" checked={selected.has(c.id)} onChange={() => toggleSel(c.id)} /></td>}
                    <td style={{ width: 24, textAlign: 'center' }}>{open ? '▾' : '◀'}</td>
                    <td style={{ minWidth: 140 }}><b>{c.name}</b>{c.exp && <small className="dim">{c.exp}</small>}</td>
                    <td>{c.vendor || '—'}</td>
                    {reqs.map(r => {
                      const res = s?.auto_results.find(x => x.req_id === r.id);
                      const dec = s?.decisions[r.id];
                      const pill = dec === 'go' ? { label: '✔ אושר', cls: 'pass' }
                        : dec === 'hold' ? { label: '📎 השלמה', cls: 'warn' }
                        : dec === 'no' ? { label: '✖ נפסל', cls: 'fail' }
                        : res ? { label: `${AUTO_LABEL[res.status].label} · ${res.score}%`, cls: AUTO_LABEL[res.status].cls }
                        : { label: '—', cls: '' };
                      return <td key={r.id}>{pill.cls ? <span className={`pill ${pill.cls}`}>{pill.label}</span> : '—'}</td>;
                    })}
                    <td style={{ fontWeight: 800, color: (s?.auto_score ?? 0) >= 50 ? 'var(--green)' : 'var(--amber)' }}>
                      {s?.auto_score != null ? `${s.auto_score}%` : '—'}
                    </td>
                    <td><span className={`pill ${st.cls}`}>{st.label}</span></td>
                  </tr>
                  {open && (
                    <tr>
                      <td colSpan={colCount}>
                        <div className="dwrap" onClick={e => e.stopPropagation()}>
                          {s?.note && <div className="flagbox"><b>📝 הערה:</b> {s.note}</div>}
                          {reqs.length === 0 && <p className="dim">אין תנאי סף מוגדרים לגיוס.</p>}
                          {reqs.map(r => {
                            const res = s?.auto_results.find(x => x.req_id === r.id);
                            const dec = s?.decisions[r.id];
                            return (
                              <div className="hrReqCard" key={r.id}>
                                <div className="hrReqHead">
                                  <div>
                                    <b>{r.label}</b>
                                    {r.description && <small className="dim">{r.description}</small>}
                                  </div>
                                  <div className="hrReqBadges">
                                    {res
                                      ? <>
                                          <span className={`pill ${AUTO_LABEL[res.status].cls}`}>{AUTO_LABEL[res.status].label}</span>
                                          <span className="pill blue">ודאות {res.confidence}%</span>
                                        </>
                                      : <span className="pill warn">לא נותח</span>}
                                  </div>
                                </div>
                                {res && (
                                  <>
                                    <small className="dim" style={{ display: 'block', marginTop: 4 }}>
                                      נמצאו {res.matched_keywords.length}/{res.total_keywords} מילות מפתח
                                      {res.years > 0 && ` · זוהו ${res.years} שנות ניסיון`}
                                      {r.min_years != null && !res.years_ok && ` · ⚠ נדרשות ${r.min_years} שנים`}
                                    </small>
                                    <div className="hrKwRow">
                                      {r.keywords.map(kw => (
                                        <span key={kw} className={`hrKw ${res.matched_keywords.includes(kw) ? 'hit' : ''}`}>{kw}</span>
                                      ))}
                                    </div>
                                  </>
                                )}
                                {isAdmin && (
                                  <div className="decbtns" style={{ marginTop: 8 }}>
                                    <button className={`dbtn go ${dec === 'go' ? 'on' : ''}`} onClick={() => void decideReq(c.id, r.id, 'go')}>✔ מאשר עמידה</button>
                                    <button className={`dbtn think ${dec === 'hold' ? 'on' : ''}`} onClick={() => void decideReq(c.id, r.id, 'hold')}>📎 דורש השלמה</button>
                                    <button className={`dbtn no ${dec === 'no' ? 'on' : ''}`} onClick={() => void decideReq(c.id, r.id, 'no')}>✖ פוסל</button>
                                  </div>
                                )}
                              </div>
                            );
                          })}

                          {isAdmin && (
                            <div className="mynotes" style={{ marginTop: 10 }}>
                              <h4 style={{ marginTop: 0 }}>🧑‍💼 החלטת HR — {c.name}</h4>
                              <textarea
                                placeholder="נימוק, מסמכים חסרים, הערות — נשמר ביציאה מהשדה..."
                                value={noteDrafts[c.id] ?? s?.note ?? ''}
                                onChange={e => setNoteDrafts(d => ({ ...d, [c.id]: e.target.value }))}
                                onBlur={e => { if (e.target.value !== (s?.note ?? '')) void saveScreening(c.id, { note: e.target.value }); }}
                              />
                              <div className="decbtns">
                                <button className={`dbtn go ${s?.hr_status === 'approved' ? 'on' : ''}`}
                                  onClick={() => void saveScreening(c.id, { hr_status: 'approved' })}>✔ אשר סף — העבר למפ"ל</button>
                                <button className={`dbtn think ${s?.hr_status === 'needs_docs' ? 'on' : ''}`}
                                  onClick={() => void saveScreening(c.id, { hr_status: 'needs_docs' })}>📎 דורש השלמה</button>
                                <button className={`dbtn no ${s?.hr_status === 'rejected' ? 'on' : ''}`}
                                  onClick={() => void saveScreening(c.id, { hr_status: 'rejected' })}>✖ פסול בסף</button>
                                {s?.hr_status !== 'pending' && s &&
                                  <button className="dbtn" onClick={() => void saveScreening(c.id, { hr_status: 'pending' })}>איפוס</button>}
                                <WithdrawToggle candidate={c} />
                              </div>
                              <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                                {c.cv_path && <button className="btn secondary small" onClick={() => void openCv(c.cv_path!)}>📄 פתח קו"ח</button>}
                                {c.cv_path && reqs.length > 0 && <button className="btn secondary small" onClick={() => void rerun(c.id)}>🔄 נתח מחדש</button>}
                                {s?.hr_status === 'approved' && <button className="btn small" onClick={() => nav('/recruit/mapal')}>▶ למסך המפ"ל</button>}
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Frag>
              );
            })}
            {rows.length === 0 && (
              <tr><td colSpan={colCount} style={{ textAlign: 'center', padding: 24, color: 'var(--text2)' }}>
                אין מועמדים ברשימה{isAdmin ? ' — גרור קו"ח למעלה כדי להתחיל' : ''}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RequirementsEditor({ onClose }: { onClose: () => void }) {
  const data = useData();
  const [drafts, setDrafts] = useState<Record<string, Partial<HrRequirement>>>({});
  const [newReq, setNewReq] = useState({ label: '', description: '', keywords: '', min_years: '' });

  const save = async (r: HrRequirement) => {
    const d = drafts[r.id];
    if (!d) return;
    const { error } = await supabase.from('requirements').update({
      label: d.label ?? r.label,
      description: d.description ?? r.description,
      keywords: d.keywords ?? r.keywords,
      min_years: d.min_years !== undefined ? d.min_years : r.min_years,
    }).eq('id', r.id);
    if (error) alert('שמירה נכשלה: ' + error.message);
    else {
      setDrafts(x => { const n = { ...x }; delete n[r.id]; return n; });
      await data.reload();
    }
  };

  const add = async () => {
    if (!data.tender || !newReq.label.trim()) return;
    const { error } = await supabase.from('requirements').insert({
      tender_id: data.tender.id,
      label: newReq.label.trim(),
      description: newReq.description.trim(),
      keywords: newReq.keywords.split(',').map(k => k.trim()).filter(Boolean),
      min_years: newReq.min_years ? parseInt(newReq.min_years, 10) : null,
      ord: data.requirements.length,
    });
    if (error) alert('הוספה נכשלה: ' + error.message);
    else {
      setNewReq({ label: '', description: '', keywords: '', min_years: '' });
      await data.reload();
    }
  };

  const remove = async (id: string) => {
    if (!confirm('למחוק את תנאי הסף? הניתוחים הקיימים לא יימחקו אך התנאי ייעלם מהטבלה.')) return;
    const { error } = await supabase.from('requirements').delete().eq('id', id);
    if (error) alert('מחיקה נכשלה: ' + error.message);
    else await data.reload();
  };

  return (
    <div className="panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ margin: 0 }}>⚙️ תנאי הסף של הגיוס</h3>
        <button className="fbtn" onClick={onClose}>✕ סגור</button>
      </div>
      <small className="dim" style={{ display: 'block', margin: '6px 0 12px' }}>
        מילות המפתח (מופרדות בפסיק) משמשות את הניתוח האוטומטי. שינוי תנאים לא מריץ ניתוח מחדש — השתמש ב"🔄 נתח מחדש" פר מועמד.
      </small>
      {data.requirements.map(r => {
        const d = drafts[r.id] ?? {};
        return (
          <div className="hrReqCard" key={r.id}>
            <div className="hrEditGrid">
              <input value={d.label ?? r.label} placeholder="כותרת הדרישה"
                onChange={e => setDrafts(x => ({ ...x, [r.id]: { ...x[r.id], label: e.target.value } }))} />
              <input value={d.description ?? r.description} placeholder="תיאור (אופציונלי)"
                onChange={e => setDrafts(x => ({ ...x, [r.id]: { ...x[r.id], description: e.target.value } }))} />
              <input value={(d.keywords ?? r.keywords).join(', ')} placeholder="מילות מפתח, מופרדות, בפסיק"
                onChange={e => setDrafts(x => ({ ...x, [r.id]: { ...x[r.id], keywords: e.target.value.split(',').map(k => k.trim()).filter(Boolean) } }))} />
              <input type="number" min={0} max={30} style={{ width: 110 }}
                value={d.min_years !== undefined ? (d.min_years ?? '') : (r.min_years ?? '')} placeholder="שנות ניסיון"
                onChange={e => setDrafts(x => ({ ...x, [r.id]: { ...x[r.id], min_years: e.target.value ? parseInt(e.target.value, 10) : null } }))} />
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="btn small" disabled={!drafts[r.id]} onClick={() => void save(r)}>💾</button>
                <button className="btn danger small" onClick={() => void remove(r.id)}>🗑</button>
              </div>
            </div>
          </div>
        );
      })}
      <div className="hrReqCard" style={{ borderStyle: 'dashed' }}>
        <div className="hrEditGrid">
          <input value={newReq.label} placeholder="כותרת דרישה חדשה *" onChange={e => setNewReq(v => ({ ...v, label: e.target.value }))} />
          <input value={newReq.description} placeholder="תיאור" onChange={e => setNewReq(v => ({ ...v, description: e.target.value }))} />
          <input value={newReq.keywords} placeholder="מילות מפתח, מופרדות, בפסיק" onChange={e => setNewReq(v => ({ ...v, keywords: e.target.value }))} />
          <input type="number" min={0} max={30} style={{ width: 110 }} value={newReq.min_years} placeholder="שנות ניסיון" onChange={e => setNewReq(v => ({ ...v, min_years: e.target.value }))} />
          <button className="btn small" disabled={!newReq.label.trim()} onClick={() => void add()}>+ הוסף</button>
        </div>
      </div>
    </div>
  );
}

function Frag({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
