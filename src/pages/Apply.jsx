import { useEffect } from 'react'
import { Navigate, useParams, Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Check, CloudCheck, UserRound, Compass, ClipboardCheck, ShieldCheck, Timer, Users } from 'lucide-react'
import { Logos, BrandSwitch, LangButton } from '../components/Header.jsx'
import { useApp, validateInfo } from '../store.jsx'
import { QUIZ, PATHWAYS } from '../data.js'
import Icon from '../icons.jsx'
import StepDetails from './StepDetails.jsx'
import StepPathway from './StepPathway.jsx'
import StepReview from './StepReview.jsx'

const base = import.meta.env.BASE_URL

export default function Apply() {
  const { step } = useParams()
  const { S, L, pw, setInfo } = useApp()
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
    if (n === 2) return S.quizDone ? 92 : 8 + (answered / QUIZ.length) * 80
    return 12
  }

  return (
    <div className="apply-page">
      <header className="apply-head">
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
            <div><Users size={18} /><span><b>350</b> {L('مقعداً لكل جامعة', 'seats per university')}</span></div>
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
