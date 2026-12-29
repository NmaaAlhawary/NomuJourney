import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Camera, Check, Loader2, ShieldCheck, RotateCcw, AlertCircle } from 'lucide-react'
import { useApp } from '../store.jsx'
import { scanBack, scanFront } from '../idscan.js'

// Two tiles (back = MRZ, front = Arabic name). Each opens the phone camera, reads the card on-device
// and fills the matching fields. The applicant can still edit everything afterwards.
export default function IdScan() {
  const { S, setInfo, L } = useApp()
  const filled = S.info._auto || []
  // guided flow: back (MRZ) first, then the card flips to the front
  const [side, setSide] = useState(filled.includes('nid') && !filled.includes('nameAr') ? 'front' : filled.includes('nameAr') ? 'done' : 'back')
  const [st, setSt] = useState({ st: 'idle' })
  const [got, setGot] = useState({ back: filled.includes('nid'), front: filled.includes('nameAr') })
  const ref = useRef()

  const run = async file => {
    if (!file) return
    const cur = side === 'done' ? 'back' : side
    setSt({ st: 'busy', p: 0 })
    try {
      const r = await (cur === 'back' ? scanBack : scanFront)(file, p => setSt(s => ({ ...s, p })))
      if (!r) { setSt({ st: 'fail' }); return }
      const f = { ...r.fields }
      // the front's Arabic OCR is weaker than the MRZ: don't let it overwrite MRZ values
      if (cur === 'front') for (const k of ['nid', 'dob', 'gender']) if (filled.includes(k) && S.info[k]) delete f[k]
      setInfo({ ...f, _auto: [...new Set([...filled, ...Object.keys(f)])] })
      setGot(g => ({ ...g, [cur]: true }))
      setSt({ st: 'idle', warn: r.checks && r.checks.dob === false })
      setSide(cur === 'back' ? 'front' : 'done')
    } catch (e) {
      console.error(e); setSt({ st: 'fail' })
    }
  }
  const pick = () => ref.current?.click()
  const labels = {
    nameAr: L('الاسم بالعربية', 'Arabic name'), nameEn: L('الاسم بالإنجليزية', 'English name'), nid: L('الرقم الوطني', 'National ID'),
    dob: L('تاريخ الميلاد', 'Date of birth'), gender: L('الجنس', 'Gender'), jordanian: L('الجنسية', 'Nationality'),
  }
  const showSide = side === 'done' ? 'front' : side
  const steps = [['back', L('الوجه الخلفي', 'Back')], ['front', L('الوجه الأمامي', 'Front')]]

  return (
    <section className="idscan guided">
      <input ref={ref} type="file" accept="image/*" capture="environment" hidden onChange={e => { run(e.target.files?.[0]); e.target.value = '' }} />
      <div className="ids-steps">
        {steps.map(([k, t], i) => (
          <span key={k} className={`ids-step ${got[k] ? 'done' : ''} ${side === k ? 'cur' : ''}`}>
            <i>{got[k] ? <Check size={12} strokeWidth={3} /> : i + 1}</i>{t}
          </span>
        ))}
      </div>

      <button type="button" className={`ids-card ${st.st}`} onClick={pick} disabled={st.st === 'busy'} aria-label={L('التقاط صورة', 'Take photo')}>
        <AnimatePresence mode="wait">
          <motion.span key={showSide} className="ids-art" initial={{ rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} exit={{ rotateY: -90, opacity: 0 }} transition={{ duration: 0.32 }}>
            {showSide === 'back' ? <IdBackArt /> : <IdFrontArt />}
          </motion.span>
        </AnimatePresence>
        {side !== 'done' && <span className="ids-finder" aria-hidden><i /><i /><i /><i /><b /></span>}
        {st.st === 'busy' && <span className="id-busy"><Loader2 size={22} className="spin" /> {Math.round((st.p || 0) * 100)}%<i style={{ width: `${(st.p || 0) * 100}%` }} /></span>}
        {side === 'done' && <span className="id-ok"><Check size={16} strokeWidth={3} /></span>}
      </button>

      <div className="ids-text">
        {side === 'back' && <><b>{L('صوّر الوجه الخلفي للهوية', 'Photograph the back of your ID')}</b><small>{L('نقرأ الاسم بالإنجليزية والرقم الوطني وتاريخ الميلاد', 'We read your English name, national ID and birth date')}</small></>}
        {side === 'front' && <><b>{L('رائع! الآن الوجه الأمامي', 'Great! Now the front')}</b><small>{L('لنقرأ اسمك الكامل بالعربية', 'So we can read your full Arabic name')}</small></>}
        {side === 'done' && <><b>{L('تمت قراءة الهوية', 'ID read')}</b><small className="ok">{L('تمت تعبئة:', 'Filled:')} {filled.map(k => labels[k]).filter(Boolean).join('، ')}</small></>}
        {st.warn && <small className="warn"><AlertCircle size={12} /> {L('تأكد من تاريخ الميلاد', 'Please check the birth date')}</small>}
        {st.st === 'fail' && <small className="warn"><AlertCircle size={12} /> {L('لم نتمكن من القراءة — صوّر بإضاءة جيدة وبدون انعكاس', 'Couldn’t read it — try good light and no glare')}</small>}
      </div>

      {side !== 'done' ? (
        <div className="ids-actions">
          <button type="button" className="btn btn-primary btn-lg btn-block" onClick={pick} disabled={st.st === 'busy'}>
            {st.st === 'busy' ? <><Loader2 size={18} className="spin" /> {L('نقرأ الهوية…', 'Reading…')}</> : <><Camera size={18} /> {side === 'back' ? L('صوّر الوجه الخلفي', 'Photograph the back') : L('صوّر الوجه الأمامي', 'Photograph the front')}</>}
          </button>
          {side === 'front' && <button type="button" className="text-btn center" onClick={() => setSide('done')}>{L('تخطَّ — سأكتب الاسم بالعربية بنفسي', 'Skip — I’ll type the Arabic name')}</button>}
        </div>
      ) : (
        <button type="button" className="text-btn center" onClick={() => { setSide('back'); setSt({ st: 'idle' }) }}><RotateCcw size={14} /> {L('إعادة التصوير', 'Retake photos')}</button>
      )}
      <p className="idscan-privacy"><ShieldCheck size={14} /> {L('لا تُرفع صورة الهوية إلى أي خادم. تتم القراءة على جهازك.', 'Your ID photo is never uploaded. It’s read on your device.')}</p>
    </section>
  )
}

// Illustrations of a national ID card (no real data) so applicants know which side to photograph
// soft card background with fine wavy security lines
function CardBase({ id }) {
  const waves = Array.from({ length: 9 }, (_, k) => {
    const y = 30 + k * 20, a = 6 + (k % 3) * 2
    let d = `M -10 ${y}`
    for (let x = -10; x <= 330; x += 20) d += ` Q ${x + 10} ${y + (((x / 20) | 0) % 2 ? a : -a)} ${x + 20} ${y}`
    return <path key={k} d={d} className="ida-wave" />
  })
  return (
    <>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="ida-g1" /><stop offset=".55" className="ida-g2" /><stop offset="1" className="ida-g3" />
        </linearGradient>
        <clipPath id={`c${id}`}><rect x="1" y="1" width="318" height="200" rx="16" /></clipPath>
      </defs>
      <rect x="1" y="1" width="318" height="200" rx="16" fill={`url(#g${id})`} />
      <g clipPath={`url(#c${id})`}>{waves}<circle cx="250" cy="150" r="70" className="ida-ring" /><circle cx="250" cy="150" r="52" className="ida-ring" /></g>
      <rect x="1" y="1" width="318" height="200" rx="16" className="ida-card" />
    </>
  )
}

function IdFrontArt() {
  return (
    <svg viewBox="0 0 320 202" aria-hidden>
      <CardBase id="f" />
      <rect x="1" y="1" width="318" height="38" rx="16" className="ida-band" /><rect x="1" y="24" width="318" height="15" className="ida-band" />
      <circle cx="26" cy="20" r="9" className="ida-seal" />
      <rect x="44" y="13" width="92" height="6" rx="3" className="ida-band-ln" /><rect x="44" y="23" width="62" height="5" rx="2.5" className="ida-band-ln" />
      <rect x="226" y="54" width="76" height="94" rx="10" className="ida-photo" />
      <circle cx="264" cy="88" r="15" className="ida-person" /><path d="M238 140c3-18 14-27 26-27s23 9 26 27z" className="ida-person" />
      <rect x="20" y="58" width="150" height="9" rx="4.5" className="ida-ln strong" />
      <rect x="20" y="78" width="118" height="7" rx="3.5" className="ida-ln" />
      <rect x="20" y="100" width="70" height="6" rx="3" className="ida-ln soft" /><rect x="100" y="100" width="70" height="6" rx="3" className="ida-ln soft" />
      <rect x="20" y="118" width="96" height="6" rx="3" className="ida-ln soft" />
      <rect x="20" y="154" width="40" height="30" rx="6" className="ida-chip" />
      <path d="M20 164h40M20 174h40M33 154v30M47 154v30" className="ida-chip-ln" />
      <rect x="226" y="162" width="76" height="8" rx="4" className="ida-ln soft" />
    </svg>
  )
}

function IdBackArt() {
  const bars = [3, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 1, 2, 1, 3, 2, 1]
  let x = 20
  return (
    <svg viewBox="0 0 320 202" aria-hidden>
      <CardBase id="b" />
      <rect x="20" y="20" width="40" height="30" rx="6" className="ida-chip" transform="translate(242 0)" />
      <g className="ida-bar">{bars.map((w, i) => { const r = <rect key={i} x={x} y="20" width={w * 2} height="40" rx=".6" />; x += w * 2 + 3; return r })}</g>
      <rect x="20" y="76" width="130" height="7" rx="3.5" className="ida-ln soft" /><rect x="20" y="92" width="96" height="7" rx="3.5" className="ida-ln soft" />
      <rect x="1" y="116" width="318" height="85" className="ida-mrz-bg" clipPath="url(#cb)" />
      <text x="160" y="140" className="ida-mrz">IDJOR9900000000&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;</text>
      <text x="160" y="160" className="ida-mrz">0001017F3001018JOR&lt;&lt;&lt;&lt;&lt;&lt;</text>
      <text x="160" y="180" className="ida-mrz">NAME&lt;&lt;SURNAME&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;</text>
    </svg>
  )
}
