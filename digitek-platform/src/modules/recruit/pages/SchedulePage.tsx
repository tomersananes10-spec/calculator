import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../hooks/useData';
import InterviewScheduler from '../components/InterviewScheduler';

export default function SchedulePage() {
  const data = useData();
  const nav = useNavigate();

  const passedList = useMemo(() =>
    data.candidates
      .filter(c => data.interviewIds.includes(c.id) && !c.withdrawn)
      .sort((a, b) => a.name.localeCompare(b.name, 'he')),
    [data.candidates, data.interviewIds]);

  if (data.loading) return <div className="loadingWrap">טוען נתונים...</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>📅 שיבוץ ראיונות</h2>
        <button className="btn secondary" onClick={() => nav('/recruit/interviews')}>← חזרה לראיונות</button>
      </div>
      <InterviewScheduler candidates={passedList} team={false} />
    </div>
  );
}
