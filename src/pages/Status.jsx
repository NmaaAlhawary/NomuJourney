import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search, Check, Clock, Ban, FilePen, Hourglass, ArrowLeft, ArrowRight, Pencil, Megaphone, Mail } from 'lucide-react'
import Header from '../components/Header.jsx'
import { useApp, blankApp, UPDATE_FIELDS } from '../store.jsx'
import { lookupStatus } from '../admin/data.js'
import { setToken } from '../api.js'
import { PAGES1 } from './StepDetails.jsx'

// Applicant status page: reference number + national ID → where the application stands.
// When the team asks for an update, the applicant reopens the application here and re-submits it.
export default function Status() {
  const { L, set, isAr } = useApp()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [ref, setRef] = useState((params.get('ref') || '').toUpperCase())
  const [nid, setNid] = useState('')
  const [res, setRes] = useState(null)
  const [err, setErr] = useState('')

  const [busy, setBusy] = useState(false)
  const look = async e => {
    e.preventDefault(); setBusy(true)
    try {
      const r = await lookupStatus(ref.trim().toUpperCase(), nid.trim())
      setToken('applicant', r.token) // lets the applicant open their own uploaded files when updating
      setErr(''); setRes(r)
    } catch (x) {
      setRes(null)
      setErr(x.status === 404 ? L('لم نجد طلباً بهذا الرقم والرقم الوطني.', 'No application matches this reference and national ID.') : L('تعذّر الاتصال بالخادم — حاول بعد قليل.', 'Couldn’t reach the server — try again shortly.'))
    }
    setBusy(false)
  }

  const edit = () => {
    const { rec, decision } = res
    const fields = decision?.fields || []
    const pages = fields.map(k => PAGES1.findIndex(p => p.id === UPDATE_FIELDS.find(f => f[0] === k)?.[3])).filter(i => i >= 0)
    set({
      ...blankApp(), info: { ...rec.info, intro: rec.submission ? { kind: rec.submission.kind, file: rec.submission.file, text: Array.isArray(rec.submission.text) ? rec.submission.text[0] : rec.submission.text } : undefined }, answers: rec.quiz?.answers || [], quizDone: true, chosen: rec.pathway,
      p1: pages.length ? Math.min(...pages) : 0, editing: { ref: rec.ref, fields },
    })
    nav('/apply/1')
  }

  const d = res?.decision?.decision
  const META = {
    accept: [Check, 'ok', L('مبارك! تم قبولك', 'Congratulations — you are in!'), L('سنتواصل معك عبر الواتساب بتفاصيل البداية.', 'We will message you on WhatsApp with the start details.')],
    waitlist: [Clock, 'warn', L('أنت على قائمة الانتظار', 'You are on the waiting list'), L('سنبلغك فور توفر مقعد.', 'We will tell you as soon as a seat opens.')],
    notnow: [Ban, 'muted', L('لم يتم قبولك في هذه الدورة', 'Not accepted this intake'), L('شكراً لتقديمك — نشجعك على التقديم في الدورة القادمة.', 'Thank you for applying — please try again next intake.')],
    update: [FilePen, 'info', L('طلبك يحتاج تحديثاً', 'Your application needs an update'), L('حدّث الأجزاء المطلوبة ثم أعد الإرسال — يبقى رقم طلبك كما هو.', 'Fix the parts below and send it again — your reference number stays the same.')],
  }
  const [Ic, tone, title, sub] = META[d] || [Hourglass, 'wait', L('طلبك قيد المراجعة', 'Your application is under review'), res?.rec.updatedAt ? L('وصلنا طلبك المحدّث، وسيراجعه الفريق.', 'We received your updated application; the team will review it.') : L('يراجع فريق الاختيار كل طلب — تصلك النتيجة خلال 10 أيام.', 'The selection team reviews every application — results within 10 days.')]
  const Arrow = isAr ? ArrowLeft : ArrowRight

  return (
    <>
      <Header compact />
      <main className="done-page">
        <motion.div className="done-card st-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1>{L('حالة طلبك', 'Application status')}</h1>
          <p className="muted">{L('أدخل رقم الطلب ورقمك الوطني', 'Enter your reference number and national ID')}</p>
          <form className="st-form" onSubmit={look}>
            <label>{L('رقم الطلب', 'Reference number')}<input dir="ltr" value={ref} onChange={e => setRef(e.target.value.toUpperCase())} placeholder="NOMU-26-XXXXX" /></label>
            <label>{L('الرقم الوطني', 'National ID')}<input dir="ltr" inputMode="numeric" value={nid} onChange={e => setNid(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="9XXXXXXXXX" /></label>
            <button className="btn btn-primary btn-lg btn-block" disabled={!ref || nid.length !== 10 || busy}><Search size={18} /> {L('اعرض الحالة', 'Check status')}</button>
            {err && <p className="err-msg">{err}</p>}
          </form>

          {res && (
            <motion.div className={`st-result ${tone}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <span className="st-ic"><Ic size={26} /></span>
              <h2>{title}</h2>
              <p>{sub}</p>
              {d === 'update' && <>
                {!!res.decision.fields?.length && <ul className="st-fields">{res.decision.fields.map(k => { const f = UPDATE_FIELDS.find(x => x[0] === k); return f && <li key={k}><Pencil size={13} /> {L(f[1], f[2])}</li> })}</ul>}
                {res.decision.note && <blockquote className="st-note">{res.decision.note}</blockquote>}
                <button className="btn btn-primary btn-lg btn-block" onClick={edit}>{L('حدّث طلبي', 'Update my application')} <Arrow size={18} /></button>
              </>}
            </motion.div>
          )}
          {res?.inbox.length > 0 && (
            <div className="st-inbox">
              <h3><Mail size={17} /> {L('رسائلك', 'Your messages')}</h3>
              {[...res.inbox].reverse().map(m => (
                <div key={m.id} className={`st-msg ${m.read ? '' : 'new'}`}>
                  <span className="st-msg-ic">{m.from === 'ambassador' ? <Megaphone size={15} /> : <Mail size={15} />}</span>
                  <div><b>{m.from === 'ambassador' ? L(`سفيرك ${m.by}`, `Your ambassador ${m.by}`) : L('فريق الاختيار', 'Selection team')}{!m.read && <em>{L('جديد', 'New')}</em>}</b>
                    <p dir="auto">{m.text}</p><small dir="ltr">{m.at.slice(0, 16).replace('T', ' ')}</small></div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </main>
    </>
  )
}
