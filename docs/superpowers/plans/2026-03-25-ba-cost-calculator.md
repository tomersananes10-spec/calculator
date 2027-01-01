# BA Cost Calculator — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-file HTML calculator that lets government ministries estimate business analyst hiring costs in real time.

**Architecture:** One self-contained `calculator.html` file with inline CSS and JS. No build tools, no server, no dependencies except Google Fonts (loaded from CDN). All state lives in JS variables; UI updates on every input change via `updateUI()`.

**Tech Stack:** Vanilla HTML5, CSS custom properties, vanilla JavaScript (ES6+), `window.print()` for PDF, URL hash for share link.

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `calculator.html` | Create | Complete app — markup, styles, logic |

That's it. One file.

---

## Task 1: Scaffold — HTML structure + topbar

**Files:**
- Create: `calculator.html`

- [ ] **Step 1: Create the file with doctype, head, and topbar only**

```html
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>מחשבון עלויות · אנליסט עסקי ממשלתי</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
/* paste full CSS from layout-v4.html here — see Task 2 */
</style>
</head>
<body>
<nav class="topbar">
  <div class="topbar-logo">📊</div>
  <div class="topbar-title">מחשבון עלויות</div>
  <div class="topbar-sep"></div>
  <span class="topbar-crumb">אנליסט עסקי ממשלתי</span>
  <div class="topbar-spacer"></div>
  <div class="topbar-badge"><div class="badge-dot"></div>חישוב פעיל</div>
</nav>
<div class="layout">
  <!-- sidebar and results go here — Tasks 3 & 4 -->
</div>
<script>
// JS goes here — Tasks 5–8
</script>
</body>
</html>
```

- [ ] **Step 2: Open `calculator.html` in browser — confirm topbar renders, no console errors**

---

## Task 2: CSS — full stylesheet

**Files:**
- Modify: `calculator.html` — `<style>` block

- [ ] **Step 1: Add the following complete CSS into the `<style>` block (this is the full approved stylesheet — do not shorten):**

