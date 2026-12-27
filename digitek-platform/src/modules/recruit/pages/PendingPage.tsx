import { useAuth } from '../hooks/useAuth';

export default function PendingPage() {
  const { signOut } = useAuth();
  return (
    <div className="authWrap">
      <div className="authCard" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>⏳</div>
        <h2>ממתין לאישור</h2>
        <p style={{ color: 'var(--text2)', margin: '12px 0 20px' }}>
          חשבונך נרשם בהצלחה. מנהל המערכת יאשר את גישתך בקרוב.
        </p>
        <button className="btn" style={{ width: '100%' }} onClick={() => void signOut()}>
          התנתקות
        </button>
      </div>
    </div>
  );
}
