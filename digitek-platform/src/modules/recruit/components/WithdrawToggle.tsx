import { useState } from 'react';
import { supabase } from '../../../lib/supabaseRecruit';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import type { Candidate } from '../types';

/**
 * כפתור "הסר/ה מועמדות" — משותף לכל המודולים.
 * סימון = דגל withdrawn ברמת המועמד → ציון 0 בכל המודולים וכישלון קשיח בסיכום.
 * למנהל בלבד (RLS על candidates = admin-write). לצופה/מראיין מוצג רק תג סטטוס.
 */
export default function WithdrawToggle({ candidate, size }: { candidate: Candidate; size?: 'small' }) {
  const { profile } = useAuth();
  const data = useData();
  const [busy, setBusy] = useState(false);
  const isAdmin = profile?.role === 'admin';

  if (!isAdmin) {
    return candidate.withdrawn ? <span className="pill fail">🚫 הוסרה מועמדות</span> : null;
  }

  const toggle = async () => {
    if (!candidate.withdrawn && !confirm(`להסיר את מועמדותו של ${candidate.name}? הציון יתאפס ל-0 בכל המודולים.`)) return;
    setBusy(true);
    const { error } = await supabase.from('candidates')
      .update({ withdrawn: !candidate.withdrawn }).eq('id', candidate.id);
    setBusy(false);
    if (error) alert('שמירה נכשלה: ' + error.message);
    else await data.reload();
  };

  return (
    <button
      className={`fbtn ${size === 'small' ? '' : ''}`}
      style={candidate.withdrawn
        ? { borderColor: 'var(--green)', color: 'var(--green)' }
        : { borderColor: 'var(--red)', color: 'var(--red)' }}
      disabled={busy}
      onClick={e => { e.stopPropagation(); void toggle(); }}
    >
      {candidate.withdrawn ? '↩ החזר מועמדות' : '🚫 הסר/ה מועמדות'}
    </button>
  );
}
