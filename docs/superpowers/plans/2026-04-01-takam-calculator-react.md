# TAKAM Calculator — React Migration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate `takam-calculator.html` into a fully working React/TypeScript component at the `/calculator` route inside `digitek-platform`.

**Architecture:** Pure calculation logic extracted to `calc.ts`, all state managed by a `useReducer` hook in `useCalculator.ts`, four step components render based on current step, and a CSS module replicates the existing design using the shared CSS variables from `theme.css`.

**Tech Stack:** React 19, TypeScript, React Router DOM v7, Vite, Vitest + Testing Library, CSS Modules

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Create | `src/modules/takam-calculator/types.ts` | All TypeScript types |
| Create | `src/modules/takam-calculator/data.ts` | ROLES_DATA, CATS, constants |
| Create | `src/modules/takam-calculator/calc.ts` | Pure calculation functions |
| Create | `src/test/modules/takam-calculator/calc.test.ts` | Tests for calc.ts |
| Create | `src/modules/takam-calculator/useCalculator.ts` | useReducer state hook |
| Create | `src/modules/takam-calculator/TakamCalculator.module.css` | All wizard CSS |
| Create | `src/modules/takam-calculator/Step1Setup.tsx` | Step 1: project setup |
| Create | `src/modules/takam-calculator/Step2Roles.tsx` | Step 2: role picker |
| Create | `src/modules/takam-calculator/Step3Mix.tsx` | Step 3: mix & levels |
| Create | `src/modules/takam-calculator/Step4Results.tsx` | Step 4: results & export |
| Create | `src/modules/takam-calculator/TakamCalculator.tsx` | Main wizard container |
| Create | `src/pages/Calculator.tsx` | Page wrapper (route entry point) |
| Modify | `src/App.tsx` | Add `/calculator` route |

---

## Task 1: Types and Data

**Files:**
- Create: `src/modules/takam-calculator/types.ts`
- Create: `src/modules/takam-calculator/data.ts`

- [ ] **Step 1: Create types.ts**

```typescript
// src/modules/takam-calculator/types.ts

export type Level = 'a' | 'b' | 'c' | 'd'

export interface Role {
  id: string
  name: string
  cat: string
  rates: Partial<Record<Level, number>>
  desc: string
  custom?: boolean
}

export interface MixEntry {
  id: string
  level: Level
  scope: number       // 10–100 in steps of 10
  customHours?: number
}

export interface ProjectInfo {
  name: string
  ministry: string
}

export interface CalcState {
  project: ProjectInfo
  period: 6 | 12 | 24
  matchingOn: boolean
  matchingPct: number
  selectedIds: Set<string>
  mix: MixEntry[]
  hoursMultiplier: number
  riskPct: number
  currentStep: 1 | 2 | 3 | 4
  rolesData: Role[]  // mutable because custom roles can be added
}

export type CalcAction =
  | { type: 'SET_PROJECT'; payload: ProjectInfo }
  | { type: 'SET_PERIOD'; payload: 6 | 12 | 24 }
  | { type: 'TOGGLE_MATCHING' }
  | { type: 'SET_MATCHING_PCT'; payload: number }
  | { type: 'TOGGLE_ROLE'; payload: string }
  | { type: 'SET_MIX'; payload: MixEntry[] }
  | { type: 'SET_LEVEL'; payload: { index: number; level: Level } }
  | { type: 'SET_SCOPE'; payload: { index: number; scope: number } }
  | { type: 'SET_CUSTOM_HOURS'; payload: { index: number; hours: number | undefined } }
  | { type: 'REMOVE_ROLE'; payload: string }
  | { type: 'SET_HOURS_MULTIPLIER'; payload: number }
  | { type: 'SET_RISK_PCT'; payload: number }
  | { type: 'GO_STEP'; payload: 1 | 2 | 3 | 4 }
  | { type: 'ADD_CUSTOM_ROLE'; payload: Role }
  | { type: 'RESET' }
```

- [ ] **Step 2: Create data.ts**

```typescript
// src/modules/takam-calculator/data.ts
import type { Role } from './types'

export const VAT = 1.17
export const HOURS_PER_MONTH = 176
export const ALL_LEVELS = ['a', 'b', 'c', 'd'] as const
export const LEVEL_LABELS: Record<string, string> = { a: 'א', b: 'ב', c: 'ג', d: 'ד' }

export const CATS = ['הכל', 'ניהול', 'פיתוח', 'דאטה ובינה', 'תשתיות', 'תמיכה', 'ERP/SAP', 'ארכיטקטורה']
export const CAT_ICONS: Record<string, string> = {
  'ניהול': '📋', 'פיתוח': '💻', 'דאטה ובינה': '📊',
  'תשתיות': '🔧', 'תמיכה': '🤝', 'ERP/SAP': '🏢', 'ארכיטקטורה': '🏗️'
}
export const TEAL_SHADES = ['#0d9488','#14b8a6','#2dd4bf','#5eead4','#99f6e4','#ccfbf1']

export const ROLES_DATA: Role[] = [
  {id:'1.1', name:'אחראי תחום פיתוח ואפליקציות', cat:'ניהול',       rates:{b:202,c:249},              desc:'אחראי על ניהול צוות פיתוח ואפליקציות. מתאם בין דרישות עסקיות לפיתוח טכני.'},
  {id:'1.2', name:'אחראי תחום פיתוח ותשתיות',   cat:'ניהול',       rates:{b:207,c:243},              desc:'אחראי על ניהול צוות פיתוח ותשתיות. מתאם פיתוח תוכנה עם צרכי תשתית.'},
  {id:'1.3', name:'אחראי תפעול / הטמעה',         cat:'ניהול',       rates:{b:185,c:211},              desc:'מוביל תהליכי תפעול והטמעה של מערכות בארגון.'},
  {id:'1.5', name:'אחראי מתודולוגיה/אינטגרציה', cat:'ניהול',       rates:{b:191,c:217},              desc:'מומחה בתהליכי עבודה, מתודולוגיות ואינטגרציה בין מערכות.'},
  {id:'1.6', name:'קצין ניהול פרויקטים PMO',     cat:'ניהול',       rates:{a:151,b:202,c:232},        desc:'אחראי על תהליכי PMO, תכנון, מעקב ובקרה על פרויקטים.'},
  {id:'2.1', name:'אחראי פרויקט',                cat:'פיתוח',      rates:{b:219,c:284},              desc:'מוביל פרויקט מקצה לקצה — תכנון, לוחות זמנים, תקציב וסיכונים.'},
  {id:'2.2', name:'מנחת מערכות',                 cat:'פיתוח',      rates:{a:151,b:174,c:218,d:240},  desc:'מנתח דרישות, מגדיר מפרטים פונקציונליים, מתאם בין לקוח לפיתוח.'},
  {id:'2.3', name:'מפתח תוכנה',                  cat:'פיתוח',      rates:{a:146,b:192,c:229,d:266},  desc:'מפתח קוד, בונה מודולים, אחראי על איכות הקוד ואינטגרציה.'},
  {id:'2.4', name:'בודק תוכנה / QA',             cat:'פיתוח',      rates:{a:99,b:128,c:170,d:184},   desc:'בודק מערכות, כותב תסריטי בדיקה, מאתר ומתעד באגים.'},
  {id:'2.5', name:'מידען / עורך תוכן',           cat:'פיתוח',      rates:{a:76,b:93,c:110},          desc:'מנהל מידע ותוכן דיגיטלי, אחראי על ארגון ידע ותיעוד.'},
  {id:'2.6', name:'אפיון UX/UI',                 cat:'פיתוח',      rates:{a:142,b:169,c:201,d:235},  desc:'מעצב חוויית משתמש וממשקים (UX/UI), בונה אב-טיפוס ומבצע בדיקות שמישות.'},
  {id:'2.7', name:'אנליטיקה של הנתונים',         cat:'דאטה ובינה', rates:{a:150,b:162,c:189},        desc:'מנתח נתונים, בונה דוחות ודשבורדים, תומך בקבלת החלטות מבוססת-נתונים.'},
  {id:'2.8', name:'פיתוח וייישום פלטפורמה',      cat:'פיתוח',      rates:{b:191,c:224},              desc:'מטמיע ומפתח פלטפורמות טכנולוגיות (CRM, ERP, BI וכו׳).'},
  {id:'2.9', name:'DevOps',                       cat:'פיתוח',      rates:{a:185,b:232,c:280},        desc:'מבצע אוטומציה של תהליכי פיתוח, CI/CD, ניהול תשתיות ו-containerization.'},
  {id:'2.11',name:'מדע הנתונים',                 cat:'דאטה ובינה', rates:{b:272,c:304,d:342},        desc:'מפתח מודלים של ML/AI, עובד עם נתונים גדולים לצורך חיזוי והסקה.'},
  {id:'2.12',name:'הנדסת נתונים',                cat:'דאטה ובינה', rates:{a:193,b:209,c:248,d:280},  desc:'בונה pipelines לנתונים, מנהל data warehouses ומאגרי נתונים גדולים.'},
  {id:'2.13',name:'ניהול מוצר',                  cat:'פיתוח',      rates:{b:220,c:269,d:294},        desc:'מגדיר אסטרטגיית מוצר, עדיפויות ו-roadmap בשיתוף צוות הפיתוח.'},
  {id:'3.1', name:'איש תקשורת ורשתות',           cat:'תשתיות',     rates:{a:153,b:174,c:196,d:229},  desc:'מתקין ומתחזק רשתות תקשורת, ניתוב, firewall ותקשורת בין-אתרית.'},
  {id:'3.2', name:'טכנאי ציוד מחשבים',           cat:'תשתיות',     rates:{a:79,b:98,c:142},          desc:'מתקין ומתחזק ציוד קצה — מחשבים, מדפסות, ציוד היקפי.'},
  {id:'3.3', name:'איש צוות סיסטם',              cat:'תשתיות',     rates:{a:164,b:183,c:221},        desc:'מנהל שרתים, מערכות הפעלה ותשתית IT כוללת.'},
  {id:'3.4', name:'מנהל בסיס נתונים DBA',        cat:'תשתיות',     rates:{a:149,b:184,c:219,d:233},  desc:'מנהל בסיסי נתונים — ביצועים, גיבוי, אבטחה, תחזוקה.'},
  {id:'3.7', name:'בקרת מערכות שליטה',           cat:'תשתיות',     rates:{a:95,b:128,c:147},         desc:'מפעיל מערכות בקרה תעשייתיות ו-SCADA.'},
  {id:'3.8', name:'מיישם הגנת סייבר',            cat:'תשתיות',     rates:{a:124,b:204,c:246},        desc:'מיישם פתרונות הגנת סייבר — SIEM, EDR, מניעת חדירה.'},
  {id:'3.9', name:'תפעול תשתיית ענן',            cat:'תשתיות',     rates:{a:161,b:201,c:242},        desc:'מנהל תשתיות ענן (AWS/Azure/GCP) — provisioning, ניטור, עלויות.'},
  {id:'4.1', name:'נאמן מחשוב / רפרנט',          cat:'תמיכה',      rates:{a:89,b:120,c:133},         desc:'נאמן מחשוב ברמת יחידה — ממשק ראשון לתמיכה טכנית.'},
  {id:'4.2', name:'איש סיוע ותמיכה',             cat:'תמיכה',      rates:{a:77,b:89,c:134},          desc:'מספק תמיכה ראשונית למשתמשי קצה — help desk.'},
  {id:'4.3', name:'מדריך / מטמיע',               cat:'תמיכה',      rates:{a:81,b:95,c:143},          desc:'מדריך ומטמיע מערכות אצל משתמשי קצה.'},
  {id:'4.4', name:'מפעיל / פקיד ביצוע',          cat:'תמיכה',      rates:{a:66,b:78},                desc:'מפעיל מערכות ומבצע עבודות ביצוע שגרתיות.'},
  {id:'5.1', name:'מיישם SAP בסביבת ERP',        cat:'ERP/SAP',    rates:{a:183,b:237,c:286,d:314},  desc:'מיישם ומתפעל מודולי SAP בסביבת ERP ממשלתית.'},
  {id:'5.2', name:'איש תשתיות SAP/ERP',          cat:'ERP/SAP',    rates:{a:182,b:231,c:293},        desc:'מנהל תשתיות טכניות של מערכות SAP/ERP.'},
  {id:'6.1', name:'אחראי מערכות המידע',          cat:'ארכיטקטורה', rates:{b:284,c:323,d:327},        desc:'אחראי כולל על מערכות המידע הארגוניות — אסטרטגיה ותפעול.'},
  {id:'6.2', name:'ארכיטקט ראשי',                cat:'ארכיטקטורה', rates:{a:252,b:311,c:327},        desc:'מגדיר ארכיטקטורה טכנית כוללת למערכות ה-IT.'},
  {id:'6.4', name:'מומחה טכנולוגיות הגנת סייבר', cat:'ארכיטקטורה', rates:{b:306,c:358},              desc:'מומחה בטכנולוגיות הגנת סייבר — כלים, פרוטוקולים, הגנה אקטיבית.'},
  {id:'6.5', name:'מומחה מתודולוגיות הגנת סייבר',cat:'ארכיטקטורה', rates:{b:306,c:358},              desc:'מומחה במתודולוגיות ותהליכי הגנת סייבר.'},
  {id:'6.6', name:'חוקר סייבר',                  cat:'ארכיטקטורה', rates:{a:217,b:306,c:358,d:423},  desc:'חוקר איומי סייבר, מנתח מתקפות, מבצע בדיקות חדירה.'},
  {id:'6.7', name:'ארכיטקט פתרונות',             cat:'ארכיטקטורה', rates:{a:275,b:340,c:358},        desc:'מגדיר ארכיטקטורת פתרונות עבור פרויקטים ספציפיים.'},
]
```

