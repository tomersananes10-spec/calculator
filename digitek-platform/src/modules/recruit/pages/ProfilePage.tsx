import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../lib/supabaseRecruit';
import { useAuth } from '../hooks/useAuth';
import type { RecruitRole } from '../types';

const ROLE_LABELS: Record<RecruitRole, string> = { admin: 'מנהל', interviewer: 'מראיין', viewer: 'צופה' };

export default function ProfilePage() {
  const { session, profile, refreshProfile, signOut } = useAuth();
  const nav = useNavigate();
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const meta = session?.user.user_metadata as { avatar_url?: string; picture?: string } | undefined;
  const avatarUrl = meta?.avatar_url || meta?.picture || '';
  const initials = (profile?.full_name || profile?.email || '?').trim().slice(0, 1).toUpperCase();

  useEffect(() => {
    if (!profile) return;
    void supabase.from('users').select('full_name, phone').eq('id', profile.id).single()
      .then(({ data }) => {
        if (data) { setFullName(data.full_name ?? ''); setPhone(data.phone ?? ''); }
      });
  }, [profile]);

  const save = async () => {
    if (!profile) return;
    setSaving(true);
    const { error } = await supabase.from('users')
      .update({ full_name: fullName.trim(), phone: phone.trim() })
      .eq('id', profile.id);
    setSaving(false);
    if (error) { alert('שמירה נכשלה: ' + error.message); return; }
    await refreshProfile();
    setMsg('✓ הפרטים נשמרו');
    setTimeout(() => setMsg(''), 3000);
  };

  if (!profile) return <div className="loadingWrap">טוען...</div>;

  return (
    <div className="prRoot">
      <div className="prBanner">
        <div className="prAvatar">
          {avatarUrl ? <img src={avatarUrl} alt="" /> : <span>{initials}</span>}
        </div>
        <div className="prHead">
          <h1>{profile.full_name || profile.email}</h1>
          <span className="prEmail">{profile.email}</span>
          <span className="prRole">{ROLE_LABELS[profile.role]}</span>
        </div>
      </div>

      <div className="prActions">
        <button className="btn" disabled={saving} onClick={() => void save()}>
          {saving ? 'שומר...' : '💾 שמור'}
        </button>
        <button className="prBack" onClick={() => nav(-1)}>‹ חזרה</button>
      </div>
      {msg && <div className="okMsg">{msg}</div>}

      <div className="panel prCard">
        <h3>👤 פרטים אישיים</h3>
        <div className="prGrid">
          <div className="prField">
            <label>שם מלא</label>
            <input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="השם שלך" />
          </div>
          <div className="prField">
            <label>טלפון</label>
            <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="050-0000000" dir="ltr" />
          </div>
          <div className="prField">
            <label>מייל</label>
            <input value={profile.email} disabled dir="ltr" />
          </div>
          <div className="prField">
            <label>תפקיד במערכת</label>
            <input value={ROLE_LABELS[profile.role]} disabled />
          </div>
        </div>
      </div>

      <button className="prSignOut" onClick={() => void signOut()}>🚪 התנתקות מהמערכת</button>
    </div>
  );
}
