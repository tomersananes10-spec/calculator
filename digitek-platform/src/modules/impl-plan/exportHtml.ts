// ייצוא "תכנית יישום" ל-HTML עצמאי (קובץ אחד לשליחה) ול-PDF.
// בונה מסמך סטטי מלא מכל 6 הסקשנים מתוך ה-state.

import type { ImplPlanState } from './types'
import { LAYER_COLOR, LAYER_LABEL, SIZE_LABELS, SOURCE_LABELS } from './types'
import {
  computeBudget, monthlyCashflow, layerDistribution, fteTotals, lineTotal, resizeArray,
  fmtIls, fmtCompact,
} from './calc'
import { LEVEL_LABELS } from './catalog'

// esc מכסה גם ' (למקרה של ערך בתוך attribute); משמש לכל ערך דינמי —
// שם, מספר, ותווית שכבה שעשויה ליפול חזרה לערך גולמי מ-JSONB.
function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}

// צבע בטוח ל-attribute style: רק hex תקין, אחרת ברירת מחדל ניטרלית.
function safeColor(c: string | undefined): string {
  return c && /^#[0-9a-f]{3,8}$/i.test(c) ? c : '#94a3b8'
}

// תווית שכבה (מילון → fallback לערך הגולמי, מבורח)
function layerLabel(key: string): string {
  return esc(LAYER_LABEL[key] || key)
}

function sectionBrief(state: ImplPlanState): string {
  const briefs = [1, 2, 3] as const
  const parts = briefs.map(bk => {
    const lines = state.productLines.filter(l => l.briefKey === bk)
    if (lines.length === 0) return ''
    const sub = lines.reduce((s, l) => s + lineTotal(l), 0)
    const rows = lines.map(l => `
      <tr><td>${esc(l.name)}</td><td>${SOURCE_LABELS[l.source]}</td>
      <td>${l.source === 'aiml' ? SIZE_LABELS[l.size] : l.source === 'takam' ? LEVEL_LABELS[l.level ?? ''] ?? '' : '—'}</td>
      <td class="n">${fmtIls(l.unitPrice)}</td><td class="n">${esc(l.base)}</td><td class="n">${esc(l.extra)}</td>
      <td class="n">${fmtIls(lineTotal(l))}</td></tr>`).join('')
    return `<div class="card"><h2>בריף ${bk}</h2>
      <table><tr><th>תוצר</th><th>מקור</th><th>גודל/דרגה</th><th class="n">מחיר יחידה</th><th class="n">בסיס</th><th class="n">נוספת</th><th class="n">סה"כ</th></tr>
      ${rows}<tr class="tot"><td colspan="6">סה"כ בריף ${bk}</td><td class="n">${fmtIls(sub)}</td></tr></table></div>`
  }).filter(Boolean)
  return parts.length ? parts.join('') : '<div class="card note">אין שורות תוצר.</div>'
}

