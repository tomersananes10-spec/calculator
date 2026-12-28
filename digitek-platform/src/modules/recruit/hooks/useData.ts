import { createContext, useContext, useCallback, useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabaseRecruit';
import { useAuth } from './useAuth';
import type {
  Tender, Criterion, Candidate, CandidateScores, CandidateDecision, TestScores, Interview, RecruitUser, ExamReview,
  InterviewSlot, PanelMember, HrRequirement, HrScreening, CandidateReference, FinalDecision,
  CustomStage, CustomStageEntry,
} from '../types';

export interface DataState {
  loading: boolean;
  tenders: Tender[];
  tender: Tender | null;
  setTenderId: (id: string) => void;
  criteria: Criterion[];
  candidates: Candidate[];
  scores: Record<string, CandidateScores>;
  decisions: Record<string, CandidateDecision>;
  tests: Record<string, TestScores>;
  examReviews: Record<string, ExamReview>;
  interviews: Interview[];
  users: RecruitUser[];
  /** מזהי מועמדים שעברו את שלב המבחנים (RPC — נגיש גם למראיין עיוור, בלי ציונים) */
  interviewIds: string[];
  /** שיבוצי ראיונות בלוח (candidate_id → מועד) */
  slots: Record<string, InterviewSlot>;
  /** צוות המראיינים של המכרז */
  panel: PanelMember[];
  /** תנאי סף (HR) של הגיוס — admin/viewer בלבד (RLS) */
  requirements: HrRequirement[];
  /** סינוני HR פר מועמד — admin/viewer בלבד (RLS) */
  hrScreenings: Record<string, HrScreening>;
  /** ממליצים פר מועמד (2 slots) — admin/viewer בלבד (RLS) */
  references: Record<string, CandidateReference[]>;
  /** החלטה סופית של המגייס בסיכום — admin/viewer בלבד (RLS) */
  finalDecisions: Record<string, FinalDecision>;
  /** מי ראיין כל מועמד — candidate_id → panel_member_id[] */
  panelists: Record<string, string[]>;
  /** מראיינים שהם משתמשי-מערכת (מנהל/מראיין עצמו) — candidate_id → user_id[] */
  panelistUsers: Record<string, string[]>;
  /** שלבים מותאמים אישית של הגיוס */
  customStages: CustomStage[];
  /** רשומות שלב מותאם — stage_id → (candidate_id → entry) */
  customEntries: Record<string, Record<string, CustomStageEntry>>;
  reload: () => Promise<void>;
}

export const DataContext = createContext<DataState | null>(null);

export function useData(): DataState {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('DataContext missing');
  return ctx;
}

export function useDataProvider(): DataState {
  const { profile } = useAuth();
  const role = profile?.status === 'active' ? profile.role : null;
  const [loading, setLoading] = useState(true);
  const [tenders, setTenders] = useState<Tender[]>([]);
  const [tenderId, setTenderId] = useState<string>(() => localStorage.getItem('recruit:tenderId') || '');
  const [criteria, setCriteria] = useState<Criterion[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [scores, setScores] = useState<Record<string, CandidateScores>>({});
  const [decisions, setDecisions] = useState<Record<string, CandidateDecision>>({});
  const [tests, setTests] = useState<Record<string, TestScores>>({});
  const [examReviews, setExamReviews] = useState<Record<string, ExamReview>>({});
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [users, setUsers] = useState<RecruitUser[]>([]);
  const [interviewIds, setInterviewIds] = useState<string[]>([]);
  const [slots, setSlots] = useState<Record<string, InterviewSlot>>({});
  const [panel, setPanel] = useState<PanelMember[]>([]);
  const [requirements, setRequirements] = useState<HrRequirement[]>([]);
  const [hrScreenings, setHrScreenings] = useState<Record<string, HrScreening>>({});
  const [references, setReferences] = useState<Record<string, CandidateReference[]>>({});
  const [finalDecisions, setFinalDecisions] = useState<Record<string, FinalDecision>>({});
  const [panelists, setPanelists] = useState<Record<string, string[]>>({});
  const [panelistUsers, setPanelistUsers] = useState<Record<string, string[]>>({});
  const [customStages, setCustomStages] = useState<CustomStage[]>([]);
  const [customEntries, setCustomEntries] = useState<Record<string, Record<string, CustomStageEntry>>>({});

  const reload = useCallback(async () => {
    if (!role) { setLoading(false); return; }
    setLoading(true);
    const { data: tds } = await supabase.from('tenders').select('*').order('created_at');
    const list = (tds ?? []) as Tender[];
    setTenders(list);
    const tid = list.find(t => t.id === tenderId)?.id ?? list[0]?.id ?? '';
    if (tid !== tenderId) setTenderId(tid);
    if (!tid) {
      // אין גיוסים עדיין — אבל ויזרד "גיוס חדש" עדיין צריך את רשימת המשתמשים
      // (ה-dropdown "מנהל התהליך"). בלי זה ה-dropdown ריק ונראה כאילו לא נפתח.
      if (role === 'admin' || role === 'viewer') {
        const { data: us } = await supabase.from('users').select('*').order('created_at');
        setUsers((us ?? []) as RecruitUser[]);
      }
      setLoading(false);
      return;
    }

    const canSeeScores = role === 'admin' || role === 'viewer';
    const [crit, cands, sc, dec, ts, er, iv, us] = await Promise.all([
      supabase.from('criteria').select('*').eq('tender_id', tid).order('ord'),
      supabase.from('candidates').select('*').eq('tender_id', tid).order('name'),
      canSeeScores ? supabase.from('scores').select('*') : Promise.resolve({ data: [] }),
      canSeeScores ? supabase.from('decisions').select('*') : Promise.resolve({ data: [] }),
      canSeeScores ? supabase.from('test_scores').select('*') : Promise.resolve({ data: [] }),
      canSeeScores ? supabase.from('exam_reviews').select('*') : Promise.resolve({ data: [] }),
      supabase.from('interviews').select('*'),
      role === 'admin' || role === 'viewer' ? supabase.from('users').select('*').order('created_at') : Promise.resolve({ data: [] }),
    ]);
    const [ivIds, slotRows, panelRows, reqRows, hrRows, refRows, fdRows, ipanRows, csRows, cseRows] = await Promise.all([
      supabase.rpc('interview_candidates'),
      supabase.from('interview_slots').select('*'),
      supabase.from('panel_members').select('*').eq('tender_id', tid).order('created_at'),
      canSeeScores ? supabase.from('requirements').select('*').eq('tender_id', tid).order('ord') : Promise.resolve({ data: [] }),
      canSeeScores ? supabase.from('hr_screenings').select('*') : Promise.resolve({ data: [] }),
      canSeeScores ? supabase.from('candidate_references').select('*').order('slot') : Promise.resolve({ data: [] }),
      canSeeScores ? supabase.from('final_decisions').select('*') : Promise.resolve({ data: [] }),
      supabase.from('interview_panelists').select('*'),
      supabase.from('custom_stages').select('*').eq('tender_id', tid).order('ord'),
      canSeeScores ? supabase.from('custom_stage_entries').select('*') : Promise.resolve({ data: [] }),
    ]);

    setCriteria((crit.data ?? []) as Criterion[]);
    setCandidates((cands.data ?? []) as Candidate[]);
    const toMap = <T extends { candidate_id: string }>(rows: T[] | null | undefined) =>
      Object.fromEntries((rows ?? []).map(r => [r.candidate_id, r]));
    setScores(toMap((sc.data ?? []) as CandidateScores[]));
    setDecisions(toMap((dec.data ?? []) as CandidateDecision[]));
    setTests(toMap((ts.data ?? []) as TestScores[]));
    setExamReviews(toMap((er.data ?? []) as ExamReview[]));
    setInterviews((iv.data ?? []) as Interview[]);
    setUsers((us.data ?? []) as RecruitUser[]);
    setInterviewIds((ivIds.data ?? []) as string[]);
    setSlots(toMap((slotRows.data ?? []) as InterviewSlot[]));
    setPanel((panelRows.data ?? []) as PanelMember[]);
    setRequirements((reqRows.data ?? []) as HrRequirement[]);
    setHrScreenings(toMap((hrRows.data ?? []) as HrScreening[]));
    const refByCand: Record<string, CandidateReference[]> = {};
    for (const r of (refRows.data ?? []) as CandidateReference[]) {
      (refByCand[r.candidate_id] ??= []).push(r);
    }
    setReferences(refByCand);
    setFinalDecisions(toMap((fdRows.data ?? []) as FinalDecision[]));
    const panByCand: Record<string, string[]> = {};
    const panUsersByCand: Record<string, string[]> = {};
    for (const p of (ipanRows.data ?? []) as { candidate_id: string; panel_member_id: string | null; user_id: string | null }[]) {
      if (p.panel_member_id) (panByCand[p.candidate_id] ??= []).push(p.panel_member_id);
      if (p.user_id) (panUsersByCand[p.candidate_id] ??= []).push(p.user_id);
    }
    setPanelists(panByCand);
    setPanelistUsers(panUsersByCand);
    setCustomStages((csRows.data ?? []) as CustomStage[]);
    const cseByStage: Record<string, Record<string, CustomStageEntry>> = {};
    for (const e of (cseRows.data ?? []) as CustomStageEntry[]) {
      (cseByStage[e.stage_id] ??= {})[e.candidate_id] = e;
    }
    setCustomEntries(cseByStage);
    setLoading(false);
  }, [role, tenderId]);

  useEffect(() => { void reload(); }, [reload]);

  const setTid = (id: string) => {
    localStorage.setItem('recruit:tenderId', id);
    setTenderId(id);
  };

  return {
    loading,
    tenders,
    tender: tenders.find(t => t.id === tenderId) ?? null,
    setTenderId: setTid,
    criteria,
    candidates,
    scores,
    decisions,
    tests,
    examReviews,
    interviews,
    users,
    interviewIds,
    slots,
    panel,
    requirements,
    hrScreenings,
    references,
    finalDecisions,
    panelists,
    panelistUsers,
    customStages,
    customEntries,
    reload,
  };
}
