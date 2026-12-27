import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, RotateCcw, SkipForward, ChevronDown, Check, Briefcase, Sparkles as Sparkle } from 'lucide-react'
import { useState } from 'react'
import { useApp, rankPathways, AREAS } from '../store.jsx'
import { PATHWAYS, QUIZ } from '../data.js'
import { ActionBar } from './Apply.jsx'
import Icon from '../icons.jsx'

const base = import.meta.env.BASE_URL
const AREA_IMG = { biz: 'area-business', comp: 'area-computing', eng: 'area-engineering' }

export default function StepPathway() {
  const { S } = useApp()
  return S.quizDone ? <Result /> : <Quiz />
}

function Quiz() {
  const { S, set, L, isAr } = useApp()
  const nav = useNavigate()
  const qi = S.qIndex, q = QUIZ[qi]
  const Back = isAr ? ArrowRight : ArrowLeft
  const [dir, setDir] = useState(1)

  const pick = j => {
    const answers = [...S.answers]; answers[qi] = j
    set({ answers })
    setTimeout(() => {
      setDir(1)
      if (qi < QUIZ.length - 1) set({ qIndex: qi + 1 })
      else set({ quizDone: true, chosen: null })
    }, 260)
  }
  const back = () => { if (qi === 0) nav('/apply/1'); else { setDir(-1); set({ qIndex: qi - 1 }) } }

  return (
    <>
      <div className="quiz-top">
        <button className="icon-btn" onClick={back} aria-label={L('السابق', 'Back')}><Back size={20} /></button>
        <div className="quiz-count"><b>{qi + 1}</b> / {QUIZ.length}</div>
        <button className="text-btn" onClick={() => set({ answers: [], quizDone: true, chosen: null })}>
          {L('أعرف مساري', 'I know my pathway')} <SkipForward size={15} />
        </button>
      </div>
      <div className="quiz-dots">{QUIZ.map((_, j) => <i key={j} className={j < qi ? 'done' : j === qi ? 'cur' : ''} />)}</div>

      <AnimatePresence mode="wait" custom={dir}>
        <motion.div key={qi} custom={dir}
          initial={{ opacity: 0, x: (isAr ? -1 : 1) * dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: (isAr ? 1 : -1) * dir * 40 }}
          transition={{ duration: 0.25 }}>
          <span className="eyebrow">{L('اكتشف مسارك · بدون إجابات خاطئة', 'Find your pathway · no wrong answers')}</span>
          <h1 className="quiz-q">{q[S.lang]}</h1>
          <div className="quiz-opts">
            {q.opts.map((o, j) => (
              <motion.button key={j} whileTap={{ scale: 0.97 }} className={`quiz-opt ${S.answers[qi] === j ? 'on' : ''}`} onClick={() => pick(j)}>
                <span className="qo-em"><Icon name={o.icon} size={26} /></span>
                <span className="qo-t">{o[S.lang]}</span>
                <span className="qo-check"><Check size={14} strokeWidth={3} /></span>
              </motion.button>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
    </>
  )
}

function Ring({ pct }) {
  const r = 30, c = 2 * Math.PI * r
  return (
    <svg className="ring" viewBox="0 0 72 72" width="72" height="72" aria-hidden>
      <circle cx="36" cy="36" r={r} className="ring-bg" />
      <motion.circle cx="36" cy="36" r={r} className="ring-fg" strokeDasharray={c}
        initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - pct / 100) }} transition={{ duration: 1, delay: 0.2 }} />
      <text x="36" y="41" textAnchor="middle">{pct}%</text>
    </svg>
  )
}

