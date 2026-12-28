// חילוץ פרטי מועמד מקורות חיים — שם · טלפון · אימייל · חברה מפנה.
// קו"ח עם טקסט (רוב ה-PDF/Word) → נשלח כטקסט ל-Gemini. קו"ח סרוק (ללא טקסט) →
// עמוד 1 מרונדר לתמונה ונשלח ל-Gemini vision. הכל דרך /api/ai-advisor הקיים.
// דפוס structured-output מוקשח (responseSchema + extractJsonObject) כמו aiAutofill.

import { parseCvFile, renderPdfFirstPageImage } from './fileParser';

export interface ExtractFields {
  name: string;
  phone: string;
  email: string;
  company: string;
}

export interface CvExtract extends ExtractFields {
  /** 'text' = חולץ מטקסט · 'vision' = מסריקה · 'failed' = לא זוהה שם */
  source: 'text' | 'vision' | 'failed';
  file: File;
}

const PROMPT =
  'אתה מחלץ פרטים מקורות חיים. החזר אך ורק JSON עם 4 השדות: ' +
  'name (שם מלא של המועמד), phone (טלפון), email (אימייל), company (החברה המפנה או המעסיק הנוכחי). ' +
  'אם שדה חסר — החזר מחרוזת ריקה. אל תמציא נתונים.';

const SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    phone: { type: 'string' },
    email: { type: 'string' },
    company: { type: 'string' },
  },
  required: ['name', 'phone', 'email', 'company'],
};

/** מנרמל מספר טלפון ישראלי: מסיר רווחים/מקפים/נקודות, ממיר 972+ ל-0.
 *  מחזיר מספר נקי (9–10 ספרות, מתחיל ב-0) או '' אם לא תקין — כדי לא לרשום מספר שבור. */
export function normalizeIsraeliPhone(raw: string): string {
  if (!raw) return '';
  const d = raw.replace(/[^\d+]/g, '').replace(/^\+?972/, '0').replace(/\D/g, '');
  return /^0\d{8,9}$/.test(d) ? d : '';
}

function extractJsonObject(text: string): string | null {
  const cleaned = text.replace(/```json?/gi, '').replace(/```/g, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  return cleaned.slice(start, end + 1);
}

/** ממיר תגובת Gemini ל-4 שדות. לעולם לא זורק — מחזיר מחרוזות ריקות על כשל. */
export function parseExtractResponse(raw: string): ExtractFields {
  const empty: ExtractFields = { name: '', phone: '', email: '', company: '' };
  const jsonStr = extractJsonObject(raw);
  if (!jsonStr) return empty;
  try {
    const p = JSON.parse(jsonStr) as Partial<ExtractFields>;
    return {
      name: String(p.name ?? '').trim(),
      phone: normalizeIsraeliPhone(String(p.phone ?? '')),
      email: String(p.email ?? '').trim(),
      company: String(p.company ?? '').trim(),
    };
  } catch {
    return empty;
  }
}

async function callGemini(parts: unknown[]): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const res = await fetch('/api/ai-advisor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        systemInstruction: { parts: [{ text: PROMPT }] },
        generationConfig: {
          temperature: 0.2,
          thinkingConfig: { thinkingBudget: 0 },
          responseMimeType: 'application/json',
          responseSchema: SCHEMA,
        },
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return '';
    const data = await res.json();
    if (data.error) return '';
    return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  } catch {
    clearTimeout(timeout);
    return '';
  }
}

/** מחלץ פרטי מועמד מקובץ קו"ח. לעולם לא זורק — מחזיר source:'failed' על כשל. */
export async function extractFromCv(file: File): Promise<CvExtract> {
  try {
    let text = '';
    try { text = await parseCvFile(file); } catch { text = ''; }

    let fields: ExtractFields;
    let source: CvExtract['source'];

    if (text.trim().length >= 40) {
      fields = parseExtractResponse(await callGemini([{ text: text.slice(0, 12000) }]));
      source = 'text';
    } else if (file.name.toLowerCase().endsWith('.pdf')) {
      // קו"ח סרוק — מרנדרים את העמוד הראשון לתמונה ושולחים ל-vision
      const base64 = await renderPdfFirstPageImage(file);
      fields = parseExtractResponse(await callGemini([{ inline_data: { mime_type: 'image/png', data: base64 } }]));
      source = 'vision';
    } else {
      fields = { name: '', phone: '', email: '', company: '' };
      source = 'failed';
    }

    if (!fields.name.trim()) source = 'failed';
    return { ...fields, source, file };
  } catch {
    return { name: '', phone: '', email: '', company: '', source: 'failed', file };
  }
}
