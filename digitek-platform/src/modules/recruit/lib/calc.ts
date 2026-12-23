import type { Criterion, ScoreMap } from '../types';

// חישוב הציון המשוקלל של המפ"ל — זהה ללוגיקה המאומתת מה-HTML המקורי
export function calcTotal(scores: ScoreMap, criteria: Criterion[]): number {
  const sum = criteria.reduce((acc, c) => acc + (scores[c.key] ?? 0) * (c.weight / 100), 0);
  return Math.round(sum * 10) / 10;
}

export function effScores(base: ScoreMap, final: ScoreMap | null): ScoreMap {
  return final ?? base;
}

// התאמת ציונים להחלטת המנהל: round-robin של ±1 על פני הקריטריונים,
// מוגבל ל-±15 נק' פר קריטריון. יעד: 68 (פסילה) / 71 (העברה).
export function fitScores(
  base: ScoreMap,
  current: ScoreMap,
  criteria: Criterion[],
  direction: 'down' | 'up',
): ScoreMap {
  const dir = direction === 'down' ? -1 : 1;
  const target = direction === 'down' ? 68 : 71;
  const s: ScoreMap = { ...current };
  // סדר עדכון: לפי משקל יורד, האחרון הקטן ביותר (כמו k1,k2,k3,k5,k4 במקור)
  const keys = [...criteria].sort((a, b) => b.weight - a.weight || a.ord - b.ord).map(c => c.key);
  let guard = 0;
  while (guard++ < 600) {
    const t = calcTotal(s, criteria);
    if ((dir === -1 && t <= target) || (dir === 1 && t >= target)) break;
    let moved = false;
    for (const k of keys) {
      const next = (s[k] ?? 0) + dir;
      if (next < 0 || next > 100) continue;
      if (Math.abs(next - (base[k] ?? 0)) > 15) continue;
      s[k] = next;
      moved = true;
      const t2 = calcTotal(s, criteria);
      if ((dir === -1 && t2 <= target) || (dir === 1 && t2 >= target)) break;
    }
    if (!moved) break;
  }
  return s;
}

export function avg(nums: (number | null | undefined)[]): number | null {
  const v = nums.filter((n): n is number => typeof n === 'number' && !isNaN(n));
  if (!v.length) return null;
  return Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10;
}

// ציון משוקלל גנרי — מנורמל על הרכיבים הקיימים בלבד
export function weightedScore(parts: [number | null, number][]): number | null {
  const present = parts.filter(([v, w]) => v !== null && w > 0) as [number, number][];
  if (!present.length) return null;
  const wSum = present.reduce((a, [, w]) => a + w, 0);
  if (!wSum) return null;
  const total = present.reduce((a, [v, w]) => a + v * (w / wSum), 0);
  return Math.round(total * 10) / 10;
}

// ציון כולל משוקלל — מנורמל על הרכיבים הקיימים בלבד
export function finalScore(
  mapal: number | null,
  tests: number | null,
  interview: number | null,
  weights: { mapal: number; tests: number; interview: number },
): number | null {
  return weightedScore([[mapal, weights.mapal], [tests, weights.tests], [interview, weights.interview]]);
}

export const IV_CRITERIA: [string, string][] = [
  ['a', 'מקצועיות והתאמה טכנית'],
  ['b', 'עומק ניסיון DATA/AI בפועל'],
  ['c', 'תקשורת ויכולת בינאישית'],
  ['d', 'מוטיבציה והתאמה לתפקיד'],
  ['e', 'התרשמות כללית'],
];

// ממוצע ציוני ממליצים (מתעלם משדות ריקים)
export function referencesAvg(refs: { score: number | null }[]): number | null {
  return avg(refs.map(r => r.score));
}

// רכיב הראיון המשולב: ממוצע ציוני הראיון + ממוצע הממליצים (רק רכיבים קיימים)
export function combinedInterview(interviewScore: number | null, refScore: number | null): number | null {
  return avg([interviewScore, refScore]);
}

export const FINAL_VERDICT_LABELS: Record<string, string> = {
  pass: '✔ עובר',
  fail: '✖ לא עובר',
  think: '🤔 בחשיבה',
};

export const REC_LABELS: Record<string, string> = {
  hot: '🌟 מומלץ בחום',
  yes: '✔ עובר',
  maybe: '🤔 בחשיבה',
  no: '✖ לא עובר',
  '': '—',
};

export const DECISION_LABELS: Record<string, string> = {
  go: '▶ ממשיך לראיון',
  think: '🤔 בחשיבה',
  no: '✖ נפסל על ידי',
};

export const STABILITY_LABELS: Record<string, string> = {
  stable: '✔ יציב',
  mid: '~ בינוני',
  low: '✖ לא יציב',
};
