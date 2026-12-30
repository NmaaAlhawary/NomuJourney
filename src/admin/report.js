// Exports beyond CSV: an Excel workbook (HTML table Excel opens natively, Arabic-safe)
// and a one-page printable report for Al Ghurair — "Save as PDF" from the print dialog.
import { PATHWAYS, GOVERNORATES } from '../data.js'

const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const UNI = { ttu: 'Tafila Technical University', mutah: 'Mutah University', ahu: 'Al-Hussein Bin Talal University' }
const DEC = { accept: 'Accepted', waitlist: 'Waitlist', notnow: 'Declined', update: 'Update requested' }

export function exportExcel(rows, name) {
  const head = ['Reference', 'Name (AR)', 'Name (EN)', 'Gender', 'University', 'Governorate', 'Year', 'Pathway', 'Ambassador', 'Video / letter', 'Motivation rating', 'Sprint days', 'Score', 'AI suggests', 'Decision', 'Tags', 'Checks', 'Phone', 'Email', 'Example data']
  const body = rows.map(a => [a.ref, a.info.nameAr, a.info.nameEn, a.info.gender === 'f' ? 'F' : 'M', UNI[a.info.uni] || a.info.uni, gov(a.info.gov), a.info.year, PATHWAYS[a.pathway]?.en.name,
    a.info.referral, a.submission?.kind || '', a.rating ? `${a.rating.v}/5` : '', a.sprint, a.s.total, a.s.suggest, DEC[a.decision?.decision] || '', (a.tags || []).join(', '),
    (a.checks || []).map(c => c.type).join(', '), a.info.phone ? '+962' + a.info.phone : '', a.info.email, a.demo ? 'yes' : 'no'])
  const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1">
<tr>${head.map(h => `<th style="background:#9E0430;color:#fff">${esc(h)}</th>`).join('')}</tr>
${body.map(r => `<tr>${r.map(v => `<td style="mso-number-format:'\\@'">${esc(v)}</td>`).join('')}</tr>`).join('\n')}
</table></body></html>`
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
const gov = g => GOVERNORATES.find(x => x[0] === g)?.[2] || g || ''

export function openReport(rows, cfg) {
  const pct = (n, d = rows.length) => d ? Math.round((n / d) * 100) : 0
  const by = (key, list = rows) => list.reduce((m, a) => { const k = key(a); m[k] = (m[k] || 0) + 1; return m }, {})
  const dec = by(a => a.decision?.decision || 'none')
  const women = rows.filter(a => a.info.gender === 'f').length
  const uniRows = ['ttu', 'mutah', 'ahu'].map(u => {
    const l = rows.filter(a => a.info.uni === u), acc = l.filter(a => a.decision?.decision === 'accept')
    return [UNI[u], l.length, acc.length, `${cfg.seatsPerUni - acc.length}`, `${pct(l.filter(a => a.info.gender === 'f').length, l.length)}%`, `${pct(l.filter(a => a.sprint === 7).length, l.length)}%`]
  })
  const pathRows = Object.keys(PATHWAYS).map(k => { const l = rows.filter(a => a.pathway === k); return [PATHWAYS[k].en.name, l.length, l.filter(a => a.decision?.decision === 'accept').length] }).sort((a, b) => b[1] - a[1])
  const govRows = Object.entries(by(a => a.info.gov)).sort((a, b) => b[1] - a[1]).map(([g, n]) => [gov(g), n, cfg.reach?.[g] || '—'])
  const table = (head, body) => `<table><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${body.map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</table>`
  const kpi = (v, l) => `<div class="k"><b>${esc(v)}</b><span>${esc(l)}</span></div>`
  const demo = rows.some(a => a.demo)
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Nomu South — selection report</title><style>
body{font:13px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;color:#1d1a1e;margin:32px;max-width:900px}
h1{font-size:24px;margin:0;color:#9E0430} h2{font-size:15px;margin:22px 0 8px;color:#9E0430}
.sub{color:#6b6470;margin:2px 0 18px} .note{background:#fff6e5;border:1px solid #f0d9a8;padding:8px 12px;border-radius:8px;margin-bottom:14px}
.ks{display:grid;grid-template-columns:repeat(4,1fr);gap:10px} .k{border:1px solid #eee;border-radius:10px;padding:10px 12px}
.k b{display:block;font-size:22px} .k span{color:#6b6470;font-size:12px}
table{width:100%;border-collapse:collapse} th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #eee} th{font-size:11px;color:#6b6470;text-transform:uppercase}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:24px} @media print{body{margin:12mm}.noprint{display:none}}
button{font:inherit;padding:8px 14px;border-radius:8px;border:0;background:#9E0430;color:#fff;cursor:pointer}
</style></head><body>
<p class="noprint"><button onclick="print()">Print / Save as PDF</button></p>
<h1>Nomu South — selection report</h1>
<p class="sub">Intake 1 · generated ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · HTUx × Al Ghurair Foundation</p>
${demo ? '<p class="note">Includes example applicants used to demonstrate the dashboard — not real people.</p>' : ''}
<div class="ks">${kpi(rows.length, 'applications')}${kpi(`${dec.accept || 0} / ${cfg.seatsPerUni * 3}`, 'seats filled')}${kpi(`${pct(women)}%`, 'women (target 50%)')}${kpi(`${pct(rows.filter(a => a.sprint === 7).length)}%`, 'finished the Starter Sprint')}</div>
<div class="ks" style="margin-top:10px">${kpi(dec.waitlist || 0, 'on the waitlist')}${kpi(dec.notnow || 0, 'declined')}${kpi(dec.none || 0, 'not decided yet')}${kpi(`${pct(rows.filter(a => a.submission).length)}%`, 'sent a video or letter')}</div>
<h2>By university</h2>${table(['University', 'Applications', 'Accepted', 'Seats left', 'Women', 'Sprint finished'], uniRows)}
<div class="cols"><div><h2>By pathway</h2>${table(['Pathway', 'Applications', 'Accepted'], pathRows)}</div>
<div><h2>By governorate</h2>${table(['Governorate', 'Applications', 'Target'], govRows)}</div></div>
</body></html>`
  const w = window.open('', '_blank')
  if (!w) return false
  w.document.write(html); w.document.close()
  return true
}

// Example applicants have no real files: open a generated, clearly-labelled sample so the review flow still works.
export function openExampleDoc(a, f) {
  const i = a.info, isCv = /^CV-/i.test(f.name)
  const w = window.open('', '_blank')
  if (!w) return false
  const body = isCv ? `
<h1>${esc(i.nameEn)}</h1><p class="sub">${esc(i.email)} · ${esc(gov(i.gov))}, Jordan</p>
<h2>Education</h2><p>${esc(UNI[i.uni] || 'University')} — ${i.year === 'grad' ? 'Graduate' : 'Year ' + esc(i.year)}</p>
<h2>Interested in</h2><p>${esc(PATHWAYS[a.pathway]?.en.name)}</p>
<h2>Skills</h2><ul><li>Microsoft Office, Google Workspace</li><li>Team projects and presentations</li><li>Arabic (native), English (intermediate)</li></ul>
<h2>Activities</h2><ul><li>Volunteer, university student club</li><li>Online courses in ${esc(PATHWAYS[a.pathway]?.en.name)}</li></ul>`
    : `<div class="cert"><p class="sub">Certificate of completion</p><h1>${esc(f.name.replace(/\.pdf$/i, '').replace(/[-_]/g, ' '))}</h1><p>awarded to</p><h2>${esc(i.nameEn)}</h2></div>`
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(f.name)} (example)</title><style>
body{font:14px/1.6 system-ui,sans-serif;max-width:720px;margin:40px auto;padding:0 20px;color:#1d1a1e}
.ex{background:#fff6e5;border:1px solid #f0d9a8;padding:8px 12px;border-radius:8px;font-size:12.5px}
h1{margin:18px 0 0;color:#9E0430} h2{font-size:15px;margin:20px 0 4px;color:#9E0430} .sub{color:#6b6470;margin:0}
.cert{margin-top:30px;border:3px double #9E0430;border-radius:12px;padding:50px 30px;text-align:center}
</style></head><body><p class="ex">Example document generated for the demo — not a real person's file.</p>${body}</body></html>`)
  w.document.close()
  return true
}