```css
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --blue:#2563EB;--blue-light:#3B82F6;--blue-pale:#EFF6FF;--blue-mid:#DBEAFE;
  --green:#059669;--green-light:#D1FAE5;
  --amber:#D97706;--amber-light:#FEF3C7;
  --text:#0F172A;--text2:#475569;--text3:#94A3B8;
  --bg:#F8FAFC;--surface:#FFFFFF;--border:#E2E8F0;--border2:#CBD5E1;
}
body{font-family:'Inter',-apple-system,sans-serif;background:var(--bg);min-height:100vh;color:var(--text);direction:rtl}
.topbar{height:56px;background:var(--surface);border-bottom:1px solid var(--border);display:flex;align-items:center;padding:0 28px;gap:14px;position:sticky;top:0;z-index:50;box-shadow:0 1px 3px rgba(0,0,0,0.04)}
.topbar-logo{width:32px;height:32px;background:linear-gradient(135deg,#2563EB,#3B82F6);border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0;box-shadow:0 2px 8px rgba(37,99,235,0.3)}
.topbar-title{font-size:14px;font-weight:700;color:var(--text);letter-spacing:-0.3px}
.topbar-sep{width:1px;height:18px;background:var(--border)}
.topbar-crumb{font-size:12px;color:var(--text3)}
.topbar-spacer{flex:1}
.topbar-badge{display:flex;align-items:center;gap:6px;background:var(--blue-pale);border:1px solid var(--blue-mid);border-radius:20px;padding:4px 12px;font-size:11px;font-weight:500;color:var(--blue)}
.badge-dot{width:6px;height:6px;background:var(--blue-light);border-radius:50%;animation:blink 2s infinite}
@keyframes blink{0%,100%{opacity:1}50%{opacity:0.3}}
.layout{display:grid;grid-template-columns:292px 1fr;min-height:calc(100vh - 56px)}
.sidebar{background:var(--surface);border-left:1px solid var(--border);padding:24px 20px;overflow-y:auto;display:flex;flex-direction:column;gap:20px}
.sec-label{font-size:10px;font-weight:600;letter-spacing:1.3px;text-transform:uppercase;color:var(--text3);padding-bottom:10px;border-bottom:1px solid var(--border)}
.field{display:flex;flex-direction:column;gap:6px}
.field-label{font-size:12px;font-weight:500;color:var(--text2)}
.seg{display:flex;background:#F1F5F9;border:1px solid var(--border);border-radius:10px;padding:3px;gap:2px}
.seg-btn{flex:1;text-align:center;padding:7px 6px;border-radius:7px;font-size:12px;font-weight:500;color:var(--text3);cursor:pointer;transition:all 0.15s;white-space:nowrap;user-select:none}
.seg-btn.on{background:var(--surface);color:var(--blue);font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,0.08);border:1px solid var(--blue-mid)}
.input{width:100%;background:var(--surface);border:1px solid var(--border2);border-radius:10px;padding:9px 13px;font-size:13px;font-weight:500;color:var(--text);font-family:inherit;direction:rtl;transition:border-color 0.15s,box-shadow 0.15s}
.input:focus{outline:none;border-color:var(--blue);box-shadow:0 0 0 3px rgba(37,99,235,0.1)}
.input:disabled{opacity:0.4;cursor:not-allowed}
.input-hint{font-size:10px;color:var(--blue-light)}
.slider-top{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:6px}
.slider-num{font-size:22px;font-weight:700;color:var(--text);letter-spacing:-0.5px}
.slider-num span{font-size:14px;font-weight:400;color:var(--text3)}
.range-wrap{position:relative;height:6px;background:#E2E8F0;border-radius:3px;margin-bottom:6px}
.range-fill{position:absolute;height:100%;border-radius:3px;background:linear-gradient(90deg,var(--blue),var(--blue-light))}
.range-dot{position:absolute;width:18px;height:18px;background:white;border-radius:50%;top:-6px;border:2px solid var(--blue);box-shadow:0 1px 4px rgba(0,0,0,0.15)}
input[type="range"]{-webkit-appearance:none;width:100%;height:6px;background:transparent;outline:none;cursor:pointer;position:absolute;top:0;left:0;opacity:0;z-index:2}
.range-ticks{display:flex;justify-content:space-between;font-size:10px;color:var(--text3)}
.toggle-row{display:flex;align-items:center;justify-content:space-between;background:#F8FAFC;border:1px solid var(--border);border-radius:10px;padding:11px 14px;cursor:pointer}
.toggle-left{display:flex;flex-direction:column;gap:2px}
.toggle-name{font-size:12px;font-weight:500;color:var(--text)}
.toggle-desc{font-size:10px;color:var(--text3)}
.sw{width:36px;height:20px;background:var(--blue);border-radius:10px;position:relative;flex-shrink:0;box-shadow:0 2px 6px rgba(37,99,235,0.3);cursor:pointer;transition:background 0.2s}
.sw-k{width:14px;height:14px;background:white;border-radius:50%;position:absolute;right:3px;top:3px;transition:right 0.2s}
.sw.off{background:#CBD5E1;box-shadow:none}
.sw.off .sw-k{right:19px}
.matching-chip{background:var(--blue-pale);border:1px solid var(--blue-mid);border-radius:8px;padding:9px 12px;font-size:11px;font-weight:500;color:var(--blue);display:flex;align-items:center;gap:7px}
.validation-msg{font-size:10px;color:#DC2626;margin-top:4px;display:none}
.validation-msg.show{display:block}
.results{padding:30px 32px;background:var(--bg);overflow-y:auto}
.res-header{margin-bottom:26px}
.res-tag{display:inline-flex;align-items:center;gap:6px;background:var(--blue-pale);border:1px solid var(--blue-mid);border-radius:20px;padding:4px 12px;margin-bottom:10px;font-size:11px;font-weight:500;color:var(--blue)}
.res-h{font-size:24px;font-weight:800;color:var(--text);letter-spacing:-0.7px;line-height:1.2}
.res-h em{color:var(--blue);font-style:normal}
.res-sub{font-size:13px;color:var(--text2);margin-top:5px}
.kpi-row{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:18px}
.kpi{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:20px;box-shadow:0 1px 2px rgba(0,0,0,0.04);transition:all 0.2s}
.kpi.hero{background:linear-gradient(135deg,#2563EB 0%,#3B82F6 100%);border:none;box-shadow:0 6px 24px rgba(37,99,235,0.25)}
.kpi-period{font-size:10px;font-weight:600;letter-spacing:0.8px;text-transform:uppercase;color:var(--text3);margin-bottom:10px}
.kpi.hero .kpi-period{color:rgba(255,255,255,0.6)}
.kpi-amt{font-size:28px;font-weight:800;color:var(--text);letter-spacing:-1px;line-height:1;transition:all 0.15s}
.kpi.hero .kpi-amt{color:white}
.kpi-lbl{font-size:11px;color:var(--text3);margin-top:4px}
.kpi.hero .kpi-lbl{color:rgba(255,255,255,0.55)}
.kpi-bar{height:3px;background:var(--blue-mid);border-radius:2px;margin-top:14px}
.kpi.hero .kpi-bar{background:rgba(255,255,255,0.25)}
.kpi-bar-fill{height:100%;border-radius:2px;background:var(--blue)}
.kpi.hero .kpi-bar-fill{background:rgba(255,255,255,0.8)}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:16px}
.panel{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:20px;box-shadow:0 1px 2px rgba(0,0,0,0.04)}
.panel-ttl{display:flex;align-items:center;gap:9px;font-size:13px;font-weight:600;color:var(--text);margin-bottom:16px}
.panel-ico{width:28px;height:28px;border-radius:8px;background:var(--blue-pale);border:1px solid var(--blue-mid);display:flex;align-items:center;justify-content:center;font-size:13px}
.stack{height:12px;border-radius:6px;overflow:hidden;display:flex;margin-bottom:12px}
.sa{background:linear-gradient(90deg,#2563EB,#3B82F6)}
.sb{background:linear-gradient(90deg,#059669,#10B981)}
.legend{display:flex;gap:14px}
.li{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text2)}
.ls{width:8px;height:8px;border-radius:2px}
.cbars{display:flex;flex-direction:column;gap:11px}
.cbr{display:flex;align-items:center;gap:10px}
.cbl{font-size:11px;color:var(--text3);width:54px;flex-shrink:0}
.cbt{flex:1;height:7px;background:#F1F5F9;border-radius:4px;overflow:hidden}
.cbf{height:100%;border-radius:4px;transition:width 0.2s}
.cbv{font-size:12px;font-weight:600;color:var(--text2);width:42px;text-align:right;flex-shrink:0;transition:all 0.15s}
.alerts{display:flex;flex-direction:column;gap:10px;margin-bottom:20px}
.alert{display:flex;gap:11px;border-radius:12px;padding:13px 15px;font-size:12px;line-height:1.55}
.alert.warn{background:var(--amber-light);border:1px solid #FCD34D;color:#78350F}
.alert.info{background:var(--blue-pale);border:1px solid var(--blue-mid);color:#1E40AF}
.al-ic{font-size:15px;flex-shrink:0;margin-top:1px}
.actions{display:flex;gap:10px}
.btn{display:inline-flex;align-items:center;gap:7px;padding:10px 20px;border-radius:10px;font-size:13px;font-weight:600;font-family:inherit;cursor:pointer;border:none;transition:all 0.15s}
.btn-p{background:var(--blue);color:white;box-shadow:0 3px 12px rgba(37,99,235,0.3)}
.btn-p:hover{background:#1D4ED8;box-shadow:0 4px 18px rgba(37,99,235,0.4);transform:translateY(-1px)}
.btn-s{background:white;color:var(--text2);border:1px solid var(--border2)}
.btn-s:hover{background:#F8FAFC;color:var(--text)}
@media print{.topbar{position:static}.sidebar{display:none}.layout{grid-template-columns:1fr}.actions{display:none}.results{padding:16px}}
```

