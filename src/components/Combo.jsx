import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Search, Check, ChevronDown, X, CornerDownLeft } from 'lucide-react'
import { useApp } from '../store.jsx'

// Arabic-friendly matching: ignore hamza/alef forms, taa marbuta, alef maqsura, tashkeel and case
export const norm = s => String(s || '').toLowerCase()
  .replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/^ال/, '').replace(/\s+/g, ' ').trim()

function Mark({ text, q }) {
  if (!q) return text
  // find the match on the normalised string and map back by position (normalising keeps length except removed marks)
  const t = String(text), n = norm(t), i = n.indexOf(norm(q))
  if (i < 0) return t
  // approximate mapping: walk the original until the normalised prefix length is reached
  let a = 0, seen = 0
  while (a < t.length && norm(t.slice(0, a + 1)).length <= i) a++
  let b = a; seen = norm(q).length
  while (b < t.length && norm(t.slice(a, b)).length < seen) b++
  return <>{t.slice(0, a)}<mark>{t.slice(a, b)}</mark>{t.slice(b)}</>
}

/**
 * Searchable picker. items: [{ value, label, sub?, group? }]. Free text allowed when `free`.
 */
export default function Combo({ id, value, onChange, items, placeholder, icon: Icon, groups, free = true, emptyText }) {
  const { L } = useApp()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [hi, setHi] = useState(0)
  const box = useRef(null), input = useRef(null), list = useRef(null)
  const lid = useId()

  const shown = useMemo(() => {
    const n = norm(q)
    return items.filter(it => !n || norm(it.label).includes(n) || norm(it.sub).includes(n))
  }, [items, q])
  const exact = shown.some(it => norm(it.label) === norm(q))
  const options = [...shown, ...(free && q.trim() && !exact ? [{ value: q.trim(), label: q.trim(), custom: true }] : [])]

  useEffect(() => { setHi(0) }, [q])
  useEffect(() => {
    const close = e => { if (box.current && !box.current.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', close); return () => document.removeEventListener('pointerdown', close)
  }, [])
  useEffect(() => { list.current?.querySelector(`[data-i="${hi}"]`)?.scrollIntoView({ block: 'nearest' }) }, [hi, open])

  const pick = it => { onChange(it.value); setQ(''); setOpen(false); input.current?.blur() }
  const key = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi(h => Math.min(options.length - 1, h + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(0, h - 1)) }
    else if (e.key === 'Enter' && open && options[hi]) { e.preventDefault(); pick(options[hi]) }
    else if (e.key === 'Escape') { setOpen(false) }
  }

  let lastGroup = null
  return (
    <div className={`combo ${open ? 'open' : ''} ${value ? 'has' : ''}`} ref={box}>
      <div className="combo-field" onClick={() => { setOpen(true); input.current?.focus() }}>
        {Icon && <Icon size={18} className="combo-ic" />}
        <input id={id} ref={input} role="combobox" aria-expanded={open} aria-controls={lid} aria-autocomplete="list" autoComplete="off"
          value={open ? q : value || ''} placeholder={value && open ? value : placeholder}
          onChange={e => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} onKeyDown={key} />
        {value && !open
          ? <button type="button" className="combo-x" aria-label={L('مسح', 'Clear')} onClick={e => { e.stopPropagation(); onChange(''); setQ(''); setOpen(true); input.current?.focus() }}><X size={16} /></button>
          : <ChevronDown size={18} className="combo-chev" />}
      </div>
      {open && (
        <div className="combo-pop" role="listbox" id={lid} ref={list}>
          <div className="combo-count"><Search size={13} /> {q ? L(`${shown.length} نتيجة`, `${shown.length} results`) : L(`${items.length} خياراً — ابدأ بالكتابة للبحث`, `${items.length} options — type to search`)}</div>
          {options.map((it, i) => {
            const head = groups && !it.custom && it.group !== lastGroup ? (lastGroup = it.group, <div key={'g' + it.group} className="combo-group">{groups[it.group]}</div>) : null
            return (
              <div key={it.custom ? '__custom' : it.value}>
                {head}
                <button type="button" role="option" aria-selected={value === it.value} data-i={i}
                  className={`combo-opt ${i === hi ? 'hi' : ''} ${value === it.value ? 'sel' : ''} ${it.custom ? 'custom' : ''}`}
                  onMouseEnter={() => setHi(i)} onClick={() => pick(it)}>
                  {it.custom
                    ? <><CornerDownLeft size={15} /><span><b>{L('استخدم', 'Use')} «{it.label}»</b><small>{L('غير موجودة في القائمة', 'Not in the list')}</small></span></>
                    : <><span className="combo-t"><b><Mark text={it.label} q={q} /></b>{it.sub && <small><Mark text={it.sub} q={q} /></small>}</span>{value === it.value && <Check size={16} className="combo-ok" />}</>}
                </button>
              </div>
            )
          })}
          {!options.length && <div className="combo-empty">{emptyText || L('لا نتائج', 'No results')}</div>}
        </div>
      )}
    </div>
  )
}