- [ ] **Step 3: Commit**

```bash
git add src/modules/takam-calculator/types.ts src/modules/takam-calculator/data.ts
git commit -m "feat(takam): types and roles data"
```

---

## Task 2: Calculation Functions (TDD)

**Files:**
- Create: `src/modules/takam-calculator/calc.ts`
- Create: `src/test/modules/takam-calculator/calc.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
// src/test/modules/takam-calculator/calc.test.ts
import { describe, it, expect } from 'vitest'
import { calcRoleMonthlyCost, calcTotalCost, fmtCurrency } from '../../../modules/takam-calculator/calc'
import { ROLES_DATA } from '../../../modules/takam-calculator/data'

describe('calcRoleMonthlyCost', () => {
  it('returns 0 when role not found', () => {
    const result = calcRoleMonthlyCost({ id: 'NONE', level: 'b', scope: 100 }, ROLES_DATA, 1)
    expect(result).toBe(0)
  })

  it('returns 0 when level not in role rates', () => {
    // Role 1.1 has no level 'a'
    const result = calcRoleMonthlyCost({ id: '1.1', level: 'a', scope: 100 }, ROLES_DATA, 1)
    expect(result).toBe(0)
  })

  it('calculates full-time developer cost correctly', () => {
    // role 2.3 mפתח תוכנה, level b = 192, 100% scope = 176h, *1.17 VAT
    // 192 * 176 * 1.17 = 39,559.68 → rounded = 39560
    const result = calcRoleMonthlyCost({ id: '2.3', level: 'b', scope: 100 }, ROLES_DATA, 1)
    expect(result).toBe(Math.round(192 * 176 * 1.17))
  })

  it('calculates 50% scope correctly', () => {
    // scope 50% → 88 hours
    const result = calcRoleMonthlyCost({ id: '2.3', level: 'b', scope: 50 }, ROLES_DATA, 1)
    expect(result).toBe(Math.round(192 * 88 * 1.17))
  })

  it('uses customHours when provided, ignoring scope', () => {
    const result = calcRoleMonthlyCost({ id: '2.3', level: 'b', scope: 100, customHours: 100 }, ROLES_DATA, 1)
    expect(result).toBe(Math.round(192 * 100 * 1.17))
  })

  it('applies hoursMultiplier to non-custom hours', () => {
    const result = calcRoleMonthlyCost({ id: '2.3', level: 'b', scope: 100 }, ROLES_DATA, 1.5)
    const baseHours = Math.round(176 * 100 / 100)
    const adjustedHours = Math.round(baseHours * 1.5)
    expect(result).toBe(Math.round(192 * adjustedHours * 1.17))
  })
})

describe('calcTotalCost', () => {
  it('returns zeros for empty mix', () => {
    const result = calcTotalCost([], 12, false, 30, ROLES_DATA, 1)
    expect(result.gross).toBe(0)
    expect(result.net).toBe(0)
    expect(result.matching).toBe(0)
    expect(result.monthlyPerRole).toEqual([])
  })

  it('calculates gross = monthly * months', () => {
    const mix = [{ id: '2.3', level: 'b' as const, scope: 100 }]
    const monthly = Math.round(192 * 176 * 1.17)
    const result = calcTotalCost(mix, 12, false, 30, ROLES_DATA, 1)
    expect(result.gross).toBe(monthly * 12)
    expect(result.net).toBe(monthly * 12)
  })

  it('subtracts matching from gross', () => {
    const mix = [{ id: '2.3', level: 'b' as const, scope: 100 }]
    const monthly = Math.round(192 * 176 * 1.17)
    const gross = monthly * 12
    const result = calcTotalCost(mix, 12, true, 30, ROLES_DATA, 1)
    expect(result.matching).toBe(Math.round(gross * 0.30))
    expect(result.net).toBe(gross - Math.round(gross * 0.30))
  })
})

describe('fmtCurrency', () => {
  it('formats with Hebrew locale when compact=false', () => {
    expect(fmtCurrency(1234)).toContain('₪')
  })

  it('formats millions with M suffix', () => {
    expect(fmtCurrency(1_500_000, true)).toBe('₪1.5M')
  })

  it('formats thousands with K suffix', () => {
    expect(fmtCurrency(50_000, true)).toBe('₪50K')
  })

  it('formats small amounts without suffix', () => {
    expect(fmtCurrency(500, true)).toContain('₪')
    expect(fmtCurrency(500, true)).not.toContain('K')
  })
})
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
cd digitek-platform && npx vitest run src/test/modules/takam-calculator/calc.test.ts
```
Expected: FAIL — `Cannot find module '../../../modules/takam-calculator/calc'`

- [ ] **Step 3: Create calc.ts**