- [ ] **Step 2: Add these additional CSS rules for interactive states and print:**

```css
/* Interactive states */
.seg-btn { cursor: pointer; user-select: none; }
.toggle-row { cursor: pointer; }
.sw { cursor: pointer; transition: background 0.2s; }
.sw.off { background: #CBD5E1; box-shadow: none; }
.sw.off .sw-k { right: 19px; }
input[type="range"] {
  -webkit-appearance: none; width: 100%; height: 6px;
  background: transparent; outline: none; cursor: pointer;
  position: absolute; top: 0; left: 0; opacity: 0; z-index: 2;
}
.input:disabled, .input[disabled] { opacity: 0.4; cursor: not-allowed; }
.alert { transition: opacity 0.2s; }

/* Validation */
.validation-msg {
  font-size: 10px; color: #DC2626; margin-top: 4px;
  display: none;
}
.validation-msg.show { display: block; }

/* Print / PDF */
@media print {
  .topbar { position: static; }
  .sidebar { display: none; }
  .layout { grid-template-columns: 1fr; }
  .actions { display: none; }
  .results { padding: 16px; }
}
```

- [ ] **Step 3: Refresh browser — layout should match `layout-v4.html` exactly**

---

## Task 3: Sidebar HTML — all input controls

**Files:**
- Modify: `calculator.html` — sidebar section inside `.layout`

- [ ] **Step 1: Add the complete sidebar markup:**

