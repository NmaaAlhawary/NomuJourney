import { useEffect } from 'react'
import { Navigate, useParams, Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Check, CloudCheck } from 'lucide-react'
import { Logos, BrandSwitch, LangButton } from '../components/Header.jsx'
import { useApp, validateInfo } from '../store.jsx'
import { QUIZ } from '../data.js'
import StepDetails from './StepDetails.jsx'
import StepPathway from './StepPathway.jsx'
import StepReview from './StepReview.jsx'

export default function Apply() {
  const { step } = useParams()
  const { S, L } = useApp()
  const n = Number(step)

  useEffect(() => { window.scrollTo(0, 0) }, [n])

  const infoOk = !Object.keys(validateInfo(S.info, L)).length
  if (![1, 2, 3].includes(n)) return <Navigate to="/apply/1" replace />
  if (n >= 2 && !infoOk) return <Navigate to="/apply/1" replace />
  if (n === 3 && !(S.quizDone && S.chosen)) return <Navigate to="/apply/2" replace />

  const labels = [L('بياناتك', 'Your details'), L('مسارك', 'Your pathway'), L('المراجعة', 'Review')]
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
          <Logos compact />
          <span className="grow" />
          <BrandSwitch />
          <LangButton />
          <Link to="/" className="icon-btn" aria-label={L('إغلاق', 'Close')}><X size={20} /></Link>
        </div>
        <div className="stepper">
          {labels.map((l, i) => (
            <div key={i} className={`stp ${i < n - 1 ? 'done' : ''} ${i === n - 1 ? 'cur' : ''}`}>
              <div className="stp-bar"><motion.i animate={{ width: `${fill(i)}%` }} transition={{ duration: 0.4 }} /></div>
              <span className="stp-label">
                <span className="stp-n">{i < n - 1 ? <Check size={11} strokeWidth={3} /> : i + 1}</span>{l}
              </span>
            </div>
          ))}
        </div>
      </header>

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
  )
}

// Sticky action bar shared by the steps
export function ActionBar({ children }) {
  return <div className="action-bar"><div className="action-inner">{children}</div></div>
}
