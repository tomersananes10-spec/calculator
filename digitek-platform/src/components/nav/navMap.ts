// מפת ניווט: route pattern → { label, parent }.
// מקור אמת אחד לבר הפירורים. התוויות עקביות עם הסיידבר; ה-parent היררכי.
// סדר המפתחות חשוב: route סטטי חייב לבוא לפני תבנית `:id` תואמת (התאמה ראשונה זוכה).

export interface NavEntry {
  label: string
  parent?: string
  /** תווית ברירת מחדל לתבניות `:id` כשאין titleOverride */
  dynamicFallback?: string
}

export const navMap: Record<string, NavEntry> = {
  '/':                      { label: 'מרכז ידע' },

  '/calculator':           { label: 'מחשבון תכ"ם', parent: '/' },
  '/briefs':               { label: 'בריפים', parent: '/' },
  '/brief-generator':      { label: 'בריפים', parent: '/' },

  '/tenders':              { label: 'מכרזים', parent: '/' },
  '/tenders/new':          { label: 'הליך חדש', parent: '/tenders' },
  '/tenders/dashboard':    { label: 'דשבורד מכרזים', parent: '/tenders' },
  '/tenders/:id':          { label: 'הליך', parent: '/tenders', dynamicFallback: 'הליך' },

  '/vendor-portal':        { label: 'פורטל ספקים', parent: '/' },
  '/suppliers':            { label: 'ספקים זוכים', parent: '/' },
  '/expertise':            { label: 'אשכולות והתמחויות', parent: '/' },
  '/layer5':               { label: 'רובד 5', parent: '/' },
  '/implementation-plan':  { label: 'תכנית יישום', parent: '/' },

  '/eligibility':              { label: 'בדיקת זכאות', parent: '/' },
  '/eligibility/check/new':    { label: 'בדיקה חדשה', parent: '/eligibility' },
  '/eligibility/check/:id':    { label: 'בדיקה', parent: '/eligibility', dynamicFallback: 'בדיקה' },
  '/eligibility/history':      { label: 'היסטוריית בדיקות', parent: '/eligibility' },

  '/projects':             { label: 'פרויקטים', parent: '/' },
  '/projects/:id':         { label: 'פרויקט', parent: '/projects', dynamicFallback: 'פרויקט' },

  '/profile':              { label: 'פרופיל', parent: '/' },
  '/admin':                { label: 'ניהול מערכת', parent: '/' },
}
