import { useRef, useState } from 'react';
import { supabase } from '../../../lib/supabaseRecruit';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import type { ScoreMap } from '../types';
import { extractFromCv, normalizeIsraeliPhone, type CvExtract } from '../lib/cvExtract';
import { guessColumns, parseCandidatesXlsx, type ColumnGuess, type ParsedXlsx } from '../lib/excelImport';
import { isCvFileSupported, CV_ACCEPT, CV_MAX_MB } from '../lib/fileParser';

type Route = 'manual' | 'cv' | 'excel';
interface DraftCand {
  name: string; company: string; phone: string; email: string;
  file?: File; source: CvExtract['source'] | 'excel'; exists: boolean;
}

const norm = (s: string) => s.replace(/["'׳״()]/g, '').replace(/\s+/g, ' ').trim();

// סיומת → MIME מפורש. מונע הגשת תוכן פעיל (contentType מפורש בהעלאה, לא ניחוש).
const cvExtMime = (name: string): { ext: string; mime: string } => {
  const n = name.toLowerCase();
  if (n.endsWith('.docx')) return { ext: 'docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
  if (n.endsWith('.doc')) return { ext: 'doc', mime: 'application/msword' };
  return { ext: 'pdf', mime: 'application/pdf' };
};
const SRC_LABEL: Record<string, string> = { text: 'AI מהתוכן', vision: 'מסריקה', failed: 'לא זוהה', excel: 'מאקסל' };
const SRC_CLASS: Record<string, string> = { text: 'ai', vision: 'ai', failed: 'miss', excel: 'ai' };

export default function CandidatesPage() {
  const { session } = useAuth();
  const data = useData();
  const [msg, setMsg] = useState('');
  const [route, setRoute] = useState<Route>('cv');
  const [newCand, setNewCand] = useState({ name: '', vendor: '', phone: '', email: '' });
  const [preview, setPreview] = useState<DraftCand[]>([]);
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [xlsx, setXlsx] = useState<(ParsedXlsx & { guess: ColumnGuess }) | null>(null);
  const cvInputRef = useRef<HTMLInputElement>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const cvRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 4000); };
  const existsInTender = (name: string) => name.trim() !== '' && data.candidates.some(c => norm(c.name) === norm(name));

  // ===== מסלול ידני (קיים) =====
  const addCandidate = async () => {
    if (!data.tender || !newCand.name.trim()) return;
    const { error } = await supabase.from('candidates').insert({ tender_id: data.tender.id, ...newCand });
    if (error) { alert('הוספה נכשלה: ' + error.message); return; }
    const { data: added } = await supabase.from('candidates').select('id').eq('tender_id', data.tender.id).eq('name', newCand.name).limit(1).single();
    if (added) await supabase.from('scores').insert({ candidate_id: added.id, base_scores: {}, evidence: {} });
    setNewCand({ name: '', vendor: '', phone: '', email: '' });
    flash('✓ מועמד נוסף');
    await data.reload();
  };

  const uploadCv = async (candId: string, file: File) => {
    if (!data.tender) return;
    if (!isCvFileSupported(file) || file.size > CV_MAX_MB * 1024 * 1024) { alert(`קובץ לא נתמך או גדול מ-${CV_MAX_MB}MB (PDF/Word בלבד)`); return; }
    const { ext, mime } = cvExtMime(file.name);
    const path = `${data.tender.id}/${candId}.${ext}`;
    const up = await supabase.storage.from('recruit-cvs').upload(path, file, { upsert: true, contentType: mime });
    if (up.error) { alert('העלאה נכשלה: ' + up.error.message); return; }
    await supabase.from('candidates').update({ cv_path: path }).eq('id', candId);
    flash('✓ קו"ח הועלה');
    await data.reload();
  };

  const viewCv = async (path: string) => {
    const { data: signed, error } = await supabase.storage.from('recruit-cvs').createSignedUrl(path, 3600);
    if (error || !signed) { alert('פתיחת הקו"ח נכשלה: ' + (error?.message ?? '')); return; }
    window.open(signed.signedUrl, '_blank', 'noopener');
  };

  // ===== מסלול קו"ח בכמות =====
  const handleCvFiles = async (files: File[]) => {
    const valid = files.filter(f => isCvFileSupported(f) && f.size <= CV_MAX_MB * 1024 * 1024).slice(0, 150);
    if (!valid.length) { flash('לא נמצאו קבצי PDF/Word תקינים (עד 10MB)'); return; }
    setPreview([]);
    setBusy({ done: 0, total: valid.length });
    const results: DraftCand[] = [];
    const BATCH = 5;
    for (let i = 0; i < valid.length; i += BATCH) {
      const chunk = valid.slice(i, i + BATCH);
      const ex = await Promise.all(chunk.map(f => extractFromCv(f)));
      for (const e of ex) {
        results.push({ name: e.name, company: e.company, phone: e.phone, email: e.email, file: e.file, source: e.source, exists: existsInTender(e.name) });
      }
      setBusy({ done: Math.min(i + BATCH, valid.length), total: valid.length });
    }
    setBusy(null);
    setPreview(results);
  };

  // ===== מסלול אקסל =====
  const handleExcelFile = async (file: File) => {
    try {
      const parsed = await parseCandidatesXlsx(file);
      if (!parsed.rows.length) { flash('הקובץ ריק או ללא שורות נתונים'); return; }
      setPreview([]);
      setXlsx({ ...parsed, guess: guessColumns(parsed.headers) });
    } catch (ex) {
      alert('קריאת האקסל נכשלה: ' + (ex instanceof Error ? ex.message : String(ex)));
    }
  };

  const buildExcelPreview = () => {
    if (!xlsx) return;
    const { rows, guess } = xlsx;
    const get = (r: string[], idx: number | null) => idx === null ? '' : (r[idx] ?? '');
    const result: DraftCand[] = rows
      .map(r => {
        const name = get(r, guess.name);
        return { name, company: get(r, guess.company), phone: normalizeIsraeliPhone(get(r, guess.phone)), email: get(r, guess.email), source: 'excel' as const, exists: existsInTender(name) };
      })
      .filter(d => d.name || d.phone || d.email);
    setXlsx(null);
    setPreview(result);
  };

  // ===== יצירת מועמדים מהתצוגה המקדימה =====
  const createFromPreview = async () => {
    if (!data.tender) return;
    const rows = preview.filter(p => p.name.trim());
    setSaving(true);
    let created = 0;
    for (const p of rows) {
      const { data: ins, error } = await supabase.from('candidates')
        .insert({ tender_id: data.tender.id, name: p.name.trim(), vendor: p.company.trim(), phone: p.phone.trim(), email: p.email.trim() })
        .select('id').single();
      if (error || !ins) continue;
      await supabase.from('scores').insert({ candidate_id: ins.id, base_scores: {}, evidence: {} });
      if (p.file) {
        const { ext, mime } = cvExtMime(p.file.name);
        const path = `${data.tender.id}/${ins.id}.${ext}`;
        const up = await supabase.storage.from('recruit-cvs').upload(path, p.file, { upsert: true, contentType: mime });
        if (!up.error) await supabase.from('candidates').update({ cv_path: path }).eq('id', ins.id);
      }
      created++;
    }
    setSaving(false);
    setPreview([]);
    flash(`✓ נוצרו ${created} מועמדים${rows.length > created ? ` (${rows.length - created} נכשלו)` : ''}`);
    await data.reload();
  };

  const upd = (i: number, patch: Partial<DraftCand>) => setPreview(p => p.map((x, j) => j === i ? { ...x, ...patch, exists: patch.name !== undefined ? existsInTender(patch.name) : x.exists } : x));

  // ===== ייבוא מהמערכת הישנה (קיים) =====
  const importJson = async (file: File) => {
    try {
      const raw = JSON.parse(await file.text());
      const meta: Record<string, {
        note?: string; dec?: string; scores?: ScoreMap | null;
        tests?: { s?: (number | null)[]; note?: string };
        interview?: { s?: Record<string, number | null>; summary?: string; rec?: string };
      }> = raw.meta ?? raw;
      const settings = raw.settings;
      let applied = 0, skipped = 0;
      const findCand = (name: string) => {
        const n = norm(name);
        return data.candidates.find(c => norm(c.name) === n)
          ?? data.candidates.find(c => norm(c.name).startsWith(n.split(' ')[0]) && norm(c.name).includes(n.split(' ')[1] ?? ''));
      };
      for (const [name, m] of Object.entries(meta)) {
        const cand = findCand(name);
        if (!cand) { skipped++; continue; }
        if (m.dec || m.note) {
          await supabase.from('decisions').upsert({
            candidate_id: cand.id,
            decision: (m.dec === 'go' || m.dec === 'think' || m.dec === 'no') ? m.dec : null,
            note: m.note ?? '', updated_by: session?.user.id, updated_at: new Date().toISOString(),
          });
        }
        if (m.scores) await supabase.from('scores').update({ final_scores: m.scores }).eq('candidate_id', cand.id);
        if (m.tests && (m.tests.s?.some(v => v !== null) || m.tests.note)) {
          await supabase.from('test_scores').upsert({ candidate_id: cand.id, scores: m.tests.s ?? [null, null, null], note: m.tests.note ?? '' });
        }
        if (m.interview && (Object.values(m.interview.s ?? {}).some(v => v !== null) || m.interview.summary || m.interview.rec)) {
          const existing = data.interviews.find(i => i.candidate_id === cand.id && i.interviewer_id === session?.user.id);
          const rec = {
            candidate_id: cand.id, interviewer_id: session!.user.id, scores: m.interview.s ?? {},
            summary: m.interview.summary ?? '', recommendation: (m.interview.rec ?? '') as string, updated_at: new Date().toISOString(),
          };
          if (existing) await supabase.from('interviews').update(rec).eq('id', existing.id);
          else await supabase.from('interviews').insert(rec);
        }
        applied++;
      }
      if (settings && data.tender) {
        const patch: Record<string, unknown> = {};
        if (Array.isArray(settings.testNames)) patch.test_names = settings.testNames;
        if (settings.weights) patch.stage_weights = settings.weights;
        if (Object.keys(patch).length) await supabase.from('tenders').update(patch).eq('id', data.tender.id);
      }
      flash(`✓ יובאו נתונים עבור ${applied} מועמדים${skipped ? ` (${skipped} לא זוהו)` : ''}`);
      await data.reload();
    } catch (ex) {
      alert('ייבוא נכשל: ' + (ex instanceof Error ? ex.message : String(ex)));
    }
  };

  if (data.loading) return <div className="loadingWrap">טוען נתונים...</div>;

  const hasName = preview.some(p => p.name.trim());

  return (
    <div>
      {msg && <div className="okMsg">{msg}</div>}

      <div className="panel">
        <h3>➕ הוספת מועמדים — {data.tender?.number} · {data.tender?.role_title || data.tender?.title}</h3>
        <div className="impRoutes">
          <div className={`impRoute ${route === 'manual' ? 'on' : ''}`} onClick={() => setRoute('manual')}>
            <div className="ic">✍️</div><div className="t">שמי — אחד אחד</div><div className="d">הקלדה ידנית. למועמד בודד.</div>
          </div>
          <div className={`impRoute ${route === 'cv' ? 'on' : ''}`} onClick={() => setRoute('cv')}>
            <span className="impReco">★ מומלץ</span>
            <div className="ic">📄</div><div className="t">קו"ח בכמות</div><div className="d">עד 150 קבצי PDF/Word — חילוץ אוטומטי.</div>
          </div>
          <div className={`impRoute ${route === 'excel' ? 'on' : ''}`} onClick={() => setRoute('excel')}>
            <div className="ic">📊</div><div className="t">אקסל</div><div className="d">טבלה עם שם/חברה/טלפון/אימייל.</div>
          </div>
        </div>

        {route === 'manual' && (
          <>
            <div className="impInfo"><b>מה צריך:</b> שם מלא (חובה). חברה/טלפון/אימייל — אופציונלי. קו"ח מצרפים אחר כך ברשימה למטה.</div>
            <div className="controls" style={{ marginBottom: 0 }}>
              <input placeholder="שם מלא *" value={newCand.name} onChange={e => setNewCand({ ...newCand, name: e.target.value })} style={{ padding: 8, border: '1px solid var(--border2)', borderRadius: 8 }} />
              <input placeholder="חברה מפנה" value={newCand.vendor} onChange={e => setNewCand({ ...newCand, vendor: e.target.value })} style={{ padding: 8, border: '1px solid var(--border2)', borderRadius: 8 }} />
              <input placeholder="טלפון" value={newCand.phone} onChange={e => setNewCand({ ...newCand, phone: e.target.value })} style={{ padding: 8, border: '1px solid var(--border2)', borderRadius: 8 }} />
              <input placeholder="אימייל" value={newCand.email} onChange={e => setNewCand({ ...newCand, email: e.target.value })} style={{ padding: 8, border: '1px solid var(--border2)', borderRadius: 8 }} />
              <button className="btn small" disabled={!newCand.name.trim()} onClick={() => void addCandidate()}>הוסף</button>
            </div>
          </>
        )}

        {route === 'cv' && !preview.length && (
          <>
            <div className="impInfo"><b>מה צריך:</b> קבצי PDF/Word (עד 150, עד {CV_MAX_MB}MB). המערכת מחלצת <b>שם · טלפון · אימייל · חברה</b>; קו"ח סרוק — דרך זיהוי טקסט. תראה טבלה לאישור לפני שמירה.</div>
            {busy ? (
              <div className="impProg"><span className="impSpin" />מחלץ מידע… ({busy.done}/{busy.total})</div>
            ) : (
              <div className="impDz" onClick={() => cvInputRef.current?.click()}>
                <div className="big">📄⬆</div><div className="main">לחץ לבחירת קבצי קו"ח</div><div className="sm">PDF · Word · עד 150 קבצים</div>
              </div>
            )}
            <input type="file" multiple accept={CV_ACCEPT} style={{ display: 'none' }} ref={cvInputRef}
              onChange={e => { const fs = Array.from(e.target.files ?? []); if (fs.length) void handleCvFiles(fs); e.target.value = ''; }} />
          </>
        )}

        {route === 'excel' && !preview.length && (
          <>
            <div className="impInfo"><b>מה צריך:</b> קובץ Excel שבו כל שורה = מועמד. חייבת עמודת <b>שם</b>. חברה/טלפון/אימייל — אם קיימות.</div>
            {!xlsx ? (
              <div className="impDz" onClick={() => excelInputRef.current?.click()}>
                <div className="big">📊⬆</div><div className="main">לחץ לבחירת קובץ אקסל</div><div className="sm">.xlsx · .xls · .csv</div>
              </div>
            ) : (
              <div>
                <div style={{ fontWeight: 700, margin: '4px 0 8px', fontSize: 14 }}>זיהינו את העמודות — אשר או תקן:</div>
                <div className="impMap">
                  {(['name', 'company', 'phone', 'email'] as const).map(field => (
                    <div className="impMapRow" key={field}>
                      <span className="lbl">{field === 'name' ? 'שם מלא *' : field === 'company' ? 'חברה מפנה' : field === 'phone' ? 'טלפון' : 'אימייל'}</span>
                      <select value={xlsx.guess[field] ?? -1} onChange={e => setXlsx({ ...xlsx, guess: { ...xlsx.guess, [field]: +e.target.value < 0 ? null : +e.target.value } })}>
                        <option value={-1}>— ללא —</option>
                        {xlsx.headers.map((h, i) => <option key={i} value={i}>{h || `עמודה ${i + 1}`}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
                <div className="impActions">
                  <button className="btn" disabled={xlsx.guess.name === null} onClick={buildExcelPreview}>המשך לתצוגה מקדימה ←</button>
                  <button className="btn secondary" onClick={() => setXlsx(null)}>ביטול</button>
                </div>
              </div>
            )}
            <input type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }} ref={excelInputRef}
              onChange={e => { const f = e.target.files?.[0]; if (f) void handleExcelFile(f); e.target.value = ''; }} />
          </>
        )}

        {/* טבלת תצוגה מקדימה — משותפת ל-cv/excel */}
        {preview.length > 0 && (
          <div className="impPrevWrap">
            <div className="impPrevBar"><b>תצוגה מקדימה — {preview.length} מועמדים</b><span style={{ fontSize: 12, color: 'var(--text2)' }}>בדוק ותקן לפני יצירה</span></div>
            <div style={{ overflowX: 'auto' }}>
              <table className="impPrev">
                <thead><tr><th>שם מלא *</th><th>חברה מפנה</th><th>טלפון</th><th>אימייל</th><th>קו"ח</th><th>מקור</th><th></th></tr></thead>
                <tbody>
                  {preview.map((p, i) => (
                    <tr key={i} className={!p.name.trim() ? 'warn' : ''}>
                      <td><input className="nm" value={p.name} placeholder="חסר שם — השלם" onChange={e => upd(i, { name: e.target.value })} /></td>
                      <td><input value={p.company} onChange={e => upd(i, { company: e.target.value })} /></td>
                      <td><input value={p.phone} onChange={e => upd(i, { phone: e.target.value })} /></td>
                      <td><input value={p.email} onChange={e => upd(i, { email: e.target.value })} /></td>
                      <td>{p.file ? <span className="impCvtag">📎 {p.file.name}</span> : '—'}</td>
                      <td>
                        <span className={`impSrc ${SRC_CLASS[p.source]}`}>{SRC_LABEL[p.source]}</span>
                        {p.exists && <span className="impSrc miss" style={{ marginRight: 4 }}>כבר קיים</span>}
                      </td>
                      <td><span className="impRm" onClick={() => setPreview(pv => pv.filter((_, j) => j !== i))}>🗑</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="impActions">
              <button className="btn" disabled={saving || !hasName} onClick={() => void createFromPreview()}>{saving ? 'יוצר…' : `✓ צור ${preview.filter(p => p.name.trim()).length} מועמדים`}</button>
              <button className="btn secondary" onClick={() => setPreview([])}>ביטול</button>
            </div>
          </div>
        )}
      </div>

      <div className="panel">
        <h3>📄 קורות חיים ({data.candidates.length})</h3>
        {preview.length > 0 && (
          <div className="impInfo">👆 יש {preview.length} מועמדים ב<b>תצוגה המקדימה למעלה</b> שעדיין לא נשמרו — לחץ "צור" כדי להוסיף אותם לרשימה כאן.</div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 8 }}>
          {data.candidates.map(c => (
            <div key={c.id} className="evbox" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{c.cv_path ? '📄' : '⬜'} {c.name}</span>
              <span style={{ display: 'flex', gap: 4, flex: '0 0 auto' }}>
                {c.cv_path && <button className="fbtn" style={{ fontSize: 11.5 }} onClick={() => void viewCv(c.cv_path)}>👁 הצג</button>}
                <button className="fbtn" style={{ fontSize: 11.5 }} onClick={() => cvRefs.current[c.id]?.click()}>{c.cv_path ? 'החלף' : 'העלה'}</button>
              </span>
              <input type="file" accept=".pdf,.doc,.docx" style={{ display: 'none' }}
                ref={el => { cvRefs.current[c.id] = el; }}
                onChange={e => { const f = e.target.files?.[0]; if (f) void uploadCv(c.id, f); e.target.value = ''; }} />
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <h3>⬆ ייבוא נתונים מהמערכת הישנה</h3>
        <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 10 }}>
          קובץ ה-JSON שיוצא מכפתור "⬇ ייצוא הערות" במערכת ה-HTML — מייבא החלטות, הערות, ציונים ערוכים, מבחנים וראיונות (הראיון יירשם על שמך).
        </p>
        <button className="btn secondary" onClick={() => importRef.current?.click()}>בחר קובץ JSON</button>
        <input type="file" accept=".json" style={{ display: 'none' }} ref={importRef}
          onChange={e => { const f = e.target.files?.[0]; if (f) void importJson(f); e.target.value = ''; }} />
      </div>
    </div>
  );
}
