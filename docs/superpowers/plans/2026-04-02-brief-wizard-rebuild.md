# Brief Wizard Rebuild — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the existing 8-step Brief Wizard with a 10-step wizard that produces real Digitek-compliant briefs and exports a Word (.docx) file matching the official government template 1:1.

**Architecture:** Complete rewrite of WizardState types and all 10 step components. Cluster-specific deliverable tables and work package (שו"ש) tables are driven by a static data file (`briefData.ts`). Word export uses the `docx` npm package with RTL Hebrew layout matching the official תבנית.pdf template.

**Tech Stack:** React 19, TypeScript, Vite, Supabase (existing), `docx` npm package (new), CSS Modules (existing pattern)

---

## File Map

### Delete (old steps — completely replaced)
- `src/modules/brief-generator/Step1Cluster.tsx` → replaced by Step1Identification
- `src/modules/brief-generator/Step2Specialization.tsx` → merged into Step1
- `src/modules/brief-generator/Step3Details.tsx` → replaced by Step1+Step2
- `src/modules/brief-generator/Step4Description.tsx` → replaced by Step2+Step3
- `src/modules/brief-generator/Step5Activities.tsx` → replaced by Step4 (deliverables)
- `src/modules/brief-generator/Step6Timeline.tsx` → replaced by Step6
- `src/modules/brief-generator/Step7Requirements.tsx` → replaced by Step7
- `src/modules/brief-generator/Step8Preview.tsx` → replaced by Step9

### Create (new)
- `src/modules/brief-generator/types.ts` — REWRITE: complete WizardState for 10 steps
- `src/modules/brief-generator/briefData.ts` — NEW: cluster-specific deliverables + work package definitions
- `src/modules/brief-generator/Step1Identification.tsx` — project name, ministry, cluster, specialization, size
- `src/modules/brief-generator/Step2CurrentSituation.tsx` — problem, existing systems, infrastructure, volumes
- `src/modules/brief-generator/Step3Architecture.tsx` — existing tech stack (cloud/dev clusters only, skipped otherwise)
- `src/modules/brief-generator/Step4ProjectDescription.tsx` — what is requested, tech characteristics, benefits, target audience
- `src/modules/brief-generator/Step5Deliverables.tsx` — cluster-specific deliverables table (select + quantities)
- `src/modules/brief-generator/Step6WorkPackages.tsx` — שו"שים table (type × small/medium/large × quantity)
- `src/modules/brief-generator/Step7Timeline.tsx` — phases table (name, start week, duration, deliverable, completion criteria)
- `src/modules/brief-generator/Step8Management.tsx` — responsibilities, location, testing, security, SLA, meetings
- `src/modules/brief-generator/Step9Goals.tsx` — KPIs, success criteria, evaluation weights, budget estimate
- `src/modules/brief-generator/Step10Preview.tsx` — full brief preview + Word download button
- `src/modules/brief-generator/wordExport.ts` — NEW: generates .docx matching תבנית.pdf structure
- `src/modules/brief-generator/BriefWizard.tsx` — REWRITE: 10 steps, skip Step3 logic
- `src/modules/brief-generator/BriefWizard.module.css` — extend with new table styles

---

## Task 1: Install `docx` package and rewrite types.ts

**Files:**
- Modify: `digitek-platform/package.json`
- Rewrite: `src/modules/brief-generator/types.ts`

- [ ] **Step 1: Install docx**

```bash
cd digitek-platform && npm install docx
```

Expected output: `added 1 package` (docx has no heavy deps)

- [ ] **Step 2: Rewrite types.ts**

Replace the entire file with:

```typescript
import type { Cluster, Specialization } from '../../data/clusters'

export type ProjectSize = 'small' | 'large'
export type ServiceLocation = 'vendor' | 'client' | 'hybrid'
export type VendorMeeting = 'mandatory' | 'recommended' | 'none'

// ─── Step 5: Deliverables ───────────────────────────────────────────────────
export interface DeliverableRow {
  id: string           // e.g. 'ux-wireframes'
  name: string         // e.g. 'Wireframes ואפיון פונקציונלי'
  selected: boolean
  quantity: number
  notes: string
}

// ─── Step 6: Work Packages (שו"שים) ─────────────────────────────────────────
export interface WorkPackageRow {
  id: string           // e.g. 'bi-dashboard-large'
  name: string         // e.g. 'דשבורד BI — גדול'
  size: 'small' | 'medium' | 'large' | 'fixed'
  description: string  // criteria shown to user
  quantity: number
}

// ─── Step 7: Timeline ────────────────────────────────────────────────────────
export interface TimelinePhase {
  id: string
  name: string
  startWeek: number    // T+N weeks from contract signing
  durationWeeks: number
  keyDeliverable: string
  completionCriteria: string
}

// ─── Step 8: Management ──────────────────────────────────────────────────────
export interface SlaRow {
  type: 'critical' | 'severe' | 'normal'
  description: string
  responseHours: number
  penaltyNIS: number
}

// ─── Full Wizard State ────────────────────────────────────────────────────────
export interface WizardState {
  currentStep: number

  // Step 1
  identification: {
    projectName: string
    ministry: string
    tenderNumber: string
    writtenDate: string
    selectedCluster: Cluster | null
    selectedSpecialization: Specialization | null
    projectSize: ProjectSize
    estimatedBudget: number
  }

  // Step 2
  currentSituation: {
    businessProblem: string
    existingSystems: string
    infrastructure: string        // servers, DBs, cloud environment
    dataVolumes: string           // amounts/scale
    mainGaps: string
  }

  // Step 3 (skipped for non-technical clusters)
  existingArchitecture: {
    cloudProvider: string         // GCP / AWS / On-Prem / Hybrid
    techStack: string             // languages, frameworks
    databases: string
    externalInterfaces: string
    notes: string
  }

  // Step 4
  projectDescription: {
    general: string               // what is being requested
    requestedDeliverables: string // high-level description
    technicalCharacteristics: string // stack required, standards
    expectedBenefits: string
    targetAudience: string
    usersCount: string
  }

  // Step 5
  deliverables: DeliverableRow[]

  // Step 6
  workPackages: WorkPackageRow[]

  // Step 7
  timeline: {
    estimatedStartDate: string
    totalDurationMonths: number
    phases: TimelinePhase[]
    warrantyMonths: number
    maintenanceMonths: number
  }

  // Step 8
  management: {
    clientContactName: string
    clientContactRole: string
    serviceLocation: ServiceLocation
    weeklyMeetings: boolean
    steeringCommittee: boolean
    securityClassification: string  // e.g. 'רמה 5'
    testingRequirements: {
      unitTests: boolean
      acceptanceTests: boolean
      performanceTests: boolean
      penetrationTests: boolean
    }
    sla: SlaRow[]
    maintenancePeriodMonths: number
  }

  // Step 9
  goals: {
    kpis: string                  // numbered list
    successCriteria: string
    evaluationWeights: {
      vendorQuality: number       // default 20
      proposalQuality: number     // default 50
      price: number               // default 30
    }
    budgetEstimateNIS: number
    paymentMilestones: string
  }
}

export interface BriefRecord {
  id: string
  user_id: string
  title: string
  cluster_id: string | null
  specialization_id: string | null
  status: 'draft' | 'submitted'
  state: WizardState
  created_at: string
  updated_at: string
}

const DEFAULT_SLA: SlaRow[] = [
  { type: 'critical', description: 'משביתת מערכת', responseHours: 0.5, penaltyNIS: 500 },
  { type: 'severe',   description: 'משביתת שירות', responseHours: 1,   penaltyNIS: 300 },
  { type: 'normal',   description: 'תקלה שאינה קריטית', responseHours: 3, penaltyNIS: 200 },
]

const DEFAULT_PHASES: TimelinePhase[] = [
  { id: 'p1', name: 'פגישת התנעה',         startWeek: 1,  durationWeeks: 1,  keyDeliverable: 'פגישות הכרות',             completionCriteria: 'אישור תוכנית עבודה' },
  { id: 'p2', name: 'אפיון טכני',           startWeek: 2,  durationWeeks: 4,  keyDeliverable: 'מסמך אפיון טכני',          completionCriteria: 'אישור המשרד בכתב' },
  { id: 'p3', name: 'פיתוח',                startWeek: 6,  durationWeeks: 12, keyDeliverable: 'תוצרי פיתוח',              completionCriteria: 'סיום בדיקות מסירה' },
  { id: 'p4', name: 'בדיקות קבלה',          startWeek: 18, durationWeeks: 3,  keyDeliverable: 'מסמך סיכום בדיקות',        completionCriteria: 'אישור המשרד' },
  { id: 'p5', name: 'עלייה לאוויר',         startWeek: 21, durationWeeks: 1,  keyDeliverable: 'מוצר בייצור',              completionCriteria: 'עלייה לאוויר מוצלחת' },
  { id: 'p6', name: 'ייצוב ואחריות',        startWeek: 22, durationWeeks: 52, keyDeliverable: 'שירותי אחריות',            completionCriteria: 'סיום תקופת האחריות' },
]

export const INITIAL_STATE: WizardState = {
  currentStep: 1,
  identification: {
    projectName: '',
    ministry: '',
    tenderNumber: '',
    writtenDate: new Date().toISOString().slice(0, 10),
    selectedCluster: null,
    selectedSpecialization: null,
    projectSize: 'small',
    estimatedBudget: 0,
  },
  currentSituation: {
    businessProblem: '',
    existingSystems: '',
    infrastructure: '',
    dataVolumes: '',
    mainGaps: '',
  },
  existingArchitecture: {
    cloudProvider: '',
    techStack: '',
    databases: '',
    externalInterfaces: '',
    notes: '',
  },
  projectDescription: {
    general: '',
    requestedDeliverables: '',
    technicalCharacteristics: '',
    expectedBenefits: '',
    targetAudience: '',
    usersCount: '',
  },
  deliverables: [],
  workPackages: [],
  timeline: {
    estimatedStartDate: '',
    totalDurationMonths: 12,
    phases: DEFAULT_PHASES,
    warrantyMonths: 12,
    maintenanceMonths: 24,
  },
  management: {
    clientContactName: '',
    clientContactRole: '',
    serviceLocation: 'hybrid',
    weeklyMeetings: true,
    steeringCommittee: true,
    securityClassification: 'רמה 5',
    testingRequirements: {
      unitTests: true,
      acceptanceTests: true,
      performanceTests: false,
      penetrationTests: false,
    },
    sla: DEFAULT_SLA,
    maintenancePeriodMonths: 24,
  },
  goals: {
    kpis: '',
    successCriteria: '',
    evaluationWeights: { vendorQuality: 20, proposalQuality: 50, price: 30 },
    budgetEstimateNIS: 0,
    paymentMilestones: 'תשלום עבור כל תוצר עם סיומו ואישורו על ידי המשרד.',
  },
}
```

- [ ] **Step 3: Commit**

```bash
cd digitek-platform
git add package.json package-lock.json src/modules/brief-generator/types.ts
git commit -m "feat(brief): new WizardState for 10-step wizard + install docx"
```

---

## Task 2: Create briefData.ts — cluster-specific deliverables and work packages

**Files:**
- Create: `src/modules/brief-generator/briefData.ts`

This file exports two functions:
- `getClusterDeliverables(clusterId: string): DeliverableRow[]`
- `getClusterWorkPackages(clusterId: string): WorkPackageRow[]`

- [ ] **Step 1: Create the file**

```typescript
// src/modules/brief-generator/briefData.ts
import type { DeliverableRow, WorkPackageRow } from './types'

// ─── DELIVERABLES by cluster ─────────────────────────────────────────────────

const DELIVERABLES: Record<string, DeliverableRow[]> = {
  '1': [ // עיצוב שירות
    { id: 'cx-research',   name: 'מחקר משתמשים ופרסונות',               selected: true,  quantity: 1, notes: '' },
    { id: 'cx-journey',    name: 'מסעות לקוח קיימים ועתידיים',          selected: true,  quantity: 1, notes: '' },
    { id: 'ux-wireframes', name: 'Wireframes ואפיון פונקציונלי מלא',    selected: false, quantity: 1, notes: '' },
    { id: 'ux-userflow',   name: 'תרשימי User Flow',                    selected: false, quantity: 1, notes: '' },
    { id: 'ui-design',     name: 'עיצוב מלא של מסכים',                  selected: false, quantity: 1, notes: '' },
    { id: 'ui-styleguide', name: 'Style Guide ושפה עיצובית',            selected: false, quantity: 1, notes: '' },
    { id: 'usab-test',     name: 'בדיקת שימושיות עם משתמשים',          selected: false, quantity: 1, notes: '' },
    { id: 'brand',         name: 'אסטרטגיית מותג ומעטפת ויזואלית',     selected: false, quantity: 1, notes: '' },
  ],
  '5': [ // דאטה
    { id: 'data-strategy',   name: 'מסמך אסטרטגיית דאטה',              selected: true,  quantity: 1, notes: '' },
    { id: 'data-arch',       name: 'ארכיטקטורת נתונים',                 selected: true,  quantity: 1, notes: '' },
    { id: 'data-quality',    name: 'תוכנית הבטחת איכות נתונים',         selected: false, quantity: 1, notes: '' },
    { id: 'etl-pipelines',   name: 'צינורות ETL / העברת מידע',         selected: false, quantity: 1, notes: '' },
    { id: 'bi-dashboards',   name: 'דשבורדים אנליטיים',                 selected: false, quantity: 1, notes: '' },
    { id: 'data-catalog',    name: 'קטלוג נתונים (Data Catalog)',       selected: false, quantity: 1, notes: '' },
    { id: 'ai-analytics',    name: 'מודלים אנליטיים / AI',              selected: false, quantity: 1, notes: '' },
    { id: 'training-data',   name: 'הדרכה לצוות הדאטה',                selected: false, quantity: 1, notes: '' },
  ],
  '6': [ // תשתיות והגירה לענן
    { id: 'cloud-readiness', name: 'הערכת מוכנות למעבר לענן',           selected: true,  quantity: 1, notes: '' },
    { id: 'migration-plan',  name: 'תוכנית הגירה מפורטת',               selected: true,  quantity: 1, notes: '' },
    { id: 'cloud-setup',     name: 'הקמת סביבת ענן',                   selected: false, quantity: 1, notes: '' },
    { id: 'cicd',            name: 'תשתית CI/CD',                       selected: false, quantity: 1, notes: '' },
    { id: 'iac',             name: 'Infrastructure as Code',            selected: false, quantity: 1, notes: '' },
    { id: 'ha-dr',           name: 'פתרון HA/DR',                       selected: false, quantity: 1, notes: '' },
    { id: 'finops',          name: 'אופטימיזציה פיננסית (FinOps)',      selected: false, quantity: 1, notes: '' },
    { id: 'load-tests',      name: 'בדיקות עומסים',                    selected: false, quantity: 1, notes: '' },
  ],
  '7': [ // הדרכה והטמעה
    { id: 'training-plan',   name: 'תוכנית הדרכה מפורטת',               selected: true,  quantity: 1, notes: '' },
    { id: 'training-mat',    name: 'חומרי הדרכה (מצגות, מדריכים)',     selected: true,  quantity: 1, notes: '' },
    { id: 'training-videos', name: 'סרטוני הדרכה ואנימציות',           selected: false, quantity: 1, notes: '' },
    { id: 'training-class',  name: 'הדרכות פרונטליות / Webinar',       selected: false, quantity: 1, notes: '' },
    { id: 'ttt',             name: 'תוכנית TTT — הכשרת מדריכים',       selected: false, quantity: 1, notes: '' },
    { id: 'embed-support',   name: 'ליווי הטמעה',                      selected: false, quantity: 1, notes: '' },
    { id: 'knowledge-base',  name: 'מאגר ידע / FAQ',                   selected: false, quantity: 1, notes: '' },
  ],
  '8': [ // ניתוח ופיתוח
    { id: 'sys-analysis',    name: 'מסמך ניתוח מערכות',                 selected: true,  quantity: 1, notes: '' },
    { id: 'tech-spec',       name: 'מסמך אפיון טכני מפורט',            selected: true,  quantity: 1, notes: '' },
    { id: 'architecture',    name: 'ארכיטקטורת הפתרון',                 selected: true,  quantity: 1, notes: '' },
    { id: 'dev-system',      name: 'פיתוח המערכת',                      selected: true,  quantity: 1, notes: '' },
    { id: 'test-docs',       name: 'תסריטי בדיקות ומסמך בדיקות',       selected: true,  quantity: 1, notes: '' },
    { id: 'source-code',     name: 'קוד מקור + תיעוד טכני',            selected: true,  quantity: 1, notes: '' },
    { id: 'user-manual',     name: 'מדריך למשתמש',                     selected: false, quantity: 1, notes: '' },
    { id: 'ttt-dev',         name: 'הדרכת TTT לצוות',                  selected: false, quantity: 1, notes: '' },
    { id: 'data-migration',  name: 'הסבת נתונים',                      selected: false, quantity: 1, notes: '' },
  ],
  '11': [ // אבטחת מידע
    { id: 'pt-infra',        name: 'בדיקת חדירות תשתיתית',             selected: true,  quantity: 1, notes: '' },
    { id: 'pt-app',          name: 'בדיקת חדירות אפליקטיבית',          selected: false, quantity: 1, notes: '' },
    { id: 'code-review',     name: 'סקר קוד (Code Review)',            selected: false, quantity: 1, notes: '' },
    { id: 'pt-report',       name: 'דו"ח בדיקות + ממצאים מסווגים',    selected: true,  quantity: 1, notes: '' },
    { id: 'remediation',     name: 'בדיקה חוזרת לאחר תיקון ממצאים',   selected: true,  quantity: 1, notes: '' },
    { id: 'exec-summary',    name: 'דו"ח מסכם לניהול',                 selected: false, quantity: 1, notes: '' },
  ],
  // Clusters 2,3,4,9,10,12 — empty, user fills manually
  '2':  [],
  '3':  [],
  '4':  [],
  '9':  [],
  '10': [],
  '12': [],
}

// ─── WORK PACKAGES (שו"שים) by cluster ──────────────────────────────────────

const WORK_PACKAGES: Record<string, WorkPackageRow[]> = {
  '5': [ // דאטה — אנליטיקה / BI
    { id: 'bi-l',      name: 'דשבורד BI — גדול',         size: 'large',  description: 'עד 6 דשבורדים, עד 6 גרפים מורכבים, עד 6 APIs, 4+ מקורות', quantity: 0 },
    { id: 'bi-m',      name: 'דשבורד BI — בינוני',       size: 'medium', description: 'עד 3–5 דשבורדים, 4–8 גרפים (3 מורכבים), עד 3 APIs',         quantity: 0 },
    { id: 'bi-s',      name: 'דשבורד BI — קטן',          size: 'small',  description: 'דשבורד 1, עד 8 גרפים פשוטים, מקורות קיימים בלבד',          quantity: 0 },
    { id: 'etl-l',     name: 'מודל נתונים — גדול',       size: 'large',  description: 'ETL מ-6+ מקורות, Feature Store, אוטומציה מלאה, 10–15 טבלאות', quantity: 0 },
    { id: 'etl-m',     name: 'מודל נתונים — בינוני',     size: 'medium', description: 'ETL עד 3 מקורות, Data Catalog, Data Quality, 5–10 טבלאות',   quantity: 0 },
    { id: 'etl-s',     name: 'מודל נתונים — קטן',        size: 'small',  description: 'ETL ממקור יחיד, בסיסי',                                       quantity: 0 },
    { id: 'pipe-cx',   name: 'Pipeline — מורכב',         size: 'large',  description: '>5 טבלאות/קבצים, לוגיקה מורכבת',                            quantity: 0 },
    { id: 'pipe-sm',   name: 'Pipeline — פשוט',          size: 'small',  description: '≤5 טבלאות/קבצים, ללא לוגיקה מורכבת',                        quantity: 0 },
    { id: 'ai-cx',     name: 'אנליטיקה+AI — מורכב',      size: 'large',  description: '>5 ישויות, לוגיקה עסקית מורכבת',                             quantity: 0 },
    { id: 'ai-sm',     name: 'אנליטיקה+AI — פשוט',       size: 'small',  description: '≤5 ישויות, ללא לוגיקה מורכבת',                               quantity: 0 },
  ],
  '8': [ // ניתוח ופיתוח — WEB
    { id: 'ds-cx',     name: 'רכיב Design System — מורכב',  size: 'large',  description: '6–12 מסכים, 41–100 שדות, 7–12 טבלאות DB, סנכרון דו-כיווני+AI', quantity: 0 },
    { id: 'ds-md',     name: 'רכיב Design System — בינוני', size: 'medium', description: '2–5 מסכים, 11–40 שדות, 3–6 טבלאות DB, קריאה מ-2 מערכות',      quantity: 0 },
    { id: 'ds-sm',     name: 'רכיב Design System — פשוט',   size: 'small',  description: 'מסך 1, 1–10 שדות, 1–2 טבלאות DB, ממשק חד-כיווני',             quantity: 0 },
    { id: 'flow-cx',   name: 'קונטיינר תהליכי — מורכב',     size: 'large',  description: '11–20 שלבים, ≤10 טפסים, 7–12 טבלאות, multi-service',          quantity: 0 },
    { id: 'flow-md',   name: 'קונטיינר תהליכי — בינוני',    size: 'medium', description: '6–10 שלבים, ≤5 טפסים, 4–6 טבלאות, שירות פנימי',              quantity: 0 },
    { id: 'flow-sm',   name: 'קונטיינר תהליכי — פשוט',      size: 'small',  description: '≤5 שלבים, ≤3 טפסים, 1–3 טבלאות, לוגיקה ליניארית',            quantity: 0 },
    { id: 'api-cx',    name: 'API / אינטגרציה — מורכב',     size: 'large',  description: '61–150 שדות, 6–10 טבלאות, Real-time דו-כיווני, AI מתקדם',    quantity: 0 },
    { id: 'api-md',    name: 'API / אינטגרציה — בינוני',    size: 'medium', description: '21–60 שדות, 3–5 טבלאות, Batch/Sync, טרנספורמציה',            quantity: 0 },
    { id: 'api-sm',    name: 'API / אינטגרציה — פשוט',      size: 'small',  description: '1–20 שדות, 1–2 טבלאות, REST GET, ללא מניפולציה',              quantity: 0 },
  ],
  '6': [ // ענן
    { id: 'cloud-adv',  name: 'ייעוץ מעבר לענן',            size: 'fixed',  description: 'הערכת מוכנות, המלצות ארכיטקטורה',                            quantity: 0 },
    { id: 'mig-l',      name: 'הגירה ומודרניזציה — גדול',   size: 'large',  description: 'מעל 200,000 ₪',                                               quantity: 0 },
    { id: 'mig-s',      name: 'הגירה ומודרניזציה — קטן',    size: 'small',  description: 'עד 200,000 ₪',                                                quantity: 0 },
    { id: 'cicd-l',     name: 'CI/CD / XOps — גדול',        size: 'large',  description: 'מעל 200,000 ₪',                                               quantity: 0 },
    { id: 'cicd-s',     name: 'CI/CD / XOps — קטן',         size: 'small',  description: 'עד 200,000 ₪',                                                quantity: 0 },
    { id: 'finops-aws', name: 'FinOps — AWS',                size: 'fixed',  description: 'ייעוץ ויישום אופטימיזציה פיננסית',                           quantity: 0 },
    { id: 'finops-gcp', name: 'FinOps — GCP',                size: 'fixed',  description: 'ייעוץ ויישום אופטימיזציה פיננסית',                           quantity: 0 },
    { id: 'load-aws',   name: 'בדיקות עומסים — AWS',        size: 'fixed',  description: 'תכנון וביצוע בדיקות עומס',                                   quantity: 0 },
    { id: 'load-gcp',   name: 'בדיקות עומסים — GCP',        size: 'fixed',  description: 'תכנון וביצוע בדיקות עומס',                                   quantity: 0 },
  ],
  '1': [ // עיצוב שירות
    { id: 'cx-pkg',   name: 'תכנון חוויית לקוח (CX)',        size: 'fixed', description: 'מחקר, פרסונות, מסעות לקוח',                                  quantity: 0 },
    { id: 'ux-pkg',   name: 'אפיון חוויית משתמש (UX)',       size: 'fixed', description: 'Wireframes, User Flows, אפיון פונקציונלי',                   quantity: 0 },
    { id: 'ui-pkg',   name: 'עיצוב ממשק משתמש (UI)',         size: 'fixed', description: 'Visual Design, Style Guide',                                  quantity: 0 },
    { id: 'usab-pkg', name: 'בדיקת שימושיות',                size: 'fixed', description: 'User Testing, UX Review',                                    quantity: 0 },
    { id: 'brand-pkg',name: 'מיתוג דיגיטלי',                 size: 'fixed', description: 'Brand Strategy, Visual Identity',                             quantity: 0 },
  ],
  '7': [ // הדרכה
    { id: 'train-dev', name: 'פיתוח מערכי הדרכה',            size: 'fixed', description: 'תכנית, תרגילים, מבדקים',                                     quantity: 0 },
    { id: 'train-mat', name: 'הכנת חומרי הדרכה',             size: 'fixed', description: 'מצגות, סרטונים, לומדות, אנימציות',                          quantity: 0 },
    { id: 'train-cls', name: 'הדרכה פרונטלית',               size: 'fixed', description: 'כיתות מחשב, Webinar',                                        quantity: 0 },
    { id: 'embed-pkg', name: 'הטמעה',                        size: 'fixed', description: 'ליווי אישי/רוחבי',                                           quantity: 0 },
  ],
  '11': [ // אבטחת מידע
    { id: 'pt-infra-pkg', name: 'בדיקת חדירות תשתיתית',     size: 'fixed', description: 'Penetration Test — Infrastructure',                          quantity: 0 },
    { id: 'pt-app-pkg',   name: 'בדיקת חדירות אפליקטיבית',  size: 'fixed', description: 'Penetration Test — Application (Web/Mobile)',                quantity: 0 },
    { id: 'cr-pkg',       name: 'סקר קוד (Code Review)',     size: 'fixed', description: 'Static analysis + manual review',                             quantity: 0 },
  ],
  // Empty for 2,3,4,9,10,12
  '2': [], '3': [], '4': [], '9': [], '10': [], '12': [],
}

export function getClusterDeliverables(clusterId: string): DeliverableRow[] {
  return (DELIVERABLES[clusterId] ?? []).map(d => ({ ...d }))
}

export function getClusterWorkPackages(clusterId: string): WorkPackageRow[] {
  return (WORK_PACKAGES[clusterId] ?? []).map(w => ({ ...w }))
}
```

- [ ] **Step 2: Commit**

```bash
git add src/modules/brief-generator/briefData.ts
git commit -m "feat(brief): cluster deliverables and work package definitions"
```

---

## Task 3: Step 1 — Project Identification

**Files:**
- Create: `src/modules/brief-generator/Step1Identification.tsx`

Replaces old Step1Cluster + Step2Specialization + Step3Details. Single page: cluster picker, specialization picker, project name/ministry/budget/size.

- [ ] **Step 1: Create Step1Identification.tsx**

```tsx
// src/modules/brief-generator/Step1Identification.tsx
import { clusters } from '../../data/clusters'
import type { WizardState } from './types'
import s from './BriefWizard.module.css'

interface Props {
  state: WizardState
  onChange: (field: string, value: unknown) => void
  onNext: () => void
}

export function Step1Identification({ state, onChange, onNext }: Props) {
  const { identification } = state
  const selectedCluster = identification.selectedCluster
  const specs = selectedCluster?.specializations ?? []

  const canContinue =
    identification.projectName.trim() &&
    identification.ministry.trim() &&
    identification.selectedCluster &&
    identification.selectedSpecialization

  return (
    <div>
      <div className={s.stepHeader}>
        <h2>זיהוי הפרויקט</h2>
        <p>פרטי הפרויקט, האשכול וההתמחות</p>
      </div>

      <div className={s.cardBox}>
        <div className={s.fieldRow}>
          <div className={s.field}>
            <label className={s.fieldLabel}>שם הפרויקט *</label>
            <input className={s.input} value={identification.projectName}
              onChange={e => onChange('identification.projectName', e.target.value)}
              placeholder="לדוגמה: מאגר מסמכים דיגיטלי" />
          </div>
          <div className={s.field}>
            <label className={s.fieldLabel}>משרד / גוף מזמין *</label>
            <input className={s.input} value={identification.ministry}
              onChange={e => onChange('identification.ministry', e.target.value)}
              placeholder="לדוגמה: משרד הבריאות" />
          </div>
        </div>

        <div className={s.fieldRow}>
          <div className={s.field}>
            <label className={s.fieldLabel}>מספר תיחור</label>
            <input className={s.input} value={identification.tenderNumber}
              onChange={e => onChange('identification.tenderNumber', e.target.value)}
              placeholder="אופציונלי" />
          </div>
          <div className={s.field}>
            <label className={s.fieldLabel}>תאריך כתיבה</label>
            <input className={s.input} type="date" value={identification.writtenDate}
              onChange={e => onChange('identification.writtenDate', e.target.value)} />
          </div>
        </div>
      </div>

      <div className={s.cardBox}>
        <label className={s.fieldLabel}>בחר אשכול *</label>
        <div className={s.clusterGrid}>
          {clusters.map(c => (
            <button
              key={c.id}
              className={`${s.clusterCard} ${selectedCluster?.id === c.id ? s.clusterCardActive : ''}`}
              onClick={() => onChange('identification.selectedCluster', c)}
              type="button"
            >
              <span className={s.clusterIcon}>{c.icon}</span>
              <span className={s.clusterName}>{c.name}</span>
            </button>
          ))}
        </div>
      </div>

      {specs.length > 0 && (
        <div className={s.cardBox}>
          <label className={s.fieldLabel}>בחר התמחות *</label>
          <div className={s.specList}>
            {specs.map(sp => (
              <button
                key={sp.id}
                className={`${s.specCard} ${identification.selectedSpecialization?.id === sp.id ? s.specCardActive : ''}`}
                onClick={() => onChange('identification.selectedSpecialization', sp)}
                type="button"
              >
                <div className={s.specName}>{sp.name}</div>
                <div className={s.specDesc}>{sp.description}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className={s.cardBox}>
        <div className={s.fieldRow}>
          <div className={s.field}>
            <label className={s.fieldLabel}>הערכת תקציב (₪)</label>
            <input className={s.input} type="number" value={identification.estimatedBudget || ''}
              onChange={e => onChange('identification.estimatedBudget', Number(e.target.value))}
              placeholder="0" />
          </div>
          <div className={s.field}>
            <label className={s.fieldLabel}>גודל פרויקט</label>
            <select className={s.select}
              value={identification.projectSize}
              onChange={e => onChange('identification.projectSize', e.target.value)}>
              <option value="small">קטן (עד 200,000 ₪)</option>
              <option value="large">גדול (מעל 200,000 ₪)</option>
            </select>
          </div>
        </div>
      </div>

      <div className={s.navBtns}>
        <div />
        <button className={s.btnPrimary} onClick={onNext} disabled={!canContinue}>
          המשך ›
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/modules/brief-generator/Step1Identification.tsx
git commit -m "feat(brief): Step 1 — project identification with cluster + specialization picker"
```

---

## Task 4: Steps 2, 3, 4 — Situation, Architecture, Description

**Files:**
- Create: `src/modules/brief-generator/Step2CurrentSituation.tsx`
- Create: `src/modules/brief-generator/Step3Architecture.tsx`
- Create: `src/modules/brief-generator/Step4ProjectDescription.tsx`

- [ ] **Step 1: Create Step2CurrentSituation.tsx**

```tsx
// src/modules/brief-generator/Step2CurrentSituation.tsx
import type { WizardState } from './types'
import s from './BriefWizard.module.css'

interface Props {
  state: WizardState
  onChange: (field: string, value: string) => void
  onNext: () => void
  onBack: () => void
}

export function Step2CurrentSituation({ state, onChange, onNext, onBack }: Props) {
  const { currentSituation } = state
  const canContinue = currentSituation.businessProblem.trim().length > 0

  return (
    <div>
      <div className={s.stepHeader}>
        <h2>המצב הקיים</h2>
        <p>תאר את הבעיה, המערכות הקיימות והפערים שיש לתת להם מענה</p>
      </div>

      <div className={s.cardBox}>
        <div className={s.field}>
          <label className={s.fieldLabel}>הצורך העסקי / הבעיה *</label>
          <textarea className={s.textarea}
            placeholder="תאר את הצורך העסקי, הבעיה או הפגיעה שאותה הפרויקט אמור לפתור..."
            value={currentSituation.businessProblem}
            onChange={e => onChange('currentSituation.businessProblem', e.target.value)} />
        </div>

        <div className={s.field}>
          <label className={s.fieldLabel}>מערכות ותהליכים קיימים</label>
          <textarea className={s.textarea}
            placeholder="פרט את המערכות, הכלים והתהליכים הקיימים כיום..."
            value={currentSituation.existingSystems}
            onChange={e => onChange('currentSituation.existingSystems', e.target.value)} />
        </div>

        <div className={s.field}>
          <label className={s.fieldLabel}>תשתית ורכיבים</label>
          <textarea className={s.textarea}
            placeholder="לדוגמה: GCP, 200 שרתים, Oracle 19, מערכת X On-Prem..."
            value={currentSituation.infrastructure}
            onChange={e => onChange('currentSituation.infrastructure', e.target.value)} />
        </div>

        <div className={s.fieldRow}>
          <div className={s.field}>
            <label className={s.fieldLabel}>נפחי מידע</label>
            <input className={s.input}
              placeholder="לדוגמה: 1PB, 500,000 רשומות, 30 מקורות נתונים"
              value={currentSituation.dataVolumes}
              onChange={e => onChange('currentSituation.dataVolumes', e.target.value)} />
          </div>
        </div>

        <div className={s.field}>
          <label className={s.fieldLabel}>פערים עיקריים</label>
          <textarea className={s.textarea}
            placeholder="מה חסר? מה לא עובד? מה צריך לשפר?..."
            value={currentSituation.mainGaps}
            onChange={e => onChange('currentSituation.mainGaps', e.target.value)} />
        </div>
      </div>

      <div className={s.navBtns}>
        <button className={s.btnSecondary} onClick={onBack}>‹ חזרה</button>
        <button className={s.btnPrimary} onClick={onNext} disabled={!canContinue}>המשך ›</button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create Step3Architecture.tsx**

```tsx
// src/modules/brief-generator/Step3Architecture.tsx
import type { WizardState } from './types'
import s from './BriefWizard.module.css'

interface Props {
  state: WizardState
  onChange: (field: string, value: string) => void
  onNext: () => void
  onBack: () => void
}

// Relevant for technical clusters only: 5, 6, 8, 9, 10, 12
const TECHNICAL_CLUSTERS = new Set(['5', '6', '8', '9', '10', '12'])

export function shouldShowArchitectureStep(state: WizardState): boolean {
  const cid = state.identification.selectedCluster?.id ?? ''
  return TECHNICAL_CLUSTERS.has(cid)
}

export function Step3Architecture({ state, onChange, onNext, onBack }: Props) {
  const { existingArchitecture } = state

  return (
    <div>
      <div className={s.stepHeader}>
        <h2>ארכיטקטורה ומבנה קיים</h2>
        <p>תאר את הסביבה הטכנולוגית הנוכחית</p>
      </div>

      <div className={s.cardBox}>
        <div className={s.fieldRow}>
          <div className={s.field}>
            <label className={s.fieldLabel}>ספק ענן</label>
            <select className={s.select} value={existingArchitecture.cloudProvider}
              onChange={e => onChange('existingArchitecture.cloudProvider', e.target.value)}>
              <option value="">בחר...</option>
              <option value="GCP (Nimbus)">GCP (Nimbus)</option>
              <option value="AWS">AWS</option>
              <option value="Azure">Azure</option>
              <option value="On-Prem">On-Premise</option>
              <option value="Hybrid">Hybrid</option>
            </select>
          </div>
        </div>

        <div className={s.field}>
          <label className={s.fieldLabel}>Tech Stack נוכחי</label>
          <textarea className={s.textarea}
            placeholder="שפות תכנות, Frameworks, כלים עיקריים..."
            value={existingArchitecture.techStack}
            onChange={e => onChange('existingArchitecture.techStack', e.target.value)} />
        </div>

        <div className={s.field}>
          <label className={s.fieldLabel}>בסיסי נתונים</label>
          <input className={s.input}
            placeholder="לדוגמה: Oracle 19, SQL Server 2019, BigQuery, MongoDB"
            value={existingArchitecture.databases}
            onChange={e => onChange('existingArchitecture.databases', e.target.value)} />
        </div>

        <div className={s.field}>
          <label className={s.fieldLabel}>ממשקים חיצוניים</label>
          <textarea className={s.textarea}
            placeholder="מערכות חיצוניות שיש לתקשר איתן, APIs קיימים..."
            value={existingArchitecture.externalInterfaces}
            onChange={e => onChange('existingArchitecture.externalInterfaces', e.target.value)} />
        </div>

        <div className={s.field}>
          <label className={s.fieldLabel}>הערות נוספות</label>
          <textarea className={s.textarea}
            placeholder="אילוצים, הנחות יסוד, מידע נוסף..."
            value={existingArchitecture.notes}
            onChange={e => onChange('existingArchitecture.notes', e.target.value)} />
        </div>
      </div>

      <div className={s.navBtns}>
        <button className={s.btnSecondary} onClick={onBack}>‹ חזרה</button>
        <button className={s.btnPrimary} onClick={onNext}>המשך ›</button>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create Step4ProjectDescription.tsx**

```tsx
// src/modules/brief-generator/Step4ProjectDescription.tsx
import type { WizardState } from './types'
import s from './BriefWizard.module.css'

interface Props {
  state: WizardState
  onChange: (field: string, value: string) => void
  onNext: () => void
  onBack: () => void
}

export function Step4ProjectDescription({ state, onChange, onNext, onBack }: Props) {
  const { projectDescription } = state
  const canContinue = projectDescription.general.trim().length > 0

  return (
    <div>
      <div className={s.stepHeader}>
        <h2>תיאור הפרויקט המבוקש</h2>
        <p>מה אתם מבקשים לבנות ומה הצפי מהספק</p>
      </div>

      <div className={s.cardBox}>
        <div className={s.field}>
          <label className={s.fieldLabel}>תיאור כללי של הפרויקט *</label>
          <textarea className={s.textarea}
            placeholder="תאר מה הפרויקט עושה, מה מטרתו ומה הוא אמור להביא לארגון..."
            value={projectDescription.general}
            onChange={e => onChange('projectDescription.general', e.target.value)} />
        </div>

        <div className={s.field}>
          <label className={s.fieldLabel}>תיאור התוצרים והשירותים המבוקשים</label>
          <textarea className={s.textarea}
            placeholder="רשימה של מה שהספק צריך לספק — מודולים, מסכים, אינטגרציות, דשבורדים..."
            value={projectDescription.requestedDeliverables}
            onChange={e => onChange('projectDescription.requestedDeliverables', e.target.value)} />
        </div>

        <div className={s.field}>
          <label className={s.fieldLabel}>מאפיינים טכנולוגיים</label>
          <textarea className={s.textarea}
            placeholder="Stack נדרש, תקנים, נגישות (WCAG AA), ריבוי שפות, Nimbus/ענן..."
            value={projectDescription.technicalCharacteristics}
            onChange={e => onChange('projectDescription.technicalCharacteristics', e.target.value)} />
        </div>

        <div className={s.field}>
          <label className={s.fieldLabel}>תועלות הצפויות</label>
          <textarea className={s.textarea}
            placeholder="מה ישתפר? כמה? לדוגמה: חיסכון של 30% בזמן עיבוד, שיפור שביעות רצון..."
            value={projectDescription.expectedBenefits}
            onChange={e => onChange('projectDescription.expectedBenefits', e.target.value)} />
        </div>

        <div className={s.fieldRow}>
          <div className={s.field}>
            <label className={s.fieldLabel}>קהל יעד</label>
            <input className={s.input}
              placeholder="לדוגמה: עובדי משרד, אזרחים, ספקים חיצוניים"
              value={projectDescription.targetAudience}
              onChange={e => onChange('projectDescription.targetAudience', e.target.value)} />
          </div>
          <div className={s.field}>
            <label className={s.fieldLabel}>מספר משתמשים משוער</label>
            <input className={s.input}
              placeholder="לדוגמה: 250 פנימיים, 2,000 חיצוניים"
              value={projectDescription.usersCount}
              onChange={e => onChange('projectDescription.usersCount', e.target.value)} />
          </div>
        </div>
      </div>

      <div className={s.navBtns}>
        <button className={s.btnSecondary} onClick={onBack}>‹ חזרה</button>
        <button className={s.btnPrimary} onClick={onNext} disabled={!canContinue}>המשך ›</button>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/modules/brief-generator/Step2CurrentSituation.tsx src/modules/brief-generator/Step3Architecture.tsx src/modules/brief-generator/Step4ProjectDescription.tsx
git commit -m "feat(brief): Steps 2–4 — situation, architecture, project description"
```

---

## Task 5: Step 5 — Deliverables Table

**Files:**
- Create: `src/modules/brief-generator/Step5Deliverables.tsx`

- [ ] **Step 1: Create Step5Deliverables.tsx**

```tsx
// src/modules/brief-generator/Step5Deliverables.tsx
import { useEffect } from 'react'
import type { WizardState, DeliverableRow } from './types'
import { getClusterDeliverables } from './briefData'
import s from './BriefWizard.module.css'

interface Props {
  state: WizardState
  onChangeDeliverables: (rows: DeliverableRow[]) => void
  onNext: () => void
  onBack: () => void
}

export function Step5Deliverables({ state, onChangeDeliverables, onNext, onBack }: Props) {
  const clusterId = state.identification.selectedCluster?.id ?? ''

  // Initialize deliverables when cluster changes or rows are empty
  useEffect(() => {
    if (state.deliverables.length === 0 && clusterId) {
      onChangeDeliverables(getClusterDeliverables(clusterId))
    }
  }, [clusterId])

  const rows = state.deliverables
  const isEmpty = rows.length === 0

  function updateRow(id: string, field: keyof DeliverableRow, value: unknown) {
    onChangeDeliverables(rows.map(r => r.id === id ? { ...r, [field]: value } : r))
  }

  function addRow() {
    const newRow: DeliverableRow = {
      id: `custom-${Date.now()}`,
      name: '',
      selected: true,
      quantity: 1,
      notes: '',
    }
    onChangeDeliverables([...rows, newRow])
  }

  function removeRow(id: string) {
    onChangeDeliverables(rows.filter(r => r.id !== id))
  }

  const hasSelected = rows.some(r => r.selected)

  return (
    <div>
      <div className={s.stepHeader}>
        <h2>חבילות עבודה — תוצרים</h2>
        <p>בחר את התוצרים הנדרשים והגדר כמויות</p>
      </div>

      {isEmpty && (
        <div className={s.emptyNote}>
          לאשכול זה אין תוצרים מוגדרים מראש. הוסף שורות ידנית.
        </div>
      )}

      {rows.length > 0 && (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th style={{ width: 40 }}>✓</th>
                <th>שם התוצר</th>
                <th style={{ width: 80 }}>כמות</th>
                <th>הערות</th>
                <th style={{ width: 40 }}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.id} className={row.selected ? '' : s.rowDimmed}>
                  <td>
                    <input type="checkbox" checked={row.selected}
                      onChange={e => updateRow(row.id, 'selected', e.target.checked)} />
                  </td>
                  <td>
                    <input className={s.tableInput} value={row.name}
                      onChange={e => updateRow(row.id, 'name', e.target.value)} />
                  </td>
                  <td>
                    <input className={s.tableInputSm} type="number" min={1} value={row.quantity}
                      onChange={e => updateRow(row.id, 'quantity', Number(e.target.value))} />
                  </td>
                  <td>
                    <input className={s.tableInput} value={row.notes}
                      placeholder="הערה אופציונלית..."
                      onChange={e => updateRow(row.id, 'notes', e.target.value)} />
                  </td>
                  <td>
                    <button className={s.removeBtn} onClick={() => removeRow(row.id)}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <button className={s.addRowBtn} onClick={addRow}>+ הוסף תוצר</button>

      <div className={s.navBtns}>
        <button className={s.btnSecondary} onClick={onBack}>‹ חזרה</button>
        <button className={s.btnPrimary} onClick={onNext} disabled={!hasSelected && rows.length > 0}>
          המשך ›
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/modules/brief-generator/Step5Deliverables.tsx
git commit -m "feat(brief): Step 5 — deliverables table with cluster defaults"
```

---

## Task 6: Step 6 — Work Packages (שו"שים)

**Files:**
- Create: `src/modules/brief-generator/Step6WorkPackages.tsx`

- [ ] **Step 1: Create Step6WorkPackages.tsx**

```tsx
// src/modules/brief-generator/Step6WorkPackages.tsx
import { useEffect } from 'react'
import type { WizardState, WorkPackageRow } from './types'
import { getClusterWorkPackages } from './briefData'
import s from './BriefWizard.module.css'

interface Props {
  state: WizardState
  onChangeWorkPackages: (rows: WorkPackageRow[]) => void
  onNext: () => void
  onBack: () => void
}

const SIZE_LABEL: Record<string, string> = {
  small: 'קטן', medium: 'בינוני', large: 'גדול', fixed: 'קבוע',
}

export function Step6WorkPackages({ state, onChangeWorkPackages, onNext, onBack }: Props) {
  const clusterId = state.identification.selectedCluster?.id ?? ''

  useEffect(() => {
    if (state.workPackages.length === 0 && clusterId) {
      onChangeWorkPackages(getClusterWorkPackages(clusterId))
    }
  }, [clusterId])

  const rows = state.workPackages

  function updateQty(id: string, qty: number) {
    onChangeWorkPackages(rows.map(r => r.id === id ? { ...r, quantity: qty } : r))
  }

  function addRow() {
    onChangeWorkPackages([...rows, {
      id: `custom-wp-${Date.now()}`,
      name: '',
      size: 'fixed',
      description: '',
      quantity: 1,
    }])
  }

  function updateRow(id: string, field: keyof WorkPackageRow, value: unknown) {
    onChangeWorkPackages(rows.map(r => r.id === id ? { ...r, [field]: value } : r))
  }

  function removeRow(id: string) {
    onChangeWorkPackages(rows.filter(r => r.id !== id))
  }

  return (
    <div>
      <div className={s.stepHeader}>
        <h2>שו"שים — יחידות תמחור</h2>
        <p>הגדר כמה יחידות מכל סוג שו"ש נדרשות</p>
      </div>

      {rows.length === 0 && (
        <div className={s.emptyNote}>
          לאשכול זה אין שו"שים מוגדרים מראש. הוסף שורות ידנית.
        </div>
      )}

      {rows.length > 0 && (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>שם השו"ש</th>
                <th style={{ width: 70 }}>גודל</th>
                <th>תיאור / קריטריונים</th>
                <th style={{ width: 80 }}>כמות</th>
                <th style={{ width: 40 }}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.id}>
                  <td>
                    <input className={s.tableInput} value={row.name}
                      onChange={e => updateRow(row.id, 'name', e.target.value)} />
                  </td>
                  <td>
                    <span className={`${s.sizeBadge} ${s['size_' + row.size]}`}>
                      {SIZE_LABEL[row.size]}
                    </span>
                  </td>
                  <td>
                    <input className={s.tableInput} value={row.description}
                      onChange={e => updateRow(row.id, 'description', e.target.value)} />
                  </td>
                  <td>
                    <input className={s.tableInputSm} type="number" min={0} value={row.quantity}
                      onChange={e => updateQty(row.id, Number(e.target.value))} />
                  </td>
                  <td>
                    <button className={s.removeBtn} onClick={() => removeRow(row.id)}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <button className={s.addRowBtn} onClick={addRow}>+ הוסף שו"ש</button>

      <div className={s.navBtns}>
        <button className={s.btnSecondary} onClick={onBack}>‹ חזרה</button>
        <button className={s.btnPrimary} onClick={onNext}>המשך ›</button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/modules/brief-generator/Step6WorkPackages.tsx
git commit -m "feat(brief): Step 6 — work packages (שו\"שים) table"
```

---

## Task 7: Steps 7, 8, 9 — Timeline, Management, Goals

**Files:**
- Create: `src/modules/brief-generator/Step7Timeline.tsx`
- Create: `src/modules/brief-generator/Step8Management.tsx`
- Create: `src/modules/brief-generator/Step9Goals.tsx`

- [ ] **Step 1: Create Step7Timeline.tsx**

```tsx
// src/modules/brief-generator/Step7Timeline.tsx
import type { WizardState, TimelinePhase } from './types'
import s from './BriefWizard.module.css'

interface Props {
  state: WizardState
  onChange: (field: string, value: unknown) => void
  onNext: () => void
  onBack: () => void
}

export function Step7Timeline({ state, onChange, onNext, onBack }: Props) {
  const { timeline } = state

  function updatePhase(id: string, field: keyof TimelinePhase, value: unknown) {
    onChange('timeline.phases', timeline.phases.map(p =>
      p.id === id ? { ...p, [field]: value } : p
    ))
  }

  function addPhase() {
    const newPhase: TimelinePhase = {
      id: `p-${Date.now()}`,
      name: '',
      startWeek: 1,
      durationWeeks: 2,
      keyDeliverable: '',
      completionCriteria: '',
    }
    onChange('timeline.phases', [...timeline.phases, newPhase])
  }

  function removePhase(id: string) {
    onChange('timeline.phases', timeline.phases.filter(p => p.id !== id))
  }

  return (
    <div>
      <div className={s.stepHeader}>
        <h2>תוכנית עבודה ולוחות זמנים</h2>
        <p>הגדר את שלבי הפרויקט ומשך כל שלב</p>
      </div>

      <div className={s.cardBox}>
        <div className={s.fieldRow}>
          <div className={s.field}>
            <label className={s.fieldLabel}>מועד התחלה משוער</label>
            <input className={s.input} type="date" value={timeline.estimatedStartDate}
              onChange={e => onChange('timeline.estimatedStartDate', e.target.value)} />
          </div>
          <div className={s.field}>
            <label className={s.fieldLabel}>משך פרויקט כולל (חודשים)</label>
            <input className={s.input} type="number" min={1} value={timeline.totalDurationMonths}
              onChange={e => onChange('timeline.totalDurationMonths', Number(e.target.value))} />
          </div>
          <div className={s.field}>
            <label className={s.fieldLabel}>תקופת אחריות (חודשים)</label>
            <input className={s.input} type="number" min={0} value={timeline.warrantyMonths}
              onChange={e => onChange('timeline.warrantyMonths', Number(e.target.value))} />
          </div>
          <div className={s.field}>
            <label className={s.fieldLabel}>תחזוקה אופציונלית (חודשים)</label>
            <input className={s.input} type="number" min={0} value={timeline.maintenanceMonths}
              onChange={e => onChange('timeline.maintenanceMonths', Number(e.target.value))} />
          </div>
        </div>
      </div>

      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>שלב</th>
              <th style={{ width: 90 }}>תחילה (T+ שבועות)</th>
              <th style={{ width: 90 }}>משך (שבועות)</th>
              <th>משימה / תוצר מרכזי</th>
              <th>קריטריוני השלמה</th>
              <th style={{ width: 40 }}></th>
            </tr>
          </thead>
          <tbody>
            {timeline.phases.map(phase => (
              <tr key={phase.id}>
                <td>
                  <input className={s.tableInput} value={phase.name}
                    onChange={e => updatePhase(phase.id, 'name', e.target.value)} />
                </td>
                <td>
                  <input className={s.tableInputSm} type="number" min={1} value={phase.startWeek}
                    onChange={e => updatePhase(phase.id, 'startWeek', Number(e.target.value))} />
                </td>
                <td>
                  <input className={s.tableInputSm} type="number" min={1} value={phase.durationWeeks}
                    onChange={e => updatePhase(phase.id, 'durationWeeks', Number(e.target.value))} />
                </td>
                <td>
                  <input className={s.tableInput} value={phase.keyDeliverable}
                    onChange={e => updatePhase(phase.id, 'keyDeliverable', e.target.value)} />
                </td>
                <td>
                  <input className={s.tableInput} value={phase.completionCriteria}
                    onChange={e => updatePhase(phase.id, 'completionCriteria', e.target.value)} />
                </td>
                <td>
                  <button className={s.removeBtn} onClick={() => removePhase(phase.id)}>✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button className={s.addRowBtn} onClick={addPhase}>+ הוסף שלב</button>

      <div className={s.navBtns}>
        <button className={s.btnSecondary} onClick={onBack}>‹ חזרה</button>
        <button className={s.btnPrimary} onClick={onNext}>המשך ›</button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create Step8Management.tsx**

```tsx
// src/modules/brief-generator/Step8Management.tsx
import type { WizardState, SlaRow } from './types'
import s from './BriefWizard.module.css'

interface Props {
  state: WizardState
  onChange: (field: string, value: unknown) => void
  onNext: () => void
  onBack: () => void
}

const SLA_LABELS: Record<string, string> = {
  critical: 'קריטית — משביתת מערכת',
  severe: 'חמורה — משביתת שירות',
  normal: 'רגילה — אינה קריטית',
}

export function Step8Management({ state, onChange, onNext, onBack }: Props) {
  const { management } = state

  function updateSla(type: string, field: keyof SlaRow, value: unknown) {
    onChange('management.sla', management.sla.map(r =>
      r.type === type ? { ...r, [field]: value } : r
    ))
  }

  function updateTesting(field: string, value: boolean) {
    onChange('management.testingRequirements', {
      ...management.testingRequirements,
      [field]: value,
    })
  }

  return (
    <div>
      <div className={s.stepHeader}>
        <h2>ניהול, אחריות ו-SLA</h2>
        <p>הגדר את אנשי הקשר, דרישות הבדיקות והסכמי השירות</p>
      </div>

      <div className={s.cardBox}>
        <h3 className={s.cardTitle}>ניהול הפרויקט</h3>
        <div className={s.fieldRow}>
          <div className={s.field}>
            <label className={s.fieldLabel}>שם איש קשר מטעם המשרד</label>
            <input className={s.input} value={management.clientContactName}
              onChange={e => onChange('management.clientContactName', e.target.value)} />
          </div>
          <div className={s.field}>
            <label className={s.fieldLabel}>תפקיד</label>
            <input className={s.input} value={management.clientContactRole}
              onChange={e => onChange('management.clientContactRole', e.target.value)} />
          </div>
        </div>
        <div className={s.fieldRow}>
          <div className={s.field}>
            <label className={s.fieldLabel}>מקום מתן השירות</label>
            <select className={s.select} value={management.serviceLocation}
              onChange={e => onChange('management.serviceLocation', e.target.value)}>
              <option value="vendor">ממשרדי הספק</option>
              <option value="client">ממשרדי המזמין</option>
              <option value="hybrid">היברידי</option>
            </select>
          </div>
          <div className={s.field}>
            <label className={s.fieldLabel}>סיווג ביטחוני נדרש</label>
            <input className={s.input} value={management.securityClassification}
              onChange={e => onChange('management.securityClassification', e.target.value)}
              placeholder="לדוגמה: רמה 5" />
          </div>
        </div>
        <div className={s.checkRow}>
          <label className={s.checkLabel}>
            <input type="checkbox" checked={management.weeklyMeetings}
              onChange={e => onChange('management.weeklyMeetings', e.target.checked)} />
            פגישה שבועית קבועה
          </label>
          <label className={s.checkLabel}>
            <input type="checkbox" checked={management.steeringCommittee}
              onChange={e => onChange('management.steeringCommittee', e.target.checked)} />
            ועדת היגוי חודשית
          </label>
        </div>
      </div>

      <div className={s.cardBox}>
        <h3 className={s.cardTitle}>דרישות בדיקות</h3>
        <div className={s.checkRow}>
          {[
            { key: 'unitTests', label: 'בדיקות מסירה (Unit Tests)' },
            { key: 'acceptanceTests', label: 'בדיקות קבלה' },
            { key: 'performanceTests', label: 'בדיקות ביצועים ועומסים' },
            { key: 'penetrationTests', label: 'בדיקות חדירות (Penetration Test)' },
          ].map(({ key, label }) => (
            <label key={key} className={s.checkLabel}>
              <input type="checkbox"
                checked={management.testingRequirements[key as keyof typeof management.testingRequirements]}
                onChange={e => updateTesting(key, e.target.checked)} />
              {label}
            </label>
          ))}
        </div>
      </div>

      <div className={s.cardBox}>
        <h3 className={s.cardTitle}>SLA — רמות שירות</h3>
        <table className={s.table}>
          <thead>
            <tr>
              <th>סוג תקלה</th>
              <th style={{ width: 130 }}>זמן תגובה (שעות)</th>
              <th style={{ width: 130 }}>קנס לשעת איחור (₪)</th>
            </tr>
          </thead>
          <tbody>
            {management.sla.map(row => (
              <tr key={row.type}>
                <td>{SLA_LABELS[row.type]}</td>
                <td>
                  <input className={s.tableInputSm} type="number" min={0} step={0.5}
                    value={row.responseHours}
                    onChange={e => updateSla(row.type, 'responseHours', Number(e.target.value))} />
                </td>
                <td>
                  <input className={s.tableInputSm} type="number" min={0}
                    value={row.penaltyNIS}
                    onChange={e => updateSla(row.type, 'penaltyNIS', Number(e.target.value))} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={s.navBtns}>
        <button className={s.btnSecondary} onClick={onBack}>‹ חזרה</button>
        <button className={s.btnPrimary} onClick={onNext}>המשך ›</button>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create Step9Goals.tsx**

```tsx
// src/modules/brief-generator/Step9Goals.tsx
import type { WizardState } from './types'
import s from './BriefWizard.module.css'

interface Props {
  state: WizardState
  onChange: (field: string, value: unknown) => void
  onNext: () => void
  onBack: () => void
}

export function Step9Goals({ state, onChange, onNext, onBack }: Props) {
  const { goals } = state
  const total = goals.evaluationWeights.vendorQuality +
                goals.evaluationWeights.proposalQuality +
                goals.evaluationWeights.price
  const weightsValid = total === 100

  return (
    <div>
      <div className={s.stepHeader}>
        <h2>מטרות, KPIs ותקציב</h2>
        <p>הגדר כיצד תימדד הצלחת הפרויקט ומה התקציב המשוער</p>
      </div>

      <div className={s.cardBox}>
        <div className={s.field}>
          <label className={s.fieldLabel}>מדדי הצלחה (KPIs)</label>
          <textarea className={s.textarea}
            placeholder="1. עלייה לאוויר במועד שנקבע&#10;2. שיפור של 30% בשביעות רצון&#10;3. ..."
            value={goals.kpis}
            onChange={e => onChange('goals.kpis', e.target.value)} />
        </div>
        <div className={s.field}>
          <label className={s.fieldLabel}>קריטריוני הצלחה</label>
          <textarea className={s.textarea}
            placeholder="כיצד תדעו שהפרויקט הצליח?..."
            value={goals.successCriteria}
            onChange={e => onChange('goals.successCriteria', e.target.value)} />
        </div>
      </div>

      <div className={s.cardBox}>
        <h3 className={s.cardTitle}>קריטריוני הערכת הצעות</h3>
        <p style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 12 }}>
          סכום המשקלות חייב להיות 100%. ברירת מחדל: 20 / 50 / 30.
        </p>
        <div className={s.fieldRow}>
          {[
            { key: 'vendorQuality', label: 'דירוג ספק (איכות עבר)' },
            { key: 'proposalQuality', label: 'איכות ההצעה' },
            { key: 'price', label: 'מחיר' },
          ].map(({ key, label }) => (
            <div key={key} className={s.field}>
              <label className={s.fieldLabel}>{label} (%)</label>
              <input className={s.input} type="number" min={0} max={100}
                value={goals.evaluationWeights[key as keyof typeof goals.evaluationWeights]}
                onChange={e => onChange('goals.evaluationWeights', {
                  ...goals.evaluationWeights,
                  [key]: Number(e.target.value),
                })} />
            </div>
          ))}
        </div>
        {!weightsValid && (
          <div style={{ color: 'var(--red)', fontSize: 13 }}>
            סכום: {total}% — חייב להיות 100%
          </div>
        )}
      </div>

      <div className={s.cardBox}>
        <div className={s.fieldRow}>
          <div className={s.field}>
            <label className={s.fieldLabel}>הערכת עלות (₪ כולל מע"מ)</label>
            <input className={s.input} type="number" min={0}
              value={goals.budgetEstimateNIS || ''}
              onChange={e => onChange('goals.budgetEstimateNIS', Number(e.target.value))}
              placeholder="0" />
          </div>
        </div>
        <div className={s.field}>
          <label className={s.fieldLabel}>אבני דרך לתשלום</label>
          <textarea className={s.textarea}
            value={goals.paymentMilestones}
            onChange={e => onChange('goals.paymentMilestones', e.target.value)} />
        </div>
      </div>

      <div className={s.navBtns}>
        <button className={s.btnSecondary} onClick={onBack}>‹ חזרה</button>
        <button className={s.btnPrimary} onClick={onNext}>המשך ›</button>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/modules/brief-generator/Step7Timeline.tsx src/modules/brief-generator/Step8Management.tsx src/modules/brief-generator/Step9Goals.tsx
git commit -m "feat(brief): Steps 7–9 — timeline, management/SLA, goals/budget"
```

---

## Task 8: wordExport.ts — Word Generation

**Files:**
- Create: `src/modules/brief-generator/wordExport.ts`

Generates a `.docx` file matching the official template structure. RTL text, Hebrew, section numbering 1.1 / 1.2 / 2.1 etc.

- [ ] **Step 1: Create wordExport.ts**

```typescript
// src/modules/brief-generator/wordExport.ts
import {
  Document, Packer, Paragraph, Table, TableRow, TableCell,
  TextRun, HeadingLevel, AlignmentType, WidthType, BorderStyle,
  SectionType, convertInchesToTwip,
} from 'docx'
import type { WizardState } from './types'

const RTL = true
const FONT = 'Arial'

function h1(text: string): Paragraph {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_1,
    bidirectional: RTL,
    alignment: AlignmentType.RIGHT,
  })
}

function h2(text: string): Paragraph {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_2,
    bidirectional: RTL,
    alignment: AlignmentType.RIGHT,
  })
}

function body(text: string): Paragraph {
  return new Paragraph({
    bidirectional: RTL,
    alignment: AlignmentType.RIGHT,
    children: [new TextRun({ text, font: FONT, size: 24 })],
  })
}

function emptyLine(): Paragraph {
  return new Paragraph({ text: '' })
}

function sectionHeader(num: string, title: string): Paragraph {
  return new Paragraph({
    bidirectional: RTL,
    alignment: AlignmentType.RIGHT,
    children: [
      new TextRun({ text: `${num} ${title}`, bold: true, font: FONT, size: 26 }),
    ],
    spacing: { before: 200, after: 100 },
  })
}

function labeledField(label: string, value: string): Paragraph[] {
  if (!value?.trim()) return []
  return [
    new Paragraph({
      bidirectional: RTL,
      alignment: AlignmentType.RIGHT,
      children: [
        new TextRun({ text: `${label}: `, bold: true, font: FONT, size: 24 }),
        new TextRun({ text: value, font: FONT, size: 24 }),
      ],
    }),
  ]
}

function makeTable(headers: string[], rows: string[][]): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: headers.map(h =>
          new TableCell({
            children: [new Paragraph({
              bidirectional: RTL,
              alignment: AlignmentType.RIGHT,
              children: [new TextRun({ text: h, bold: true, font: FONT, size: 22 })],
            })],
            shading: { fill: 'E8F4F8' },
          })
        ),
      }),
      ...rows.map(row =>
        new TableRow({
          children: row.map(cell =>
            new TableCell({
              children: [new Paragraph({
                bidirectional: RTL,
                alignment: AlignmentType.RIGHT,
                children: [new TextRun({ text: cell ?? '', font: FONT, size: 22 })],
              })],
            })
          ),
        })
      ),
    ],
  })
}

export async function exportBriefToWord(state: WizardState): Promise<void> {
  const { identification, currentSituation, existingArchitecture,
          projectDescription, deliverables, workPackages,
          timeline, management, goals } = state

  const specName = identification.selectedSpecialization?.name ?? ''
  const clusterName = identification.selectedCluster?.name ?? ''
  const projectName = identification.projectName || '[שם הפרויקט]'
  const ministry = identification.ministry || '[שם המשרד]'

  // ─── Build document sections ───────────────────────────────────────────────

  const titleSection = [
    new Paragraph({
      bidirectional: RTL,
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: `בריף לתיחור ספקים`, bold: true, font: FONT, size: 36 }),
      ],
      spacing: { after: 200 },
    }),
    new Paragraph({
      bidirectional: RTL,
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: `${clusterName} — ${specName}`, bold: true, font: FONT, size: 28 }),
      ],
      spacing: { after: 400 },
    }),
    ...labeledField('שם הפרויקט', projectName),
    ...labeledField('גוף מזמין', ministry),
    ...labeledField('מספר תיחור', identification.tenderNumber),
    ...labeledField('תאריך כתיבה', identification.writtenDate),
    ...labeledField('גודל פרויקט', identification.projectSize === 'large' ? 'גדול (מעל 200,000 ₪)' : 'קטן (עד 200,000 ₪)'),
    emptyLine(),
  ]

  // Part 1: Project Description
  const part1 = [
    h1('חלק א׳: תיאור הפרויקט והשירותים המבוקשים'),
    emptyLine(),

    sectionHeader('1.1', 'תיאור כללי של הצורך העסקי'),
    body(currentSituation.businessProblem || '[יש למלא תיאור כללי]'),
    emptyLine(),

    sectionHeader('1.2', 'המצב הקיים / הבעיה'),
    body(currentSituation.existingSystems || ''),
    ...(currentSituation.infrastructure ? [body(`תשתית: ${currentSituation.infrastructure}`)] : []),
    ...(currentSituation.dataVolumes ? [body(`נפחי מידע: ${currentSituation.dataVolumes}`)] : []),
    ...(currentSituation.mainGaps ? [body(`פערים עיקריים: ${currentSituation.mainGaps}`)] : []),
    emptyLine(),
  ]

  // Architecture section (if filled)
  const hasArch = existingArchitecture.cloudProvider || existingArchitecture.techStack
  const archSection = hasArch ? [
    sectionHeader('1.3', 'ארכיטקטורה ומבנה לוגי של הקיים'),
    ...(existingArchitecture.cloudProvider ? [body(`ספק ענן: ${existingArchitecture.cloudProvider}`)] : []),
    ...(existingArchitecture.techStack ? [body(`Tech Stack: ${existingArchitecture.techStack}`)] : []),
    ...(existingArchitecture.databases ? [body(`בסיסי נתונים: ${existingArchitecture.databases}`)] : []),
    ...(existingArchitecture.externalInterfaces ? [body(`ממשקים חיצוניים: ${existingArchitecture.externalInterfaces}`)] : []),
    ...(existingArchitecture.notes ? [body(existingArchitecture.notes)] : []),
    emptyLine(),
  ] : []

  const descSection = [
    sectionHeader('1.4', 'תיאור התוצרים והשירותים המבוקשים'),
    body(projectDescription.general || ''),
    ...(projectDescription.requestedDeliverables ? [body(projectDescription.requestedDeliverables)] : []),
    emptyLine(),
    ...(projectDescription.technicalCharacteristics ? [
      sectionHeader('1.5', 'מאפיינים טכנולוגיים'),
      body(projectDescription.technicalCharacteristics),
      emptyLine(),
    ] : []),
    ...(projectDescription.expectedBenefits ? [
      sectionHeader('1.6', 'תועלות הצפויות'),
      body(projectDescription.expectedBenefits),
      emptyLine(),
    ] : []),
    ...(projectDescription.targetAudience ? [
      sectionHeader('1.7', 'קהל יעד'),
      body(`${projectDescription.targetAudience}${projectDescription.usersCount ? ` | ${projectDescription.usersCount} משתמשים` : ''}`),
      emptyLine(),
    ] : []),
  ]

  // Deliverables table
  const selectedDeliverables = deliverables.filter(d => d.selected)
  const delivTableSection = selectedDeliverables.length > 0 ? [
    sectionHeader('1.8', 'רשימת תוצרים נדרשים'),
    makeTable(
      ['תוצר', 'כמות', 'הערות'],
      selectedDeliverables.map(d => [d.name, String(d.quantity), d.notes])
    ),
    emptyLine(),
  ] : []

  // Part 2: Implementation
  const part2 = [
    h1('חלק ב׳: אופן מימוש הפרויקט'),
    emptyLine(),
  ]

  // Work packages table
  const filledWP = workPackages.filter(w => w.quantity > 0)
  const wpSection = [
    sectionHeader('2.1', 'חבילות עבודה נדרשות (שו"שים)'),
    filledWP.length > 0
      ? makeTable(
          ['שם השו"ש', 'גודל', 'תיאור / קריטריונים', 'כמות'],
          filledWP.map(w => [w.name, w.size === 'small' ? 'קטן' : w.size === 'medium' ? 'בינוני' : w.size === 'large' ? 'גדול' : 'קבוע', w.description, String(w.quantity)])
        )
      : body('[יש להגדיר שו"שים]'),
    emptyLine(),
  ]

  // Management
  const mgmtSection = [
    sectionHeader('2.2', 'ניהול הפרויקט'),
    ...labeledField('איש קשר מטעם המשרד', `${management.clientContactName} — ${management.clientContactRole}`),
    ...labeledField('מקום מתן השירות', management.serviceLocation === 'vendor' ? 'ממשרדי הספק' : management.serviceLocation === 'client' ? 'ממשרדי המזמין' : 'היברידי'),
    ...labeledField('סיווג ביטחוני', management.securityClassification),
    body(`פגישות: ${[
      management.weeklyMeetings && 'פגישה שבועית',
      management.steeringCommittee && 'ועדת היגוי חודשית',
    ].filter(Boolean).join(', ')}`),
    emptyLine(),

    sectionHeader('2.3', 'בדיקות'),
    body([
      management.testingRequirements.unitTests && 'בדיקות מסירה (Unit Tests)',
      management.testingRequirements.acceptanceTests && 'בדיקות קבלה',
      management.testingRequirements.performanceTests && 'בדיקות ביצועים ועומסים',
      management.testingRequirements.penetrationTests && 'בדיקות חדירות (Penetration Test)',
    ].filter(Boolean).join(' | ')),
    emptyLine(),
  ]

  // SLA table
  const slaSection = [
    sectionHeader('2.4', 'רמת שירות — SLA'),
    makeTable(
      ['סוג תקלה', 'זמן תגובה', 'קנס לשעת איחור (₪)'],
      management.sla.map(r => [
        r.type === 'critical' ? 'קריטית — משביתת מערכת' :
        r.type === 'severe'   ? 'חמורה — משביתת שירות' : 'רגילה',
        r.responseHours < 1 ? `${r.responseHours * 60} דקות` : `${r.responseHours} שעות`,
        String(r.penaltyNIS),
      ])
    ),
    emptyLine(),
  ]

  // Timeline table
  const timelineSection = [
    sectionHeader('2.5', 'תוכנית עבודה ולוחות זמנים'),
    ...labeledField('מועד התחלה משוער', timeline.estimatedStartDate),
    ...labeledField('משך הפרויקט הכולל', `${timeline.totalDurationMonths} חודשים`),
    ...labeledField('תקופת אחריות', `${timeline.warrantyMonths} חודשים`),
    emptyLine(),
    makeTable(
      ['שלב', 'תחילה (T+ שבועות)', 'משך (שבועות)', 'תוצר מרכזי', 'קריטריוני השלמה'],
      timeline.phases.map(p => [p.name, String(p.startWeek), String(p.durationWeeks), p.keyDeliverable, p.completionCriteria])
    ),
    emptyLine(),
  ]

  // Goals
  const goalsSection = [
    sectionHeader('3', 'כיצד תימדד הצלחה?'),
    ...(goals.kpis ? [body(goals.kpis)] : [body('[יש להגדיר KPIs]')]),
    emptyLine(),

    sectionHeader('4', 'אבני דרך לתשלום והערכת עלות'),
    ...labeledField('הערכת עלות', goals.budgetEstimateNIS > 0 ? `${goals.budgetEstimateNIS.toLocaleString('he-IL')} ₪ כולל מע"מ` : '[יש להזין סכום]'),
    body(goals.paymentMilestones),
    emptyLine(),

    sectionHeader('5', 'קריטריוני הערכה'),
    makeTable(
      ['קריטריון', 'משקל (%)'],
      [
        ['דירוג ספק (איכות עבר)', String(goals.evaluationWeights.vendorQuality)],
        ['איכות ההצעה', String(goals.evaluationWeights.proposalQuality)],
        ['מחיר', String(goals.evaluationWeights.price)],
      ]
    ),
    emptyLine(),
  ]

  // ─── Assemble document ─────────────────────────────────────────────────────
  const doc = new Document({
    sections: [{
      properties: {
        type: SectionType.CONTINUOUS,
        page: {
          margin: {
            top: convertInchesToTwip(1),
            right: convertInchesToTwip(1),
            bottom: convertInchesToTwip(1),
            left: convertInchesToTwip(1),
          },
        },
      },
      children: [
        ...titleSection,
        ...part1,
        ...archSection,
        ...descSection,
        ...delivTableSection,
        ...part2,
        ...wpSection,
        ...mgmtSection,
        ...slaSection,
        ...timelineSection,
        ...goalsSection,
      ],
    }],
  })

  const blob = await Packer.toBlob(doc)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `בריף_${projectName.replace(/\s+/g, '_')}.docx`
  a.click()
  URL.revokeObjectURL(url)
}
```

- [ ] **Step 2: Commit**

```bash
git add src/modules/brief-generator/wordExport.ts
git commit -m "feat(brief): Word export — generates .docx matching official template structure"
```

---

## Task 9: Step 10 — Preview and Export

**Files:**
- Create: `src/modules/brief-generator/Step10Preview.tsx`

- [ ] **Step 1: Create Step10Preview.tsx**

```tsx
// src/modules/brief-generator/Step10Preview.tsx
import { useState } from 'react'
import type { WizardState } from './types'
import { exportBriefToWord } from './wordExport'
import s from './BriefWizard.module.css'

interface Props {
  state: WizardState
  onBack: () => void
}

export function Step10Preview({ state, onBack }: Props) {
  const [exporting, setExporting] = useState(false)
  const { identification, currentSituation, projectDescription, deliverables, workPackages, timeline, goals } = state

  async function handleExport() {
    setExporting(true)
    try {
      await exportBriefToWord(state)
    } finally {
      setExporting(false)
    }
  }

  const selectedDelivs = deliverables.filter(d => d.selected)
  const filledWP = workPackages.filter(w => w.quantity > 0)

  return (
    <div>
      <div className={s.stepHeader}>
        <h2>תצוגה מקדימה</h2>
        <p>סקור את הבריף לפני הורדה</p>
      </div>

      <div className={s.previewDoc}>
        <div className={s.previewSection}>
          <div className={s.previewLabel}>פרטי הפרויקט</div>
          <div className={s.previewRow}><b>שם:</b> {identification.projectName}</div>
          <div className={s.previewRow}><b>משרד:</b> {identification.ministry}</div>
          <div className={s.previewRow}><b>אשכול:</b> {identification.selectedCluster?.name} — {identification.selectedSpecialization?.name}</div>
          <div className={s.previewRow}><b>תקציב משוער:</b> {identification.estimatedBudget ? `${identification.estimatedBudget.toLocaleString('he-IL')} ₪` : '—'}</div>
        </div>

        <div className={s.previewSection}>
          <div className={s.previewLabel}>1. המצב הקיים</div>
          <div className={s.previewText}>{currentSituation.businessProblem || '—'}</div>
        </div>

        <div className={s.previewSection}>
          <div className={s.previewLabel}>2. תיאור הפרויקט</div>
          <div className={s.previewText}>{projectDescription.general || '—'}</div>
        </div>

        {selectedDelivs.length > 0 && (
          <div className={s.previewSection}>
            <div className={s.previewLabel}>3. תוצרים נדרשים ({selectedDelivs.length})</div>
            {selectedDelivs.map(d => (
              <div key={d.id} className={s.previewRow}>• {d.name} (x{d.quantity})</div>
            ))}
          </div>
        )}

        {filledWP.length > 0 && (
          <div className={s.previewSection}>
            <div className={s.previewLabel}>4. שו"שים ({filledWP.length})</div>
            {filledWP.map(w => (
              <div key={w.id} className={s.previewRow}>• {w.name} — כמות: {w.quantity}</div>
            ))}
          </div>
        )}

        <div className={s.previewSection}>
          <div className={s.previewLabel}>5. לוח זמנים</div>
          <div className={s.previewRow}><b>משך:</b> {timeline.totalDurationMonths} חודשים</div>
          <div className={s.previewRow}><b>שלבים:</b> {timeline.phases.length}</div>
        </div>

        <div className={s.previewSection}>
          <div className={s.previewLabel}>6. תקציב ו-KPIs</div>
          <div className={s.previewRow}><b>הערכת עלות:</b> {goals.budgetEstimateNIS ? `${goals.budgetEstimateNIS.toLocaleString('he-IL')} ₪` : '—'}</div>
          <div className={s.previewText}>{goals.kpis || '—'}</div>
        </div>
      </div>

      <div className={s.exportRow}>
        <button className={s.btnSecondary} onClick={onBack}>‹ חזרה</button>
        <button
          className={s.btnExport}
          onClick={handleExport}
          disabled={exporting}
        >
          {exporting ? '⏳ מכין קובץ...' : '⬇ הורדת בריף Word (.docx)'}
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/modules/brief-generator/Step10Preview.tsx
git commit -m "feat(brief): Step 10 — preview + Word export button"
```

---

## Task 10: Rewrite BriefWizard.tsx

**Files:**
- Rewrite: `src/modules/brief-generator/BriefWizard.tsx`

Wire up all 10 steps. Handle the skip logic for Step 3 (architecture — only for technical clusters 5, 6, 8, 9, 10, 12). The `onChange` function uses dot-path notation (e.g. `'identification.projectName'`) to update nested state.

- [ ] **Step 1: Rewrite BriefWizard.tsx**

```tsx
// src/modules/brief-generator/BriefWizard.tsx
import { useState, useEffect, useRef } from 'react'
import type { WizardState, DeliverableRow, WorkPackageRow } from './types'
import { INITIAL_STATE } from './types'
import { useBriefs } from '../../hooks/useBriefs'
import { Step1Identification } from './Step1Identification'
import { Step2CurrentSituation } from './Step2CurrentSituation'
import { Step3Architecture, shouldShowArchitectureStep } from './Step3Architecture'
import { Step4ProjectDescription } from './Step4ProjectDescription'
import { Step5Deliverables } from './Step5Deliverables'
import { Step6WorkPackages } from './Step6WorkPackages'
import { Step7Timeline } from './Step7Timeline'
import { Step8Management } from './Step8Management'
import { Step9Goals } from './Step9Goals'
import { Step10Preview } from './Step10Preview'
import s from './BriefWizard.module.css'

const STEP_NAMES = [
  'זיהוי הפרויקט',
  'המצב הקיים',
  'ארכיטקטורה',
  'תיאור הפרויקט',
  'תוצרים',
  'שו"שים',
  'לוח זמנים',
  'ניהול ו-SLA',
  'מטרות ותקציב',
  'תצוגה מקדימה',
]

interface Props {
  briefId: string
  onClose: () => void
}

// Deep set a value at a dot-path: set(obj, 'a.b.c', val)
function setPath(obj: WizardState, path: string, value: unknown): WizardState {
  const keys = path.split('.')
  const result = { ...obj } as Record<string, unknown>
  let cur = result
  for (let i = 0; i < keys.length - 1; i++) {
    cur[keys[i]] = { ...(cur[keys[i]] as Record<string, unknown>) }
    cur = cur[keys[i]] as Record<string, unknown>
  }
  cur[keys[keys.length - 1]] = value
  return result as WizardState
}

export function BriefWizard({ briefId, onClose }: Props) {
  const [state, setState] = useState<WizardState>(INITIAL_STATE)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [ready, setReady] = useState(false)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { saveBrief, loadBrief } = useBriefs()

  useEffect(() => {
    loadBrief(briefId).then(record => {
      if (record?.state?.currentStep) setState(record.state)
      setReady(true)
    })
  }, [briefId])

  useEffect(() => {
    if (!ready) return
    setSaveStatus('saving')
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(async () => {
      try {
        await saveBrief(briefId, state, state.identification.projectName || 'טיוטה ללא שם')
        setSaveStatus('saved')
        setTimeout(() => setSaveStatus('idle'), 2000)
      } catch { setSaveStatus('idle') }
    }, 500)
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current) }
  }, [state])

  const showArchStep = shouldShowArchitectureStep(state)

  // Logical step → visual step mapping (skip step 3 for non-technical clusters)
  // Steps are 1-indexed in state.currentStep
  function next() {
    setState(s => {
      let nextStep = s.currentStep + 1
      if (nextStep === 3 && !shouldShowArchitectureStep(s)) nextStep = 4
      return { ...s, currentStep: Math.min(10, nextStep) }
    })
  }

  function back() {
    setState(s => {
      let prevStep = s.currentStep - 1
      if (prevStep === 3 && !shouldShowArchitectureStep(s)) prevStep = 2
      return { ...s, currentStep: Math.max(1, prevStep) }
    })
  }

  function goStep(n: number) { setState(s => ({ ...s, currentStep: n })) }

  function onChange(path: string, value: unknown) {
    setState(s => setPath(s, path, value))
  }

  const step = state.currentStep

  if (!ready) {
    return <div style={{ padding: 40, color: 'var(--text3)', textAlign: 'center' }}>טוען...</div>
  }

  return (
    <>
      <div className={s.wizardProgress}>
        <div className={s.steps}>
          {STEP_NAMES.map((name, i) => {
            const n = i + 1
            if (n === 3 && !showArchStep) return null
            const cls = n < step ? s.stepDone : n === step ? s.stepActive : s.stepFuture
            return (
              <div key={n} className={s.step + ' ' + cls}
                onClick={() => n < step && goStep(n)}>
                <div className={s.stepNum}>{n < step ? '✓' : String(n)}</div>
                <div className={s.stepInfo}>
                  <span className={s.stepLabel}>שלב {n}</span>
                  <span className={s.stepName}>{name}</span>
                </div>
                {i < 9 && <span className={s.stepSep}>›</span>}
              </div>
            )
          })}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingLeft: 16 }}>
          {saveStatus === 'saving' && <span style={{ fontSize: 12, color: 'var(--text3)' }}>שומר...</span>}
          {saveStatus === 'saved' && <span style={{ fontSize: 12, color: 'var(--green)' }}>נשמר ✓</span>}
          <button onClick={onClose} style={{ background: 'none', border: '1px solid var(--border)', borderRadius: 8, padding: '4px 12px', cursor: 'pointer', fontSize: 13, color: 'var(--text2)' }}>
            חזרה לרשימה ←
          </button>
        </div>
      </div>

      <div className={s.main}>
        {step === 1  && <Step1Identification state={state} onChange={onChange} onNext={next} />}
        {step === 2  && <Step2CurrentSituation state={state} onChange={(f, v) => onChange(f, v)} onNext={next} onBack={back} />}
        {step === 3  && <Step3Architecture state={state} onChange={(f, v) => onChange(f, v)} onNext={next} onBack={back} />}
        {step === 4  && <Step4ProjectDescription state={state} onChange={(f, v) => onChange(f, v)} onNext={next} onBack={back} />}
        {step === 5  && <Step5Deliverables state={state} onChangeDeliverables={rows => onChange('deliverables', rows)} onNext={next} onBack={back} />}
        {step === 6  && <Step6WorkPackages state={state} onChangeWorkPackages={rows => onChange('workPackages', rows)} onNext={next} onBack={back} />}
        {step === 7  && <Step7Timeline state={state} onChange={onChange} onNext={next} onBack={back} />}
        {step === 8  && <Step8Management state={state} onChange={onChange} onNext={next} onBack={back} />}
        {step === 9  && <Step9Goals state={state} onChange={onChange} onNext={next} onBack={back} />}
        {step === 10 && <Step10Preview state={state} onBack={back} />}
      </div>
    </>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/modules/brief-generator/BriefWizard.tsx
git commit -m "feat(brief): wire up 10-step BriefWizard with skip logic for architecture step"
```

---

## Task 11: CSS — new utility classes

**Files:**
- Modify: `src/modules/brief-generator/BriefWizard.module.css`

Add styles for the new components: tables, badges, preview sections, export button.

- [ ] **Step 1: Append new CSS classes to BriefWizard.module.css**

Read the existing file first, then append at the bottom:

```css
/* ─── Tables ─────────────────────────────────────────────────── */
.tableWrap {
  overflow-x: auto;
  margin-bottom: 12px;
}

.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  direction: rtl;
}

.table th {
  background: var(--teal-pale);
  border: 1px solid var(--border);
  padding: 8px 10px;
  text-align: right;
  font-weight: 600;
  color: var(--text);
}

.table td {
  border: 1px solid var(--border);
  padding: 6px 8px;
  vertical-align: middle;
}

.tableInput {
  width: 100%;
  border: none;
  background: transparent;
  font-size: 13px;
  font-family: 'Heebo', sans-serif;
  color: var(--text);
  outline: none;
  direction: rtl;
}

.tableInputSm {
  width: 60px;
  border: none;
  background: transparent;
  font-size: 13px;
  font-family: 'Heebo', sans-serif;
  color: var(--text);
  outline: none;
  text-align: center;
}

.tableInput:focus, .tableInputSm:focus {
  background: var(--teal-pale);
  border-radius: 4px;
}

.removeBtn {
  background: none;
  border: none;
  color: var(--text3);
  cursor: pointer;
  font-size: 14px;
  padding: 4px 6px;
  border-radius: 4px;
}

.removeBtn:hover { color: var(--red); background: #fff0f0; }

.addRowBtn {
  background: none;
  border: 1px dashed var(--border2);
  border-radius: 8px;
  padding: 8px 16px;
  cursor: pointer;
  font-size: 13px;
  color: var(--teal);
  font-family: 'Heebo', sans-serif;
  width: 100%;
  margin-bottom: 16px;
}

.addRowBtn:hover { background: var(--teal-pale); }

/* ─── Size badges ─────────────────────────────────────────────── */
.sizeBadge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 600;
}

.size_small  { background: #dcfce7; color: #166534; }
.size_medium { background: #fef3c7; color: #92400e; }
.size_large  { background: #fee2e2; color: #991b1b; }
.size_fixed  { background: #ede9fe; color: #5b21b6; }

/* ─── Row states ─────────────────────────────────────────────── */
.rowDimmed { opacity: 0.4; }

/* ─── Empty note ─────────────────────────────────────────────── */
.emptyNote {
  background: var(--teal-pale);
  border: 1px dashed var(--teal3);
  border-radius: 8px;
  padding: 14px 18px;
  font-size: 13px;
  color: var(--teal);
  margin-bottom: 16px;
  text-align: right;
}

/* ─── Field layout helpers ───────────────────────────────────── */
.fieldRow {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.fieldRow .field { flex: 1; min-width: 180px; }

.cardTitle {
  font-size: 14px;
  font-weight: 700;
  color: var(--text);
  margin: 0 0 12px 0;
}

.checkRow {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 8px;
}

.checkLabel {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  cursor: pointer;
}

/* ─── Cluster / Spec picker ──────────────────────────────────── */
.clusterGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 10px;
  margin-top: 10px;
}

.clusterCard {
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 12px 10px;
  background: var(--surface);
  cursor: pointer;
  text-align: center;
  transition: all 0.15s;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.clusterCard:hover { border-color: var(--teal3); background: var(--teal-pale); }
.clusterCardActive { border-color: var(--teal) !important; background: var(--teal-pale) !important; }

.clusterIcon { font-size: 24px; }
.clusterName { font-size: 12px; font-weight: 600; color: var(--text); text-align: center; }

.specList {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 10px;
}

.specCard {
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 10px 14px;
  background: var(--surface);
  cursor: pointer;
  text-align: right;
  transition: all 0.15s;
  width: 100%;
}

.specCard:hover { border-color: var(--teal3); background: var(--teal-pale); }
.specCardActive { border-color: var(--teal) !important; background: var(--teal-pale) !important; }

.specName { font-size: 13px; font-weight: 600; color: var(--text); }
.specDesc { font-size: 12px; color: var(--text3); margin-top: 2px; }

/* ─── Preview ────────────────────────────────────────────────── */
.previewDoc {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 24px;
  direction: rtl;
}

.previewSection {
  margin-bottom: 20px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--border);
}

.previewSection:last-child { border-bottom: none; margin-bottom: 0; }

.previewLabel {
  font-size: 11px;
  font-weight: 700;
  color: var(--teal);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 8px;
}

.previewRow {
  font-size: 13px;
  color: var(--text);
  margin-bottom: 4px;
}

.previewText {
  font-size: 13px;
  color: var(--text2);
  line-height: 1.6;
  white-space: pre-wrap;
}

/* ─── Export row ─────────────────────────────────────────────── */
.exportRow {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.btnExport {
  background: var(--teal);
  color: white;
  border: none;
  border-radius: 10px;
  padding: 12px 24px;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  font-family: 'Heebo', sans-serif;
  transition: opacity 0.15s;
}

.btnExport:hover:not(:disabled) { opacity: 0.9; }
.btnExport:disabled { opacity: 0.5; cursor: not-allowed; }

/* ─── Select input ───────────────────────────────────────────── */
.select {
  width: 100%;
  padding: 10px 14px;
  border: 1px solid var(--border);
  border-radius: 8px;
  font-size: 14px;
  font-family: 'Heebo', sans-serif;
  background: var(--bg);
  color: var(--text);
  direction: rtl;
}

.select:focus {
  outline: none;
  border-color: var(--teal);
  box-shadow: 0 0 0 2px var(--teal-pale);
}
```

- [ ] **Step 2: Commit**

```bash
git add src/modules/brief-generator/BriefWizard.module.css
git commit -m "feat(brief): CSS for tables, badges, cluster picker, preview, export button"
```

---

## Task 12: Delete old step files and fix imports

**Files:**
- Delete: old step files (Steps 1–8 old versions)
- Verify: `src/pages/BriefGenerator.tsx` still works (no changes needed — it only uses `BriefWizard`)

- [ ] **Step 1: Delete old files**

```bash
cd digitek-platform/src/modules/brief-generator
rm Step1Cluster.tsx Step2Specialization.tsx Step3Details.tsx Step4Description.tsx Step5Activities.tsx Step6Timeline.tsx Step7Requirements.tsx Step8Preview.tsx
```

- [ ] **Step 2: Verify build compiles**

```bash
cd digitek-platform && npm run build 2>&1 | tail -30
```

Expected: no TypeScript errors. If errors appear, fix the type mismatches before continuing.

- [ ] **Step 3: Run dev server and smoke test**

```bash
npm run dev
```

Navigate to `/brief-generator`:
- [ ] Step 1 shows cluster grid
- [ ] Selecting a cluster + specialization enables the Next button
- [ ] Step 3 (Architecture) is skipped for cluster 1 (עיצוב שירות)
- [ ] Step 3 appears for cluster 8 (ניתוח ופיתוח)
- [ ] Step 5 (Deliverables) shows pre-filled rows for the selected cluster
- [ ] Step 6 (Work packages) shows pre-filled rows for the selected cluster
- [ ] Step 10 shows a summary and clicking export downloads a .docx file

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(brief): remove old step files — 10-step wizard complete"
```

---

## Task 13: useBriefs.ts — update title field reference

**Files:**
- Modify: `src/hooks/useBriefs.ts`

The `saveBrief` call in BriefWizard now passes `state.identification.projectName` as the title. Verify `useBriefs.ts` accepts this without changes — the signature is `saveBrief(id, state, title)` which is already correct.

- [ ] **Step 1: Verify useBriefs.ts signature**

Read `src/hooks/useBriefs.ts` and confirm `saveBrief(id: string, state: WizardState, title: string)` — if yes, no changes needed.

- [ ] **Step 2: If WizardState type reference breaks (old fields gone)**

If `useBriefs.ts` directly accesses old state fields (e.g. `state.projectDetails`), update those references to the new paths (e.g. `state.identification.projectName`).

- [ ] **Step 3: Commit any fixes**

```bash
git add src/hooks/useBriefs.ts
git commit -m "fix(brief): update useBriefs to reference new WizardState shape"
```

---

## Self-Review

**Spec coverage check:**
- ✅ 10 steps mapped: identification, situation, architecture, description, deliverables, work packages, timeline, management/SLA, goals, preview/export
- ✅ Cluster-specific deliverables: clusters 1, 5, 6, 7, 8, 11 filled; 2, 3, 4, 9, 10, 12 empty (user fills manually)
- ✅ Cluster-specific work packages: same coverage
- ✅ Word export: all sections, RTL, Hebrew, section numbers, tables (SLA, timeline, work packages, deliverables, evaluation weights)
- ✅ Step 3 skip logic: only shown for technical clusters (5, 6, 8, 9, 10, 12)
- ✅ Auto-save to Supabase: preserved from existing BriefWizard pattern
- ✅ DB load on mount: preserved
- ✅ INITIAL_STATE covers all new fields
- ✅ Old step files deleted in Task 12

**Placeholder scan:** None found — all code steps contain actual implementations.

**Type consistency:** `setPath` uses `'identification.projectName'` dot-paths throughout. All step components receive `state: WizardState` and call `onChange(path, value)`. `DeliverableRow[]` and `WorkPackageRow[]` used consistently across `briefData.ts`, `types.ts`, `Step5Deliverables`, `Step6WorkPackages`, `wordExport.ts`.
