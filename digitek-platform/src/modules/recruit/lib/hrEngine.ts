// מנוע בדיקת תנאי סף — פורט מ-eligibility-engine (keywordEngine.ts), מפושט לדרישות של Recruit.
// דטרמיניסטי, רץ בדפדפן: התאמת מילות מפתח (עברית מנורמלת) + זיהוי שנות ניסיון.
import type { HrRequirement, HrRequirementResult, HrAutoStatus } from '../types';

const FINAL_LETTER_MAP: Record<string, string> = { 'ם': 'מ', 'ן': 'נ', 'ץ': 'צ', 'ך': 'כ', 'ף': 'פ' };

function normalizeHebrew(text: string): string {
  let result = text.replace(/[֑-ׇ]/g, '');
  for (const [final, regular] of Object.entries(FINAL_LETTER_MAP)) {
    result = result.replaceAll(final, regular);
  }
  return result.toLowerCase();
}

interface YearDetection { years: number; startYear?: number }

export function detectYears(text: string): YearDetection[] {
  const detections: YearDetection[] = [];
  const currentYear = new Date().getFullYear();

  const rangePattern = /(20\d{2})\s*[-–—]\s*(20\d{2}|היום|כיום|הווה|present)/gi;
  for (const match of text.matchAll(rangePattern)) {
    const startYear = Number(match[1]);
    const endYear = /היום|כיום|הווה|present/i.test(match[2]) ? currentYear : Number(match[2]);
    if (endYear >= startYear && endYear <= currentYear + 1) {
      detections.push({ years: endYear - startYear, startYear });
    }
  }

  const directPattern = /(\d{1,2})\s*\+?\s*(שנות|שנים|שנת)\s*(ניסיון|ניהול|עבודה|ותק)/g;
  for (const match of text.matchAll(directPattern)) {
    const years = Number(match[1]);
    if (years > 0 && years <= 50) detections.push({ years });
  }

  const reversePattern = /ניסיון\s*(של\s*)?(\d{1,2})\s*(שנ|שנות|שנים)/g;
  for (const match of text.matchAll(reversePattern)) {
    const years = Number(match[2]);
    if (years > 0 && years <= 50) detections.push({ years });
  }

  return detections;
}

export function getTotalYears(detections: YearDetection[]): number {
  const ranges = detections.filter(d => d.startYear !== undefined);
  if (ranges.length > 0) return ranges.reduce((sum, d) => sum + d.years, 0);
  const direct = detections.filter(d => d.startYear === undefined);
  if (direct.length > 0) return Math.max(...direct.map(d => d.years));
  return 0;
}

export function analyzeRequirement(text: string, req: HrRequirement, totalYears: number): HrRequirementResult {
  const normalized = normalizeHebrew(text);
  const matched = req.keywords.filter(kw => normalized.includes(normalizeHebrew(kw)));

  let score = req.keywords.length > 0 ? (matched.length / req.keywords.length) * 100 : 0;
  const yearsOk = req.min_years == null || totalYears >= req.min_years;
  if (req.min_years != null && yearsOk) score = Math.min(100, score + 15);
  score = Math.round(score);

  let status: HrAutoStatus = score >= 50 ? 'pass' : score >= 25 ? 'review' : 'fail';
  // דרישת שנים שלא זוהתה — לא פוסלים אוטומטית, מסמנים לבדיקת אנוש
  if (!yearsOk && status === 'pass') status = 'review';

  const confidence = Math.round(Math.min(0.98, 0.5 + matched.length * 0.08 + (totalYears > 3 ? 0.1 : 0)) * 100);

  return {
    req_id: req.id,
    status,
    score,
    confidence,
    matched_keywords: matched,
    total_keywords: req.keywords.length,
    years: totalYears,
    years_ok: yearsOk,
  };
}

export interface HrAnalysis {
  results: HrRequirementResult[];
  autoScore: number;
  totalYears: number;
}

export function analyzeCv(text: string, requirements: HrRequirement[]): HrAnalysis {
  const totalYears = getTotalYears(detectYears(text));
  const results = requirements.map(r => analyzeRequirement(text, r, totalYears));
  const autoScore = results.length
    ? Math.round(results.reduce((a, r) => a + r.score, 0) / results.length)
    : 0;
  return { results, autoScore, totalYears };
}
