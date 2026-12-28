// פרסור קובץ אקסל של מועמדים + זיהוי עמודות אוטומטי.
// xlsx ב-dynamic import (לא נכנס ל-bundle הראשי — נטען רק בהעלאת קובץ).

export interface ColumnGuess {
  name: number | null;
  company: number | null;
  phone: number | null;
  email: number | null;
}

const KEYWORDS: Record<keyof ColumnGuess, string[]> = {
  name: ['שם', 'מועמד', 'name'],
  company: ['חברה', 'מפנה', 'ספק', 'company', 'vendor'],
  phone: ['טלפון', 'נייד', 'פלאפון', 'סלולר', 'phone', 'mobile', 'cell'],
  email: ['מייל', 'אימייל', 'דוא', 'email', 'mail'],
};

/** מתאים כל שדה לאינדקס העמודה לפי מילות מפתח בכותרת (או null אם לא נמצא). */
export function guessColumns(headers: string[]): ColumnGuess {
  const find = (keys: string[]): number | null => {
    const i = headers.findIndex(h => {
      const n = String(h ?? '').toLowerCase().trim();
      return keys.some(k => n.includes(k.toLowerCase()));
    });
    return i === -1 ? null : i;
  };
  return {
    name: find(KEYWORDS.name),
    company: find(KEYWORDS.company),
    phone: find(KEYWORDS.phone),
    email: find(KEYWORDS.email),
  };
}

export interface ParsedXlsx {
  headers: string[];
  rows: string[][];
}

/** גבול גודל לקובץ אקסל — הגנה מפני DoS/ReDoS בפרסור (SheetJS 0.18). */
export const XLSX_MAX_MB = 8;

/** קורא את הגיליון הראשון: שורה 1 = כותרות, השאר = שורות נתונים (כמחרוזות).
 *  מחזיר מחרוזות בלבד (לא אובייקטים מה-workbook) — הגנה מפני prototype pollution. */
export async function parseCandidatesXlsx(file: File): Promise<ParsedXlsx> {
  if (file.size > XLSX_MAX_MB * 1024 * 1024) {
    throw new Error(`הקובץ גדול מדי (מעל ${XLSX_MAX_MB}MB)`);
  }
  const XLSX = await import('xlsx');
  const buf = await file.arrayBuffer();
  // sheetRows מגביל את מספר השורות המפורסרות — הגנה מפני "פצצת דחיסה"
  // (קובץ ZIP קטן שמתנפח למיליוני תאים). גיוס לא יעלה על 2000 מועמדים.
  const wb = XLSX.read(buf, { type: 'array', sheetRows: 2000 });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, blankrows: false });
  const headers = (matrix[0] ?? []).map(c => String(c ?? '').trim());
  const rows = matrix.slice(1).map(r => headers.map((_, i) => String(r[i] ?? '').trim()));
  return { headers, rows };
}
