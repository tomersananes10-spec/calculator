import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../lib/supabaseRecruit';
import { useData } from '../hooks/useData';
import type { RecruitRole, UserStatus, Tender } from '../types';

const ROLE_LABELS: Record<RecruitRole, string> = { admin: 'מנהל', interviewer: 'מראיין', viewer: 'צופה' };
const STATUS_LABELS: Record<UserStatus, string> = { pending: 'ממתין לאישור', active: 'פעיל', disabled: 'מושבת' };
const OWNER_EMAIL = 'tomersananes10@gmail.com';

type Tab = 'dashboard' | 'users' | 'tenders' | 'quality' | 'health';

interface GCand { id: string; name: string; tender_id: string; withdrawn: boolean; created_at: string; cv_path: string | null }
interface GDec { candidate_id: string; decision: string | null; updated_at: string; updated_by: string | null }
interface GIv { candidate_id: string; interviewer_id: string; updated_at: string }

const AVATAR_COLORS = ['#2563eb', '#7c3aed', '#0891b2', '#db2777', '#ea580c', '#16a34a', '#ca8a04', '#4f46e5'];
const avatarColor = (s: string) => AVATAR_COLORS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
const initials = (s: string) => (s || '?').trim().slice(0, 1).toUpperCase();
const fmtDate = (d: string | null) => d ? new Date(d).toLocaleDateString('he-IL') : '—';

