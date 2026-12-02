import { useImplPlans } from '../../hooks/useImplPlans'
import styles from './ImplPlanBuilder.module.css'

interface Props {
  onOpen: (id: string) => void
  onNew: () => void
}

const fmt = (n: number) => '₪' + Math.round(n).toLocaleString('he-IL')

// גלריית שיווק — צילומי מסך אמיתיים של מה שנבנה במודול
const SHOTS: { img: string; title: string; desc: string }[] = [
  { img: '/impl-plan-showcase/overview.png', title: '📊 סקירת-על חיה', desc: 'תקציב כולל, משך והתפלגות לפי שכבה — מתעדכן בזמן אמת.' },
  { img: '/impl-plan-showcase/brief.png', title: '📋 סופר בריף מתומחר', desc: 'שורות תוצר מקטלוג תכ"ם / AI-ML / מותאם, תמחור אוטומטי לכל בריף.' },
  { img: '/impl-plan-showcase/budget.png', title: '💰 תקציב ותזרים', desc: 'ריזרב, ענן ומע"מ + תזרים חודשי של עלויות הספק.' },
  { img: '/impl-plan-showcase/gantt.png', title: '📅 גאנט + תקני כוח אדם', desc: 'ציר זמן, נתיב קריטי ו-heatmap FTE חודשי.' },
  { img: '/impl-plan-showcase/milestones.png', title: '🎯 אבני דרך וסיכונים', desc: 'תנאי מעבר, מטריצת סיכונים ותלויות בין-בריפים.' },
  { img: '/impl-plan-showcase/layers.png', title: '🗂️ שכבות נתונים', desc: 'מי אחראי, מי בונה ומה עובר בין שכבה לשכבה.' },
]

export function ImplPlanList({ onOpen, onNew }: Props) {
  const { plans, loading, deletePlan } = useImplPlans()

  return (
    <div className={styles.listPage}>
      <div className={styles.listHead}>
        <div>
          <div className={styles.listTitle}>🗺️ תכנית יישום <span className={styles.betaTag}>BETA</span></div>
          <div className={styles.listSub}>בנה תכנית יישום מלאה — סופר בריף, תקציב, גאנט, אבני דרך, סיכונים ושכבות נתונים. <b>המודול בפיתוח (BETA)</b>.</div>
        </div>
        <button className={styles.btn} onClick={onNew}>+ תכנית חדשה</button>
      </div>

      {loading ? (
        <div className={styles.empty}>טוען…</div>
      ) : plans.length === 0 ? (
        <div className={styles.empty}>
          <div className={styles.emptyIc}>🗺️</div>
          <div>עדיין אין תכניות. התחל תכנית יישום ראשונה.</div>
          <button className={styles.btn} style={{ marginTop: 16 }} onClick={onNew}>+ תכנית חדשה</button>
        </div>
      ) : (
        <div className={styles.planGrid}>
          {plans.map(p => (
            <div key={p.id} className={styles.planCard} onClick={() => onOpen(p.id)}>
              <div className={styles.planName}>{p.title}</div>
              <div className={styles.planMeta}>
                {p.ministry || 'ללא משרד'} · עודכן {new Date(p.updated_at).toLocaleDateString('he-IL')}
              </div>
              <div className={styles.planFoot}>
                <span className={styles.planTotal}>{p.grand_total > 0 ? fmt(p.grand_total) : 'טיוטה'}</span>
                <button
                  className={styles.del}
                  aria-label="מחק"
                  onClick={e => { e.stopPropagation(); if (confirm('למחוק את התכנית?')) void deletePlan(p.id) }}
                >🗑</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ===== גלריית שיווק — מה תקבל כאן ===== */}
      <div className={styles.showcase}>
        <div className={styles.showcaseHead}>
          <div className={styles.showcaseTitle}>מה תבנה כאן <span className={styles.betaTag}>BETA</span></div>
          <div className={styles.showcaseSub}>תכנית ביצוע מלאה מקצה-לקצה — 6 סקשנים, חישוב חי, וייצוא ל-HTML / PDF בלחיצה.</div>
        </div>
        <div className={styles.showcaseGrid}>
          {SHOTS.map(s => (
            <figure key={s.img} className={styles.shot}>
              <div className={styles.shotFrame}>
                <img src={s.img} alt={s.title} loading="lazy" />
              </div>
              <figcaption>
                <div className={styles.shotTitle}>{s.title}</div>
                <div className={styles.shotDesc}>{s.desc}</div>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className={styles.showcaseCta}>
          <button className={styles.btn} onClick={onNew}>+ התחל תכנית יישום</button>
        </div>
      </div>
    </div>
  )
}