```html
<aside class="sidebar">

  <div class="sec-label">סוג התקשרות</div>
  <div class="field">
    <div class="seg" id="seg-type">
      <div class="seg-btn on" data-value="civil">עובד מדינה</div>
      <div class="seg-btn" data-value="consultant">יועץ חיצוני</div>
    </div>
  </div>

  <div class="sec-label">פרופיל</div>
  <div class="field">
    <div class="field-label">רמת מומחיות</div>
    <div class="seg" id="seg-seniority">
      <div class="seg-btn on" data-value="junior">ג'וניור</div>
      <div class="seg-btn" data-value="expert">מומחה (220)</div>
    </div>
  </div>
  <div class="field">
    <div class="field-label">מודל תגמול</div>
    <div class="seg" id="seg-comp">
      <div class="seg-btn on" data-value="global">שכר גלובלי</div>
      <div class="seg-btn" data-value="hourly" id="btn-hourly">שכר שעתי</div>
    </div>
  </div>

  <div class="sec-label">היקף ותקופה</div>
  <div class="field">
    <div class="slider-top">
      <div class="field-label">היקף משרה</div>
      <div class="slider-num"><span id="scope-display">100</span>%</div>
    </div>
    <div class="range-wrap">
      <div class="range-fill" id="scope-fill"></div>
      <div class="range-dot" id="scope-dot"></div>
      <input type="range" id="scope-slider" min="25" max="100" step="25" value="100">
    </div>
    <div class="range-ticks"><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div>
  </div>
  <div class="field">
    <div class="field-label">תקופת חישוב (מודגש)</div>
    <div class="seg" id="seg-period">
      <div class="seg-btn" data-value="6">חצי שנה</div>
      <div class="seg-btn on" data-value="12">שנה</div>
      <div class="seg-btn" data-value="24">שנתיים</div>
    </div>
  </div>

  <div class="sec-label">שכר בסיס</div>
  <div class="field">
    <div class="field-label" id="salary-label">שכר ברוטו (₪ / חודש)</div>
    <input class="input" id="salary-input" type="number" value="18500" min="1">
    <div class="input-hint" id="salary-hint">↑ ברירת מחדל: ג'וניור עובד מדינה</div>
  </div>

  <div class="sec-label">מימון</div>
  <div class="toggle-row" id="matching-toggle-row">
    <div class="toggle-left">
      <div class="toggle-name">מאצ'ינג דיגיטל לאומי</div>
      <div class="toggle-desc">מימון חלקי בשנה הראשונה</div>
    </div>
    <div class="sw on" id="matching-sw"><div class="sw-k"></div></div>
  </div>
  <div id="matching-pct-wrap">
    <div class="matching-chip" style="margin-top:8px; display:flex; align-items:center; gap:8px;">
      ⚡
      <input class="input" id="matching-pct" type="number" value="30" min="1" max="100"
             style="width:64px;padding:4px 8px;font-size:13px;display:inline-block;">
      <span style="font-size:12px;color:var(--blue);">% מימון מערך הדיגיטל</span>
    </div>
    <div class="validation-msg" id="matching-validation">הכנס אחוז בין 1 ל-100</div>
  </div>

</aside>
```

- [ ] **Step 2: Refresh — sidebar should render with all controls visible**

---

## Task 4: Results HTML — KPI cards + charts + alerts + actions

**Files:**
- Modify: `calculator.html` — results section inside `.layout`

- [ ] **Step 1: Add results markup:**

```html
<main class="results">

  <div class="res-header">
    <div class="res-tag" id="summary-tag">⚙ עובד מדינה · ג'וניור · 100% משרה</div>
    <div class="res-h">עלות שנתית: <em id="hero-amount">₪0</em></div>
    <div class="res-sub" id="summary-sub">לאחר מאצ'ינג — עלות מלאה: ₪0</div>
  </div>

  <!-- KPI CARDS -->
  <div class="kpi-row">
    <div class="kpi" id="kpi-6">
      <div class="kpi-period">6 חודשים</div>
      <div class="kpi-amt" id="kpi-amt-6">₪0</div>
      <div class="kpi-lbl">עלות המשרד</div>
      <div class="kpi-bar"><div class="kpi-bar-fill" id="kpi-bar-6" style="width:33%"></div></div>
    </div>
    <div class="kpi hero" id="kpi-12">
      <div class="kpi-period">שנה · פוקוס</div>
      <div class="kpi-amt" id="kpi-amt-12">₪0</div>
      <div class="kpi-lbl">עלות המשרד</div>
      <div class="kpi-bar"><div class="kpi-bar-fill" id="kpi-bar-12" style="width:66%"></div></div>
    </div>
    <div class="kpi" id="kpi-24">
      <div class="kpi-period">שנתיים</div>
      <div class="kpi-amt" id="kpi-amt-24">₪0</div>
      <div class="kpi-lbl">עלות המשרד</div>
      <div class="kpi-bar"><div class="kpi-bar-fill" id="kpi-bar-24" style="width:100%"></div></div>
    </div>
  </div>

  <!-- CHARTS -->
  <div class="grid2">
    <div class="panel">
      <div class="panel-ttl"><div class="panel-ico">📊</div>פירוק עלות שנתית</div>
      <div class="stack">
        <div class="sa" id="stack-ministry"></div>
        <div class="sb" id="stack-digital"></div>
      </div>
      <div class="legend">
        <div class="li"><div class="ls" style="background:#2563EB"></div>
          משרד: <span id="legend-ministry">₪0</span> (<span id="legend-ministry-pct">100</span>%)
        </div>
        <div class="li"><div class="ls" style="background:#059669"></div>
          דיגיטל: <span id="legend-digital">₪0</span> (<span id="legend-digital-pct">0</span>%)
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-ttl"><div class="panel-ico">💰</div>רכיבי עלות</div>
      <div class="cbars">
        <div class="cbr">
          <div class="cbl">שכר ברוטו</div>
          <div class="cbt"><div class="cbf" id="bar-gross" style="background:#2563EB"></div></div>
          <div class="cbv" id="val-gross">₪0</div>
        </div>
        <div class="cbr">
          <div class="cbl" id="lbl-overhead">עלות מעביד</div>
          <div class="cbt"><div class="cbf" id="bar-overhead" style="background:#3B82F6"></div></div>
          <div class="cbv" id="val-overhead">₪0</div>
        </div>
        <div class="cbr" id="row-training">
          <div class="cbl">הכשרה</div>
          <div class="cbt"><div class="cbf" id="bar-training" style="background:#93C5FD"></div></div>
          <div class="cbv" id="val-training">₪0</div>
        </div>
        <div class="cbr" id="row-equipment">
          <div class="cbl">ציוד</div>
          <div class="cbt"><div class="cbf" id="bar-equipment" style="background:#BFDBFE"></div></div>
          <div class="cbv" id="val-equipment">₪0</div>
        </div>
      </div>
    </div>
  </div>

  <!-- ALERTS -->
  <div class="alerts" id="alerts-container"></div>

  <!-- ACTIONS -->
  <div class="actions">
    <button class="btn btn-p" onclick="exportPDF()">⬇ הורד PDF</button>
    <button class="btn btn-s" onclick="shareLink()">🔗 שתף קישור</button>
  </div>

</main>
```

