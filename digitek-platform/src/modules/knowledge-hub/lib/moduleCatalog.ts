// Module catalog sent to Gemini so it can pick which LIBA modules are
// relevant for a user wish and build prefill_params correctly.

import { clusters } from '../../../data/clusters'

export const BRIEF_CLUSTERS = [
  { id: '1',  name: 'עיצוב שירות' },
  { id: '2',  name: 'תוכן' },
  { id: '3',  name: 'שינוי תהליכים' },
  { id: '4',  name: 'ניהול מוצר' },
  { id: '5',  name: 'דאטה' },
  { id: '6',  name: 'תשתיות והגירה לענן' },
  { id: '7',  name: 'הדרכה והטמעה' },
  { id: '8',  name: 'ניתוח ופיתוח' },
  { id: '9',  name: 'בסיסי נתונים' },
  { id: '10', name: 'חדשנות טכנולוגית' },
  { id: '11', name: 'אבטחת מידע' },
  { id: '12', name: 'אינטגרציה של פתרונות צד ג לענן (נימבוס)' },
] as const

// רשימת ההתמחויות המדויקות בכל אשכול, כדי שה-AI יבחר specialization_id נכון
// (ולא ייפול לברירת המחדל = ההתמחות הראשונה באשכול). פורמט קומפקטי פר אשכול.
export const BRIEF_SPECIALIZATIONS = clusters
  .map(c => `${c.id} ${c.name}: ` + c.specializations.map(sp => `${sp.id}=${sp.name}`).join(', '))
  .join('\n')

export const AIML_ITEMS = [
  'spec', 'ml', 'dl', 'speech', 'nlp', 'cv', 'expert', 'ipa',
  'recommend', 'genai', 'rl', 'llm', 'anomaly', 'finops', 'mlops', 'ui',
] as const

export const ROVED5_CATEGORIES = [
  'security', 'database', 'storage', 'compute', 'ai_ml', 'analytics',
] as const

// כל 12 אשכולות הספקים (5 דיגיטל + 7 טק). מיושר 1:1 ל-BRIEF_CLUSTERS לפי סדר —
// ה-slug כאן תואם ל-clusterSlug ב-expertise/clusterMapping.ts.
export const SUPPLIER_CLUSTERS = [
  // digital
  { slug: 'user-experience',              name: 'חווית משתמש',                  domain: 'digital' },
  { slug: 'content',                      name: 'תוכן',                         domain: 'digital' },
  { slug: 'process-change',               name: 'שינוי תהליכים',                domain: 'digital' },
  { slug: 'product-management',           name: 'ניהול מוצר',                   domain: 'digital' },
  { slug: 'data',                         name: 'דאטה',                         domain: 'digital' },
  // tech
  { slug: 'infra-cloud-migration',        name: 'תשתיות והגירה לענן',           domain: 'tech' },
  { slug: 'training',                     name: 'הדרכה',                        domain: 'tech' },
  { slug: 'planning-analysis-development', name: 'תיכנון ניתוח ופיתוח',          domain: 'tech' },
  { slug: 'databases',                    name: 'בסיסי נתונים',                 domain: 'tech' },
  { slug: 'tech-innovation',              name: 'חדשנות טכנולוגית',             domain: 'tech' },
  { slug: 'infosec',                      name: 'אבטחת מידע',                   domain: 'tech' },
  { slug: 'third-party-cloud-integration', name: 'אינטגרציה של פתרונות צד ג לענן', domain: 'tech' },
] as const

export interface ModuleDescriptor {
  key: 'brief' | 'takam' | 'aiml' | 'tenders' | 'roved5' | 'suppliers' | 'expertise' | 'impl-plan'
  he_name: string
  purpose: string
  when_to_use: string
  prefill_schema: string
}