function sectionBudget(state: ImplPlanState): string {
  const b = computeBudget(state)
  const flow = monthlyCashflow(state)
  const maxF = Math.max(1, ...flow)
  const briefRows = ([1, 2, 3] as const).filter(k => b.perBrief[k] > 0)
    .map(k => `<tr><td>בריף ${k}</td><td class="n">${fmtIls(b.perBrief[k])}</td></tr>`).join('')
  const bars = flow.map((v, m) => `<div class="fcol"><div class="fbar" style="height:${(Number(v) || 0) / maxF * 100}%"></div><span>${esc(m)}</span></div>`).join('')
  return `<div class="card"><h2>סיכום תקציב</h2><table>
    ${briefRows}
    ${b.matchingAdj !== 0 ? `<tr><td>התאמת מחיר (מאצ'ינג)</td><td class="n">${fmtIls(b.matchingAdj)}</td></tr>` : ''}
    <tr><td>ריזרב / סיכון ${esc(state.params.riskPct)}%</td><td class="n">${fmtIls(b.risk)}</td></tr>
    <tr class="tot"><td>סה"כ ספקים</td><td class="n">${fmtIls(b.suppliersTotal)}</td></tr>
    ${b.cloudTotal > 0 ? `<tr><td>ענן + רישוי</td><td class="n">${fmtIls(b.cloudTotal)}</td></tr>` : ''}
    ${b.otherTotal > 0 ? `<tr><td>עלויות נוספות</td><td class="n">${fmtIls(b.otherTotal)}</td></tr>` : ''}
    <tr class="tot"><td>סה"כ לפני מע"מ</td><td class="n">${fmtIls(b.preVat)}</td></tr>
    <tr><td>מע"מ ${esc(state.params.vat)}%</td><td class="n">${fmtIls(b.vat)}</td></tr>
    <tr class="tot"><td>סה"כ כולל מע"מ</td><td class="n">${fmtIls(b.grand)}</td></tr>
  </table>
  <h2 style="margin-top:16px">תזרים חודשי (ספק)</h2><div class="flow">${bars}</div></div>`
}

function sectionGantt(state: ImplPlanState): string {
  const n = state.meta.durationMonths
  const months = Array.from({ length: n + 1 }, (_, i) => i)
  if (state.gantt.length === 0) return ''
  const head = `<tr><th class="lbl">רכיב</th>${months.map(m => `<th class="m">${esc(m)}</th>`).join('')}</tr>`
  const rows = state.gantt.map(g => {
    if (g.type === 'group') return `<tr class="grp"><td class="lbl" colspan="${months.length + 1}">${esc(g.name)}</td></tr>`
    const color = safeColor(LAYER_COLOR[g.layer])
    const cells = months.map(m => {
      if (g.type === 'ms') return `<td class="m">${m === g.s ? '<span class="dia">◆</span>' : ''}</td>`
      const inSpan = m >= g.s && m <= Math.max(g.s, g.e)
      return `<td class="m">${inSpan ? `<div class="bar" style="background:${color}"></div>` : ''}</td>`
    }).join('')
    const crit = g.crit ? '<span class="crit">▲</span> ' : ''
    const ms = g.type === 'ms' ? '◆ ' : ''
    return `<tr><td class="lbl">${crit}${ms}${esc(g.name)}</td>${cells}</tr>`
  }).join('')
  return `<div class="card"><h2>גאנט</h2><div class="scroll"><table class="gantt">${head}${rows}</table></div></div>`
}

function sectionHeat(state: ImplPlanState): string {
  if (state.roles.length === 0) return ''
  const n = state.meta.durationMonths
  const months = Array.from({ length: n + 1 }, (_, i) => i)
  const totals = fteTotals(state)
  const head = `<tr><th class="lbl">תפקיד</th>${months.map(m => `<th class="m">${esc(m)}</th>`).join('')}</tr>`
  const rows = state.roles.map(r => {
    const fte = resizeArray(r.fte, n + 1)
    const color = safeColor(LAYER_COLOR[r.layer])
    const cells = months.map(m => {
      const v = Number(fte[m]) || 0
      if (!v) return '<td class="m"></td>'
      const a = Math.min(1, v / 2)
      return `<td class="m" style="background:${color};opacity:${0.25 + a * 0.6};color:${a > 0.5 ? '#fff' : '#0f172a'}">${esc(v)}</td>`
    }).join('')
    return `<tr><td class="lbl">${esc(r.name)} · ${esc(LEVEL_LABELS[r.level] ?? '')}</td>${cells}</tr>`
  }).join('')
  const tot = `<tr class="tot"><td class="lbl">סה"כ FTE</td>${totals.map(t => `<td class="m">${t ? esc(t) : ''}</td>`).join('')}</tr>`
  return `<div class="card"><h2>תקני כוח אדם (FTE)</h2><div class="scroll"><table class="gantt">${head}${rows}${tot}</table></div></div>`
}

function sectionMilestones(state: ImplPlanState): string {
  const ms = state.gantt.filter(g => g.type === 'ms')
  const msT = ms.length ? `<div class="card"><h2>אבני דרך</h2><table><tr><th>אבן דרך</th><th>חודש</th><th>תנאי מעבר</th></tr>
    ${ms.map(m => `<tr><td>◆ ${esc(m.name)}</td><td class="n">${esc(m.s)}</td><td>${esc(m.gate ?? '')}</td></tr>`).join('')}</table></div>` : ''
  const rk = state.risks.length ? `<div class="card"><h2>מטריצת סיכונים</h2><table><tr><th>סיכון</th><th>חומרה</th><th>מענה</th></tr>
    ${state.risks.map(r => `<tr><td>${esc(r.title)}</td><td>${r.sev === 'high' ? 'גבוה' : r.sev === 'medium' ? 'בינוני' : 'נמוך'}</td><td>${esc(r.mitigation)}</td></tr>`).join('')}</table></div>` : ''
  const dp = state.dependencies.length ? `<div class="card"><h2>תלויות בין-בריפים</h2><table><tr><th>מ-</th><th>אל</th><th>מה עובר</th></tr>
    ${state.dependencies.map(d => `<tr><td>${esc(d.from)}</td><td>${esc(d.to)}</td><td>${esc(d.what)}</td></tr>`).join('')}</table></div>` : ''
  return msT + rk + dp
}

function sectionLayers(state: ImplPlanState): string {
  if (state.dataLayers.length === 0) return ''
  const cost = new Map(layerDistribution(state).map(d => [d.layer, d.total]))
  const tiers = state.dataLayers.map((t, i) => {
    const c = cost.get(t.key) || 0
    const color = safeColor(LAYER_COLOR[t.key])
    const arr = i > 0 ? `<div class="flowarr">↑ ${esc(state.dataLayers[i - 1].flow || 'זרימה לשכבה מעל')}</div>` : ''
    return `${arr}<div class="tier" style="border-inline-start-color:${color}">
      <div class="th"><h3>${esc(t.title)}</h3>${c > 0 ? `<span class="pill">${fmtIls(c)}</span>` : ''}</div>
      <div class="cols">
        <div class="box"><b>אחראי</b>${esc(t.accountable)}</div>
        <div class="box"><b>מי בונה</b>${esc(t.builder)}</div>
        <div class="box"><b>מה עובר</b>${esc(t.flow)}</div>
        ${t.note ? `<div class="box"><b>הערה</b>${esc(t.note)}</div>` : ''}
      </div></div>`
  }).join('')
  return `<div class="card"><h2>שכבות הנתונים</h2>${tiers}</div>`
}

export function buildPlanHtml(state: ImplPlanState): string {
  const b = computeBudget(state)
  const dist = layerDistribution(state)
  const distBar = dist.length ? `<div class="distbar">${dist.map(d => `<div style="flex:${Math.max(1, Number(d.total) || 0)};background:${safeColor(LAYER_COLOR[d.layer])}"></div>`).join('')}</div>
    <table>${dist.map(d => `<tr><td><span class="sw" style="background:${safeColor(LAYER_COLOR[d.layer])}"></span>${layerLabel(d.layer)}</td><td class="n">${fmtIls(d.total)}</td></tr>`).join('')}</table>` : '<div class="note">אין שורות תוצר.</div>'

  return `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(state.meta.title)} — תכנית יישום</title>
<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;600;700;800;900&display=swap" rel="stylesheet">
<style>
:root{--primary:#1e40af;--primary-bg:#dbeafe;--navy:#0f172a;--text:#0f172a;--text2:#475569;--text3:#94a3b8;--bg:#f8fafc;--surface:#fff;--border:#e2e8f0;--border2:#cbd5e1;--radius:12px}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Heebo',system-ui,sans-serif;background:var(--bg);color:var(--text);direction:rtl;font-size:15px;line-height:1.6;padding:24px}
.wrap{max-width:1100px;margin:0 auto;display:flex;flex-direction:column;gap:16px}
.hdr{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:20px 24px}
.hdr h1{font-size:24px;color:var(--navy)}
.hdr .sub{color:var(--text2);font-size:14px;margin-top:4px}
.kpis{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}
.tile{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:14px 16px}
.tile .k{font-size:12.5px;color:var(--text2);font-weight:600}.tile .v{font-size:24px;font-weight:800;color:var(--navy);margin-top:3px}
.card{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:16px 18px}
h2{font-size:18px;color:var(--navy);margin-bottom:8px}h3{font-size:15px;color:var(--navy)}
.note{color:var(--text3);font-size:12.5px}
table{border-collapse:collapse;width:100%;font-size:13.5px}
th{text-align:right;background:var(--bg);color:var(--text2);font-weight:700;padding:7px 9px;border-bottom:1px solid var(--border)}
td{padding:7px 9px;border-bottom:1px solid var(--border)}
.n{text-align:left;direction:ltr;font-variant-numeric:tabular-nums}
.tot td{font-weight:800;border-top:2px solid var(--border2);background:var(--bg)}
.sw{display:inline-block;width:10px;height:10px;border-radius:3px;margin-inline-end:7px}
.distbar{display:flex;height:30px;border-radius:8px;overflow:hidden;margin:8px 0}
.scroll{overflow-x:auto}
.gantt{min-width:720px;font-size:12px}.gantt .lbl{min-width:200px}.gantt .m{text-align:center;width:34px;border-inline-start:1px solid var(--border)}
.bar{height:16px;border-radius:4px}.dia{color:#dc2626}.crit{color:#dc2626;font-weight:800}.grp td{background:var(--bg);font-weight:800}
.flow{display:flex;align-items:flex-end;gap:3px;height:140px;direction:ltr}
.fcol{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:3px}
.fbar{width:100%;background:var(--primary);border-radius:3px 3px 0 0;min-height:2px}.fcol span{font-size:10px;color:var(--text3)}
.tier{border:1px solid var(--border);border-radius:var(--radius);padding:12px 14px;border-inline-start:7px solid var(--border2)}.tier+.tier,.flowarr+.tier{margin-top:0}
.th{display:flex;justify-content:space-between;align-items:center}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-top:8px}
.box{background:var(--bg);border-radius:8px;padding:7px 10px;font-size:12.5px}.box b{display:block;font-size:11px;color:var(--text2)}
.pill{font-size:12px;font-weight:800;background:var(--bg);border:1px solid var(--border);border-radius:99px;padding:3px 11px}
.flowarr{text-align:center;color:var(--text3);font-size:13px;margin:6px 0}
.ftr{text-align:center;color:var(--text3);font-size:12px;padding:8px}
@media print{body{background:#fff;padding:0}.card,.hdr,.tile{break-inside:avoid}}
</style></head><body><div class="wrap">
<div class="hdr"><h1>🗺️ ${esc(state.meta.title)}</h1>
<div class="sub">${esc(state.meta.ministry || 'ללא משרד')} · ${esc(state.meta.durationMonths)} חודשי ספק · תחילה ${esc(state.meta.projectStart || '—')} · תכנית יישום (LIBA)</div></div>
<div class="kpis">
  <div class="tile"><div class="k">תקציב כולל (כולל מע"מ)</div><div class="v">${fmtCompact(b.grand)}</div></div>
  <div class="tile"><div class="k">לפני מע"מ</div><div class="v">${fmtCompact(b.preVat)}</div></div>
  <div class="tile"><div class="k">שורות תוצר</div><div class="v">${state.productLines.length}</div></div>
  <div class="tile"><div class="k">אבני דרך · סיכונים</div><div class="v">${state.gantt.filter(g => g.type === 'ms').length} · ${state.risks.length}</div></div>
</div>
<div class="card"><h2>התפלגות לפי שכבה</h2>${distBar}</div>
${sectionBrief(state)}
${sectionBudget(state)}
${sectionGantt(state)}
${sectionHeat(state)}
${sectionMilestones(state)}
${sectionLayers(state)}
<div class="ftr">הופק ב-LIBA · מודול תכנית יישום</div>
</div></body></html>`
}

function fileSafe(name: string): string {
  return (name || 'תכנית-יישום').replace(/[\\/:*?"<>|]/g, '_').slice(0, 80)
}

/** הורדת קובץ HTML עצמאי */
export function downloadPlanHtml(state: ImplPlanState): void {
  const html = buildPlanHtml(state)
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${fileSafe(state.meta.title)}.html`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/** ייצוא PDF דרך html2pdf על הגוף הסטטי */
export async function exportPlanPdf(state: ImplPlanState): Promise<void> {
  const html2pdf = (await import('html2pdf.js' as any)).default
  const html = buildPlanHtml(state)
  // שולפים רק את תוכן ה-wrap לתוך קונטיינר offscreen
  const match = html.match(/<body>([\s\S]*)<\/body>/)
  const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/)
  const holder = document.createElement('div')
  holder.setAttribute('dir', 'rtl')
  holder.style.cssText = 'position:fixed;inset-inline-start:-99999px;top:0;width:1100px;background:#fff'
  // innerHTML בטוח כאן: התוכן מגיע מ-buildPlanHtml שבו כל ערך דינמי מבורח
  // ב-esc() + צבעים מאומתים מול hex, ה-<style> הוא קבוע מהתבנית.
  holder.innerHTML = `<style>${styleMatch?.[1] ?? ''}</style>${match?.[1] ?? ''}`
  document.body.appendChild(holder)
  try {
    await html2pdf().set({
      margin: 8,
      filename: `${fileSafe(state.meta.title)}.pdf`,
      image: { type: 'jpeg', quality: 0.96 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['css', 'avoid-all'] },
    }).from(holder).save()
  } finally {
    holder.remove()
  }
}
