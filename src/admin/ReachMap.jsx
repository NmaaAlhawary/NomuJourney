import { useState } from 'react'
import { useApp } from '../store.jsx'
import { GOVERNORATES } from '../data.js'

// Simplified outline of Jordan's four southern governorates (lon, lat) — a guide, not a survey map.
const OUTLINE = [[35.42, 31.45], [35.95, 31.5], [36.3, 31.25], [37.0, 31.0], [37.95, 30.55], [37.65, 30.33], [37.5, 30.0], [36.75, 29.87], [36.5, 29.5], [36.07, 29.19], [34.96, 29.36], [35.15, 30.0], [35.35, 30.6]]
// rough lines between Karak / Tafilah / Ma'an / Aqaba
const BORDERS = [
  [[35.47, 31.02], [35.9, 31.0], [36.3, 31.25]],
  [[35.37, 30.62], [35.75, 30.55], [35.95, 30.95]],
  [[35.12, 29.95], [35.6, 29.75], [36.07, 29.19]],
]
const CITY = { karak: [35.7, 31.24], tafilah: [35.6, 30.8], maan: [35.95, 30.2], aqaba: [35.38, 29.72] }  // markers sit inside each governorate, near its main city
const UNI_AT = { karak: 'Mutah', tafilah: 'TTU', maan: 'AHU' }
const SOUTH = Object.keys(CITY)

const W = 420, H = 380, X0 = 34.85, X1 = 38.05, Y0 = 29.1, Y1 = 31.6
const px = ([lon, lat]) => [((lon - X0) / (X1 - X0)) * W, ((Y1 - lat) / (Y1 - Y0)) * H]
const path = pts => pts.map((p, i) => (i ? 'L' : 'M') + px(p).map(n => n.toFixed(1)).join(' ')).join(' ')

export default function ReachMap({ rows, targets, onPick }) {
  const { L } = useApp()
  const [hover, setHover] = useState(null)
  const count = g => rows.filter(a => a.info.gov === g).length
  const women = g => rows.filter(a => a.info.gov === g && a.info.gender === 'f').length
  const max = Math.max(1, ...SOUTH.map(count))
  const others = GOVERNORATES.filter(([g]) => !SOUTH.includes(g)).map(([g, ar, en]) => ({ g, name: L(ar, en), n: count(g) })).filter(x => x.n).sort((a, b) => b.n - a.n)
  const southTotal = SOUTH.reduce((s, g) => s + count(g), 0)
  const name = g => { const x = GOVERNORATES.find(v => v[0] === g); return x ? L(x[1], x[2]) : g }
  return (
    <div className="reach">
      <svg viewBox={`0 0 ${W} ${H}`} className="reach-map" role="img" aria-label={L('خريطة الطلبات في الجنوب', 'Map of applications in the south')}>
        <path d={path(OUTLINE) + 'Z'} className="rm-land" />
        {BORDERS.map((b, i) => <path key={i} d={path(b)} className="rm-border" />)}
        <text {...xy(px([35.25, 31.45]))} className="rm-sea">{L('البحر الميت', 'Dead Sea')}</text>
        <text {...xy(px([34.9, 29.2]))} className="rm-sea">{L('خليج العقبة', 'Gulf of Aqaba')}</text>
        {SOUTH.map(g => {
          const [x, y] = px(CITY[g]), n = count(g), r = 9 + Math.sqrt(n / max) * 19
          const t = targets?.[g], pct = t ? Math.min(1, n / t) : 0
          return (
            <g key={g} className={`rm-city ${hover === g ? 'on' : ''}`} onMouseEnter={() => setHover(g)} onMouseLeave={() => setHover(null)}
              onClick={() => onPick?.(g)} tabIndex={0} role="button" onKeyDown={e => e.key === 'Enter' && onPick?.(g)}>
              <circle cx={x} cy={y} r={r} className="rm-bubble" />
              {t > 0 && <circle cx={x} cy={y} r={r + 5} className="rm-ring" pathLength="100" strokeDasharray={`${pct * 100} 100`} transform={`rotate(-90 ${x} ${y})`} />}
              <text x={x} y={y + 5} className="rm-n">{n}</text>
              <text x={x + r + 10} y={y - 2} className="rm-name">{name(g)}</text>
              <text x={x + r + 10} y={y + 14} className="rm-sub">{t ? L(`الهدف ${t}`, `target ${t}`) : ''}{UNI_AT[g] ? ` · ${UNI_AT[g]}` : ''}</text>
            </g>
          )
        })}
      </svg>
      <div className="reach-side">
        <div className="reach-total"><b>{southTotal}</b><span>{L(`من ${rows.length} طلب من الجنوب`, `of ${rows.length} applications from the south`)}</span></div>
        {SOUTH.map(g => {
          const n = count(g), t = targets?.[g] || 0
          return (
            <button key={g} className={`reach-row ${hover === g ? 'on' : ''}`} onMouseEnter={() => setHover(g)} onMouseLeave={() => setHover(null)} onClick={() => onPick?.(g)}>
              <span className="rr-top"><b>{name(g)}</b><small><bdi dir="ltr">{n}{t ? ` / ${t}` : ''}</bdi> · {n ? Math.round((women(g) / n) * 100) : 0}% {L('نساء', 'women')}</small></span>
              <span className="rr-bar"><i style={{ width: `${t ? Math.min(100, (n / t) * 100) : 0}%` }} className={t && n >= t ? 'met' : ''} /></span>
            </button>
          )
        })}
        {others.length > 0 && <p className="dash-muted small">{L('من خارج الجنوب: ', 'Outside the south: ')}{others.map(o => `${o.name} ${o.n}`).join(' · ')}</p>}
      </div>
    </div>
  )
}
const xy = ([x, y]) => ({ x, y })
