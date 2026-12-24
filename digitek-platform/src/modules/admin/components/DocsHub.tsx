import s from './DocsHub.module.css'
import a from '../AdminPanel.module.css'

interface DocCard {
  num: string
  title: string
  desc: string
  icon: string
  href: string
  color: string
  tags: { label: string; variant?: 'g' | 'a' }[]
}

const DOCS: DocCard[] = [
  {
    num: '01 · מצגת Pre-Sale',
    title: 'מצגת מכירה — 50 שקופיות',
    desc: 'מצגת HTML מלאה לממשק עם מנהלי רכש ממשלתיים. 10 מודולים, יתרונות תחרותיים, מסלולי פריסה, תמחור. ניווט מקלדת + swipe.',
    icon: '🎯',
    href: '/presale/index.html',
    color: s.cBlue,
    tags: [{ label: 'HTML מלא' }, { label: 'RTL · Heebo' }, { label: 'מוכן להצגה', variant: 'g' }],
  },
  {
    num: '02 · ERD',
    title: 'ERD ומבנה מסד הנתונים',
    desc: '4 דיאגרמות Mermaid: public core, Tenders CRM (25 טבלאות), eligibility ו-recruit. סיכום מלא של 69 הטבלאות ו-3 הסכמות.',
    icon: '🗄️',
    href: 'https://claude.ai/artifact/NJonfGrPYuZsSCSEihAomB',
    color: s.cTeal,
    tags: [{ label: '69 טבלאות' }, { label: 'Mermaid ERD' }, { label: '3 סכמות' }],
  },
  {
    num: '03 · תכנית מיגרציה',
    title: 'תכנית מיגרציה ורכישה',
    desc: '7 שלבים מקצה לקצה: Code → DB → Auth → Deploy → Handoff. פקודות pg_dump/restore, 8 env vars, לוח 14 יום, 10-item checklist.',
    icon: '🔄',
    href: 'https://claude.ai/artifact/CyBoA1pMhMpJmvacwFTA2f',
    color: s.cPurple,
    tags: [{ label: '7 שלבים' }, { label: '14 ימים' }, { label: 'לקוח חדש', variant: 'a' }],
  },
  {
    num: '04 · אבטחת מידע',
    title: 'ניתוח אבטחת מידע לממשלה',
    desc: 'רע"מ (סיווג ב\'), ISO 27001:2022, חוק הגנת הפרטיות. מטריצת סיכונים R1–R10, הערכת מוכנות 14 תחומים, תכנית פעולה Q1–Q4 2027.',
    icon: '🔒',
    href: 'https://claude.ai/artifact/JBK8XVJQRsdXautkVPuB46',
    color: s.cRed,
    tags: [{ label: 'רע"מ סיווג ב\'' }, { label: 'ISO 27001' }, { label: 'GovCloud' }],
  },
  {
    num: '05 · תכנית GCP',
    title: 'תכנית מעבר GCP + BigQuery',
    desc: 'מיגרציה מ-Vercel+Supabase ל-GCP me-west1 (ישראל). Cloud SQL, Firebase Auth, Cloud Run, BigQuery CDC. 12 שבועות, מטריצת סיכונים, תנאי מעבר.',
    icon: '☁️',
    href: 'https://claude.ai/artifact/4w8jd8PF8NELgWXSYMdGku',
    color: s.cGreen,
    tags: [
      { label: 'me-west1 ישראל' },
      { label: 'BigQuery' },
      { label: '12 שבועות' },
      { label: 'Data Residency', variant: 'g' },
    ],
  },
]

export default function DocsHub() {
  return (
    <div>
      <div className={a.toolbar}>
        <div>
          <h2 className={a.toolbarTitle}>📄 מרכז מסמכים</h2>
          <p className={a.toolbarSub}>
            כל החומרים שהוכנו עבור LIBA — מצגת, ERD, תכניות מיגרציה, אבטחה ו-GCP — במקום אחד
          </p>
        </div>
      </div>

      <div className={s.statusBar}>
        <div className={s.statusItem}>
          <div className={s.statusDot} /> 5 מסמכים הושלמו
        </div>
        <div className={s.statusItem}>
          <div className={s.statusDot} /> עודכן: דצמבר 2026
        </div>
        <div className={s.statusItem}>
          <div className={s.statusDot} /> מוכן להצגה ללקוח
        </div>
      </div>

      <div className={s.sectionLabel}>חומרי מכירה ותכנון</div>
      <div className={s.cards}>
        {DOCS.map(doc => (
          <a
            key={doc.num}
            href={doc.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`${s.card} ${doc.color}`}
          >
            <div className={s.cardIcon}>{doc.icon}</div>
            <div className={s.cardBody}>
              <div className={s.cardNum}>{doc.num}</div>
              <div className={s.cardTitle}>{doc.title}</div>
              <div className={s.cardDesc}>{doc.desc}</div>
              <div className={s.tags}>
                {doc.tags.map(t => (
                  <span
                    key={t.label}
                    className={`${s.tag} ${t.variant === 'g' ? s.tagG : ''} ${t.variant === 'a' ? s.tagA : ''}`}
                  >
                    {t.label}
                  </span>
                ))}
              </div>
            </div>
            <div className={s.cardArrow}>←</div>
          </a>
        ))}
      </div>
    </div>
  )
}