- [ ] **Step 2: Refresh — full layout should appear with ₪0 placeholders everywhere**

---

## Task 5: JS — constants and state

**Files:**
- Modify: `calculator.html` — `<script>` block

- [ ] **Step 1: Add constants and initial state:**

```js
// ── DEFAULTS ──────────────────────────────────────────────
const DEFAULTS = {
  civil:      { junior: { global: 18500 }, expert: { global: 28000 } },
  consultant: {
    junior: { global: 22000, hourly: 180 },
    expert: { global: 38000, hourly: 350 }
  }
};

const TRAINING_COST  = 15000; // ג'וניור בלבד
const EQUIPMENT_COST = 12000; // תמיד (חד-פעמי)
const EMPLOYER_MULT  = 0.28;  // 28% עלויות מעביד
const VAT            = 1.17;
const MONTHLY_HOURS  = 176;   // 22 ימים × 8 שעות

// ── APP STATE ─────────────────────────────────────────────
const state = {
  type:       'civil',      // 'civil' | 'consultant'
  seniority:  'junior',     // 'junior' | 'expert'
  comp:       'global',     // 'global' | 'hourly'
  scope:      100,          // 25 | 50 | 75 | 100
  period:     12,           // 6 | 12 | 24
  salary:     18500,        // number
  matching:   true,         // boolean
  matchingPct: 30           // 1–100
};
```

- [ ] **Step 2: Refresh — no console errors**

---

## Task 6: JS — calculation engine

**Files:**
- Modify: `calculator.html` — `<script>` block

- [ ] **Step 1: Add `calcCost()` function:**

```js
function calcCost(months) {
  const scope = state.scope / 100;
  const matchFactor = state.matching ? (1 - state.matchingPct / 100) : 1;
  let gross12, overhead12, vat12, training, equipment;

  // Training and equipment: fixed annual costs, prorated for 6-month view.
  // For a 6-month period, training = ₪7,500 (half of ₪15,000).
  // This is intentional — they are one-time costs spread over the period requested.
  training  = (state.seniority === 'junior') ? TRAINING_COST : 0;
  equipment = EQUIPMENT_COST;

  if (state.type === 'civil') {
    // עובד מדינה — שכר גלובלי בלבד
    const monthly = state.salary * scope;
    gross12   = monthly * 12;
    overhead12 = gross12 * EMPLOYER_MULT;
    vat12     = 0; // אין מע"מ לעובד מדינה
  } else if (state.comp === 'hourly') {
    // יועץ חיצוני שעתי
    const hours   = MONTHLY_HOURS * scope;
    const monthly = state.salary * hours;
    gross12   = monthly * 12;
    overhead12 = 0;
    vat12     = gross12 * (VAT - 1);
  } else {
    // יועץ חיצוני גלובלי
    const monthly = state.salary * scope;
    gross12   = monthly * 12;
    overhead12 = 0;
    vat12     = gross12 * (VAT - 1);
  }

  const totalAnnual   = gross12 + overhead12 + vat12 + training + equipment;
  const totalPeriod   = totalAnnual * (months / 12);
  const ministryCost  = totalPeriod * matchFactor;
  const digitalCost   = totalPeriod - ministryCost;

  return {
    gross:     Math.round(gross12 * months / 12),
    overhead:  Math.round(overhead12 * months / 12),
    vat:       Math.round(vat12 * months / 12),
    training:  months >= 12 ? training : Math.round(training * months / 12),
    equipment: Math.round(equipment * months / 12),
    total:     Math.round(totalPeriod),
    ministry:  Math.round(ministryCost),
    digital:   Math.round(digitalCost)
  };
}
```