function Result() {
  const { S, set, L, pw, isAr } = useApp()
  const nav = useNavigate()
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const answered = S.answers.some(a => a != null)
  const ranked = rankPathways(S.answers, S.info.faculty)
  const [top, second] = ranked
  const chosen = S.chosen ?? (answered ? top.k : null)
  const pctOf = Object.fromEntries(ranked.map(r => [r.k, r.pct]))
  const inOthers = chosen && answered && chosen !== top.k && chosen !== second.k
  const [showAll, setShowAll] = useState(!answered || inOthers)
  const choose = k => set({ chosen: k })

  const others = ranked.filter(r => !answered || (r.k !== top.k && r.k !== second.k))
  const byArea = Object.keys(AREAS).map(a => [a, others.filter(r => PATHWAYS[r.k].area === a)]).filter(([, l]) => l.length)

  return (
    <>
      {answered ? (
        <>
          <Confetti />
          <div className="step-intro">
            <span className="eyebrow">{L('نتيجتك جاهزة 🎉', 'Your result is ready 🎉')}</span>
            <h1>{L('هذا المسار يشبهك', 'This pathway fits you')}</h1>
            <p>{L('بناءً على اهتماماتك وتخصصك. هو اقتراح فقط — اختر ما يناسبك.', 'Based on your interests and major. Only a suggestion — choose what suits you.')}</p>
          </div>

          <motion.div className={`match area-${PATHWAYS[top.k].area}`} initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.5 }}>
            <div className="match-cover" style={{ backgroundImage: `url(${base}nomu/${AREA_IMG[PATHWAYS[top.k].area]}.png)` }}>
              <span className="match-icon"><Icon name={PATHWAYS[top.k].icon} size={30} /></span>
              <div className="match-cover-text">
                <span className="match-label"><Sparkle size={13} /> {L('الأنسب لك', 'Best match')}</span>
                <span className="match-area">{L(...AREAS[PATHWAYS[top.k].area])} · {L('مجاني', 'Free')}</span>
              </div>
              <Ring pct={top.pct} />
            </div>
            <div className="match-body">
              <h2>{pw(top.k).name}</h2>
              <p>{pw(top.k).desc}</p>
              <div className="match-jobs"><small>{L('وظائف يقودك إليها', 'Jobs it leads to')}</small>{pw(top.k).jobs.map(j => <span key={j}><Briefcase size={13} /> {j}</span>)}</div>
              <button className={`match-pick ${chosen === top.k ? 'on' : ''}`} onClick={() => choose(top.k)}>
                {chosen === top.k ? <><Check size={18} strokeWidth={3} /> {L('تم اختيار هذا المسار', 'Pathway selected')}</> : L('اختر هذا المسار', 'Choose this pathway')}
              </button>
            </div>
          </motion.div>

          <div className="list-label">{L('خيار ثانٍ', 'Second option')}</div>
          <PathOption k={second.k} pct={second.pct} on={chosen === second.k} onPick={choose} />

          {!showAll && (
            <button className="more-btn" onClick={() => setShowAll(true)}>
              {L('لا، أريد اختيار مسار آخر', 'No, I want a different pathway')} <ChevronDown size={18} />
            </button>
          )}
        </>
      ) : (
        <div className="step-intro">
          <span className="eyebrow">{L('الخطوة 2 من 3', 'Step 2 of 3')}</span>
          <h1>{L('اختر مسارك', 'Choose your pathway')}</h1>
          <p>{L('اختر أحد المسارات العشرة، أو أجب عن الأسئلة لتحصل على اقتراح.', 'Pick one of the 10 pathways, or take the questions for a suggestion.')}</p>
        </div>
      )}

      <AnimatePresence>
        {showAll && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
            {byArea.map(([a, list]) => (
              <div key={a}>
                <div className="list-label">{L(...AREAS[a])}</div>
                <div className="opt-list">{list.map(r => <PathOption key={r.k} k={r.k} pct={answered ? pctOf[r.k] : null} on={chosen === r.k} onPick={choose} />)}</div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <ActionBar>
        <button className="btn btn-ghost btn-lg" onClick={() => set({ answers: [], qIndex: 0, quizDone: false, chosen: null })} title={L('أعد الأسئلة', 'Retake')}>
          <RotateCcw size={18} /> <span className="hide-xs">{answered ? L('أعد الأسئلة', 'Retake') : L('خذ الأسئلة', 'Take quiz')}</span>
        </button>
        <button className="btn btn-primary btn-lg grow" disabled={!chosen} onClick={() => { set({ chosen }); nav('/apply/3') }}>
          {L('التالي: المراجعة', 'Next: review')} <Arrow size={20} />
        </button>
      </ActionBar>
    </>
  )
}

function PathOption({ k, pct, on, onPick }) {
  const { pw } = useApp()
  return (
    <button className={`popt ${on ? 'on' : ''}`} onClick={() => onPick(k)}>
      <span className={`popt-ic area-${PATHWAYS[k].area}`}><Icon name={PATHWAYS[k].icon} size={22} /></span>
      <span className="popt-t"><b>{pw(k).name}</b><small>{pw(k).jobs.join(' · ')}</small></span>
      {pct != null && <span className="popt-pct">{pct}%</span>}
      <span className="radio" />
    </button>
  )
}

function Confetti() {
  const colors = ['var(--primary)', 'var(--accent)', '#FF6A13', '#87189D', '#FFC93C']
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: 28 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 37) % 100}%`, background: colors[i % colors.length], animationDelay: `${(i % 7) * 0.08}s`, transform: `rotate(${i * 29}deg)` }} />
      ))}
    </div>
  )
}
