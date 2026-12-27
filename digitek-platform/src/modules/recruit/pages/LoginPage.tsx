import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../lib/supabase'; // main LIBA auth client

type Mode = 'login' | 'signup' | 'magic';

export default function LoginPage() {
  const nav = useNavigate();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  const signInWithGoogle = async () => {
    setErr(''); setOk('');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    // בהצלחה הדפדפן מנותב ל-Google; אם נכשל — נשאר בעמוד עם הודעה
    if (error) setErr(error.message);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setOk(''); setBusy(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        nav('/recruit/home');
      } else if (mode === 'signup') {
        localStorage.setItem('recruit:signupName', fullName);
        const { error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
        if (error) throw error;
        setOk('נרשמת בהצלחה. אם נדרש אימות מייל — בדוק את תיבת הדואר. לאחר הכניסה תמתין לאישור מנהל.');
      } else {
        const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        setOk('קישור כניסה נשלח למייל — פתח אותו מהמכשיר הזה.');
      }
    } catch (ex) {
      const msg = ex instanceof Error ? ex.message : String(ex);
      setErr(msg.includes('Invalid login credentials') ? 'אימייל או סיסמה שגויים' : msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="authWrap">
      <div className="authCard">
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <img src="/icon.svg" alt="" style={{ width: 56, height: 56, borderRadius: 14 }} />
          <h1 style={{ margin: 0 }}>SmartItur</h1>
        </div>
        <div className="sub">גיוס חכם</div>
        {err && <div className="errMsg">{err}</div>}
        {ok && <div className="okMsg">{ok}</div>}
        <button type="button" className="googleBtn" onClick={signInWithGoogle} disabled={busy}>
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
          </svg>
          המשך עם Google
        </button>
        <div className="authDivider"><span>או</span></div>
        <form onSubmit={submit}>
          {mode === 'signup' && (
            <div className="field">
              <label>שם מלא</label>
              <input value={fullName} onChange={e => setFullName(e.target.value)} required placeholder="ישראל ישראלי" />
            </div>
          )}
          <div className="field">
            <label>אימייל</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required dir="ltr" />
          </div>
          {mode !== 'magic' && (
            <div className="field">
              <label>סיסמה</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} dir="ltr" />
            </div>
          )}
          <button className="btn" style={{ width: '100%' }} disabled={busy}>
            {busy ? '...' : mode === 'login' ? 'כניסה' : mode === 'signup' ? 'הרשמה' : 'שלח קישור כניסה'}
          </button>
        </form>
        <div className="authToggle">
          {mode !== 'login' && <button onClick={() => { setMode('login'); setErr(''); setOk(''); }}>כניסה עם סיסמה</button>}
          {mode !== 'signup' && <> · <button onClick={() => { setMode('signup'); setErr(''); setOk(''); }}>הרשמה</button></>}
          {mode !== 'magic' && <> · <button onClick={() => { setMode('magic'); setErr(''); setOk(''); }}>קישור למייל</button></>}
        </div>
      </div>
    </div>
  );
}
