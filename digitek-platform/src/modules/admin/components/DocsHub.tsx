import { useAdminDocuments } from '../hooks/useAdminDocuments'
import s from './DocsHub.module.css'
import a from '../AdminPanel.module.css'

// Links live in the admin_documents table (RLS admin-only) and are fetched at
// runtime — never hardcoded in the client bundle. See migration 055.
const COLOR_CLASS: Record<string, string> = {
  blue: s.cBlue,
  teal: s.cTeal,
  purple: s.cPurple,
  red: s.cRed,
  green: s.cGreen,
}

export default function DocsHub() {
  const { docs, loading } = useAdminDocuments()

  if (loading) {
    return (
      <div className={a.empty}>
        <div className={a.spinner} />
        <span>טוען מסמכים...</span>
      </div>
    )
  }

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
          <div className={s.statusDot} /> {docs.length} מסמכים
        </div>
        <div className={s.statusItem}>
          <div className={s.statusDot} /> עודכן: דצמבר 2026
        </div>
        <div className={s.statusItem}>
          <div className={s.statusDot} /> מוכן להצגה ללקוח
        </div>
      </div>

      {docs.length === 0 ? (
        <div className={a.empty}>
          <span>אין מסמכים זמינים</span>
        </div>
      ) : (
        <>
          <div className={s.sectionLabel}>חומרי מכירה ותכנון</div>
          <div className={s.cards}>
            {docs.map(doc => (
              <a
                key={doc.id}
                href={doc.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`${s.card} ${COLOR_CLASS[doc.color] ?? s.cBlue}`}
              >
                <div className={s.cardIcon}>{doc.icon}</div>
                <div className={s.cardBody}>
                  <div className={s.cardNum}>{doc.doc_num}</div>
                  <div className={s.cardTitle}>{doc.title}</div>
                  <div className={s.cardDesc}>{doc.description}</div>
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
        </>
      )}
    </div>
  )
}
