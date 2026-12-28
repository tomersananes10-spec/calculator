import { describe, it, expect } from 'vitest';
import { guessColumns } from '../../modules/recruit/lib/excelImport';

describe('guessColumns', () => {
  it('מזהה כותרות עבריות', () => {
    expect(guessColumns(['שם מועמד', 'חברה', 'נייד', 'מייל'])).toEqual({ name: 0, company: 1, phone: 2, email: 3 });
  });

  it('מזהה כותרות אנגליות + company חסר', () => {
    expect(guessColumns(['Full Name', 'Phone', 'Email'])).toEqual({ name: 0, phone: 1, email: 2, company: null });
  });

  it('כותרות לא מזוהות → null', () => {
    expect(guessColumns(['עמודה1', 'עמודה2'])).toEqual({ name: null, company: null, phone: null, email: null });
  });

  it('טלפון/אימייל בניסוחים שונים', () => {
    const g = guessColumns(['אימייל', 'טלפון נייד', 'חברה מפנה']);
    expect(g.email).toBe(0);
    expect(g.phone).toBe(1);
    expect(g.company).toBe(2);
  });
});
