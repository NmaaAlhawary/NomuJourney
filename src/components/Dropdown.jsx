import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown } from 'lucide-react'

// One designed dropdown for every list on the site (replaces the native <select>).
// options: [[value, label, extra?]] where extra may be { icon, color, hint }.
// Keyboard: ↑/↓ move, Enter/Space pick, Esc close, typing jumps to a matching label.
export default function Dropdown({ value, onChange, options, all, placeholder, id, className = '', invalid }) {
  const list = all != null ? [['', all], ...options] : options
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const box = useRef(null), menu = useRef(null), typed = useRef({ s: '', t: 0 })
  const lid = useId()
  const cur = list.find(o => o[0] === value)
  const pick = v => { onChange(v); setOpen(false); box.current?.querySelector('button')?.focus() }

  useEffect(() => {
    if (!open) return
    setHi(Math.max(0, list.findIndex(o => o[0] === value)))
    const out = e => { if (!box.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', out)
    return () => document.removeEventListener('pointerdown', out)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { // keep the highlighted row in view
    if (open) menu.current?.children[hi]?.scrollIntoView({ block: 'nearest' })
  }, [hi, open])

  const key = e => {
    if (e.key === 'Escape') { setOpen(false); return }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return setOpen(true)
      setHi(h => (h + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length)
      return
    }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return open ? pick(list[hi][0]) : setOpen(true) }
    if (e.key === 'Tab') return setOpen(false)
    if (e.key.length === 1) { // type-ahead
      const now = Date.now(), t = typed.current
      t.s = (now - t.t < 700 ? t.s : '') + e.key.toLowerCase(); t.t = now
      const k = list.findIndex(o => String(o[1]).toLowerCase().includes(t.s))
      if (k >= 0) { setHi(k); if (!open) setOpen(true) }
    }
  }

  const Dot = ({ o }) => o?.[2]?.icon ? <span className="dd-ic" style={o[2].color ? { color: o[2].color } : undefined}>{o[2].icon}</span>
    : o?.[2]?.color ? <i className="dd-dot" style={{ background: o[2].color }} /> : null

  return (
    <div className={`dd ${open ? 'open' : ''} ${value ? 'has' : ''} ${invalid ? 'bad' : ''} ${className}`} ref={box}>
      <button type="button" id={id} className="dd-btn" aria-haspopup="listbox" aria-expanded={open} aria-controls={lid} onClick={() => setOpen(o => !o)} onKeyDown={key}>
        <Dot o={cur} />
        <span className={`dd-val ${cur ? '' : 'ph'}`}>{cur ? cur[1] : placeholder}</span>
        <ChevronDown size={16} className="dd-chev" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul id={lid} ref={menu} role="listbox" className="dd-menu"
            initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.98 }} transition={{ duration: 0.14 }}>
            {list.map((o, k) => (
              <li key={o[0] || '_all'} role="option" aria-selected={o[0] === value}
                className={`${o[0] === value ? 'sel' : ''} ${k === hi ? 'hi' : ''} ${o[0] === '' ? 'all' : ''}`}
                onPointerEnter={() => setHi(k)} onClick={() => pick(o[0])}>
                <Dot o={o} />
                <span className="dd-lbl">{o[1]}{o[2]?.hint && <small>{o[2].hint}</small>}</span>
                {o[0] === value && <Check size={16} strokeWidth={2.6} className="dd-check" />}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
