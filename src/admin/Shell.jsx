import { Link } from 'react-router-dom'
import { LogOut, Info } from 'lucide-react'
import { Logos, BrandSwitch, LangButton } from '../components/Header.jsx'
import { useApp } from '../store.jsx'

// Shared frame for the staff dashboards: top bar + side nav (tabs on phones)
export default function Shell({ title, role, tabs, tab, setTab, onSignOut, children }) {
  const { L } = useApp()
  return (
    <div className="dash">
      <header className="dash-top">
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
            <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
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

export function Kpi({ icon, value, label, tone }) {
  return (
    <div className={`kpi ${tone || ''}`}>
      <span className="kpi-ic">{icon}</span>
      <div><b><bdi dir="ltr">{value}</bdi></b><span>{label}</span></div>
    </div>
  )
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
        <p className="login-note"><Info size={13} /> {L('نسخة تجريبية — لا يوجد تحقق حقيقي من الهوية بعد.', 'Demo version — there is no real authentication yet.')}</p>
        <Link to="/" className="text-btn center">{L('← العودة لموقع التقديم', '← Back to the application site')}</Link>
      </div>
    </div>
  )
}