export default function AdminPage() {
  const data = useData();
  const nav = useNavigate();
  const [tab, setTab] = useState<Tab>('dashboard');
  const [msg, setMsg] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | RecruitRole>('all');

  const [cands, setCands] = useState<GCand[]>([]);
  const [decs, setDecs] = useState<GDec[]>([]);
  const [ivs, setIvs] = useState<GIv[]>([]);
  const [examCids, setExamCids] = useState<Set<string>>(new Set());
  const [lastSeen, setLastSeen] = useState<Record<string, string | null>>({});
  const [storageStatus, setStorageStatus] = useState<'checking' | 'ok' | 'error'>('checking');

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 4000); };

  const loadGlobal = async () => {
    const [c, d, i, e, act] = await Promise.all([
      supabase.from('candidates').select('id, name, tender_id, withdrawn, created_at, cv_path'),
      supabase.from('decisions').select('candidate_id, decision, updated_at, updated_by'),
      supabase.from('interviews').select('candidate_id, interviewer_id, updated_at'),
      supabase.from('exam_reviews').select('candidate_id'),
      supabase.rpc('admin_user_activity'),
    ]);
    setCands((c.data as GCand[]) ?? []);
    setDecs((d.data as GDec[]) ?? []);
    setIvs((i.data as GIv[]) ?? []);
    setExamCids(new Set(((e.data as { candidate_id: string }[]) ?? []).map(r => r.candidate_id)));
    const seen: Record<string, string | null> = {};
    ((act.data as { rid: string; last_sign_in_at: string | null }[]) ?? []).forEach(r => { seen[r.rid] = r.last_sign_in_at; });
    setLastSeen(seen);
  };

  useEffect(() => {
    void loadGlobal();
    void supabase.storage.from('recruit-cvs').list('', { limit: 1 })
      .then(({ error }) => setStorageStatus(error ? 'error' : 'ok'));
  }, []);

  // --- maps ---
  const tenderById = useMemo(() => new Map(data.tenders.map(t => [t.id, t])), [data.tenders]);
  const candByTender = useMemo(() => {
    const m: Record<string, GCand[]> = {};
    cands.forEach(c => { (m[c.tender_id] ??= []).push(c); });
    return m;
  }, [cands]);
  const interviewedCids = useMemo(() => new Set(ivs.map(i => i.candidate_id)), [ivs]);
  const passedMapalCids = useMemo(() => new Set(decs.filter(d => d.decision === 'go').map(d => d.candidate_id)), [decs]);

  // --- dashboard KPIs ---
  const kpi = useMemo(() => {
    const active = data.tenders.filter(t => t.status !== 'closed').length;
    const closed = data.tenders.filter(t => t.status === 'closed').length;
    const activeCands = cands.filter(c => !c.withdrawn).length;
    return {
      tendersActive: active, tendersClosed: closed,
      candidates: cands.length, activeCands,
      interviewed: interviewedCids.size,
      decisions: decs.filter(d => d.decision).length,
      usersActive: data.users.filter(u => u.status === 'active').length,
      usersPending: data.users.filter(u => u.status === 'pending').length,
    };
  }, [data.tenders, data.users, cands, decs, interviewedCids]);

  const funnel = useMemo(() => ([
    { label: 'מועמדים', n: cands.length, color: 'var(--text2)' },
    { label: 'עברו מפ"ל', n: passedMapalCids.size, color: 'var(--primary)' },
    { label: 'הגישו מבחן', n: examCids.size, color: '#7c3aed' },
    { label: 'רואיינו', n: interviewedCids.size, color: 'var(--green)' },
  ]), [cands, passedMapalCids, examCids, interviewedCids]);
  const funnelMax = Math.max(1, ...funnel.map(f => f.n));

  // --- users ---
  const updateUser = async (id: string, patch: { role?: RecruitRole; status?: UserStatus }) => {
    const { error } = await supabase.from('users').update(patch).eq('id', id);
    if (error) alert('עדכון נכשל: ' + error.message);
    else { flash('✓ עודכן'); await data.reload(); }
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.users.filter(u => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (u.full_name || '').toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [data.users, search, roleFilter]);

  const userActivity = (uId: string, uAuth: string | null) => ({
    tenders: data.tenders.filter(t => t.manager_id === uId).length,
    interviews: uAuth ? ivs.filter(i => i.interviewer_id === uAuth).length : 0,
  });

  // --- tenders ---
  const stageLabel = (t: Tender): string => {
    if (t.status === 'closed') return 'סגור';
    const cs = candByTender[t.id] ?? [];
    if (cs.length === 0) return 'ממתין לקו"ח';
    if (cs.some(c => interviewedCids.has(c.id))) return 'ראיונות';
    if (cs.some(c => examCids.has(c.id))) return 'מבחנים';
    return 'מפ"ל';
  };
  const managerName = (t: Tender) => data.users.find(u => u.id === t.manager_id)?.full_name || '—';

  const openTender = (t: Tender) => { data.setTenderId(t.id); nav('/recruit/mapal'); };

  const toggleTenderStatus = async (t: Tender) => {
    const next = t.status === 'closed' ? 'active' : 'closed';
    const { error } = await supabase.from('tenders').update({ status: next }).eq('id', t.id);
    if (error) alert('עדכון נכשל: ' + error.message);
    else { flash(next === 'closed' ? '✓ הגיוס נסגר' : '✓ הגיוס נפתח מחדש'); await data.reload(); }
  };

  const deleteTender = async (t: Tender) => {
    const n = (candByTender[t.id] ?? []).length;
    if (n > 0) { alert('לא ניתן למחוק גיוס עם מועמדים. סגור אותו במקום.'); return; }
    if (!confirm(`למחוק לצמיתות את הגיוס "${t.number} — ${t.role_title || t.title}"? פעולה זו אינה הפיכה.`)) return;
    const { error } = await supabase.from('tenders').delete().eq('id', t.id);
    if (error) { alert('מחיקה נכשלה: ' + error.message); return; }
    flash('✓ הגיוס נמחק');
    await data.reload();
    await loadGlobal();
  };

  // --- data quality ---
  const decidedCids = useMemo(() => new Set(decs.filter(d => d.decision).map(d => d.candidate_id)), [decs]);

  interface QItem { label: string; onClick?: () => void }
  interface QCheck { key: string; label: string; severity: 'error' | 'warn' | 'info'; hint: string; items: QItem[] }

  const goTo = (tenderId: string, path: string) => () => { data.setTenderId(tenderId); nav(path); };
  const tNum = (tid: string) => tenderById.get(tid)?.number ?? '';

  const quality = useMemo((): QCheck[] => {
    const active = cands.filter(c => !c.withdrawn);
    const norm = (s: string) => s.replace(/["'׳״()]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

    const noCv = active.filter(c => !c.cv_path)
      .map(c => ({ label: `${c.name} · ${tNum(c.tender_id)}`, onClick: goTo(c.tender_id, '/recruit/candidates') }));
    const noDecision = active.filter(c => !decidedCids.has(c.id))
      .map(c => ({ label: `${c.name} · ${tNum(c.tender_id)}`, onClick: goTo(c.tender_id, '/recruit/mapal') }));
    const noManager = data.tenders.filter(t => !t.manager_id)
      .map(t => ({ label: `${t.number} — ${t.role_title || t.title}`, onClick: goTo(t.id, '/recruit/mapal') }));

    const seen = new Map<string, GCand>();
    const dups: QItem[] = [];
    active.forEach(c => {
      const k = c.tender_id + '|' + norm(c.name);
      if (seen.has(k)) dups.push({ label: `${c.name} · ${tNum(c.tender_id)}`, onClick: goTo(c.tender_id, '/recruit/candidates') });
      else seen.set(k, c);
    });
    const empty = data.tenders.filter(t => (candByTender[t.id] ?? []).length === 0)
      .map(t => ({ label: `${t.number} — ${t.role_title || t.title}`, onClick: () => setTab('tenders') }));

    return [
      { key: 'nocv', label: 'מועמדים פעילים ללא קו"ח', severity: 'warn', hint: 'העלה קו"ח במסך "מועמדים וקו״ח" של הגיוס', items: noCv },
      { key: 'nodec', label: 'מועמדים פעילים ללא החלטת מפ"ל', severity: 'warn', hint: 'קבע החלטה במסך המפ"ל', items: noDecision },
      { key: 'nomgr', label: 'גיוסים ללא מנהל תהליך', severity: 'error', hint: 'שייך מנהל לגיוס', items: noManager },
      { key: 'dups', label: 'כפילויות שם מועמד (באותו גיוס)', severity: 'warn', hint: 'ודא שאין רישום כפול', items: dups },
      { key: 'empty', label: 'גיוסים ריקים (0 מועמדים)', severity: 'info', hint: 'הוסף מועמדים או מחק את הגיוס', items: empty },
    ];
  }, [cands, decidedCids, data.tenders, candByTender, tenderById]);

  const qualityIssues = quality.reduce((a, q) => a + q.items.length, 0);

  // --- health ---
  const health = useMemo(() => ([
    { label: 'חיבור למסד הנתונים', ok: !data.loading, value: 'פעיל' },
    { label: 'אחסון קורות חיים', ok: storageStatus !== 'error', value: storageStatus === 'checking' ? 'בודק...' : storageStatus === 'ok' ? 'זמין' : 'שגיאה' },
    { label: 'זיהוי משתמש נוכחי', ok: Object.keys(lastSeen).length > 0, value: Object.keys(lastSeen).length > 0 ? 'תקין' : 'לא זמין' },
    { label: 'משתמשים ממתינים לאישור', ok: kpi.usersPending === 0, value: String(kpi.usersPending) },
    { label: 'גיוסים ללא מנהל', ok: data.tenders.every(t => t.manager_id), value: String(data.tenders.filter(t => !t.manager_id).length) },
  ]), [data.loading, storageStatus, lastSeen, kpi.usersPending, data.tenders]);

  if (data.loading) return <div className="loadingWrap">טוען נתונים...</div>;

  const TABS: { key: Tab; label: string }[] = [
    { key: 'dashboard', label: '📊 לוח בקרה' },
    { key: 'users', label: `👥 משתמשים (${data.users.length})` },
    { key: 'tenders', label: `🗂️ גיוסים (${data.tenders.length})` },
    { key: 'quality', label: `✅ איכות נתונים${qualityIssues ? ` (${qualityIssues})` : ''}` },
    { key: 'health', label: '🩺 תקינות מערכת' },
  ];

  return (
    <div>
      <div className="adminHead">
        <div className="adminShield">🛡️</div>
        <div>
          <h1>ניהול מערכת</h1>
          <span>סטטיסטיקות, משתמשים, גיוסים ופעילות</span>
        </div>
      </div>

      <div className="adminTabs">
        {TABS.map(t => (
          <button key={t.key} className={`adminTab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>

      {msg && <div className="okMsg">{msg}</div>}

      {tab === 'dashboard' && (
        <>
          <div className="kpiGrid">
            <div className="kpiCard"><span className="kpiNum">{kpi.tendersActive}</span><span className="kpiLbl">גיוסים פעילים</span></div>
            <div className="kpiCard"><span className="kpiNum">{kpi.tendersClosed}</span><span className="kpiLbl">גיוסים סגורים</span></div>
            <div className="kpiCard"><span className="kpiNum">{kpi.candidates}</span><span className="kpiLbl">סה"כ מועמדים</span></div>
            <div className="kpiCard"><span className="kpiNum">{kpi.activeCands}</span><span className="kpiLbl">מועמדים פעילים</span></div>
            <div className="kpiCard"><span className="kpiNum">{kpi.interviewed}</span><span className="kpiLbl">רואיינו</span></div>
            <div className="kpiCard"><span className="kpiNum">{kpi.decisions}</span><span className="kpiLbl">החלטות מפ"ל</span></div>
            <div className="kpiCard"><span className="kpiNum">{kpi.usersActive}</span><span className="kpiLbl">משתמשים פעילים</span></div>
            <div className="kpiCard warn"><span className="kpiNum">{kpi.usersPending}</span><span className="kpiLbl">ממתינים לאישור</span></div>
          </div>

          <div className="panel">
            <h3>📉 משפך הגיוס (כלל הגיוסים)</h3>
            {funnel.map(f => (
              <div key={f.label} className="funnelRow">
                <span className="funnelLbl">{f.label}</span>
                <div className="funnelBarWrap">
                  <div className="funnelBar" style={{ width: `${Math.round(f.n / funnelMax * 100)}%`, background: f.color }} />
                </div>
                <span className="funnelN">{f.n}</span>
              </div>
            ))}
          </div>

          <div className="panel">
            <h3>🗂️ גיוסים פעילים</h3>
            <div style={{ overflowX: 'auto' }}>
              <table className="data" style={{ minWidth: 560 }}>
                <thead><tr><th>גיוס</th><th>מנהל</th><th>שלב</th><th>מועמדים</th><th>נפתח</th></tr></thead>
                <tbody>
                  {data.tenders.map(t => (
                    <tr key={t.id} style={{ cursor: 'pointer' }} onClick={() => openTender(t)}>
                      <td><b>{t.number}</b><div className="dim" style={{ fontSize: 12 }}>{t.role_title || t.title}</div></td>
                      <td>{managerName(t)}</td>
                      <td><span className={`pill ${t.status === 'closed' ? 'fail' : 'pass'}`}>{stageLabel(t)}</span></td>
                      <td>{(candByTender[t.id] ?? []).length}</td>
                      <td>{fmtDate(t.opened_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === 'users' && (
        <div className="panel">
          <div className="userToolbar">
            <input className="userSearch" placeholder="חיפוש לפי שם או מייל..." value={search} onChange={e => setSearch(e.target.value)} />
            <select value={roleFilter} onChange={e => setRoleFilter(e.target.value as 'all' | RecruitRole)}>
              <option value="all">כל התפקידים</option>
              {(Object.keys(ROLE_LABELS) as RecruitRole[]).map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
            <span className="dim">{filteredUsers.length} תוצאות</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="data" style={{ minWidth: 760 }}>
              <thead><tr><th>משתמש</th><th>טלפון</th><th>תפקיד</th><th>סטטוס</th><th>גיוסים</th><th>ראיונות</th><th>כניסה אחרונה</th><th>פעולות</th></tr></thead>
              <tbody>
                {filteredUsers.map(u => {
                  const act = userActivity(u.id, u.user_id);
                  const isOwner = u.email === OWNER_EMAIL;
                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="userCell">
                          <span className="uAvatar" style={{ background: avatarColor(u.email) }}>{initials(u.full_name || u.email)}</span>
                          <div>
                            <b>{u.full_name || '—'}{isOwner && <span className="ownerTag">בעלים</span>}</b>
                            <div dir="ltr" style={{ textAlign: 'right', fontSize: 12, color: 'var(--text2)' }}>{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td dir="ltr" style={{ textAlign: 'right' }}>{u.phone || '—'}</td>
                      <td>
                        <select value={u.role} disabled={isOwner} onChange={e => void updateUser(u.id, { role: e.target.value as RecruitRole })}
                          style={{ padding: 6, borderRadius: 8, border: '1px solid var(--border2)' }}>
                          {(Object.keys(ROLE_LABELS) as RecruitRole[]).map(rv => <option key={rv} value={rv}>{ROLE_LABELS[rv]}</option>)}
                        </select>
                      </td>
                      <td><span className={`pill ${u.status === 'active' ? 'pass' : u.status === 'pending' ? 'warn' : 'fail'}`}>{STATUS_LABELS[u.status]}</span></td>
                      <td style={{ textAlign: 'center' }}>{act.tenders}</td>
                      <td style={{ textAlign: 'center' }}>{act.interviews}</td>
                      <td>{fmtDate(lastSeen[u.id] ?? null)}</td>
                      <td>
                        {u.status === 'pending' && <button className="btn small" onClick={() => void updateUser(u.id, { status: 'active' })}>✓ אשר</button>}
                        {u.status === 'active' && !isOwner && <button className="btn small danger" onClick={() => void updateUser(u.id, { status: 'disabled' })}>השבת</button>}
                        {u.status === 'disabled' && <button className="btn small" onClick={() => void updateUser(u.id, { status: 'active' })}>הפעל מחדש</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <small className="dim" style={{ marginTop: 8 }}>משתמש חדש שנרשם מופיע כ"ממתין לאישור" — בחר תפקיד ולחץ אשר.</small>
        </div>
      )}

      {tab === 'tenders' && (
        <div className="panel">
          <h3>🗂️ כל הגיוסים</h3>
          <div style={{ overflowX: 'auto' }}>
            <table className="data" style={{ minWidth: 720 }}>
              <thead><tr><th>גיוס</th><th>מנהל</th><th>סטטוס</th><th>שלב</th><th>מועמדים</th><th>נפתח</th><th>פעולות</th></tr></thead>
              <tbody>
                {data.tenders.map(t => {
                  const n = (candByTender[t.id] ?? []).length;
                  return (
                    <tr key={t.id}>
                      <td><b>{t.number}</b><div className="dim" style={{ fontSize: 12 }}>{t.role_title || t.title}</div></td>
                      <td>{managerName(t)}</td>
                      <td><span className={`pill ${t.status === 'closed' ? 'fail' : 'pass'}`}>{t.status === 'closed' ? 'סגור' : 'פעיל'}</span></td>
                      <td>{stageLabel(t)}</td>
                      <td style={{ textAlign: 'center' }}>{n}</td>
                      <td>{fmtDate(t.opened_at)}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <button className="btn small" onClick={() => openTender(t)}>פתח</button>{' '}
                        <button className="btn small secondary" onClick={() => void toggleTenderStatus(t)}>{t.status === 'closed' ? 'פתח מחדש' : 'סגור'}</button>{' '}
                        <button className="btn small danger" disabled={n > 0} title={n > 0 ? 'יש מועמדים — סגור במקום למחוק' : 'מחק גיוס ריק'} onClick={() => void deleteTender(t)}>🗑</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <small className="dim" style={{ marginTop: 8 }}>ניתן למחוק רק גיוס ללא מועמדים. גיוס עם מועמדים — סגור במקום.</small>
        </div>
      )}

      {tab === 'quality' && (
        <div className="panel">
          <h3>✅ איכות נתונים</h3>
          {qualityIssues === 0 && <div className="qOk">🎉 הכל תקין — לא נמצאו בעיות נתונים.</div>}
          {quality.filter(q => q.items.length > 0).map(q => (
            <div key={q.key} className={`qCheck ${q.severity}`}>
              <div className="qHead">
                <span className={`qBadge ${q.severity}`}>{q.items.length}</span>
                <div>
                  <b>{q.label}</b>
                  <div className="dim" style={{ fontSize: 12.5 }}>{q.hint}</div>
                </div>
              </div>
              <div className="qItems">
                {q.items.slice(0, 12).map((it, i) => (
                  <button key={i} className="qChip" onClick={it.onClick}>{it.label}</button>
                ))}
                {q.items.length > 12 && <span className="dim" style={{ fontSize: 12.5 }}>ועוד {q.items.length - 12}…</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'health' && (
        <div className="panel">
          <h3>🩺 תקינות מערכת</h3>
          <div className="healthList">
            {health.map((h, i) => (
              <div key={i} className="healthRow">
                <span className={`healthDot ${h.ok ? 'ok' : 'bad'}`} />
                <span className="healthLbl">{h.label}</span>
                <span className={`healthVal ${h.ok ? 'ok' : 'bad'}`}>{h.value}</span>
              </div>
            ))}
          </div>
          <small className="dim" style={{ marginTop: 10 }}>סטטוס תשתית ונתונים בזמן אמת. אדום = דורש טיפול.</small>
        </div>
      )}
    </div>
  );
}
