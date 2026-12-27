import { Link } from 'react-router-dom'
import { Languages } from 'lucide-react'
import { useApp } from '../store.jsx'

const base = import.meta.env.BASE_URL

export function Logos({ compact }) {
  return (
    <Link to="/" className="logos" aria-label="HTUx · Nomu AlGhurair">
      <img src={`${base}htux-logo.png`} alt="HTUx" className="logo-htux" />
      {!compact && <><span className="logo-sep" /><img src={`${base}nomu-title.png`} alt="نمو الغرير" className="logo-nomu" /></>}
    </Link>
  )
}

export function BrandSwitch() {
  const { S, set, L } = useApp()
  return (
    <div className="swatches" role="radiogroup" aria-label={L('ألوان التصميم', 'Colour scheme')}>
      {[['htux', 'HTUx'], ['agf', 'AGF']].map(([id, label]) => (
        <button key={id} role="radio" aria-checked={S.brand === id} title={label}
          className={`swatch swatch-${id} ${S.brand === id ? 'on' : ''}`} onClick={() => set({ brand: id })}>
          <span className="sr">{label}</span>
        </button>
      ))}
    </div>
  )
}

export function LangButton() {
  const { S, set } = useApp()
  return (
    <button className="icon-pill" onClick={() => set({ lang: S.lang === 'ar' ? 'en' : 'ar' })}>
      <Languages size={16} /> {S.lang === 'ar' ? 'EN' : 'عربي'}
    </button>
  )
}

export default function Header({ cta, compact }) {
  const { L } = useApp()
  return (
    <header className="header">
      <div className="wrap header-row">
        <Logos compact={compact} />
        <span className="grow" />
        <BrandSwitch />
        <LangButton />
        {cta && <Link to="/apply/1" className="btn btn-primary btn-sm hide-sm">{L('قدّم الآن', 'Apply now')}</Link>}
      </div>
    </header>
  )
}

export function Pixels({ n = 8, className = '' }) {
  return <span className={`pixels ${className}`} aria-hidden>{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>
}
