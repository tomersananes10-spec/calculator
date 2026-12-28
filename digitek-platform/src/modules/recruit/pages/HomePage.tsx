import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../../../lib/supabaseRecruit';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import type { Tender, CustomStage } from '../types';
import { buildPipeline, stageLabel, BUILTIN_STAGES, type PipelineItem } from '../lib/stages';

/** השלבים המובנים שמשוקללים בציון הסופי (יש להם שדה משקל). שאר השלבים = שער/ללא משקל. */
const WEIGHTED_KEYS = ['mapal', 'tests', 'interviews'] as const;

interface TenderCounts {
  candidates: number;
  passed: number;
  exams: number;
  interviewed: number;
}

const plainLabel = (p: PipelineItem, labels?: Record<string, string>) =>
  p.type === 'builtin' ? stageLabel(p.key, labels) : p.stage.name;

export default function HomePage() {
  const { profile } = useAuth();
  const data = useData();
  const nav = useNavigate();
  const role = profile!.role;
  const isAdmin = role === 'admin';
  const [counts, setCounts] = useState<Record<string, TenderCounts>>({});
  const [customByTender, setCustomByTender] = useState<Record<string, CustomStage[]>>({});
  const [wizOpen, setWizOpen] = useState(false);
  const [prefill, setPrefill] = useState<{
    role: string; ministry: string;
    sourceKind?: 'takam' | 'aiml' | 'brief' | 'journey'; sourceId?: string | null; sourceLabel?: string;
  } | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  // Ecosystem deep-link: arriving from calc/brief with ?new=1 opens the "new tender"
  // wizard pre-filled with what we already know (role title + ministry hint), and
  // carrying the LIBA origin (skind/sid/slabel) so the new tender links back to it.
  useEffect(() => {
    if (searchParams.get('new') === '1' && isAdmin) {
      const rawKind = searchParams.get('skind');
      const sourceKind = (['takam', 'aiml', 'brief', 'journey'] as const).find(k => k === rawKind);
      setPrefill({
        role: searchParams.get('title') ?? '',
        ministry: searchParams.get('ministry') ?? '',
        sourceKind,
        sourceId: searchParams.get('sid') ?? null,
        sourceLabel: searchParams.get('slabel') ?? '',
      });
      setWizOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new'); next.delete('title'); next.delete('ministry');
      next.delete('skind'); next.delete('sid'); next.delete('slabel');
      setSearchParams(next, { replace: true }); // so a refresh doesn't re-open
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancel = false;
    (async () => {
      const { data: cs } = await supabase.from('custom_stages').select('*').order('ord');
      const csBy: Record<string, CustomStage[]> = {};
      (cs ?? []).forEach((s: CustomStage) => { (csBy[s.tender_id] ??= []).push(s); });
      if (!cancel) setCustomByTender(csBy);
      const { data: cands } = await supabase.from('candidates').select('id, tender_id');
      const byCand: Record<string, string> = {};
      const c: Record<string, TenderCounts> = {};
      (cands ?? []).forEach((r: { id: string; tender_id: string }) => {
        byCand[r.id] = r.tender_id;
        c[r.tender_id] = c[r.tender_id] ?? { candidates: 0, passed: 0, exams: 0, interviewed: 0 };
        c[r.tender_id].candidates++;
      });
      const canSee = profile?.role === 'admin' || profile?.role === 'viewer';
      if (canSee) {
        const [dec, er, iv] = await Promise.all([
          supabase.from('decisions').select('candidate_id, decision'),
          supabase.from('exam_reviews').select('candidate_id'),
          supabase.from('interviews').select('candidate_id'),
        ]);
        (dec.data ?? []).forEach((r: { candidate_id: string; decision: string }) => {
          const t = byCand[r.candidate_id];
          if (t && r.decision === 'go') c[t].passed++;
        });
        (er.data ?? []).forEach((r: { candidate_id: string }) => {
          const t = byCand[r.candidate_id];
          if (t) c[t].exams++;
        });
        const seen = new Set<string>();
        (iv.data ?? []).forEach((r: { candidate_id: string }) => {
          const t = byCand[r.candidate_id];
          if (t && !seen.has(r.candidate_id)) { seen.add(r.candidate_id); c[t].interviewed++; }
        });
      }
      if (!cancel) setCounts(c);
    })();
    return () => { cancel = true; };
  }, [profile?.role, data.tenders.length]);

  const managerName = (t: Tender) =>
    data.users.find(u => u.id === t.manager_id)?.full_name || '—';

  const pipelineFor = (t: Tender) => buildPipeline(customByTender[t.id] ?? [], t.disabled_stages ?? [], t.stage_labels);

  /** אינדקס השלב הנוכחי בצינור הגיוס לפי הנתונים בפועל */
  const currentIdx = (t: Tender, pipe: PipelineItem[]): number => {
    if (t.status === 'closed') return pipe.length;
    const c = counts[t.id];
    if (!c || c.candidates === 0) return 0;
    const key = c.interviewed > 0 ? 'interviews' : c.exams > 0 ? 'tests' : 'mapal';
    const i = pipe.findIndex(p => p.key === key);
    return i < 0 ? 0 : i;
  };

  const openTender = (t: Tender) => {
    data.setTenderId(t.id);
    const first = pipelineFor(t).find(p => p.roles.includes(role));
    nav(first?.path ?? '/recruit/mapal');
  };

  const sorted = useMemo(() =>
    [...data.tenders].sort((a, b) =>
      (a.status === 'closed' ? 1 : 0) - (b.status === 'closed' ? 1 : 0)
      || (b.opened_at ?? '').localeCompare(a.opened_at ?? '')),
    [data.tenders]);

  if (data.loading) return <div className="loadingWrap">טוען נתונים...</div>;

  return (
    <div className="hpRoot">
      <div className="hpHero">
        <h1>מה מגייסים היום?</h1>
        <p>פתיחת תהליך גיוס חדש — הגדרת משרה, מנהל תהליך וקו"ח בשלושה צעדים</p>
        {isAdmin && <button className="hpLaunch" onClick={() => setWizOpen(true)}>🚀 פתיחת גיוס חדש</button>}
      </div>

      <div className="hpWrap">
        <div className="hpGrid">
          {sorted.map(t => {
            const c = counts[t.id];
            const closed = t.status === 'closed';
            const waiting = !closed && (c?.candidates ?? 0) === 0;
            const pipe = pipelineFor(t);
            const cur = currentIdx(t, pipe);
            const curItem = pipe[Math.min(cur, pipe.length - 1)];
            return (
              <div key={t.id} className={`hpCard ${closed ? 'closed' : ''}`} onClick={() => openTender(t)}>
                <span className={`hpStatus ${closed ? 'closed' : waiting ? 'wait' : 'active'}`}>
                  {closed ? '✓ הסתיים' : waiting ? '⏳ ממתין לקו"ח' : `● פעיל — שלב ${cur + 1} ${curItem ? plainLabel(curItem, t.stage_labels) : ''}`}
                </span>
                <h3>{t.number}</h3>
                <div className="hpRole">{t.role_title || t.title}</div>
                {t.source_label && <div className="hpSub" style={{ marginTop: 2 }}>↳ {t.source_label}</div>}
                <div className="hpMeta">
                  <span>👤 מנהל התהליך: <b>{managerName(t)}</b></span>
                  <span>📅 נפתח: <b>{t.opened_at ? new Date(t.opened_at + 'T00:00:00').toLocaleDateString('he-IL') : '—'}</b></span>
                  <span>
                    📄 מועמדים: <b>{c?.candidates ?? 0}</b>
                    {c && c.passed > 0 && <> · עברו מפ"ל: <b>{c.passed}</b></>}
                    {c && c.exams > 0 && <> · הגישו מבחן: <b>{c.exams}</b></>}
                  </span>
                </div>
                <div className="hpModules">
                  {pipe.map((p, i) => (
                    <span
                      key={p.key}
                      className={`hpModChip ${closed || i < cur ? 'done' : i === cur && !waiting ? 'cur' : ''}`}
                      onClick={e => { e.stopPropagation(); data.setTenderId(t.id); nav(p.path); }}
                    >
                      {plainLabel(p, t.stage_labels)}{(closed || i < cur) ? ' ✓' : ''}
                    </span>
                  ))}
                </div>
                <div className="hpStages">
                  {pipe.map((p, i) => (
                    <div key={p.key} className={`hpStage ${closed || i < cur ? 'done' : i === cur && !waiting ? 'cur' : ''}`} />
                  ))}
                </div>
              </div>
            );
          })}
          {isAdmin && (
            <div className="hpNewCard" onClick={() => setWizOpen(true)}>
              <div className="hpPlus">+</div>
              <b>גיוס חדש</b>
              <span>הגדרת תפקיד, מנהל תהליך וקו"ח</span>
            </div>
          )}
        </div>
      </div>

      {wizOpen && <NewTenderWizard onClose={() => { setWizOpen(false); setPrefill(null); }} initialRole={prefill?.role} initialMinistry={prefill?.ministry} source={prefill ? { kind: prefill.sourceKind, id: prefill.sourceId, label: prefill.sourceLabel } : undefined} />}
    </div>
  );
}

function NewTenderWizard({ onClose, initialRole, initialMinistry, source }: {
  onClose: () => void; initialRole?: string; initialMinistry?: string;
  source?: { kind?: 'takam' | 'aiml' | 'brief' | 'journey'; id?: string | null; label?: string };
}) {
  const data = useData();
  const { profile } = useAuth();
  const nav = useNavigate();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [showErr1, setShowErr1] = useState(false);
  const [number, setNumber] = useState('');
  const [roleTitle, setRoleTitle] = useState(initialRole ?? '');
  const [openedAt, setOpenedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [managerId, setManagerId] = useState(() => data.users.find(u => u.user_id && u.email === profile?.email)?.id ?? data.users[0]?.id ?? '');
  const [hasCvs, setHasCvs] = useState(true);
  const [wMapal, setWMapal] = useState(40);
  const [wTests, setWTests] = useState(30);
  const [wIv, setWIv] = useState(30);
  const [threshold, setThreshold] = useState(70);
  const [reqDrafts, setReqDrafts] = useState<{ label: string; keywords: string; minYears: string }[]>([]);
  // שלב 4 — עריכת שלבים: שמות מותאמים, שלבים שהוסרו, שלבים שנוספו
  const [stageLabels, setStageLabels] = useState<Record<string, string>>({});
  const [disabledKeys, setDisabledKeys] = useState<string[]>([]);
  const [extraStages, setExtraStages] = useState<{ name: string; icon: string; weighted: boolean; weight: number }[]>([]);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [renameKey, setRenameKey] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');

  const activeUsers = data.users.filter(u => u.status === 'active');
  const activeBuiltins = BUILTIN_STAGES.filter(b => !disabledKeys.includes(b.key));
  const weightOf = (key: string) => key === 'mapal' ? wMapal : key === 'tests' ? wTests : wIv;
  const setWeightOf = (key: string, v: number) => key === 'mapal' ? setWMapal(v) : key === 'tests' ? setWTests(v) : setWIv(v);
  // סכום המשקולות = שלבי הציון הפעילים (builtin משוקללים + שלבים שנוספו כ"ציון").
  const activeWeighted = activeBuiltins.filter(b => (WEIGHTED_KEYS as readonly string[]).includes(b.key));
  const extraWeighted = extraStages.filter(s => s.weighted && s.name.trim());
  const wSum = activeWeighted.reduce((s, b) => s + weightOf(b.key), 0) + extraWeighted.reduce((s, x) => s + (x.weight || 0), 0);
  const hasAnyWeighted = activeWeighted.length > 0 || extraWeighted.length > 0;
  const weightsOk = !hasAnyWeighted || wSum === 100;
  const commitRename = (key: string) => {
    const v = renameVal.trim();
    setStageLabels(prev => {
      const next = { ...prev };
      if (v && v !== stageLabel(key)) next[key] = v; else delete next[key];
      return next;
    });
    setRenameKey(null);
  };

  // Pick a default manager once the users list actually arrives. The wizard can
  // open via the ?new=1 deep-link before useData's reload finishes, so the
  // useState initializer above may run while data.users is still empty.
  useEffect(() => {
    if (!managerId && activeUsers.length) {
      setManagerId(data.users.find(u => u.user_id && u.email === profile?.email)?.id ?? activeUsers[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeUsers.length]);

  const create = async () => {
    setSaving(true);
    const { data: ins, error } = await supabase.from('tenders').insert({
      number: number.trim(),
      title: roleTitle.trim(),
      role_title: roleTitle.trim(),
      opened_at: openedAt,
      manager_id: managerId || null,
      has_cvs: hasCvs,
      pass_threshold: threshold,
      stage_weights: { mapal: wMapal, tests: wTests, interview: wIv },
      stage_labels: stageLabels,
      disabled_stages: disabledKeys,
      test_names: ['מבחן התאמה'],
      status: 'active',
      source_kind: source?.kind ?? null,
      source_id: source?.id || null,
      source_label: source?.label ?? '',
    }).select('id').single();
    if (error || !ins) {
      alert('יצירת הגיוס נכשלה: ' + (error?.message ?? ''));
      setSaving(false);
      return;
    }
    // שלבים שנוספו בוויזרד — נוצרים כשלבים מותאמים בסיסיים (עבר/לא-עבר + שער).
    // ההגדרה המלאה (ניקוד/נושאים) ניתנת לעריכה אחר כך ב"עורך השלבים".
    const extraRows = extraStages
      .filter(s => s.name.trim())
      .map((s, i) => ({
        tender_id: ins.id, name: s.name.trim(), icon: s.icon,
        attach_file: true, has_notes: true,
        scoring: s.weighted ? 'score' : 'passfail',
        criteria: [], gate: true, weighted: s.weighted, weight: s.weighted ? s.weight : 0, threshold: 70,
        after_key: 'interviews', ord: i,
      }));
    if (extraRows.length) {
      const { error: se } = await supabase.from('custom_stages').insert(extraRows);
      if (se) alert('הגיוס נוצר אך הוספת השלבים שלך נכשלה: ' + se.message);
    }
    // העתקת קריטריוני המפ"ל מהגיוס הקיים כתבנית ברירת מחדל (ניתנים לעריכה ב-DB)
    if (data.criteria.length) {
      const rows = data.criteria.map(c => ({
        tender_id: ins.id, key: c.key, label: c.label, weight: c.weight, ord: c.ord,
      }));
      const { error: ce } = await supabase.from('criteria').insert(rows);
      if (ce) alert('הגיוס נוצר אך העתקת קריטריוני המפ"ל נכשלה: ' + ce.message);
    }
    // תנאי סף (HR) — אופציונלי
    const reqRows = reqDrafts
      .filter(r => r.label.trim())
      .map((r, i) => ({
        tender_id: ins.id,
        label: r.label.trim(),
        description: '',
        keywords: r.keywords.split(',').map(k => k.trim()).filter(Boolean),
        min_years: r.minYears ? parseInt(r.minYears, 10) : null,
        ord: i,
      }));
    if (reqRows.length) {
      const { error: re } = await supabase.from('requirements').insert(reqRows);
      if (re) alert('הגיוס נוצר אך שמירת תנאי הסף נכשלה: ' + re.message);
    }
    data.setTenderId(ins.id);
    await data.reload();
    setSaving(false);
    onClose();
    nav(reqRows.length ? '/recruit/hr' : hasCvs ? '/recruit/candidates' : '/recruit/mapal');
  };

  return (
    <div className="hpWiz">
      <div className="hpWizHead">
        <b>גיוס חדש</b>
        <button className="hpWizX" onClick={onClose}>✕ סגור</button>
      </div>
      <div className="hpSteps">
        {['המשרה', 'תהליך וקו"ח', 'תנאי סף', 'משקולות ופתיחה'].map((lbl, i) => (
          <span key={i} style={{ display: 'contents' }}>
            {i > 0 && <div className="hpSline" />}
            <div className={`hpStep ${step === i + 1 ? 'on' : ''} ${step > i + 1 ? 'done' : ''}`}>
              <div className="hpSnum">{step > i + 1 ? '✓' : i + 1}</div>{lbl}
            </div>
          </span>
        ))}
      </div>
      <div className="hpWizBody">
        {step === 1 && (
          <div className="hpPanel">
            <h2>פרטי המשרה</h2>
            <div className="hpSub">שם הגיוס כפי שיופיע בכל המסכים</div>
            <label>שם הגיוס (מספר מכרז)</label>
            <input value={number} onChange={e => setNumber(e.target.value)} placeholder="לדוגמה: מכרז 52-2026"
              style={showErr1 && !number.trim() ? { borderColor: 'var(--red)' } : undefined} />
            {showErr1 && !number.trim() && <div className="hpHint warn">⚠ חובה למלא שם גיוס / מספר מכרז כדי להמשיך</div>}
            <label>שם התפקיד</label>
            <input value={roleTitle} onChange={e => setRoleTitle(e.target.value)} placeholder="לדוגמה: מנהל/ת מוצר דאטה"
              style={showErr1 && !roleTitle.trim() ? { borderColor: 'var(--red)' } : undefined} />
            {showErr1 && !roleTitle.trim() && <div className="hpHint warn">⚠ חובה למלא שם תפקיד כדי להמשיך</div>}
            {initialMinistry && <div className="hpSub" style={{ marginTop: 4 }}>↳ מתוך הפרויקט ב{initialMinistry} (מולא אוטומטית — ניתן לעריכה)</div>}
            <label>תאריך פתיחה</label>
            <input type="date" value={openedAt} onChange={e => setOpenedAt(e.target.value)} />
            <div className="hpBtns">
              <button className="btn" onClick={() => {
                if (!number.trim() || !roleTitle.trim()) { setShowErr1(true); return; }
                setStep(2);
              }}>המשך ←</button>
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="hpPanel">
            <h2>מנהל התהליך וקורות חיים</h2>
            <div className="hpSub">מי מוביל את הגיוס והאם יש כבר קו"ח לסינון</div>
            <label>מנהל/ת תהליך הגיוס</label>
            <select value={managerId} onChange={e => setManagerId(e.target.value)}>
              {activeUsers.map(u => <option key={u.id} value={u.id}>{u.full_name || u.email}</option>)}
            </select>
            <label>האם כבר אספת קורות חיים של מועמדים?</label>
            <div className="hpToggleRow">
              <button className={`hpTbtn ${hasCvs ? 'sel' : ''}`} onClick={() => setHasCvs(true)}>✅ כן, יש לי קו"ח</button>
              <button className={`hpTbtn ${!hasCvs ? 'sel' : ''}`} onClick={() => setHasCvs(false)}>עדיין לא</button>
            </div>
            <div className="hpHint">
              {hasCvs
                ? '👈 העלאת הקו"ח עצמם מתבצעת אחרי פתיחת הגיוס — נעביר אותך ישר למסך הניהול להוספת המועמדים.'
                : 'הגיוס ייפתח במצב "ממתין לקו"ח". תוכל להעלות מועמדים בכל שלב מאוחר יותר.'}
            </div>
            <div className="hpBtns">
              <button className="btn" onClick={() => setStep(3)}>המשך ←</button>
              <button className="btn secondary" onClick={() => setStep(1)}>→ חזרה</button>
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="hpPanel">
            <h2>תנאי סף (HR) — אופציונלי</h2>
            <div className="hpSub">
              דרישות שכל קו"ח ייבדק מולן אוטומטית בשלב תנאי הסף, לפני המפ"ל.
              מילות המפתח (מופרדות בפסיק) מזינות את המנוע. אפשר לדלג ולהגדיר אחר כך במסך "🗂️ תנאי סף".
            </div>
            {reqDrafts.map((r, i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, marginBottom: 8, alignItems: 'start' }}>
                <div style={{ display: 'grid', gap: 6 }}>
                  <input value={r.label} placeholder={`דרישה ${i + 1} — למשל: השכלה אקדמית`}
                    onChange={e => setReqDrafts(d => d.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 6 }}>
                    <input value={r.keywords} placeholder="מילות מפתח, מופרדות, בפסיק"
                      onChange={e => setReqDrafts(d => d.map((x, j) => j === i ? { ...x, keywords: e.target.value } : x))} />
                    <input type="number" min={0} max={30} value={r.minYears} placeholder="שנות ניסיון"
                      onChange={e => setReqDrafts(d => d.map((x, j) => j === i ? { ...x, minYears: e.target.value } : x))} />
                  </div>
                </div>
                <button className="btn danger small" style={{ marginTop: 4 }} onClick={() => setReqDrafts(d => d.filter((_, j) => j !== i))}>🗑</button>
              </div>
            ))}
            <button className="btn secondary small" onClick={() => setReqDrafts(d => [...d, { label: '', keywords: '', minYears: '' }])}>+ הוסף דרישה</button>
            <div className="hpBtns">
              <button className="btn" onClick={() => setStep(4)}>{reqDrafts.some(r => r.label.trim()) ? 'המשך ←' : 'דלג — בלי תנאי סף ←'}</button>
              <button className="btn secondary" onClick={() => setStep(2)}>→ חזרה</button>
            </div>
          </div>
        )}
        {step === 4 && (
          <div className="hpPanel">
            <h2>שלבי הגיוס והמשקולות</h2>
            <div className="seEditList">
              {activeBuiltins.map(b => {
                const weighted = (WEIGHTED_KEYS as readonly string[]).includes(b.key);
                return (
                  <div className="seEditRow" key={b.key}>
                    <span className="seIcon">{b.icon}</span>
                    {renameKey === b.key ? (
                      <input className="seNameInput" autoFocus value={renameVal}
                        onChange={e => setRenameVal(e.target.value)}
                        onBlur={() => commitRename(b.key)}
                        onKeyDown={e => { if (e.key === 'Enter') commitRename(b.key); if (e.key === 'Escape') setRenameKey(null); }} />
                    ) : (
                      <span className="seName">
                        {stageLabel(b.key, stageLabels)}
                        <span className="sePencil" title="שנה שם" onClick={() => { setRenameKey(b.key); setRenameVal(stageLabel(b.key, stageLabels)); }}>✎</span>
                      </span>
                    )}
                    {weighted
                      ? <span className="seWeight"><input type="number" min={0} max={100} onFocus={e => e.currentTarget.select()} value={weightOf(b.key) || ''} onChange={e => setWeightOf(b.key, +e.target.value || 0)} />%</span>
                      : <span className="seGateDash" title="שלב עבר/לא-עבר — ללא משקל">—</span>}
                    <span className="seTrash" title="הסר שלב" onClick={() => setDisabledKeys(d => [...d, b.key])}>🗑</span>
                  </div>
                );
              })}
              {extraStages.map((s, i) => (
                <div className="seEditRow extra" key={'x' + i}>
                  <span className="seIcon">{s.icon}</span>
                  <input className="seNameInput" value={s.name} placeholder="שם השלב"
                    onChange={e => setExtraStages(a => a.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} />
                  {s.weighted
                    ? <span className="seWeight"><input type="number" min={0} max={100} onFocus={e => e.currentTarget.select()} value={s.weight || ''} onChange={e => setExtraStages(a => a.map((x, j) => j === i ? { ...x, weight: +e.target.value || 0 } : x))} />%</span>
                    : <span className="seGateDash" title="שלב עבר/לא-עבר — ללא משקל">—</span>}
                  <span className="seTrash" title="הסר" onClick={() => setExtraStages(a => a.filter((_, j) => j !== i))}>🗑</span>
                </div>
              ))}
            </div>
            {addMenuOpen ? (
              <div className="seAddChoice">
                <div className="seAddQ">איזה שלב להוסיף?</div>
                <button className="seAddOpt" onClick={() => { setExtraStages(a => [...a, { name: '', icon: '🧩', weighted: true, weight: 0 }]); setAddMenuOpen(false); }}>📊 שלב ציון — נספר באחוזים</button>
                <button className="seAddOpt" onClick={() => { setExtraStages(a => [...a, { name: '', icon: '🧩', weighted: false, weight: 0 }]); setAddMenuOpen(false); }}>✅ שלב עבר / לא-עבר — מסנן בלבד</button>
                <button className="seAddCancel" onClick={() => setAddMenuOpen(false)}>ביטול</button>
              </div>
            ) : (
              <button className="seAddStage" onClick={() => setAddMenuOpen(true)}>＋ הוסף שלב</button>
            )}
            {disabledKeys.length > 0 && (
              <div className="seHidden">שלבים שהוסרו:&nbsp;
                {disabledKeys.map(k => (
                  <button key={k} className="seRestore" onClick={() => setDisabledKeys(d => d.filter(x => x !== k))}>↩ {stageLabel(k, stageLabels)}</button>
                ))}
              </div>
            )}
            <div className="hpWRow"><span>סף מעבר בין שלבים</span><input type="number" min={0} max={100} onFocus={e => e.currentTarget.select()} value={threshold || ''} onChange={e => setThreshold(+e.target.value || 0)} /></div>
            {!weightsOk && <div className="hpHint warn">⚠ סכום המשקולות הוא {wSum}% — צריך להיות 100%</div>}
            {(activeBuiltins.length + extraStages.length) < 1 && <div className="hpHint warn">⚠ חייב להישאר לפחות שלב אחד</div>}
            <div className="hpSummary">
              <b>{number}</b> · {roleTitle}<br />
              👤 {activeUsers.find(u => u.id === managerId)?.full_name || '—'} · 📅 {new Date(openedAt + 'T00:00:00').toLocaleDateString('he-IL')} · 📎 {hasCvs ? 'קו"ח יטענו בניהול' : 'ללא קו"ח בשלב זה'}
              {reqDrafts.some(r => r.label.trim()) && <> · 🗂️ {reqDrafts.filter(r => r.label.trim()).length} תנאי סף</>}
            </div>
            <div className="hpBtns">
              <button className="btn" disabled={saving || !weightsOk || (activeBuiltins.length + extraStages.length) < 1} onClick={() => void create()}>{saving ? 'פותח...' : '🚀 פתח את הגיוס'}</button>
              <button className="btn secondary" onClick={() => setStep(3)}>→ חזרה</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