```typescript
// src/modules/takam-calculator/calc.ts
import { HOURS_PER_MONTH, VAT } from './data'
import type { MixEntry, Role } from './types'

export function calcRoleMonthlyCost(
  mixEntry: MixEntry,
  rolesData: Role[],
  hoursMultiplier: number
): number {
  const role = rolesData.find(r => r.id === mixEntry.id)
  if (!role) return 0
  const rate = role.rates[mixEntry.level]
  if (!rate) return 0
  const base = mixEntry.customHours ?? Math.round(HOURS_PER_MONTH * mixEntry.scope / 100)
  const hours = mixEntry.customHours ? base : Math.round(base * hoursMultiplier)
  return Math.round(rate * hours * VAT)
}

export function calcTotalCost(
  mix: MixEntry[],
  months: number,
  matchingOn: boolean,
  matchingPct: number,
  rolesData: Role[],
  hoursMultiplier: number
) {
  const monthlyPerRole = mix.map(m => calcRoleMonthlyCost(m, rolesData, hoursMultiplier))
  const grossMonthly = monthlyPerRole.reduce((s, v) => s + v, 0)
  const gross = grossMonthly * months
  const matching = matchingOn ? Math.round(gross * matchingPct / 100) : 0
  const net = gross - matching
  return { gross, matching, net, monthlyPerRole }
}

export function fmtCurrency(n: number, compact = false): string {
  if (compact) {
    if (n >= 1_000_000) return '₪' + (n / 1_000_000).toFixed(1) + 'M'
    if (n >= 1_000) return '₪' + Math.round(n / 1_000) + 'K'
  }
  return '₪' + n.toLocaleString('he-IL')
}
```

- [ ] **Step 4: Run tests — confirm all pass**

```bash
cd digitek-platform && npx vitest run src/test/modules/takam-calculator/calc.test.ts
```
Expected: All tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/takam-calculator/calc.ts src/test/modules/takam-calculator/calc.test.ts
git commit -m "feat(takam): calc functions with tests"
```

---

## Task 3: State Hook

**Files:**
- Create: `src/modules/takam-calculator/useCalculator.ts`

- [ ] **Step 1: Create useCalculator.ts**

```typescript
// src/modules/takam-calculator/useCalculator.ts
import { useReducer } from 'react'
import { ROLES_DATA } from './data'
import type { CalcState, CalcAction, Level } from './types'

export const INITIAL_STATE: CalcState = {
  project: { name: '', ministry: '' },
  period: 12,
  matchingOn: true,
  matchingPct: 30,
  selectedIds: new Set(),
  mix: [],
  hoursMultiplier: 1,
  riskPct: 18,
  currentStep: 1,
  rolesData: ROLES_DATA,
}

function reducer(state: CalcState, action: CalcAction): CalcState {
  switch (action.type) {
    case 'SET_PROJECT':
      return { ...state, project: action.payload }
    case 'SET_PERIOD':
      return { ...state, period: action.payload }
    case 'TOGGLE_MATCHING':
      return { ...state, matchingOn: !state.matchingOn }
    case 'SET_MATCHING_PCT':
      return { ...state, matchingPct: action.payload }
    case 'TOGGLE_ROLE': {
      const id = action.payload
      const newIds = new Set(state.selectedIds)
      if (newIds.has(id)) {
        newIds.delete(id)
        return {
          ...state,
          selectedIds: newIds,
          mix: state.mix.filter(m => m.id !== id),
        }
      } else {
        newIds.add(id)
        const role = state.rolesData.find(r => r.id === id)
        const defaultLevel = (Object.keys(role?.rates ?? {})[0] ?? 'b') as Level
        return {
          ...state,
          selectedIds: newIds,
          mix: [...state.mix, { id, level: defaultLevel, scope: 100 }],
        }
      }
    }
    case 'SET_LEVEL': {
      const mix = state.mix.map((m, i) =>
        i === action.payload.index ? { ...m, level: action.payload.level } : m
      )
      return { ...state, mix }
    }
    case 'SET_SCOPE': {
      const mix = state.mix.map((m, i) =>
        i === action.payload.index ? { ...m, scope: action.payload.scope } : m
      )
      return { ...state, mix }
    }
    case 'SET_CUSTOM_HOURS': {
      const mix = state.mix.map((m, i) =>
        i === action.payload.index ? { ...m, customHours: action.payload.hours } : m
      )
      return { ...state, mix }
    }
    case 'REMOVE_ROLE': {
      const newIds = new Set(state.selectedIds)
      newIds.delete(action.payload)
      return {
        ...state,
        selectedIds: newIds,
        mix: state.mix.filter(m => m.id !== action.payload),
      }
    }
    case 'SET_HOURS_MULTIPLIER':
      return { ...state, hoursMultiplier: action.payload }
    case 'SET_RISK_PCT':
      return { ...state, riskPct: action.payload }
    case 'GO_STEP':
      return { ...state, currentStep: action.payload }
    case 'ADD_CUSTOM_ROLE':
      return { ...state, rolesData: [...state.rolesData, action.payload] }
    case 'RESET':
      return { ...INITIAL_STATE, rolesData: ROLES_DATA }
    default:
      return state
  }
}

export function useCalculator() {
  return useReducer(reducer, INITIAL_STATE)
}
```

- [ ] **Step 2: Commit**

```bash
git add src/modules/takam-calculator/useCalculator.ts
git commit -m "feat(takam): useReducer state hook"
```

---

## Task 4: CSS Module

**Files:**
- Create: `src/modules/takam-calculator/TakamCalculator.module.css`

- [ ] **Step 1: Create the CSS module**

```css
/* src/modules/takam-calculator/TakamCalculator.module.css */

/* ─── WIZARD PROGRESS ─── */
.wizardProgress {
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  padding: 0 24px;
  overflow-x: auto;
}
.steps {
  display: flex;
  align-items: stretch;
  min-width: max-content;
}
.step {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 18px;
  cursor: pointer;
  border-bottom: 3px solid transparent;
  transition: all 0.2s;
  flex-shrink: 0;
}
.stepActive { border-bottom-color: var(--teal); }
.stepDone   { border-bottom-color: var(--green); cursor: pointer; }
.stepFuture { cursor: default; }
.stepNum {
  width: 26px; height: 26px;
  border-radius: 50%;
  border: 2px solid var(--border2);
  display: flex; align-items: center; justify-content: center;
  font-size: 12px; font-weight: 700; color: var(--text3);
  flex-shrink: 0; transition: all 0.2s;
}
.stepActive .stepNum { background: var(--teal); border-color: var(--teal); color: #fff; }
.stepDone .stepNum   { background: var(--green); border-color: var(--green); color: #fff; font-size: 13px; }
.stepInfo { display: flex; flex-direction: column; gap: 1px; }
.stepLabel { font-size: 10px; font-weight: 600; color: var(--text3); letter-spacing: 0.5px; }
.stepActive .stepLabel { color: var(--teal); font-weight: 700; }
.stepDone .stepLabel   { color: var(--green); }
.stepName { font-size: 13px; font-weight: 600; color: var(--text2); }
.stepActive .stepName { color: var(--text); font-weight: 700; }
.stepSep { color: var(--border2); font-size: 18px; padding: 0 2px; display: flex; align-items: center; }

/* ─── MAIN AREA ─── */
.main { max-width: 860px; margin: 0 auto; padding: 28px 20px 100px; }
.stepHeader { margin-bottom: 24px; }
.stepHeader h2 { font-size: 22px; font-weight: 800; color: var(--text); margin-bottom: 4px; }
.stepHeader p  { font-size: 14px; color: var(--text2); }

/* ─── SHARED COMPONENTS ─── */
.cardBox {
  background: var(--surface);
  border: 1.5px solid var(--border);
  border-radius: var(--radius);
  padding: 22px 24px;
  margin-bottom: 14px;
}
.field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
.field:last-child { margin-bottom: 0; }
.fieldLabel { font-size: 13px; font-weight: 600; color: var(--text2); }
.fieldSub   { font-size: 11px; color: var(--text3); margin-top: -3px; }
.fieldError { color: var(--red); font-size: 12px; margin-top: 4px; }
.input {
  width: 100%; background: var(--surface);
  border: 1.5px solid var(--border2); border-radius: 10px;
  padding: 10px 13px; font-size: 14px; font-family: inherit;
  color: var(--text); outline: none; transition: border-color 0.15s;
}
.input:focus { border-color: var(--teal); }

/* ─── SEGMENTED CONTROL ─── */
.seg {
  display: flex; background: #f1f5f9;
  border: 1.5px solid var(--border); border-radius: 10px;
  padding: 3px; gap: 2px;
}
.segBtn {
  flex: 1; text-align: center; padding: 8px 6px;
  border-radius: 7px; font-size: 13px; font-weight: 500;
  color: var(--text3); cursor: pointer; transition: all 0.15s;
  font-family: inherit; border: none; background: transparent; white-space: nowrap;
}
.segBtnOn {
  background: var(--surface); color: var(--teal); font-weight: 700;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08); border: 1px solid var(--teal-mid);
}

/* ─── TOGGLE ─── */
.toggleRow {
  display: flex; align-items: center; justify-content: space-between;
  background: var(--bg); border: 1.5px solid var(--border);
  border-radius: 10px; padding: 12px 15px;
}
.toggleInfo { display: flex; flex-direction: column; gap: 2px; }
.toggleName { font-size: 13px; font-weight: 600; color: var(--text); }
.toggleSub  { font-size: 11px; color: var(--text3); }
.sw {
  width: 44px; height: 24px; border-radius: 12px;
  background: var(--border2); cursor: pointer; position: relative;
  transition: background 0.2s; flex-shrink: 0; border: none;
}
.swOn { background: var(--teal); }
.sw::after {
  content: ''; position: absolute;
  width: 18px; height: 18px; background: #fff; border-radius: 50%;
  top: 3px; right: 3px; transition: transform 0.2s;
  box-shadow: 0 1px 4px rgba(0,0,0,0.2);
}
.swOn::after { transform: translateX(-20px); }

/* ─── NUM ROW ─── */
.numRow { display: flex; align-items: center; gap: 10px; }
.numInput {
  width: 80px; background: var(--surface);
  border: 1.5px solid var(--border2); border-radius: 10px;
  padding: 8px 10px; font-size: 14px; font-family: inherit;
  color: var(--text); outline: none; text-align: center; transition: border-color 0.15s;
}
.numInput:focus { border-color: var(--teal); }

/* ─── SETUP GRID ─── */
.setupGrid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }

