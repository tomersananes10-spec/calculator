import { useRef, useState } from 'react';
import { supabase } from '../../../lib/supabaseRecruit';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import type { ScoreMap } from '../types';

export default function CandidatesPage() {
  const { session } = useAuth();
  const data = useData();
  const [msg, setMsg] = useState('');
  const [newCand, setNewCand] = useState({ name: '', vendor: '', phone: '', email: '' });
  const importRef = useRef<HTMLInputElement>(null);
  const cvRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 4000); };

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
    const path = `${data.tender.id}/${candId}.pdf`;
    const up = await supabase.storage.from('recruit-cvs').upload(path, file, { contentType: 'application/pdf', upsert: true });
    if (up.error) { alert('העלאה נכשלה: ' + up.error.message); return; }
    await supabase.from('candidates').update({ cv_path: path }).eq('id', candId);
    flash('✓ קו"ח הועלה');
    await data.reload();
  };

  // ייבוא מפורמט הייצוא של מערכת ה-HTML הישנה: { meta: {שם: {note,dec,scores,tests,interview}}, settings }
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

      const norm = (s: string) => s.replace(/["'׳״()]/g, '').replace(/\s+/g, ' ').trim();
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
            note: m.note ?? '',
            updated_by: session?.user.id,
            updated_at: new Date().toISOString(),
          });
        }
        if (m.scores) {
          await supabase.from('scores').update({ final_scores: m.scores }).eq('candidate_id', cand.id);
        }
        if (m.tests && (m.tests.s?.some(v => v !== null) || m.tests.note)) {
          await supabase.from('test_scores').upsert({
            candidate_id: cand.id, scores: m.tests.s ?? [null, null, null], note: m.tests.note ?? '',
          });
        }
        if (m.interview && (Object.values(m.interview.s ?? {}).some(v => v !== null) || m.interview.summary || m.interview.rec)) {
          const existing = data.interviews.find(i => i.candidate_id === cand.id && i.interviewer_id === session?.user.id);
          const rec = {
            candidate_id: cand.id, interviewer_id: session!.user.id,
            scores: m.interview.s ?? {}, summary: m.interview.summary ?? '',
            recommendation: (m.interview.rec ?? '') as string,
            updated_at: new Date().toISOString(),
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

  return (
    <div>
      {msg && <div className="okMsg">{msg}</div>}

      <div className="panel">
        <h3>➕ הוספת מועמד/ת — {data.tender?.number} · {data.tender?.role_title || data.tender?.title}</h3>
        <div className="controls" style={{ marginBottom: 0 }}>
          <input placeholder="שם מלא *" value={newCand.name} onChange={e => setNewCand({ ...newCand, name: e.target.value })} style={{ padding: 8, border: '1px solid var(--border2)', borderRadius: 8 }} />
          <input placeholder="חברה מפנה" value={newCand.vendor} onChange={e => setNewCand({ ...newCand, vendor: e.target.value })} style={{ padding: 8, border: '1px solid var(--border2)', borderRadius: 8 }} />
          <input placeholder="טלפון" value={newCand.phone} onChange={e => setNewCand({ ...newCand, phone: e.target.value })} style={{ padding: 8, border: '1px solid var(--border2)', borderRadius: 8 }} />
          <input placeholder="אימייל" value={newCand.email} onChange={e => setNewCand({ ...newCand, email: e.target.value })} style={{ padding: 8, border: '1px solid var(--border2)', borderRadius: 8 }} />
          <button className="btn small" disabled={!newCand.name.trim()} onClick={() => void addCandidate()}>הוסף</button>
        </div>
      </div>

      <div className="panel">
        <h3>📄 קורות חיים ({data.candidates.length})</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 8 }}>
          {data.candidates.map(c => (
            <div key={c.id} className="evbox" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.cv_path ? '📄' : '⬜'} {c.name}</span>
              <button className="fbtn" style={{ fontSize: 11.5 }} onClick={() => cvRefs.current[c.id]?.click()}>{c.cv_path ? 'החלף' : 'העלה'}</button>
              <input type="file" accept="application/pdf" style={{ display: 'none' }}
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