- [ ] **Step 2: Open browser console, run:**
```js
state.type='civil'; state.seniority='junior'; state.salary=18500;
state.scope=100; state.matching=true; state.matchingPct=30;
console.log(calcCost(12));
// Manual derivation:
//   gross12   = 18500 × 1.0 × 12 = 222,000
//   overhead  = 222,000 × 0.28   =  62,160
//   training  = 15,000  (junior)
//   equipment = 12,000
//   total     = 311,160
//   ministry  = 311,160 × 0.70   = 217,812
// Expected: { gross:222000, overhead:62160, training:15000, equipment:12000, total:311160, ministry:217812, digital:93348 }
```

---

## Task 7: JS — UI update engine

**Files:**
- Modify: `calculator.html` — `<script>` block

- [ ] **Step 1: Add helper formatters:**

```js
function fmt(n) {
  return '₪' + Math.round(n).toLocaleString('he-IL');
}
function fmtK(n) {
  if (n >= 1000000) return '₪' + (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000)    return '₪' + Math.round(n / 1000) + 'K';
  return fmt(n);
}
```

- [ ] **Step 2: Add `updateUI()` function:**

```js
function updateUI() {
  const r6  = calcCost(6);
  const r12 = calcCost(12);
  const r24 = calcCost(24);
  const rFocus = state.period === 6 ? r6 : state.period === 24 ? r24 : r12;

  // Summary tag
  const typeLabel   = state.type === 'civil' ? 'עובד מדינה' : 'יועץ חיצוני';
  const senLabel    = state.seniority === 'junior' ? "ג'וניור" : 'מומחה';
  const compLabel   = state.comp === 'global' ? 'שכר גלובלי' : 'שכר שעתי';
  document.getElementById('summary-tag').textContent =
    `⚙ ${typeLabel} · ${senLabel} · ${state.scope}% משרה`;
  document.getElementById('hero-amount').textContent = fmtK(r12.ministry);
  document.getElementById('summary-sub').textContent =
    state.matching
      ? `לאחר מאצ'ינג ${state.matchingPct}% — עלות מלאה: ${fmtK(r12.total)}`
      : `עלות מלאה (ללא מאצ'ינג): ${fmtK(r12.total)}`;

  // KPI cards — always show all 3, highlight selected period
  const periods = [6, 12, 24];
  const results = { 6: r6, 12: r12, 24: r24 };
  periods.forEach(p => {
    const r = results[p];
    document.getElementById(`kpi-amt-${p}`).textContent = fmtK(r.ministry);
    const card = document.getElementById(`kpi-${p}`);
    card.className = 'kpi' + (p === state.period ? ' hero' : '');
  });

  // Bar widths — relative to annual max total
  const maxTotal = r12.total;
  function barPct(v) { return Math.max(3, Math.round(v / maxTotal * 100)) + '%'; }
  document.getElementById('bar-gross').style.width     = barPct(r12.gross);
  document.getElementById('bar-overhead').style.width  = barPct(r12.overhead + r12.vat);
  document.getElementById('bar-training').style.width  = barPct(r12.training);
  document.getElementById('bar-equipment').style.width = barPct(r12.equipment);
  document.getElementById('val-gross').textContent     = fmtK(r12.gross);
  document.getElementById('val-overhead').textContent  = fmtK(r12.overhead + r12.vat);
  document.getElementById('val-training').textContent  = fmtK(r12.training);
  document.getElementById('val-equipment').textContent = fmtK(r12.equipment);

  // Overhead label: מעביד or מע"מ
  document.getElementById('lbl-overhead').textContent =
    state.type === 'civil' ? 'עלות מעביד' : 'מע"מ';

  // Hide training row for experts
  document.getElementById('row-training').style.display =
    state.seniority === 'junior' ? '' : 'none';

  // Stacked bar (matching)
  const minPct = state.matching ? Math.round(r12.ministry / r12.total * 100) : 100;
  const digPct = 100 - minPct;
  document.getElementById('stack-ministry').style.flex = minPct;
  document.getElementById('stack-digital').style.flex  = Math.max(digPct, 0);
  document.getElementById('legend-ministry').textContent     = fmtK(r12.ministry);
  document.getElementById('legend-digital').textContent      = fmtK(r12.digital);
  document.getElementById('legend-ministry-pct').textContent = minPct;
  document.getElementById('legend-digital-pct').textContent  = digPct;

  // Alerts
  const alerts = [];
  if (state.seniority === 'junior')
    alerts.push({ type:'warn', text: 'שים לב: העסקת ג\'וניור דורשת הקצאת משאבים לחניכה וליווי מצד יחידת הדאטה או ה-CDO.' });
  if (state.type === 'consultant')
    alerts.push({ type:'warn', text: 'שים לב: התקשרות זו מוגדרת בזמן ואינה מהווה פתרון לעתודה שתישאר בממשלה לאורך זמן.' });
  if (state.seniority === 'expert')
    alerts.push({ type:'info', text: 'מומחים נוטים להישאר לאורך זמן — שקול מסלול מומחה לחיסכון בעלויות גיוס עתידיות.' });
  if (state.period === 24 && state.seniority === 'junior' && state.type === 'civil')
    alerts.push({ type:'warn', text: 'תחזית לשנתיים: קיים סיכון עזיבה מוגבר לאנליסט ג\'וניור לאחר תקופת הכשרה.' });

  const container = document.getElementById('alerts-container');
  container.innerHTML = alerts.map(a =>
    `<div class="alert ${a.type}">
       <div class="al-ic">${a.type === 'warn' ? '⚠️' : '💡'}</div>
       <div>${a.text}</div>
     </div>`
  ).join('');

  // Disable hourly for civil servants
  const hourlyBtn = document.getElementById('btn-hourly');
  if (state.type === 'civil') {
    hourlyBtn.classList.add('disabled');
    hourlyBtn.style.opacity = '0.35';
    hourlyBtn.style.cursor  = 'not-allowed';
    hourlyBtn.style.pointerEvents = 'none';
    if (state.comp === 'hourly') {
      state.comp = 'global';
      syncSeg('seg-comp', 'global');
    }
  } else {
    hourlyBtn.style.opacity = '1';
    hourlyBtn.style.cursor  = 'pointer';
    hourlyBtn.style.pointerEvents = 'auto';
  }

  // Matching pct field: disabled when toggle is off
  const pctInput = document.getElementById('matching-pct');
  const pctWrap  = document.getElementById('matching-pct-wrap');
  pctInput.disabled   = !state.matching;
  pctInput.style.opacity = state.matching ? '1' : '0.4';
  pctWrap.style.opacity  = state.matching ? '1' : '0.4';

  // Scope slider visual
  const fill = document.getElementById('scope-fill');
  const dot  = document.getElementById('scope-dot');
  const pct  = (state.scope - 25) / 75;
  fill.style.width = (pct * 100) + '%';
  dot.style.right  = 'calc(' + (100 - pct * 100) + '% - 9px)';
  document.getElementById('scope-display').textContent = state.scope;

  // Salary default hint
  const hints = {
    civil:      { junior: 'ברירת מחדל: ג\'וניור עובד מדינה', expert: 'ברירת מחדל: מומחה עובד מדינה' },
    consultant: { junior: 'ברירת מחדל: ג\'וניור יועץ חיצוני', expert: 'ברירת מחדל: מומחה יועץ חיצוני' }
  };
  document.getElementById('salary-hint').textContent = '↑ ' + hints[state.type][state.seniority];
  document.getElementById('salary-label').textContent =
    state.comp === 'hourly' ? 'תעריף שעתי (₪ / שעה)' : 'שכר ברוטו (₪ / חודש)';
}
```

- [ ] **Step 3: Call `updateUI()` at end of script, refresh browser — numbers should appear**

---

## Task 8: JS — event listeners + share + PDF

**Files:**
- Modify: `calculator.html` — `<script>` block

- [ ] **Step 1: Add segment control helper + all listeners:**

```js
function syncSeg(segId, value) {
  document.querySelectorAll(`#${segId} .seg-btn`).forEach(btn => {
    btn.classList.toggle('on', btn.dataset.value === String(value));
  });
}