/* ─── NAV ROW ─── */
.navRow {
  display: flex; align-items: center; gap: 10px;
  margin-top: 28px; flex-wrap: wrap;
}
.navSpacer { flex: 1; }
.btn {
  padding: 11px 24px; border-radius: 10px;
  font-size: 14px; font-weight: 700; cursor: pointer;
  border: none; font-family: inherit; transition: all 0.15s; white-space: nowrap;
}
.btnPrimary {
  background: var(--teal); color: #fff;
  box-shadow: 0 4px 12px rgba(13,148,136,0.3);
}
.btnPrimary:hover { background: var(--teal2); transform: translateY(-1px); }
.btnPrimary:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
.btnBack {
  padding: 10px 18px; border-radius: 10px;
  font-size: 14px; font-weight: 600; cursor: pointer;
  border: 1.5px solid var(--border2); background: var(--surface);
  color: var(--text2); font-family: inherit; transition: all 0.15s;
}
.btnBack:hover { border-color: var(--teal); color: var(--teal); }

/* ─── ROLE PICKER ─── */
.catPillsRow { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
.catPill {
  padding: 6px 14px; border-radius: 20px; font-size: 12px; font-weight: 600;
  color: var(--text2); background: var(--surface);
  border: 1.5px solid var(--border); cursor: pointer; transition: all 0.15s;
  font-family: inherit;
}
.catPillOn { background: var(--teal-pale); border-color: var(--teal); color: var(--teal); }
.rolesGrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px; }
.roleCard {
  background: var(--surface); border: 1.5px solid var(--border);
  border-radius: var(--radius); padding: 14px; cursor: pointer;
  transition: border-color 0.18s, background 0.18s, transform 0.18s, box-shadow 0.18s;
  display: flex; flex-direction: column; gap: 6px;
}
.roleCard:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(13,148,136,0.12); }
.roleCardSelected { border-color: var(--teal); background: var(--teal-pale); }
.roleCardTop { display: flex; align-items: flex-start; gap: 6px; }
.roleCheckbox {
  width: 18px; height: 18px; border-radius: 5px;
  border: 2px solid var(--border2); background: var(--surface);
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0; font-size: 11px; transition: all 0.15s;
}
.roleCardSelected .roleCheckbox { background: var(--teal); border-color: var(--teal); color: #fff; }
.roleName { font-size: 13px; font-weight: 600; color: var(--text); flex: 1; }
.roleCat  { font-size: 11px; color: var(--text3); }
.rolePriceRange { font-size: 11px; color: var(--teal); font-weight: 600; }
.roleInfoBtn {
  width: 15px; height: 15px; border-radius: 50%;
  border: 1px solid var(--border2); background: transparent;
  color: var(--text3); font-size: 9px; font-weight: 700; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  line-height: 1; flex-shrink: 0; padding: 0; transition: all 0.15s;
}
.roleInfoBtn:hover { border-color: var(--teal); background: var(--teal-pale); color: var(--teal); }
.selectedBar {
  position: sticky; bottom: 0; background: var(--navy); color: #fff;
  padding: 14px 24px; display: flex; align-items: center; gap: 14px;
  border-radius: var(--radius) var(--radius) 0 0; margin: 0 -20px;
}
.selectedBarText { font-size: 14px; font-weight: 600; flex: 1; }
.customRoleWrap { margin-top: 24px; }
.customRoleToggleBtn {
  background: none; border: 1.5px dashed var(--border2); border-radius: var(--radius);
  padding: 12px 18px; font-size: 13px; font-weight: 600; color: var(--text2);
  cursor: pointer; font-family: inherit; width: 100%; text-align: right; transition: all 0.15s;
}
.customRoleToggleBtn:hover { border-color: var(--teal); color: var(--teal); }
.customRoleForm {
  background: var(--surface); border: 1.5px solid var(--border);
  border-radius: var(--radius); padding: 20px; margin-top: 10px;
  display: flex; flex-direction: column; gap: 14px;
}
.ratesGrid { display: grid; grid-template-columns: repeat(4,1fr); gap: 8px; }
.rateField { display: flex; flex-direction: column; gap: 4px; }
.rateFieldLabel { font-size: 11px; font-weight: 600; color: var(--text3); }

/* ─── MIX PANEL ─── */
.mixSummaryBar {
  background: var(--navy); color: #fff; border-radius: var(--radius);
  padding: 18px 22px; display: flex; align-items: center; gap: 20px;
  margin-bottom: 20px; flex-wrap: wrap;
}
.mixSummaryItem { display: flex; flex-direction: column; gap: 2px; }
.mixSummaryLabel { font-size: 11px; color: rgba(255,255,255,0.45); }
.mixSummaryValue { font-size: 20px; font-weight: 800; color: #fff; }
.hoursAdjustRow {
  display: flex; align-items: center; gap: 10px; margin-top: 8px;
}
.hoursAdjustBtn {
  width: 30px; height: 30px; border-radius: 8px;
  border: 1.5px solid rgba(255,255,255,0.2); background: transparent;
  color: #fff; font-size: 16px; font-weight: 700; cursor: pointer;
  display: flex; align-items: center; justify-content: center; transition: all 0.15s;
}
.hoursAdjustBtn:hover { background: rgba(255,255,255,0.1); }
.hoursPct { font-size: 12px; color: rgba(255,255,255,0.45); }
.mixRoleCard {
  background: var(--surface); border: 1.5px solid var(--border);
  border-radius: var(--radius); padding: 18px; margin-bottom: 12px;
  transition: box-shadow 0.2s;
}
.mixRoleHeader { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.mixRoleName { font-size: 15px; font-weight: 700; color: var(--text); }
.mixRemoveBtn {
  background: none; border: none; color: var(--text3); font-size: 18px;
  cursor: pointer; padding: 4px; line-height: 1; transition: color 0.15s;
}
.mixRemoveBtn:hover { color: var(--red); }
.levelBtns { display: flex; gap: 6px; margin-bottom: 10px; }
.levelBtn {
  padding: 6px 14px; border-radius: 8px;
  border: 1.5px solid var(--border2); background: var(--surface);
  font-size: 13px; font-weight: 600; color: var(--text2);
  cursor: pointer; font-family: inherit; transition: all 0.15s;
}
.levelBtnOn { background: var(--teal); border-color: var(--teal); color: #fff; }
.levelBtnDisabled { opacity: 0.3; cursor: not-allowed; }
.scopeRow { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.scopeVal { font-size: 13px; font-weight: 700; color: var(--teal); min-width: 40px; }
.slider { flex: 1; accent-color: var(--teal); }
.rateRow {
  display: flex; gap: 12px; background: var(--bg);
  border-radius: 10px; padding: 12px; flex-wrap: wrap;
}
.rateItem { display: flex; flex-direction: column; gap: 2px; }
.rateLabel { font-size: 11px; color: var(--text3); }
.rateVal   { font-size: 13px; font-weight: 700; color: var(--text); }

/* ─── RESULTS ─── */
.kpiRow {
  display: grid; grid-template-columns: repeat(3,1fr);
  gap: 12px; margin-bottom: 20px;
}
.kpi {
  background: var(--surface); border: 1.5px solid var(--border);
  border-radius: var(--radius); padding: 18px; text-align: center;
  transition: all 0.2s;
}
.kpiHighlighted {
  background: var(--navy); border-color: var(--navy); color: #fff;
}
.kpiPeriod { font-size: 12px; color: var(--text3); margin-bottom: 6px; }
.kpiHighlighted .kpiPeriod { color: rgba(255,255,255,0.5); }
.kpiTotal { font-size: 22px; font-weight: 800; }
.kpiLabel { font-size: 11px; color: var(--text3); margin-top: 4px; }
.kpiHighlighted .kpiLabel { color: rgba(255,255,255,0.45); }
.kpiGross { font-size: 11px; color: var(--text3); margin-top: 2px; }
.kpiHighlighted .kpiGross { color: rgba(255,255,255,0.35); }
.resultsGrid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
.breakdownTable { width: 100%; border-collapse: collapse; font-size: 13px; }
.breakdownTable th {
  text-align: right; padding: 10px 12px;
  background: var(--bg); border-bottom: 2px solid var(--border);
  font-size: 11px; font-weight: 700; color: var(--text2); letter-spacing: 0.3px;
}
.breakdownTable td { padding: 10px 12px; border-bottom: 1px solid var(--border); }
.breakdownTable tr.totalRow td { font-weight: 700; background: var(--teal-pale); }
.costVal { text-align: left !important; font-weight: 700; }
.barChart { display: flex; flex-direction: column; gap: 10px; }
.barRow { display: flex; align-items: center; gap: 10px; }
.barName { width: 130px; color: var(--text2); text-align: right; flex-shrink: 0; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.barTrack { flex: 1; height: 10px; background: var(--bg); border-radius: 5px; overflow: hidden; }
.barFill  { height: 100%; border-radius: 5px; transition: width 0.5s ease; }
.barVal   { width: 68px; text-align: left; font-weight: 700; color: var(--text); font-size: 12px; flex-shrink: 0; }
.riskBox {
  background: var(--surface); border: 1.5px solid var(--border);
  border-radius: var(--radius); padding: 18px 20px; margin-bottom: 16px;
}
.riskHeader { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.riskTitle { font-size: 14px; font-weight: 700; color: var(--text); }
.riskBadge { background: var(--amber); color: #fff; border-radius: 20px; padding: 3px 10px; font-size: 12px; font-weight: 700; }
.riskBadgeZero { background: var(--border2); color: var(--text2); }
.riskTotals { display: flex; flex-direction: column; gap: 6px; margin-top: 12px; }
.riskTotalItem { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: var(--bg); border-radius: 8px; }
.riskTotalLabel { font-size: 12px; color: var(--text2); }
.riskTotalVal { font-size: 14px; font-weight: 700; }
.riskTotalValHighlight { color: var(--teal); font-size: 16px; font-weight: 800; }
.actionsRow { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
.matchingNote {
  background: var(--teal-pale); border: 1px solid var(--teal-mid);
  border-radius: 9px; padding: 12px 16px; font-size: 13px; color: #134e4a;
  margin-bottom: 16px; display: flex; align-items: center; gap: 8px;
}
.customWarnBtn {
  background: none; border: none; cursor: pointer;
  font-size: 13px; padding: 0 3px; vertical-align: middle;
}
.editHoursBtn {
  background: none; border: none; cursor: pointer;
  font-size: 11px; color: var(--text3); padding: 0 2px; transition: color 0.15s;
}
.editHoursBtn:hover { color: var(--teal); }
.hoursEditRow { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.stepBadge {
  background: rgba(13,148,136,0.15); border: 1px solid rgba(20,184,166,0.3);
  border-radius: 20px; padding: 4px 12px; font-size: 11px; font-weight: 600;
  color: var(--teal); margin-right: auto;
}
.infoTooltip {
  position: fixed; background: #0f172a; color: #e2e8f0;
  border-radius: 10px; padding: 12px 16px; max-width: 260px;
  font-size: 13px; z-index: 500; box-shadow: 0 4px 20px rgba(0,0,0,0.4);
  line-height: 1.6; pointer-events: none;
}
.toast {
  position: fixed; bottom: 80px; left: 50%; transform: translateX(-50%) translateY(0);
  background: var(--navy); color: #fff; padding: 10px 20px;
  border-radius: 10px; font-size: 13px; font-weight: 600; z-index: 999;
}
.customRowHighlight { background: #fffbeb; }

@media (max-width: 600px) {
  .kpiRow { grid-template-columns: 1fr; }
  .resultsGrid { grid-template-columns: 1fr; }
  .setupGrid { grid-template-columns: 1fr; }
}

@media print {
  .wizardProgress, .navRow, .actionsRow { display: none !important; }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/modules/takam-calculator/TakamCalculator.module.css
git commit -m "feat(takam): CSS module"
```

---

## Task 5: Step 1 — Project Setup

**Files:**
- Create: `src/modules/takam-calculator/Step1Setup.tsx`

- [ ] **Step 1: Create Step1Setup.tsx**

```tsx
// src/modules/takam-calculator/Step1Setup.tsx
import { useState } from 'react'
import type { CalcState, CalcAction } from './types'
import s from './TakamCalculator.module.css'

interface Props {
  state: CalcState
  dispatch: React.Dispatch<CalcAction>
}

const PERIOD_LABELS: Record<number, string> = { 6: '6 חודשים', 12: 'שנה', 24: 'שנתיים' }

export function Step1Setup({ state, dispatch }: Props) {
  const [nameError, setNameError] = useState(false)

  function proceed() {
    if (!state.project.name.trim()) {
      setNameError(true)
      return
    }
    setNameError(false)
    dispatch({ type: 'GO_STEP', payload: 2 })
  }

  return (
    <div>
      <div className={s.stepHeader}>
        <h2>הגדרת פרויקט</h2>
        <p>מלא את פרטי הפרויקט לפני שמתחילים לבחור תפקידים</p>
      </div>

      <div className={s.cardBox}>
        <div className={s.field}>
          <label className={s.fieldLabel}>שם הפרויקט *</label>
          <input
            className={s.input}
            placeholder="לדוגמה: פרויקט דיגיטציה 2025"
            value={state.project.name}
            onChange={e => {
              dispatch({ type: 'SET_PROJECT', payload: { ...state.project, name: e.target.value } })
              if (e.target.value.trim()) setNameError(false)
            }}
            onKeyDown={e => e.key === 'Enter' && proceed()}
          />
          {nameError && <span className={s.fieldError}>שם פרויקט הוא שדה חובה</span>}
        </div>
        <div className={s.field}>
          <label className={s.fieldLabel}>משרד / גוף מזמין</label>
          <input
            className={s.input}
            placeholder="לדוגמה: משרד הפנים"
            value={state.project.ministry}
            onChange={e => dispatch({ type: 'SET_PROJECT', payload: { ...state.project, ministry: e.target.value } })}
          />
        </div>
      </div>

      <div className={s.cardBox}>
        <div className={s.field}>
          <label className={s.fieldLabel}>תקופת התקשרות</label>
          <div className={s.seg} id="periodSeg">
            {([6, 12, 24] as const).map(p => (
              <button
                key={p}
                className={`${s.segBtn} ${state.period === p ? s.segBtnOn : ''}`}
                onClick={() => dispatch({ type: 'SET_PERIOD', payload: p })}
              >
                {PERIOD_LABELS[p]}
              </button>
            ))}
          </div>
        </div>

        <div className={s.field} style={{ marginTop: 14 }}>
          <div className={s.toggleRow}>
            <div className={s.toggleInfo}>
              <span className={s.toggleName}>מאצ'ינג ממשלתי</span>
              <span className={s.toggleSub}>כולל חיסכון ממאצ'ינג בחישוב</span>
            </div>
            <button
              className={`${s.sw} ${state.matchingOn ? s.swOn : ''}`}
              onClick={() => dispatch({ type: 'TOGGLE_MATCHING' })}
              aria-label="toggle matching"
            />
          </div>
        </div>

        {state.matchingOn && (
          <div className={s.field}>
            <label className={s.fieldLabel}>אחוז מאצ'ינג</label>
            <div className={s.numRow}>
              <input
                type="number"
                className={s.numInput}
                min={1} max={100}
                value={state.matchingPct}
                onChange={e => dispatch({ type: 'SET_MATCHING_PCT', payload: Math.min(100, Math.max(1, +e.target.value || 30)) })}
              />
              <span style={{ fontSize: 13, color: 'var(--text2)' }}>%</span>
            </div>
          </div>
        )}
      </div>

      <div className={s.navRow}>
        <span className={s.stepBadge}>שלב 1 מתוך 4</span>
        <div className={s.navSpacer} />
        <button className={`${s.btn} ${s.btnPrimary}`} onClick={proceed}>
          בחר תפקידים ←
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/modules/takam-calculator/Step1Setup.tsx
git commit -m "feat(takam): Step 1 — project setup"
```

---

## Task 6: Step 2 — Role Picker

**Files:**
- Create: `src/modules/takam-calculator/Step2Roles.tsx`

- [ ] **Step 1: Create Step2Roles.tsx**

```tsx
// src/modules/takam-calculator/Step2Roles.tsx
import { useState } from 'react'
import type { CalcState, CalcAction, Role } from './types'
import { CATS, CAT_ICONS } from './data'
import s from './TakamCalculator.module.css'

interface Props {
  state: CalcState
  dispatch: React.Dispatch<CalcAction>
}

interface TooltipState { visible: boolean; text: string; x: number; y: number }

function getRateRange(role: Role): string {
  const vals = Object.values(role.rates).filter(Boolean) as number[]
  if (!vals.length) return ''
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  return min === max ? `₪${min}/שע׳` : `₪${min}–${max}/שע׳`
}

export function Step2Roles({ state, dispatch }: Props) {
  const [activeCat, setActiveCat] = useState('הכל')
  const [tooltip, setTooltip] = useState<TooltipState>({ visible: false, text: '', x: 0, y: 0 })
  const [showCustomForm, setShowCustomForm] = useState(false)
  const [customName, setCustomName] = useState('')
  const [customCat, setCustomCat] = useState('פיתוח')
  const [customRates, setCustomRates] = useState({ a: '', b: '', c: '', d: '' })

  const filtered = state.rolesData.filter(r =>
    activeCat === 'הכל' || r.cat === activeCat
  )

  function showInfo(e: React.MouseEvent, role: Role) {
    e.stopPropagation()
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    setTooltip({ visible: true, text: role.desc, x: rect.left, y: rect.bottom + 6 })
  }

  function hideInfo() {
    setTooltip(t => ({ ...t, visible: false }))
  }

  function addCustomRole() {
    if (!customName.trim()) return
    const rates: Partial<Record<string, number>> = {}
    if (customRates.a && +customRates.a > 0) rates['a'] = +customRates.a
    if (customRates.b && +customRates.b > 0) rates['b'] = +customRates.b
    if (customRates.c && +customRates.c > 0) rates['c'] = +customRates.c
    if (customRates.d && +customRates.d > 0) rates['d'] = +customRates.d
    if (!Object.keys(rates).length) return

    const id = 'custom-' + Date.now()
    const newRole: Role = {
      id, name: customName.trim(), cat: customCat,
      rates: rates as Role['rates'],
      desc: 'תפקיד מותאם אישית — אינו חלק מהוראת התכ"ם',
      custom: true,
    }
    dispatch({ type: 'ADD_CUSTOM_ROLE', payload: newRole })
    dispatch({ type: 'TOGGLE_ROLE', payload: id })
    setCustomName(''); setCustomRates({ a:'',b:'',c:'',d:'' }); setShowCustomForm(false)
  }

  function proceed() {
    if (state.mix.length === 0) return
    dispatch({ type: 'GO_STEP', payload: 3 })
  }

  return (
    <div onClick={hideInfo}>
      <div className={s.stepHeader}>
        <h2>בחירת תפקידים</h2>
        <p>בחר את התפקידים הרלוונטיים לפרויקט שלך</p>
      </div>

      <div className={s.catPillsRow}>
        {CATS.map(c => (
          <button
            key={c}
            className={`${s.catPill} ${activeCat === c ? s.catPillOn : ''}`}
            onClick={() => setActiveCat(c)}
          >
            {CAT_ICONS[c] ? `${CAT_ICONS[c]} ` : ''}{c}
          </button>
        ))}
      </div>

      <div className={s.rolesGrid}>
        {filtered.map(role => {
          const isSelected = state.selectedIds.has(role.id)
          return (
            <div
              key={role.id}
              className={`${s.roleCard} ${isSelected ? s.roleCardSelected : ''}`}
              onClick={() => dispatch({ type: 'TOGGLE_ROLE', payload: role.id })}
            >
              <div className={s.roleCardTop}>
                <div className={s.roleCheckbox}>{isSelected ? '✓' : ''}</div>
                <span className={s.roleName}>{role.name}</span>
                <button
                  className={s.roleInfoBtn}
                  onClick={e => showInfo(e, role)}
                  tabIndex={-1}
                >i</button>
              </div>
              <div className={s.roleCat}>{CAT_ICONS[role.cat] || ''} {role.cat}</div>
              <div className={s.rolePriceRange}>{getRateRange(role)}</div>
            </div>
          )
        })}
      </div>

      <div className={s.customRoleWrap}>
        <button className={s.customRoleToggleBtn} onClick={() => setShowCustomForm(v => !v)}>
          + הוסף תפקיד מותאם אישית
        </button>
        {showCustomForm && (
          <div className={s.customRoleForm}>
            <div className={s.field}>
              <label className={s.fieldLabel}>שם התפקיד</label>
              <input className={s.input} value={customName} onChange={e => setCustomName(e.target.value)} placeholder="לדוגמה: מנהל תוכן" />
            </div>
            <div className={s.field}>
              <label className={s.fieldLabel}>קטגוריה</label>
              <select className={s.input} value={customCat} onChange={e => setCustomCat(e.target.value)}>
                {CATS.filter(c => c !== 'הכל').map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className={s.field}>
              <label className={s.fieldLabel}>תעריפים לשעה (₪) — מלא לפחות רמה אחת</label>
              <div className={s.ratesGrid}>
                {(['a','b','c','d'] as const).map(lv => (
                  <div key={lv} className={s.rateField}>
                    <label className={s.rateFieldLabel}>רמה {lv.toUpperCase()}</label>
                    <input
                      type="number"
                      className={s.input}
                      placeholder="₪/שעה"
                      value={customRates[lv]}
                      onChange={e => setCustomRates(r => ({ ...r, [lv]: e.target.value }))}
                    />
                  </div>
                ))}
              </div>
            </div>
            <button className={`${s.btn} ${s.btnPrimary}`} onClick={addCustomRole}>הוסף תפקיד</button>
          </div>
        )}
      </div>

      {tooltip.visible && (
        <div
          className={s.infoTooltip}
          style={{ top: tooltip.y, left: tooltip.x }}
        >
          {tooltip.text}
        </div>
      )}

      <div className={s.navRow}>
        <button className={s.btnBack} onClick={() => dispatch({ type: 'GO_STEP', payload: 1 })}>→ חזור</button>
        <span className={s.stepBadge}>שלב 2 מתוך 4</span>
        <div className={s.navSpacer} />
        {state.mix.length > 0 && (
          <div className={s.selectedBar} style={{ position:'static', borderRadius: 10, margin: 0 }}>
            <span className={s.selectedBarText}>{state.mix.length} תפקידים נבחרו</span>
            <button className={`${s.btn} ${s.btnPrimary}`} onClick={proceed}>
              הגדרת רמות ←
            </button>
          </div>
        )}
        {state.mix.length === 0 && (
          <button className={`${s.btn} ${s.btnPrimary}`} disabled>בחר לפחות תפקיד אחד</button>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/modules/takam-calculator/Step2Roles.tsx
git commit -m "feat(takam): Step 2 — role picker"
```

---

## Task 7: Step 3 — Mix Configuration

**Files:**
- Create: `src/modules/takam-calculator/Step3Mix.tsx`

- [ ] **Step 1: Create Step3Mix.tsx**

```tsx
// src/modules/takam-calculator/Step3Mix.tsx
import { useState } from 'react'
import type { CalcState, CalcAction, Level } from './types'
import { ALL_LEVELS, LEVEL_LABELS, HOURS_PER_MONTH } from './data'
import { calcRoleMonthlyCost, fmtCurrency } from './calc'
import s from './TakamCalculator.module.css'

interface Props {
  state: CalcState
  dispatch: React.Dispatch<CalcAction>
}

export function Step3Mix({ state, dispatch }: Props) {
  const [editingHours, setEditingHours] = useState<number | null>(null)
  const [editHoursVal, setEditHoursVal] = useState('')

  const totalMonthly = state.mix.reduce(
    (sum, m) => sum + calcRoleMonthlyCost(m, state.rolesData, state.hoursMultiplier),
    0
  )
  const totalHours = state.mix.reduce((sum, m) => {
    const base = m.customHours ?? Math.round(HOURS_PER_MONTH * m.scope / 100)
    return sum + (m.customHours ? base : Math.round(base * state.hoursMultiplier))
  }, 0)
  const pct = Math.round(state.hoursMultiplier * 100)

  function adjustMultiplier(dir: 1 | -1) {
    const newVal = Math.max(0.5, Math.min(2.0, Math.round((state.hoursMultiplier + dir * 0.1) * 10) / 10))
    dispatch({ type: 'SET_HOURS_MULTIPLIER', payload: newVal })
  }

  function confirmCustomHours(i: number) {
    const v = parseInt(editHoursVal)
    dispatch({ type: 'SET_CUSTOM_HOURS', payload: { index: i, hours: v > 0 ? v : undefined } })
    setEditingHours(null)
  }

  if (state.mix.length === 0) {
    dispatch({ type: 'GO_STEP', payload: 2 })
    return null
  }

  return (
    <div>
      <div className={s.stepHeader}>
        <h2>הגדרת רמות ומשרות</h2>
        <p>קבע רמה וגודל משרה לכל תפקיד</p>
      </div>

      <div className={s.mixSummaryBar}>
        <div className={s.mixSummaryItem}>
          <span className={s.mixSummaryLabel}>עלות חודשית כוללת</span>
          <span className={s.mixSummaryValue}>{fmtCurrency(totalMonthly, true)}</span>
        </div>
        <div className={s.mixSummaryItem}>
          <span className={s.mixSummaryLabel}>שנתי (אומדן)</span>
          <span className={s.mixSummaryValue}>{fmtCurrency(totalMonthly * 12, true)}</span>
        </div>
        <div className={s.mixSummaryItem}>
          <span className={s.mixSummaryLabel}>שעות/חודש</span>
          <span className={s.mixSummaryValue}>{totalHours} שע׳</span>
          <div className={s.hoursAdjustRow}>
            <button className={s.hoursAdjustBtn} onClick={() => adjustMultiplier(-1)}>−</button>
            <span className={s.hoursPct} style={{
              color: pct === 100 ? 'rgba(255,255,255,0.45)' : pct > 100 ? '#86efac' : '#fca5a5'
            }}>
              {pct === 100 ? 'ברירת מחדל' : pct > 100 ? `+${pct-100}% מהבסיס` : `${pct-100}% מהבסיס`}
            </span>
            <button className={s.hoursAdjustBtn} onClick={() => adjustMultiplier(1)}>+</button>
          </div>
        </div>
      </div>

      {state.mix.map((m, i) => {
        const role = state.rolesData.find(r => r.id === m.id)
        if (!role) return null
        const monthly = calcRoleMonthlyCost(m, state.rolesData, state.hoursMultiplier)
        const rate = role.rates[m.level] ?? 0
        const baseHours = m.customHours ?? Math.round(HOURS_PER_MONTH * m.scope / 100)
        const hours = m.customHours ? baseHours : Math.round(baseHours * state.hoursMultiplier)

        return (
          <div key={m.id} className={s.mixRoleCard}>
            <div className={s.mixRoleHeader}>
              <span className={s.mixRoleName}>{role.name}</span>
              <button className={s.mixRemoveBtn} onClick={() => dispatch({ type: 'REMOVE_ROLE', payload: m.id })}>×</button>
            </div>

            <div className={s.levelBtns}>
              {ALL_LEVELS.map(lv => {
                const available = lv in role.rates
                return (
                  <button
                    key={lv}
                    className={`${s.levelBtn} ${m.level === lv ? s.levelBtnOn : ''} ${!available ? s.levelBtnDisabled : ''}`}
                    disabled={!available}
                    onClick={() => available && dispatch({ type: 'SET_LEVEL', payload: { index: i, level: lv as Level } })}
                  >
                    רמה {LEVEL_LABELS[lv]}
                  </button>
                )
              })}
            </div>

            <div className={s.scopeRow}>
              <input
                type="range" className={s.slider}
                min={10} max={100} step={10} value={m.scope}
                onChange={e => dispatch({ type: 'SET_SCOPE', payload: { index: i, scope: +e.target.value } })}
              />
              <span className={s.scopeVal}>{m.scope}%</span>
            </div>

            <div className={s.rateRow}>
              <div className={s.rateItem}>
                <span className={s.rateLabel}>תעריף שעתי</span>
                <span className={s.rateVal}>₪{rate}/שעה</span>
              </div>
              <div className={s.rateItem}>
                <span className={s.rateLabel}>שעות/חודש</span>
                {editingHours === i ? (
                  <div className={s.hoursEditRow}>
                    <input
                      type="number"
                      className={s.numInput}
                      style={{ width: 60 }}
                      value={editHoursVal}
                      onChange={e => setEditHoursVal(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && confirmCustomHours(i)}
                      autoFocus
                    />
                    <button className={`${s.btn} ${s.btnPrimary}`} style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => confirmCustomHours(i)}>✓</button>
                    <button className={s.btnBack} style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { dispatch({ type: 'SET_CUSTOM_HOURS', payload: { index: i, hours: undefined } }); setEditingHours(null) }}>×</button>
                  </div>
                ) : (
                  <span className={s.rateVal}>
                    {hours} שע׳
                    {m.customHours && <span style={{ fontSize: 10, color: 'var(--amber)', marginRight: 4 }}>מותאם</span>}
                    <button className={s.editHoursBtn} onClick={() => { setEditingHours(i); setEditHoursVal(String(hours)) }}>✏️</button>
                  </span>
                )}
              </div>
              <div className={s.rateItem}>
                <span className={s.rateLabel}>עלות חודשית (כולל מע"מ)</span>
                <span className={s.rateVal}>{fmtCurrency(monthly, true)}</span>
              </div>
              <div className={s.rateItem}>
                <span className={s.rateLabel}>עלות שנתית (אומדן)</span>
                <span className={s.rateVal}>{fmtCurrency(monthly * 12, true)}</span>
              </div>
            </div>
          </div>
        )
      })}

      <div className={s.navRow}>
        <button className={s.btnBack} onClick={() => dispatch({ type: 'GO_STEP', payload: 2 })}>→ חזור</button>
        <span className={s.stepBadge}>שלב 3 מתוך 4</span>
        <div className={s.navSpacer} />
        <button className={`${s.btn} ${s.btnPrimary}`} onClick={() => dispatch({ type: 'GO_STEP', payload: 4 })}>
          ראה תוצאות ←
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/modules/takam-calculator/Step3Mix.tsx
git commit -m "feat(takam): Step 3 — mix panel"
```

---

## Task 8: Step 4 — Results

**Files:**
- Create: `src/modules/takam-calculator/Step4Results.tsx`

- [ ] **Step 1: Create Step4Results.tsx**

```tsx
// src/modules/takam-calculator/Step4Results.tsx
import type { CalcState, CalcAction } from './types'
import { TEAL_SHADES, LEVEL_LABELS, HOURS_PER_MONTH } from './data'
import { calcTotalCost, fmtCurrency } from './calc'
import s from './TakamCalculator.module.css'

interface Props {
  state: CalcState
  dispatch: React.Dispatch<CalcAction>
}

const PERIOD_LABELS: Record<number, string> = { 6: '6 חודשים', 12: 'שנה', 24: 'שנתיים' }

function showToast(msg: string) {
  let t = document.getElementById('calcToast') as HTMLDivElement | null
  if (!t) {
    t = document.createElement('div')
    t.id = 'calcToast'
    t.style.cssText = 'position:fixed;bottom:80px;left:50%;transform:translateX(-50%) translateY(20px);background:var(--navy);color:#fff;padding:10px 20px;border-radius:10px;font-size:13px;font-weight:600;z-index:999;opacity:0;transition:all 0.25s;pointer-events:none'
    document.body.appendChild(t)
  }
  t.textContent = msg
  t.style.opacity = '1'
  t.style.transform = 'translateX(-50%) translateY(0)'
  setTimeout(() => {
    if (t) { t.style.opacity = '0'; t.style.transform = 'translateX(-50%) translateY(20px)' }
  }, 2500)
}

export function Step4Results({ state, dispatch }: Props) {
  const { mix, period, matchingOn, matchingPct, riskPct, rolesData, hoursMultiplier } = state

  const { gross, net, matching, monthlyPerRole } = calcTotalCost(mix, period, matchingOn, matchingPct, rolesData, hoursMultiplier)
  const riskAmt = Math.round(net * riskPct / 100)
  const totalWithRisk = net + riskAmt
  const totalAnnual = monthlyPerRole.reduce((s, v) => s + v, 0) * 12
  const maxAnnual = Math.max(...monthlyPerRole.map(v => v * 12), 1)

  function shareURL() {
    const roles = mix.map(m => `${m.id}:${m.level}:${m.scope}`).join(',')
    const hash = `v1|period=${period}|matching=${matchingOn ? 1 : 0}|pct=${matchingPct}|roles=${roles}`
    location.hash = encodeURIComponent(hash)
    navigator.clipboard.writeText(location.href).then(
      () => showToast('קישור הועתק ללוח ✓'),
      () => showToast('העתק את הכתובת מסרגל הכתובות')
    )
  }

  return (
    <div>
      <div className={s.stepHeader}>
        <h2>תוצאות החישוב</h2>
        <p>{mix.length} תפקידים · {PERIOD_LABELS[period]} · תעריף גג{matchingOn ? ` · מאצ'ינג ${matchingPct}%` : ''}</p>
      </div>

      {/* KPI Row */}
      <div className={s.kpiRow}>
        {([6, 12, 24] as const).map(p => {
          const { net: n } = calcTotalCost(mix, p, matchingOn, matchingPct, rolesData, hoursMultiplier)
          const ra = Math.round(n * riskPct / 100)
          const total = n + ra
          const isHL = p === period
          return (
            <div key={p} className={`${s.kpi} ${isHL ? s.kpiHighlighted : ''}`}>
              <div className={s.kpiPeriod}>{PERIOD_LABELS[p]}</div>
              <div className={s.kpiTotal}>{fmtCurrency(total, true)}</div>
              <div className={s.kpiLabel}>כולל {riskPct}% סיכון</div>
              {riskPct > 0 && <div className={s.kpiGross}>בסיס: {fmtCurrency(n, true)}</div>}
              {matchingOn && <div className={s.kpiGross}>ברוטו: {fmtCurrency(calcTotalCost(mix, p, false, 0, rolesData, hoursMultiplier).gross, true)}</div>}
            </div>
          )
        })}
      </div>

      {/* Matching note */}
      {matchingOn && (
        <div className={s.matchingNote}>
          ✅ מאצ'ינג {matchingPct}% — חיסכון של {fmtCurrency(matching, true)} לתקופה הנבחרת
        </div>
      )}

      {/* Risk box */}
      <div className={s.riskBox}>
        <div className={s.riskHeader}>
          <span className={s.riskTitle}>רזרבה לסיכון</span>
          <span className={`${s.riskBadge} ${riskPct === 0 ? s.riskBadgeZero : ''}`}>{riskPct}%</span>
        </div>
        <input
          type="range"
          className={s.slider}
          min={0} max={50} step={1}
          value={riskPct}
          onChange={e => dispatch({ type: 'SET_RISK_PCT', payload: +e.target.value })}
          style={{ width: '100%', accentColor: 'var(--amber)' }}
        />
        <div className={s.riskTotals}>
          {riskPct === 0 ? (
            <div className={s.riskTotalItem}>
              <span className={s.riskTotalLabel}>עלות כוללת ({PERIOD_LABELS[period]})</span>
              <span className={`${s.riskTotalVal} ${s.riskTotalValHighlight}`}>{fmtCurrency(net, true)}</span>
            </div>
          ) : (
            <>
              <div className={s.riskTotalItem}>
                <span className={s.riskTotalLabel}>עלות בסיס ({PERIOD_LABELS[period]})</span>
                <span className={s.riskTotalVal}>{fmtCurrency(net, true)}</span>
              </div>
              <div className={s.riskTotalItem}>
                <span className={s.riskTotalLabel}>תוספת סיכון {riskPct}%</span>
                <span className={s.riskTotalVal} style={{ color: 'var(--amber)' }}>+{fmtCurrency(riskAmt, true)}</span>
              </div>
              <div className={s.riskTotalItem}>
                <span className={s.riskTotalLabel}>סה"כ כולל סיכון</span>
                <span className={`${s.riskTotalVal} ${s.riskTotalValHighlight}`}>{fmtCurrency(totalWithRisk, true)}</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Results grid */}
      <div className={s.resultsGrid}>
        <div className={s.cardBox}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>פירוט לפי תפקיד</div>
          <table className={s.breakdownTable}>
            <thead>
              <tr>
                <th>תפקיד</th>
                <th style={{ textAlign: 'center' }}>רמה</th>
                <th style={{ textAlign: 'center' }}>משרה</th>
                <th style={{ textAlign: 'center' }}>שעות/חודש</th>
                <th style={{ textAlign: 'left' }}>שנתי</th>
              </tr>
            </thead>
            <tbody>
              {mix.map((m, i) => {
                const role = rolesData.find(r => r.id === m.id)
                if (!role) return null
                const annual = monthlyPerRole[i] * 12
                const base = m.customHours ?? Math.round(HOURS_PER_MONTH * m.scope / 100)
                const hours = m.customHours ? base : Math.round(base * hoursMultiplier)
                return (
                  <tr key={m.id} className={role.custom ? s.customRowHighlight : ''}>
                    <td>{role.name}{role.custom && <span title="תפקיד מותאם אישית" style={{ marginRight: 4 }}>⚠️</span>}</td>
                    <td style={{ textAlign: 'center' }}>{LEVEL_LABELS[m.level]}</td>
                    <td style={{ textAlign: 'center' }}>{m.scope}%</td>
                    <td style={{ textAlign: 'center' }}>{hours}</td>
                    <td className={s.costVal}>{fmtCurrency(annual, true)}</td>
                  </tr>
                )
              })}
              <tr className={s.totalRow}>
                <td colSpan={4}>סה"כ ברוטו שנתי</td>
                <td className={s.costVal}>{fmtCurrency(totalAnnual, true)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className={s.cardBox}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>חלוקה גרפית (שנתי)</div>
          <div className={s.barChart}>
            {mix.map((m, i) => {
              const role = rolesData.find(r => r.id === m.id)
              if (!role) return null
              const annual = monthlyPerRole[i] * 12
              const pct = Math.round(annual / maxAnnual * 100)
              return (
                <div key={m.id} className={s.barRow}>
                  <div className={s.barName} title={role.name}>{role.name}</div>
                  <div className={s.barTrack}>
                    <div className={s.barFill} style={{ width: pct + '%', background: TEAL_SHADES[i % TEAL_SHADES.length] }} />
                  </div>
                  <div className={s.barVal}>{fmtCurrency(annual, true)}</div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className={s.actionsRow}>
        <button className={`${s.btn} ${s.btnPrimary}`} onClick={() => window.print()}>🖨️ הדפס</button>
        <button className={s.btnBack} onClick={shareURL}>🔗 שתף קישור</button>
        <button className={s.btnBack} onClick={() => dispatch({ type: 'RESET' })}>🔄 איפוס</button>
      </div>

      <div className={s.navRow}>
        <button className={s.btnBack} onClick={() => dispatch({ type: 'GO_STEP', payload: 3 })}>→ חזור לעריכה</button>
        <span className={s.stepBadge}>שלב 4 מתוך 4</span>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/modules/takam-calculator/Step4Results.tsx
git commit -m "feat(takam): Step 4 — results panel"
```

---

## Task 9: Main Container + Routing

**Files:**
- Create: `src/modules/takam-calculator/TakamCalculator.tsx`
- Create: `src/pages/Calculator.tsx`
- Modify: `src/App.tsx`

- [ ] **Step 1: Create TakamCalculator.tsx**

```tsx
// src/modules/takam-calculator/TakamCalculator.tsx
import { useEffect } from 'react'
import { useCalculator } from './useCalculator'
import { Step1Setup }   from './Step1Setup'
import { Step2Roles }   from './Step2Roles'
import { Step3Mix }     from './Step3Mix'
import { Step4Results } from './Step4Results'
import { ROLES_DATA }   from './data'
import type { MixEntry, Level } from './types'
import s from './TakamCalculator.module.css'

const STEP_NAMES = ['הגדרת פרויקט', 'בחירת תפקידים', 'רמות ומשרות', 'תוצאות']

export function TakamCalculator() {
  const [state, dispatch] = useCalculator()

  // Load from URL hash on mount (share feature)
  useEffect(() => {
    const raw = decodeURIComponent(location.hash.slice(1))
    if (!raw.startsWith('v1|')) return
    try {
      const parts = Object.fromEntries(raw.split('|').slice(1).map(p => p.split('=')))
      const period = [6, 12, 24].includes(+parts.period) ? +parts.period as 6 | 12 | 24 : 12
      dispatch({ type: 'SET_PERIOD', payload: period })
      if (parts.matching === '0') dispatch({ type: 'TOGGLE_MATCHING' })
      dispatch({ type: 'SET_MATCHING_PCT', payload: Math.min(100, Math.max(1, +parts.pct || 30)) })
      if (parts.roles) {
        const mix: MixEntry[] = parts.roles.split(',').map((r: string) => {
          const [id, level, scope] = r.split(':')
          return { id, level: level as Level, scope: +scope }
        }).filter((m: MixEntry) => ROLES_DATA.find(r => r.id === m.id))
        mix.forEach(m => dispatch({ type: 'TOGGLE_ROLE', payload: m.id }))
        mix.forEach((m, i) => {
          dispatch({ type: 'SET_LEVEL', payload: { index: i, level: m.level } })
          dispatch({ type: 'SET_SCOPE', payload: { index: i, scope: m.scope } })
        })
        if (mix.length > 0) dispatch({ type: 'GO_STEP', payload: 4 })
      }
    } catch { /* invalid hash */ }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function tryGoStep(n: 1 | 2 | 3 | 4) {
    if (n < state.currentStep) dispatch({ type: 'GO_STEP', payload: n })
  }

  return (
    <>
      <div className={s.wizardProgress}>
        <div className={s.steps}>
          {STEP_NAMES.map((name, i) => {
            const n = (i + 1) as 1 | 2 | 3 | 4
            const cls = n < state.currentStep ? s.stepDone : n === state.currentStep ? s.stepActive : s.stepFuture
            return (
              <div key={n} className={`${s.step} ${cls}`} onClick={() => tryGoStep(n)}>
                <div className={s.stepNum}>{n < state.currentStep ? '✓' : String(n)}</div>
                <div className={s.stepInfo}>
                  <span className={s.stepLabel}>שלב {n}</span>
                  <span className={s.stepName}>{name}</span>
                </div>
                {i < 3 && <span className={s.stepSep}>›</span>}
              </div>
            )
          })}
        </div>
      </div>

      <div className={s.main}>
        {state.currentStep === 1 && <Step1Setup state={state} dispatch={dispatch} />}
        {state.currentStep === 2 && <Step2Roles state={state} dispatch={dispatch} />}
        {state.currentStep === 3 && <Step3Mix   state={state} dispatch={dispatch} />}
        {state.currentStep === 4 && <Step4Results state={state} dispatch={dispatch} />}
      </div>
    </>
  )
}
```

- [ ] **Step 2: Create src/pages/Calculator.tsx**

```tsx
// src/pages/Calculator.tsx
import { Topbar } from '../components/Topbar'
import { useAuth } from '../hooks/useAuth'
import { TakamCalculator } from '../modules/takam-calculator/TakamCalculator'

export function Calculator() {
  const { user } = useAuth()
  const fullName = user?.user_metadata?.full_name ?? ''

  return (
    <>
      <Topbar
        title='מחשבון תכ"ם'
        badge="Beta"
        userName={fullName}
        backHref="/"
      />
      <TakamCalculator />
    </>
  )
}
```

- [ ] **Step 3: Check Topbar props — does it accept `backHref`?**

Read `src/components/Topbar.tsx` and verify.
If `backHref` prop doesn't exist yet, add it as an optional prop that renders a back button when present.

The Topbar already has `title`, `badge`, `userName`. Add `backHref?: string` to its interface and render a back link if provided (matching the existing `.topbar-home` button style from the HTML).

- [ ] **Step 4: Update App.tsx — add /calculator route**

```tsx
// src/App.tsx — full replacement
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Login }          from './pages/Login'
import { Dashboard }      from './pages/Dashboard'
import { Calculator }     from './pages/Calculator'
import { ProtectedRoute } from './components/ProtectedRoute'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/calculator"
          element={
            <ProtectedRoute>
              <Calculator />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
```

- [ ] **Step 5: Build to verify no TypeScript errors**

```bash
cd digitek-platform && npx tsc --noEmit
```
Expected: 0 errors

- [ ] **Step 6: Commit**

```bash
git add src/modules/takam-calculator/TakamCalculator.tsx src/pages/Calculator.tsx src/App.tsx src/components/Topbar.tsx
git commit -m "feat(takam): main container, Calculator page, /calculator route"
```

---

## Task 10: Topbar backHref

This task is a prerequisite discovered in Task 9 Step 3.

**Files:**
- Modify: `src/components/Topbar.tsx`
- Modify: `src/components/Topbar.module.css`

- [ ] **Step 1: Read current Topbar.tsx and its CSS module**

(Read the file before editing)

- [ ] **Step 2: Add backHref prop to Topbar**

Add `backHref?: string` to the Topbar props interface. When `backHref` is provided, render a link before the title using the existing `topbar-home` style pattern. Example addition to JSX:

```tsx
{backHref && (
  <Link to={backHref} className={styles.topbarHome}>
    ← דשבורד
  </Link>
)}
```

Add this CSS to Topbar.module.css:
```css
.topbarHome {
  display: flex; align-items: center; gap: 5px;
  font-size: 12px; font-weight: 600;
  color: rgba(255,255,255,0.5);
  text-decoration: none; padding: 5px 10px;
  border-radius: 8px; transition: all 0.15s;
  border: 1px solid rgba(255,255,255,0.1);
}
.topbarHome:hover { color: #fff; background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.2); }
```

- [ ] **Step 3: Commit**

```bash
git add src/components/Topbar.tsx src/components/Topbar.module.css
git commit -m "feat(topbar): add optional backHref prop"
```

---

## Final Check

- [ ] Run `npx vitest run` — all tests pass
- [ ] Run `npx tsc --noEmit` — 0 TypeScript errors
- [ ] `npm run dev` — visit `/calculator`, complete all 4 steps, verify calculations match the original HTML
- [ ] Test share URL (hash) round-trip
- [ ] Test print (Ctrl+P)
- [ ] Final commit if any fixes needed
