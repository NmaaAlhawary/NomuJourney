import { useRef, useState } from 'react'
import { ScanLine, Camera, Check, Loader2, ShieldCheck, RotateCcw, AlertCircle, IdCard } from 'lucide-react'
import { useApp } from '../store.jsx'
import { scanBack, scanFront } from '../idscan.js'

// Two tiles (back = MRZ, front = Arabic name). Each opens the phone camera, reads the card on-device
// and fills the matching fields. The applicant can still edit everything afterwards.
export default function IdScan() {
  const { S, setInfo, L } = useApp()
  const [state, setState] = useState({ back: { st: 'idle' }, front: { st: 'idle' } })
  const filled = S.info._auto || []

  const run = async (side, file) => {
    if (!file) return
    const thumb = URL.createObjectURL(file)
    setState(s => ({ ...s, [side]: { st: 'busy', p: 0, thumb } }))
    try {
      const r = await (side === 'back' ? scanBack : scanFront)(file, p =>
        setState(s => ({ ...s, [side]: { ...s[side], p } })))
      if (!r) {
        setState(s => ({ ...s, [side]: { st: 'fail', thumb } }))
        return
      }
      const f = { ...r.fields }
      // the front's Arabic OCR is weaker than the MRZ: don't let it overwrite MRZ values
      if (side === 'front') for (const k of ['nid', 'dob', 'gender']) if (filled.includes(k) && S.info[k]) delete f[k]
      const keys = Object.keys(f)
      setInfo({ ...f, _auto: [...new Set([...filled, ...keys])] })
      setState(s => ({ ...s, [side]: { st: 'done', thumb, keys, warn: r.checks && r.checks.dob === false } }))
    } catch (e) {
      console.error(e)
      setState(s => ({ ...s, [side]: { st: 'fail', thumb } }))
    }
  }

  const labels = {
    nameAr: L('الاسم بالعربية', 'Arabic name'), nameEn: L('الاسم بالإنجليزية', 'English name'), nid: L('الرقم الوطني', 'National ID'),
    dob: L('تاريخ الميلاد', 'Date of birth'), gender: L('الجنس', 'Gender'), jordanian: L('الجنسية', 'Nationality'),
  }

  return (
    <section className="idscan">
      <div className="idscan-head">
        <span className="idscan-ic"><ScanLine size={22} /></span>
        <div>
          <h2>{L('امسح هويتك وسنعبّئ البيانات عنك', 'Scan your ID and we’ll fill it in')}</h2>
          <p>{L('صوّر الوجه الخلفي للهوية (والأمامي للاسم بالعربية). تتم القراءة على جهازك.', 'Photograph the back of your ID (and the front for your Arabic name). It’s read on your device.')}</p>
        </div>
      </div>
      <div className="idscan-tiles">
        <Tile side="back" st={state.back} labels={labels} onFile={f => run('back', f)}
          title={L('الوجه الخلفي', 'Back of card')} sub={L('الاسم بالإنجليزية، الرقم الوطني، الميلاد', 'English name, national ID, birth date')} recommended={L('ابدأ هنا', 'Start here')} />
        <Tile side="front" st={state.front} labels={labels} onFile={f => run('front', f)}
          title={L('الوجه الأمامي', 'Front of card')} sub={L('الاسم الكامل بالعربية', 'Full Arabic name')} />
      </div>
      <p className="idscan-privacy"><ShieldCheck size={14} /> {L('لا تُرفع صورة الهوية إلى أي خادم. راجع البيانات بعد التعبئة.', 'Your ID photo is never uploaded. Check the details after they’re filled.')}</p>
    </section>
  )
}

function Tile({ side, st, title, sub, recommended, onFile, labels }) {
  const { L } = useApp()
  const ref = useRef()
  const pick = () => ref.current?.click()
  return (
    <div className={`id-tile ${st.st}`}>
      <input ref={ref} type="file" accept="image/*" capture="environment" hidden
        onChange={e => { onFile(e.target.files?.[0]); e.target.value = '' }} />
      <button type="button" className="id-card" onClick={pick} disabled={st.st === 'busy'}
        aria-label={`${title} — ${L('التقاط صورة', 'take photo')}`}>
        {st.thumb ? <img src={st.thumb} alt="" /> : (
          <span className={`id-ph id-ph-${side}`}>
            {side === 'back' ? <><i className="mrz" /><i className="mrz" /><i className="mrz" /></> : <><IdCard size={34} strokeWidth={1.5} /><i className="ln" /><i className="ln short" /></>}
          </span>
        )}
        {st.st === 'busy' && (
          <span className="id-busy"><Loader2 size={22} className="spin" /> {Math.round((st.p || 0) * 100)}%<i style={{ width: `${(st.p || 0) * 100}%` }} /></span>
        )}
        {st.st === 'done' && <span className="id-ok"><Check size={16} strokeWidth={3} /></span>}
        {recommended && st.st === 'idle' && <span className="id-rec">{recommended}</span>}
      </button>
      <div className="id-meta">
        <b>{title}</b>
        {st.st === 'idle' && <small>{sub}</small>}
        {st.st === 'busy' && <small>{L('نقرأ الهوية…', 'Reading your ID…')}</small>}
        {st.st === 'done' && <small className="ok">{L('تمت تعبئة:', 'Filled:')} {st.keys.map(k => labels[k]).filter(Boolean).join('، ')}</small>}
        {st.st === 'done' && st.warn && <small className="warn"><AlertCircle size={12} /> {L('تأكد من تاريخ الميلاد', 'Please check the birth date')}</small>}
        {st.st === 'fail' && <small className="warn"><AlertCircle size={12} /> {L('لم نتمكن من القراءة — صوّر بإضاءة جيدة وبدون انعكاس، أو عبّئ يدوياً', 'Couldn’t read it — try good light and no glare, or fill in manually')}</small>}
        <button type="button" className="id-btn" onClick={pick} disabled={st.st === 'busy'}>
          {st.st === 'idle' ? <><Camera size={16} /> {L('صوّر', 'Take photo')}</> : <><RotateCcw size={15} /> {L('إعادة', 'Retake')}</>}
        </button>
      </div>
    </div>
  )
}
