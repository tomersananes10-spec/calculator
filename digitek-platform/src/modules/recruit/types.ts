export type RecruitRole = 'admin' | 'interviewer' | 'viewer';
export type UserStatus = 'pending' | 'active' | 'disabled';

export interface RecruitUser {
  id: string;
  user_id: string | null;
  email: string;
  full_name: string;
  phone: string;
  role: RecruitRole;
  status: UserStatus;
  created_at: string;
}

export interface Tender {
  id: string;
  number: string;
  title: string;
  pass_threshold: number;
  stage_weights: { mapal: number; tests: number; interview: number };
  test_names: string[];
  status: string;
  role_title: string;
  opened_at: string;
  manager_id: string | null;
  has_cvs: boolean;
  disabled_stages: string[];
  /** שמות מותאמים לשלבים מובנים, פר-גיוס. key של שלב → שם לתצוגה. למשל {"mapal":"סינון ראשוני"} */
  stage_labels: Record<string, string>;
  /** התהליך בליבה שממנו נולד הגיוס (deep-link מהאקו-סיסטם). null = נוצר ישירות בגיוס. */
  source_kind?: 'takam' | 'aiml' | 'brief' | 'journey' | null;
  /** מזהה הישות בליבה (חישוב/בריף/שלב מסע) כשהיא כבר נשמרה — אופציונלי. */
  source_id?: string | null;
  /** תווית קריאה של המקור, למשל "חישוב תכ"ם: מנהל מוצר". */
  source_label?: string;
}

/* ——— שלבים מותאמים אישית ——— */
export type CustomScoring = 'score' | 'criteria' | 'passfail' | 'none';
export interface CustomCriterion { key: string; label: string; weight: number; }

export interface CustomStage {
  id: string;
  tender_id: string;
  name: string;
  icon: string;
  attach_file: boolean;
  has_notes: boolean;
  scoring: CustomScoring;
  criteria: CustomCriterion[];
  gate: boolean;
  weighted: boolean;
  weight: number;
  threshold: number;
  after_key: string;
  ord: number;
}

export interface CustomStageEntry {
  id: string;
  stage_id: string;
  candidate_id: string;
  score: number | null;
  scores: Record<string, number | null>;
  verdict: 'pass' | 'fail' | null;
  file_ref: string | null;
  file_is_link: boolean;
  notes: string;
  updated_at: string;
}

export interface Criterion {
  id: string;
  tender_id: string;
  key: string;
  label: string;
  weight: number;
  ord: number;
}

export type ScoreMap = Record<string, number>;

export interface Candidate {
  id: string;
  tender_id: string;
  name: string;
  vendor: string;
  vendor_contact: string;
  phone: string;
  email: string;
  threshold_status: 'pass' | 'warn';
  threshold_note: string;
  exp: string;
  summary: string;
  flags: string;
  stability_level: 'stable' | 'mid' | 'low';
  stability_note: string;
  interview_questions: string[];
  cv_path: string | null;
  withdrawn: boolean;
}

export interface CandidateScores {
  candidate_id: string;
  base_scores: ScoreMap;
  final_scores: ScoreMap | null;
  evidence: Record<string, string>;
}

export type Decision = 'go' | 'think' | 'no' | null;

export interface CandidateDecision {
  candidate_id: string;
  decision: Decision;
  note: string;
  updated_at: string;
}

export interface TestScores {
  candidate_id: string;
  scores: (number | null)[];
  note: string;
  decision: Decision;
}

export interface ExamQuestionReview {
  q: string;
  title: string;
  weight: number;
  score: number;
  reasoning: string;
}

export interface ExamReview {
  candidate_id: string;
  per_question: ExamQuestionReview[];
  recommended_total: number;
  ai_level: 'low' | 'medium' | 'high';
  ai_evidence: string;
  notes: string;
  updated_at: string;
}

export interface InterviewSlot {
  candidate_id: string;
  scheduled_at: string;
  duration_minutes: number;
}

export interface PanelMember {
  id: string;
  tender_id: string;
  first_name: string;
  last_name: string;
  role_title: string;
  phone: string;
  email: string;
  company: string;
}

/* ——— שלב תנאי סף (HR) ——— */
export type HrAutoStatus = 'pass' | 'review' | 'fail';
export type HrDecision = 'go' | 'hold' | 'no';
export type HrStatus = 'pending' | 'approved' | 'needs_docs' | 'rejected';

export interface HrRequirement {
  id: string;
  tender_id: string;
  label: string;
  description: string;
  keywords: string[];
  min_years: number | null;
  ord: number;
}

export interface HrRequirementResult {
  req_id: string;
  status: HrAutoStatus;
  score: number;
  confidence: number;
  matched_keywords: string[];
  total_keywords: number;
  years: number;
  years_ok: boolean;
}

export interface HrScreening {
  candidate_id: string;
  auto_results: HrRequirementResult[];
  auto_score: number | null;
  decisions: Record<string, HrDecision>;
  hr_status: HrStatus;
  note: string;
  updated_at: string;
}

export type Recommendation = 'hot' | 'yes' | 'maybe' | 'no' | '';

export interface Interview {
  id: string;
  candidate_id: string;
  interviewer_id: string;
  interviewer_name?: string;
  scores: Record<string, number | null>;
  summary: string;
  recommendation: Recommendation;
  override_score: number | null;
  updated_at: string;
}

/* ——— שלב ממליצים ——— */
export interface CandidateReference {
  id: string;
  candidate_id: string;
  slot: number;            // 1 | 2
  ref_name: string;
  ref_role: string;
  ref_company: string;
  relationship: string;
  phone: string;
  email: string;
  score: number | null;
  note: string;
  updated_at: string;
}

/* ——— החלטה סופית בסיכום (דורסת את השקלול) ——— */
export type FinalVerdict = 'pass' | 'fail' | 'think';

export interface FinalDecision {
  candidate_id: string;
  verdict: FinalVerdict | null;
  note: string;
  updated_at: string;
}
