import { describe, it, expect } from 'vitest';
import { parseExtractResponse, normalizeIsraeliPhone } from '../../modules/recruit/lib/cvExtract';

describe('normalizeIsraeliPhone', () => {
  it('מנקה רווחים/מקפים/נקודות', () => {
    expect(normalizeIsraeliPhone('050-123-4567')).toBe('0501234567');
    expect(normalizeIsraeliPhone('053 437 9787')).toBe('0534379787');
    expect(normalizeIsraeliPhone('0534.13.13.12')).toBe('0534131312');
  });
  it('ממיר קידומת בינלאומית 972+ ל-0', () => {
    expect(normalizeIsraeliPhone('+972-53-500-1214')).toBe('0535001214');
    expect(normalizeIsraeliPhone('972535001214')).toBe('0535001214');
  });
  it('מספר לא תקין → ריק', () => {
    expect(normalizeIsraeliPhone('123')).toBe('');
    expect(normalizeIsraeliPhone('לא רלוונטי')).toBe('');
    expect(normalizeIsraeliPhone('')).toBe('');
    expect(normalizeIsraeliPhone('12345678901234')).toBe('');
  });
  it('מקבל קווי (9 ספרות) ונייד (10 ספרות)', () => {
    expect(normalizeIsraeliPhone('02-1234567')).toBe('021234567');
    expect(normalizeIsraeliPhone('054-1234567')).toBe('0541234567');
  });
});

describe('parseExtractResponse', () => {
  it('מפרק JSON תקין ל-4 שדות (טלפון מנורמל)', () => {
    const r = parseExtractResponse('{"name":"דנה כהן","phone":"050-123-4567","email":"a@b.com","company":"חברה"}');
    expect(r).toEqual({ name: 'דנה כהן', phone: '0501234567', email: 'a@b.com', company: 'חברה' });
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
