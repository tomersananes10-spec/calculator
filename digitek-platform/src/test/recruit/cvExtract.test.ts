import { describe, it, expect } from 'vitest';
import { parseExtractResponse } from '../../modules/recruit/lib/cvExtract';

describe('parseExtractResponse', () => {
  it('מפרק JSON תקין ל-4 שדות', () => {
    const r = parseExtractResponse('{"name":"דנה כהן","phone":"050-1234567","email":"a@b.com","company":"חברה"}');
    expect(r).toEqual({ name: 'דנה כהן', phone: '050-1234567', email: 'a@b.com', company: 'חברה' });
  });

  it('מחזיר שדות ריקים על טקסט לא-JSON (לא זורק)', () => {
    const r = parseExtractResponse('מצטער, לא הצלחתי לקרוא');
    expect(r).toEqual({ name: '', phone: '', email: '', company: '' });
  });

  it('מחלץ JSON עטוף בגדר קוד / טקסט', () => {
    const r = parseExtractResponse('```json\n{"name":"רון","phone":"","email":"","company":""}\n```');
    expect(r.name).toBe('רון');
  });

  it('שדות חסרים בתגובה → מחרוזות ריקות', () => {
    const r = parseExtractResponse('{"name":"יעל"}');
    expect(r).toEqual({ name: 'יעל', phone: '', email: '', company: '' });
  });
});