function initListeners() {
  // Segmented controls
  ['seg-type','seg-seniority','seg-comp','seg-period'].forEach(segId => {
    document.getElementById(segId).addEventListener('click', e => {
      const btn = e.target.closest('.seg-btn');
      if (!btn || btn.style.pointerEvents === 'none') return;
      const key = { 'seg-type':'type','seg-seniority':'seniority',
                    'seg-comp':'comp','seg-period':'period' }[segId];
      state[key] = key === 'period' ? Number(btn.dataset.value) : btn.dataset.value;
      syncSeg(segId, state[key]);

      // Reset salary to default when type/seniority/comp changes
      if (['seg-type','seg-seniority','seg-comp'].includes(segId)) {
        const compKey = state.comp === 'hourly' ? 'hourly' : 'global';
        const def = DEFAULTS[state.type]?.[state.seniority]?.[compKey];
        if (def) {
          state.salary = def;
          document.getElementById('salary-input').value = def;
        }
      }
      updateUI();
    });
  });

  // Scope slider
  document.getElementById('scope-slider').addEventListener('input', e => {
    state.scope = Number(e.target.value);
    updateUI();
  });

  // Salary input
  document.getElementById('salary-input').addEventListener('input', e => {
    const v = Number(e.target.value);
    if (v > 0) { state.salary = v; updateUI(); }
  });

  // Matching toggle
  document.getElementById('matching-sw').addEventListener('click', () => {
    state.matching = !state.matching;
    document.getElementById('matching-sw').classList.toggle('on', state.matching);
    document.getElementById('matching-sw').classList.toggle('off', !state.matching);
    updateUI();
  });

  // Matching percentage
  document.getElementById('matching-pct').addEventListener('input', e => {
    const v = Number(e.target.value);
    const msg = document.getElementById('matching-validation');
    if (v >= 1 && v <= 100) {
      state.matchingPct = v;
      msg.classList.remove('show');
      updateUI();
    } else {
      msg.classList.add('show');
    }
  });
}
```

- [ ] **Step 2: Add share + PDF functions:**

```js
function shareLink() {
  const params = new URLSearchParams({
    type: state.type, seniority: state.seniority,
    comp: state.comp, scope: state.scope,
    period: state.period, salary: state.salary,
    matching: state.matching ? '1' : '0',
    matchingPct: state.matchingPct
  });
  const url = location.href.split('#')[0] + '#' + params.toString();
  navigator.clipboard.writeText(url).then(() => {
    alert('הקישור הועתק ללוח!');
  }).catch(() => {
    prompt('העתק את הקישור:', url);
  });
}

