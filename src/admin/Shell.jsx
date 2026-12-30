import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LogOut, Info, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Logos, BrandSwitch, LangButton } from '../components/Header.jsx'
import { useApp } from '../store.jsx'

// Shared frame for the staff dashboards: top bar + side nav (tabs on phones)
export default function Shell({ title, role, tabs, tab, setTab, onSignOut, children }) {
  const { L } = useApp()
  const [navOpen, setNavOpen] = useState(() => { try { return localStorage.getItem('dash-nav') !== 'closed' } catch { return true } })
  const toggleNav = () => setNavOpen(o => { try { localStorage.setItem('dash-nav', o ? 'closed' : 'open') } catch {} return !o })
  return (
    <div className={`dash ${navOpen ? '' : 'nav-closed'}`}>
      <header className="dash-top">
        <button className="icon-btn nav-toggle" onClick={toggleNav} aria-expanded={navOpen} title={navOpen ? L('إغلاق القائمة', 'Close menu') : L('فتح القائمة', 'Open menu')}>
          {navOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
        </button>
        <Logos />
        <span className="dash-title"><b>{title}</b><small>{role}</small></span>
        <span className="grow" />
        <BrandSwitch />
        <LangButton />
        <button className="icon-btn" onClick={onSignOut} title={L('تسجيل الخروج', 'Sign out')}><LogOut size={18} /></button>
      </header>
      <div className="dash-body">
        <nav className="dash-nav">
          {tabs.map(([id, icon, label, count]) => (
            <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)} title={navOpen ? undefined : label}>
              {icon}<span>{label}</span>{count != null && <em>{count}</em>}
            </button>
          ))}
          <div className="dash-nav-foot">
            <Link to="/">{L('← موقع التقديم', '← Application site')}</Link>
          </div>
        </nav>
        <main className="dash-main">
          {children}
        </main>
      </div>
    </div>
  )
}

// sub: a short line of context · bar: 0–100 progress · mark: a target on that bar (0–100)
export function Kpi({ icon, value, label, tone, sub, bar, mark }) {
  return (
    <div className={`kpi ${tone || ''}`}>
      <span className="kpi-ic">{icon}</span>
      <div><b><bdi dir="ltr"><CountUp value={value} /></bdi></b><span>{label}</span></div>
      {(sub || bar != null) && (
        <div className="kpi-foot">
          {bar != null && <span className="kpi-bar"><i style={{ width: `${Math.max(1.5, Math.min(100, bar))}%` }} />{mark != null && <u style={{ insetInlineStart: `${mark}%` }} />}</span>}
          {sub && <small>{sub}</small>}
        </div>
      )}
    </div>
  )
}

// Counts every number inside a value up from zero ("20%", "1/1050", "4,000"), eased, when it first shows or changes
export function CountUp({ value, ms = 1100 }) {
  const str = String(value ?? '')
  const [t, setT] = useState(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0))
  const from = useRef(str)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setT(1); return }
    let raf, start
    setT(0)
    const tick = now => {
      start ??= now
      const k = Math.min(1, (now - start) / ms)
      setT(1 - Math.pow(1 - k, 3))
      if (k < 1) raf = requestAnimationFrame(tick); else from.current = str
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [str, ms])
  const old = from.current === str ? [] : (from.current.match(/\d[\d,]*(\.\d+)?/g) || [])
  let i = 0
  return str.replace(/\d[\d,]*(\.\d+)?/g, m => {
    const end = parseFloat(m.replace(/,/g, '')), beg = parseFloat((old[i++] || '0').replace(/,/g, '')) || 0
    const dec = (m.split('.')[1] || '').length
    const v = beg + (end - beg) * t
    const out = dec ? v.toFixed(dec) : String(Math.round(v))
    return m.includes(',') ? Number(out).toLocaleString('en-US', { minimumFractionDigits: dec }) : out
  })
}

// Horizontal bars: label · bar · value. Optional per-row colour (identity), hover tooltip and click-through.
export function Bars({ rows, max, suffix = '', target, total }) {
  const m = max || Math.max(1, ...rows.map(r => r.value))
  return (
    <div className="hbars">
      {rows.map(r => {
        const Tag = r.onClick ? 'button' : 'div'
        const share = total ? ` · ${Math.round((r.value / total) * 100)}%` : ''
        return (
          <Tag type={r.onClick ? 'button' : undefined} className={`hbar ${r.onClick ? 'click' : ''}`} key={r.label} onClick={r.onClick} style={r.color ? { '--bar': r.color } : undefined}>
            <span className="hb-label">{r.dot && <i className="hb-dot" style={{ background: r.color }} />}{r.label}</span>
            <span className="hb-track">
              <i style={{ width: `${(r.value / m) * 100}%` }} />
              {target != null && <u style={{ insetInlineStart: `${(target / m) * 100}%` }} />}
              <em className="hb-tip"><b>{r.value}{suffix}</b>{share}{r.tip ? ` · ${r.tip}` : ''}</em>
            </span>
            <span className="hb-val">{r.value}{suffix}</span>
          </Tag>
        )
      })}
    </div>
  )
}

export function LoginCard({ icon, title, sub, children }) {
  const { L } = useApp()
  return (
    <div className="login-page">
      <div className="login-top"><Logos /><span className="grow" /><BrandSwitch /><LangButton /></div>
      <div className="login-card">
        <span className="login-ic">{icon}</span>
        <h1>{title}</h1>
        <p>{sub}</p>
        {children}
        <p className="login-note"><Info size={13} /> {L('يتم التحقق من الدخول على خادم نمو.', 'Sign-in is checked by the Nomu server.')}</p>
        <Link to="/" className="text-btn center">{L('← العودة لموقع التقديم', '← Back to the application site')}</Link>
      </div>
    </div>
  )
}
