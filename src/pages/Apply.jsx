import { useEffect } from 'react'
import { Navigate, useParams, Link, useSearchParams, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Check, ChevronLeft, ChevronRight, CloudCheck, UserRound, Compass, ClipboardCheck, ShieldCheck, Timer } from 'lucide-react'
import { Logos, BrandSwitch, LangButton } from '../components/Header.jsx'
import { useApp, validateInfo } from '../store.jsx'
import { QUIZ, PATHWAYS } from '../data.js'
import Icon from '../icons.jsx'
import StepDetails, { PAGES1 } from './StepDetails.jsx'
import StepPathway from './StepPathway.jsx'
import StepReview from './StepReview.jsx'

const base = import.meta.env.BASE_URL

export default function Apply() {
  const { step } = useParams()
  const { S, L, pw, setInfo, set, isAr } = useApp()
  const nav = useNavigate()
  const n = Number(step)
  const [params] = useSearchParams()
  const ref = params.get('ref')
  useEffect(() => { if (ref && !S.info.referral) setInfo({ referral: ref.toUpperCase().slice(0, 12) }) }, [ref])

  useEffect(() => { window.scrollTo(0, 0) }, [n])

  const infoOk = !Object.keys(validateInfo(S.info, L)).length
  if (![1, 2, 3].includes(n)) return <Navigate to="/apply/1" replace />
  if (n >= 2 && !infoOk) return <Navigate to="/apply/1" replace />
  if (n === 3 && !(S.quizDone && S.chosen)) return <Navigate to="/apply/2" replace />

  const steps = [
    [<UserRound key="i" size={18} />, L('بياناتك', 'Your details'), L('امسح هويتك أو عبّئ يدوياً', 'Scan your ID or type it in')],
    [<Compass key="i" size={18} />, L('مسارك', 'Your pathway'), L('8 أسئلة واقتراح مسار', '8 questions, a suggested pathway')],
    [<ClipboardCheck key="i" size={18} />, L('المراجعة', 'Review'), L('تأكّد وأرسل', 'Check and submit')],
  ]
  const answered = S.answers.filter(a => a != null).length
  const fill = i => {
    if (i < n - 1) return 100
    if (i > n - 1) return 0
    if (n === 1) return 6 + (Math.min(S.p1 || 0, PAGES1.length - 1) / PAGES1.length) * 94
    if (n === 2) return S.quizDone ? 92 : 8 + (answered / QUIZ.length) * 80
    return 12
  }

  // app-bar back: walks back through the sub-screens before leaving the step
  const back = () => {
    if (n === 1) return S.p1 > 0 ? set({ p1: S.p1 - 1 }) : nav('/')
    if (n === 2) {
      if (S.quizDone) return set({ quizDone: false, qIndex: S.answers.length ? QUIZ.length - 1 : 0 })
      if (S.qIndex > 0) return set({ qIndex: S.qIndex - 1 })
      set({ p1: PAGES1.length - 1 }); return nav('/apply/1')
    }
    nav('/apply/2')
  }
  const Back = isAr ? ChevronRight : ChevronLeft

  return (
    <div className="apply-page">
      <header className="apply-head">
        <div className="app-bar">
          <button className="ab-btn" onClick={back} aria-label={L('رجوع', 'Back')}><Back size={22} /></button>
          <div className="ab-title"><small>{L(`الخطوة ${n} من 3`, `Step ${n} of 3`)}</small><b>{steps[n - 1][1]}</b></div>
          <LangButton />
          <Link to="/" className="ab-btn" aria-label={L('إغلاق', 'Close')}><X size={20} /></Link>
        </div>
        <div className="apply-head-row">
          <Logos />
          <span className="grow" />
          <BrandSwitch />
          <LangButton />
          <Link to="/" className="icon-btn" aria-label={L('إغلاق', 'Close')}><X size={20} /></Link>
        </div>
        <div className="stepper">
          {steps.map(([, l], i) => (
            <div key={i} className={`stp ${i < n - 1 ? 'done' : ''} ${i === n - 1 ? 'cur' : ''}`}>
              <div className="stp-bar"><motion.i animate={{ width: `${fill(i)}%` }} transition={{ duration: 0.4 }} /></div>
              <span className="stp-label"><span className="stp-n">{i < n - 1 ? <Check size={11} strokeWidth={3} /> : i + 1}</span>{l}</span>
            </div>
          ))}
        </div>
      </header>

      <div className="apply-layout">
        <aside className="apply-aside">
          <div className="aside-card aside-steps">
            <span className="eyebrow">{L('طلب الالتحاق', 'Your application')}</span>
            <ol>
              {steps.map(([ic, t, d], i) => (
                <li key={i} className={`${i < n - 1 ? 'done' : ''} ${i === n - 1 ? 'cur' : ''}`}>
                  <span className="as-ic">{i < n - 1 ? <Check size={16} strokeWidth={3} /> : ic}</span>
                  <div><b>{t}</b><small>{d}</small></div>
                </li>
              ))}
            </ol>
          </div>

          {S.chosen && n >= 2 && (
            <div className="aside-card aside-path">
              <small>{L('مسارك المختار', 'Your pathway')}</small>
              <div className="ap-row"><span className={`ap-ic area-${PATHWAYS[S.chosen].area}`}><Icon name={PATHWAYS[S.chosen].icon} size={20} /></span><b>{pw(S.chosen).name}</b></div>
            </div>
          )}

          <div className="aside-card aside-info">
            <div><Timer size={18} /><span>{L('القرار خلال ', 'Decision within ')}<b>{L('10 أيام', '10 days')}</b></span></div>
            <div><ShieldCheck size={18} /><span>{L('بياناتك محمية ولا تُشارك إلا مع الجهات الممولة', 'Your data is shared only with the funders')}</span></div>
          </div>

          <div className="aside-hero" aria-hidden>
            <img src={`${base}nomu/students.jpg`} alt="" />
          </div>
        </aside>

        <main className="apply-main">
          <AnimatePresence mode="wait">
            <motion.div key={n} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
              {n === 1 && <StepDetails />}
              {n === 2 && <StepPathway />}
              {n === 3 && <StepReview />}
            </motion.div>
          </AnimatePresence>
          <p className="autosave"><CloudCheck size={14} /> {L('يُحفظ تقدّمك تلقائياً على هذا الجهاز', 'Progress saves automatically on this device')}</p>
        </main>
      </div>
    </div>
  )
}

// Sticky action bar shared by the steps
export function ActionBar({ children }) {
  return <div className="action-bar"><div className="action-inner">{children}</div></div>
}
