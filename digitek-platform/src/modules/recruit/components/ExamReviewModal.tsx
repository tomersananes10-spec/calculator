import { avg } from '../lib/calc';
import type { ExamReview, TestScores } from '../types';

const AI_BADGE: Record<ExamReview['ai_level'], { label: string; cls: string }> = {
  low: { label: '🟢 חשד AI נמוך', cls: 'ok' },
  medium: { label: '🟡 חשד AI בינוני', cls: 'warn' },
  high: { label: '🔴 חשד AI גבוה', cls: 'fail' },
};

/** מודאל צפייה במבחן — פירוק ההמלצה של Claude + חשד AI + הציון הסופי שנקבע */
export default function ExamReviewModal({ candidateName, review, test, onClose }: {
  candidateName: string;
  review: ExamReview | undefined;
  test: TestScores | undefined;
  onClose: () => void;
}) {
  const finalTest = avg(test?.scores ?? []);
  return (
    <div className="modalOverlay" onClick={onClose}>
      <div className="modalCard" onClick={e => e.stopPropagation()}>
        <div className="modalHead">
          <h3 style={{ margin: 0 }}>📝 המבחן — {candidateName}</h3>
          <button className="modalX" onClick={onClose}>✕</button>
        </div>

        <div className="modalBody">
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 12 }}>
            {review && <span>המלצת Claude: <b style={{ color: review.recommended_total >= 70 ? 'var(--green)' : 'var(--red)' }}>{review.recommended_total}</b></span>}
            {finalTest !== null && <span>ציון סופי שנקבע: <b style={{ color: finalTest >= 70 ? 'var(--green)' : 'var(--red)' }}>{finalTest}</b></span>}
            {review && <span className={`pill ${AI_BADGE[review.ai_level].cls}`}>{AI_BADGE[review.ai_level].label}</span>}
          </div>

          {!review ? (
            <div className="flagbox">לא הוגש מבחן / טרם נבדק.</div>
          ) : (
            <>
              <h4 style={{ margin: '4px 0 8px' }}>פירוק לפי שאלה</h4>
              <div className="evgrid">
                {review.per_question.map(pq => (
                  <div className="evbox" key={pq.q}>
                    <b>שאלה {pq.q} — {pq.title}: {pq.score}/{pq.weight}</b>
                    <span>{pq.reasoning}</span>
                  </div>
                ))}
              </div>
              <div className="flagbox" style={{ marginTop: 10 }}>
                <b>{AI_BADGE[review.ai_level].label}:</b> {review.ai_evidence}
              </div>
              {review.notes && <div className="mynotes" style={{ marginTop: 10 }}><b>💬 הערת Claude:</b> {review.notes}</div>}
            </>
          )}
          {test?.note && <div className="mynotes" style={{ marginTop: 10 }}><b>📝 הערת המנהל:</b> {test.note}</div>}
        </div>
      </div>
    </div>
  );
}
