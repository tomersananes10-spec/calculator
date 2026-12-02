import { useImplPlans } from '../../hooks/useImplPlans'
import styles from './ImplPlanBuilder.module.css'

interface Props {
  onOpen: (id: string) => void
  onNew: () => void
}

const fmt = (n: number) => '₪' + Math.round(n).toLocaleString('he-IL')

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
    </div>
  )
}