function exportPDF() {
  window.print();
}

function loadFromURL() {
  const hash = location.hash.slice(1);
  if (!hash) return;
  try {
    const params = new URLSearchParams(hash);
    const get = (k, def) => params.has(k) ? params.get(k) : def;
    state.type        = ['civil','consultant'].includes(get('type','')) ? get('type') : state.type;
    state.seniority   = ['junior','expert'].includes(get('seniority','')) ? get('seniority') : state.seniority;
    state.comp        = ['global','hourly'].includes(get('comp','')) ? get('comp') : state.comp;
    state.scope       = [25,50,75,100].includes(Number(get('scope',100))) ? Number(get('scope')) : state.scope;
    state.period      = [6,12,24].includes(Number(get('period',12))) ? Number(get('period')) : state.period;
    state.salary      = Number(get('salary', state.salary)) || state.salary;
    state.matching    = get('matching','1') !== '0';
    state.matchingPct = Math.min(100, Math.max(1, Number(get('matchingPct', 30)))) || 30;

    // Sync all UI controls to loaded state
    syncSeg('seg-type',      state.type);
    syncSeg('seg-seniority', state.seniority);
    syncSeg('seg-comp',      state.comp);
    syncSeg('seg-period',    String(state.period));
    document.getElementById('scope-slider').value  = state.scope;
    document.getElementById('salary-input').value  = state.salary;
    document.getElementById('matching-pct').value  = state.matchingPct;
    document.getElementById('matching-sw').classList.toggle('on', state.matching);
    document.getElementById('matching-sw').classList.toggle('off', !state.matching);
  } catch(e) { /* fallback to defaults */ }
}
```

- [ ] **Step 3: Wire everything up — replace `updateUI()` call at bottom of script with:**

```js
loadFromURL();
initListeners();
updateUI();
```

- [ ] **Step 4: Refresh — test all controls:**
  - Toggle between עובד מדינה / יועץ חיצוני — numbers change, שכר שעתי disabled for civil
  - Change scope slider — numbers update
  - Toggle matching off — matching % grays out, numbers update
  - Change matching % to 150 — validation message appears
  - Click שתף קישור — URL copied; paste in new tab — same values load

---

## Task 9: Final polish + edge cases

**Files:**
- Modify: `calculator.html`

- [ ] **Step 1: Add smooth number transitions (optional but nice):**

```css
.kpi-amt, .res-h em, .cbv { transition: all 0.15s ease; }
```

- [ ] **Step 2: Test PDF export:**
  - Click "הורד PDF"
  - Print dialog opens
  - Sidebar is hidden, actions hidden, results fill page
  - Save as PDF — verify numbers are readable

- [ ] **Step 3: Test RTL rendering** — all text right-aligned, no visual glitches

- [ ] **Step 4: Test edge cases:**
  - Scope = 25% → small but non-zero numbers
  - Matching = 100% → ministry cost = ₪0, digital = full amount
  - Salary = 1 → no crash, very small numbers displayed

- [ ] **Step 5: Commit the finished file:**

`calculator.html` lives at the root of the project: `C:\Users\tomer\OneDrive\Desktop\CLAUDE_CODE_TOMER\calculator.html`

```bash
cd "C:/Users/tomer/OneDrive/Desktop/CLAUDE_CODE_TOMER"
# If not a git repo yet:
# git init && git add -A && git commit -m "chore: initial commit"
git add calculator.html
git commit -m "feat: add BA cost calculator — single-file Hebrew RTL web app"
```

---

## Execution Summary

| Task | What gets built |
|------|----------------|
| 1 | HTML scaffold + topbar |
| 2 | Full CSS from approved mockup |
| 3 | Sidebar: all 8 input controls |
| 4 | Results: KPI cards, charts, alerts, buttons |
| 5 | JS constants + state object |
| 6 | `calcCost()` — 3 formula paths |
| 7 | `updateUI()` — DOM update engine |
| 8 | Listeners, share link, PDF, URL load |
| 9 | Polish, edge cases, commit |