export const MODULE_CATALOG: ModuleDescriptor[] = [
  {
    key: 'expertise',
    he_name: 'אשכולות והתמחויות',
    purpose: 'מילון נספח ב\' של מכרז דיגיטק — 12 אשכולות ו-63 התמחויות עם תיאור, פעילויות ותוצרים. מסביר *מה* כוללת כל התמחות.',
    when_to_use: 'כשלא ברור לאיזה אשכול/התמחות הצורך שייך, או כדי להבין מה בדיוק כלול בהתמחות לפני אפיון בריף. שלב ידע מקדים.',
    prefill_schema: 'params: { cluster_id (1-12) }. cluster_id מהרשימה: ' +
      BRIEF_CLUSTERS.map(c => `${c.id}=${c.name}`).join(', '),
  },
  {
    key: 'brief',
    he_name: 'מחולל בריפים',
    purpose: 'יצירת מסמך דרישה ממשלתי (בריף) בן 10 שלבים — אפיון פרויקט מקצה לקצה.',
    when_to_use: 'תמיד כאשר יש כוונה לצאת לפרויקט/מכרז. הבריף הוא מסמך הבסיס לכל הליך רכש.',
    prefill_schema: 'params: { title, cluster_id (1-12), specialization_id, background, ministry }. ' +
      'cluster_id מהרשימה: ' + BRIEF_CLUSTERS.map(c => `${c.id}=${c.name}`).join(', ') +
      '. specialization_id = ה-id המדויק של ההתמחות שהכי תואמת למהות הפרויקט (למשל 8.3=פיתוח אפליקציות WEB), לא רק האשכול. ראה בלוק "התמחויות הבריף" לרשימה המלאה.',
  },
  {
    key: 'takam',
    he_name: 'מחשבון תכ"ם (שעות אדם)',
    purpose: 'חישוב עלות פרויקט לפי שעות אדם — תפקידים מקצועיים, רמות, תקופה, מאצ\'ינג.',
    when_to_use: 'לפרויקטי פיתוח/אפיון/ניתוח/אינטגרציה שמחושבים לפי שעות (לא AI/ML).',
    prefill_schema: 'params: { name, ministry }',
  },
  {
    key: 'aiml',
    he_name: 'מחשבון AI/ML (תכ"ם 3.16)',
    purpose: 'חישוב עלות פרויקט AI/ML לפי תוצרים (16 פריטים × 3 גדלים).',
    when_to_use: 'פרויקטי AI/ML/Computer Vision/NLP/Deep Learning/GenAI/RAG/LLM.',
    prefill_schema: 'params: { name, ministry }. ייפתח אוטומטית במצב AI',
  },
  {
    key: 'tenders',
    he_name: 'מורשי חתימה (הליך מכרז)',
    purpose: 'ניהול הליך מכרז דיגיטק 9 שלבים: בריף → תקציב → ועדות → חתימות → התקשרות.',
    when_to_use: 'אחרי שיש בריף + חישוב תקציבי, פותחים הליך פורמלי. רק כש-הכוונה לרכש דרך מכרז דיגיטק.',
    prefill_schema: 'params: { name, brief_id, calculation_id }',
  },
  {
    key: 'roved5',
    he_name: 'רובד 5 (קטלוג שירותי ענן)',
    purpose: '327 שירותי ענן AWS+GCP מאושרים לרכישה ישירה ללא מכרז (מסלול מקוצר).',
    when_to_use: 'לרכישת שירות ענן ספציפי שכבר אושר. תמיד שווה לבדוק לפני יציאה למכרז.',
    prefill_schema: `params: { category, search }. category מהרשימה: ${ROVED5_CATEGORIES.join(', ')}`,
  },
  {
    key: 'suppliers',
    he_name: 'ספקים זוכים דיגיטק',
    purpose: '350 ספקים שזכו במכרז דיגיטק 07/2023 (148 טק + 202 דיגיטל) — מסונן לפי אשכול שירותים.',
    when_to_use: 'כדי לדעת מי הספקים שניתן להזמין הצעות מהם בהליך מכרז דיגיטק. cluster חייב להיות אותו אשכול כמו הבריף/expertise שבמסע.',
    prefill_schema: `params: { cluster, specialization, search }. cluster (slug=שם) מהרשימה: ${SUPPLIER_CLUSTERS.map(c => `${c.slug}=${c.name}`).join(', ')}. search = מילות מפתח עבריות מהבקשה (אופציונלי, חיפוש חופשי בשם הספק/התמחות)`,
  },
  {
    key: 'impl-plan',
    he_name: 'תכנית יישום',
    purpose: 'בניית תכנית יישום מלאה לפרויקט — סופר בריף (תוצרים), תקציב חי, גאנט + תקני כוח אדם, אבני דרך, סיכונים ושכבות נתונים.',
    when_to_use: 'כשצריך לתרגם פרויקט שלם לתכנית ביצוע מפורטת עם לוחות זמנים, תקציב ומבנה צוות. מגיע אחרי הבריף/חישובי העלות, כמסמך תכנון-על.',
    prefill_schema: 'params: { name, ministry }',
  },
]
