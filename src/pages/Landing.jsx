import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft, ArrowRight, Check, Clock, GraduationCap, Users, Sparkles, Timer, Compass, Rocket, Briefcase,
  UserRound, ClipboardCheck, ChevronDown, ShieldCheck, Smartphone, Award,
} from 'lucide-react'
import Header, { Pixels } from '../components/Header.jsx'
import Footer from '../components/Footer.jsx'
import { useApp, AREAS } from '../store.jsx'
import { PATHWAYS, UNIVERSITIES } from '../data.js'

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
}

export default function Landing() {
  const { L, S, isAr } = useApp()
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const started = !!S.info.nid
  const [filter, setFilter] = useState('all')
  const [showBar, setShowBar] = useState(false)

  useEffect(() => {
    const onScroll = () => setShowBar(window.scrollY > 560)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const applyLabel = started ? L('أكمل طلبك', 'Continue application') : L('قدّم الآن', 'Apply now')
  const keys = Object.keys(PATHWAYS).filter(k => filter === 'all' || PATHWAYS[k].area === filter)

  return (
    <>
      <Header cta />

      {/* ---------- Hero ---------- */}
      <section className="hero">
        <div className="hero-bg" aria-hidden><span className="blob b1" /><span className="blob b2" /><Pixels n={12} className="hero-px" /></div>
        <div className="wrap hero-grid">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <span className="badge"><Sparkles size={14} /> {L('مجاني بالكامل · لطلبة وخريجي جامعات الجنوب', 'Fully funded · for southern university students & graduates')}</span>
            <h1 className="hero-title">
              {L('مهاراتك اليوم،', 'Your skills today,')}<br />
              <span className="grad-text">{L('فرصتك غداً', 'your chance tomorrow')}</span>
            </h1>
            <p className="hero-lead">
              {L('مسارات تقنية مسرّعة من HTUx بدعم من مؤسسة عبدالله الغرير. قدّم خلال 15 دقيقة من هاتفك، وأجب عن 8 أسئلة قصيرة لنقترح عليك المسار الذي يناسب اهتماماتك.',
                'Accelerated tech pathways from HTUx, funded by the Abdulla Al Ghurair Foundation. Apply in 15 minutes from your phone and answer 8 short questions — we’ll suggest the pathway that fits you.')}
            </p>
            <div className="hero-ctas">
              <Link to="/apply/1" className="btn btn-primary btn-lg">{applyLabel} <Arrow size={20} /></Link>
              <a href="#pathways" onClick={e => { e.preventDefault(); document.getElementById('pathways').scrollIntoView({ behavior: 'smooth' }) }} className="btn btn-ghost btn-lg">
                {L('تصفّح المسارات', 'Browse pathways')}
              </a>
            </div>
            <ul className="hero-ticks">
              <li><Check size={16} /> {L('بدون رسوم', 'No fees')}</li>
              <li><Check size={16} /> {L('شهادة إتمام', 'Certificate')}</li>
              <li><Check size={16} /> {L('عبر الهاتف', 'Phone-first')}</li>
            </ul>
          </motion.div>

          <motion.div className="hero-visual" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.15 }}>
            <PhoneMock />
            <motion.div className="float-card fc-1" animate={{ y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity }}>
              <span className="fc-ic"><Users size={18} /></span>
              <div><b>350</b><small>{L('مقعداً لكل جامعة', 'seats per university')}</small></div>
            </motion.div>
            <motion.div className="float-card fc-2" animate={{ y: [0, 8, 0] }} transition={{ duration: 5, repeat: Infinity }}>
              <span className="fc-ic alt"><Timer size={18} /></span>
              <div><b>{L('10 أيام', '10 days')}</b><small>{L('حتى القرار', 'to a decision')}</small></div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ---------- Stats ---------- */}
      <section className="wrap">
        <motion.div className="stats" {...reveal}>
          {[
            [<Compass key="i" />, '10', L('مسارات تقنية مجانية', 'free tech pathways')],
            [<Clock key="i" />, L('≤ 6', '≤ 6'), L('أشهر تدريب مسرّع', 'months, accelerated')],
            [<GraduationCap key="i" />, '3', L('جامعات شريكة في الجنوب', 'partner universities')],
            [<Award key="i" />, '50%', L('من المقاعد للنساء', 'of seats for women')],
          ].map(([ic, n, l], i) => (
            <div className="stat" key={i}><span className="stat-ic">{ic}</span><div><b>{n}</b><span>{l}</span></div></div>
          ))}
        </motion.div>
      </section>

      {/* ---------- Initiative stages ---------- */}
      <section className="section">
        <div className="wrap">
          <motion.div className="sec-head" {...reveal}>
            <span className="eyebrow">{L('مراحل المبادرة', 'The journey')}</span>
            <h2>{L('من أول درس إلى أول وظيفة', 'From your first lesson to your first job')}</h2>
          </motion.div>
          <div className="stages">
            {[
              [<Compass key="i" />, L('مسار نمو', 'Nomu Forward'), L('مهارات البحث عن عمل، والسيرة الذاتية، والمقابلات — لكل المشاركين.', 'Job-search skills, CV and interviews — for every learner.')],
              [<Rocket key="i" />, L('المسار التقني', 'Technical pathway'), L('أحد المسارات العشرة على HTUx.org: تعلّم وحدك، وتفاعل مع فريقك.', 'One of the 10 pathways on HTUx.org: study alone, play together.')],
              [<Briefcase key="i" />, L('مخرجات مهنية إيجابية', 'Positive career outcomes'), L('وظيفة، أو تدريب مدفوع، أو عمل حر، أو ترقية خلال 6 أشهر من التخرج.', 'A job, paid internship, freelance work or promotion within 6 months.')],
            ].map(([ic, t, d], i) => (
              <motion.div className="stage" key={i} {...reveal} transition={{ ...reveal.transition, delay: i * 0.08 }}>
                <span className="stage-n">{String(i + 1).padStart(2, '0')}</span>
                <span className="stage-ic">{ic}</span>
                <h3>{t}</h3>
                <p>{d}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- How to apply ---------- */}
      <section className="section tinted">
        <div className="wrap">
          <motion.div className="sec-head" {...reveal}>
            <span className="eyebrow">{L('رحلة التقديم', 'How to apply')}</span>
            <h2>{L('ثلاث خطوات، 15 دقيقة', 'Three steps, 15 minutes')}</h2>
            <p>{L('يُحفظ تقدّمك تلقائياً، فيمكنك الإكمال لاحقاً من نفس الجهاز.', 'Your progress saves automatically, so you can finish later on the same device.')}</p>
          </motion.div>
          <div className="howto">
            {[
              [<UserRound key="i" />, L('بياناتك', 'Your details'), L('الاسم، الرقم الوطني، الجامعة، التخصص ورقم الواتساب.', 'Name, national ID, university, major and WhatsApp.'), L('5 دقائق', '5 min')],
              [<Compass key="i" />, L('اكتشف مسارك', 'Find your pathway'), L('8 أسئلة ممتعة عن اهتماماتك — نقترح المسار الأنسب، والقرار لك.', '8 fun questions about what you enjoy — we suggest, you decide.'), L('3 دقائق', '3 min')],
              [<ClipboardCheck key="i" />, L('راجع وأرسل', 'Review & submit'), L('تأكّد من بياناتك، وافق على الشروط، وأرسل.', 'Check your details, agree to the terms, submit.'), L('2 دقيقة', '2 min')],
            ].map(([ic, t, d, time], i) => (
              <motion.div className="how" key={i} {...reveal} transition={{ ...reveal.transition, delay: i * 0.08 }}>
                <div className="how-top"><span className="how-ic">{ic}</span><span className="how-time"><Clock size={13} /> {time}</span></div>
                <span className="how-step">{L(`الخطوة ${i + 1}`, `Step ${i + 1}`)}</span>
                <h3>{t}</h3>
                <p>{d}</p>
              </motion.div>
            ))}
          </div>
          <motion.div className="after-row" {...reveal}>
            <span className="after-label">{L('بعد التقديم', 'After you apply')}</span>
            <span className="after-chip"><b>1–7</b> {L('تحدّي البداية · 20 دقيقة يومياً', 'Starter Sprint · 20 min a day')}</span>
            <span className="after-chip"><b>8–9</b> {L('مراجعة فريق الاختيار', 'Selection team review')}</span>
            <span className="after-chip"><b>10</b> {L('النتيجة', 'Your result')}</span>
          </motion.div>
        </div>
      </section>

      {/* ---------- Pathways ---------- */}
      <section className="section" id="pathways">
        <div className="wrap">
          <motion.div className="sec-head" {...reveal}>
            <span className="eyebrow">{L('المسارات', 'Pathways')}</span>
            <h2>{L('10 مسارات تقنية مجانية', '10 free tech pathways')}</h2>
            <p>{L('مع «مسار نمو» للجاهزية المهنية لكل المشاركين.', 'Plus Nomu Forward career readiness for everyone.')}</p>
          </motion.div>
          <div className="filters" role="tablist">
            {[['all', L('الكل', 'All')], ...Object.entries(AREAS).map(([k, v]) => [k, L(v[0], v[1])])].map(([k, label]) => (
              <button key={k} role="tab" aria-selected={filter === k} className={`filter ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>
                {label}<span>{k === 'all' ? 10 : Object.values(PATHWAYS).filter(p => p.area === k).length}</span>
              </button>
            ))}
          </div>
          <motion.div className="paths" layout>
            {keys.map(k => <PathCard key={k} k={k} />)}
          </motion.div>
        </div>
      </section>

      {/* ---------- Eligibility + selection ---------- */}
      <section className="section tinted">
        <div className="wrap two">
          <motion.div className="panel" {...reveal}>
            <span className="panel-ic"><ShieldCheck /></span>
            <h3>{L('من يمكنه التقديم؟', 'Who can apply?')}</h3>
            <ul className="ticks">
              <li>{L('أردني/ة الجنسية، من 18 إلى 35 سنة', 'Jordanian, aged 18 to 35')}</li>
              <li>{L('طالب/ة سنة أخيرة أو خريج/ة حديث/ة', 'Final-year student or fresh graduate')}</li>
              <li>{L('من جامعة الحسين بن طلال أو الطفيلة التقنية أو مؤتة، أو بالقرب منها', 'At or near AHU, TTU or Mu’tah')}</li>
              <li>{L('طلب واحد لكل رقم وطني', 'One application per national ID')}</li>
              <li>{L('20 دقيقة يومياً خلال تحدّي البداية', '20 minutes a day during the Starter Sprint')}</li>
            </ul>
            <div className="seats">
              {UNIVERSITIES.filter(u => u.id !== 'other').map(u => (
                <div className="seat" key={u.id}><b>350</b><span>{u[S.lang]}</span></div>
              ))}
            </div>
          </motion.div>
          <motion.div className="panel" {...reveal} transition={{ ...reveal.transition, delay: 0.08 }}>
            <span className="panel-ic"><Sparkles /></span>
            <h3>{L('معايير الاختيار — بشفافية', 'Selection criteria — in the open')}</h3>
            <div className="rubric">
              {[
                [L('الالتزام', 'Commitment'), 30, L('أيام تحدّي البداية والمهام', 'Starter Sprint days and tasks')],
                [L('الدافعية', 'Motivation'), 25, L('وضوح رسالتك', 'Clarity of your motivation')],
                [L('ملاءمة المسار', 'Pathway fit'), 20, L('إجاباتك وتخصصك ومهاراتك', 'Answers, major and skills')],
                [L('الحاجة المهنية', 'Career need'), 15, L('وضعك الوظيفي الحالي', 'Current work status')],
                [L('أولويات البرنامج', 'Programme priorities'), 10, L('النساء وسكان الكرك والطفيلة ومعان', 'Women; Karak, Tafilah, Ma’an')],
              ].map(([n, p, d], i) => (
                <div className="rub" key={i}>
                  <div className="rub-row"><b>{n}</b><span>{p}%</span></div>
                  <div className="rub-bar"><motion.i initial={{ width: 0 }} whileInView={{ width: `${p * 3.33}%` }} viewport={{ once: true }} transition={{ duration: 0.8, delay: i * 0.08 }} /></div>
                  <small>{d}</small>
                </div>
              ))}
            </div>
            <p className="muted small">{L('يساعد الذكاء الاصطناعي في المراجعة، ويتخذ فريق الاختيار كل قرار.', 'AI assists the review; the selection team makes every decision.')}</p>
          </motion.div>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="section">
        <div className="wrap narrow">
          <motion.div className="sec-head" {...reveal}><span className="eyebrow">FAQ</span><h2>{L('أسئلة شائعة', 'Common questions')}</h2></motion.div>
          <Faq />
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="wrap">
        <motion.div className="cta-band" {...reveal}>
          <Pixels n={9} className="cta-px" />
          <div>
            <h2>{L('جاهز تبدأ رحلتك مع نمو؟', 'Ready to start your Nomu journey?')}</h2>
            <p>{L('15 دقيقة تفصلك عن مقعدك — المقاعد محدودة.', '15 minutes between you and your seat — seats are limited.')}</p>
          </div>
          <Link to="/apply/1" className="btn btn-white btn-lg">{applyLabel} <Arrow size={20} /></Link>
        </motion.div>
      </section>

      <Footer />

      <div className={`mobile-bar ${showBar ? 'show' : ''}`}>
        <div><b>{L('350 مقعداً لكل جامعة', '350 seats per university')}</b><small>{L('15 دقيقة للتقديم', '15 minutes to apply')}</small></div>
        <Link to="/apply/1" className="btn btn-primary">{applyLabel}</Link>
      </div>
    </>
  )
}

function PathCard({ k }) {
  const { pw, L } = useApp()
  const p = PATHWAYS[k]
  return (
    <motion.article layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="path">
      <div className="path-top"><span className="path-ic">{p.icon}</span><span className="tag">{L(...AREAS[p.area])}</span></div>
      <h4>{pw(k).name}</h4>
      <p>{pw(k).desc}</p>
      <div className="path-jobs">{pw(k).jobs.slice(0, 2).map(j => <span key={j}>{j}</span>)}</div>
    </motion.article>
  )
}

function Faq() {
  const { L } = useApp()
  const [open, setOpen] = useState(0)
  const items = [
    [L('هل البرنامج مجاني فعلاً؟', 'Is it really free?'), L('نعم. المقعد ممول بالكامل من مؤسسة عبدالله الغرير، ولا توجد أي رسوم.', 'Yes. Your seat is fully funded by the Abdulla Al Ghurair Foundation; there are no fees.')],
    [L('هل يجب أن يكون المسار من تخصصي؟', 'Must the pathway match my major?'), L('لا. أسئلة الاهتمامات تقترح مساراً يناسبك، ويمكنك دائماً اختيار مسار آخر.', 'No. The interest questions suggest a pathway, and you can always choose another.')],
    [L('أنا موظف، هل يمكنني التقديم؟', 'I already work — can I apply?'), L('نعم. العمل لا يستبعد أحداً؛ هو فقط جزء من تقييم الحاجة المهنية.', 'Yes. Being employed never disqualifies you; it only shapes the career-need score.')],
    [L('كيف يتم الاختيار؟', 'How are people selected?'), L('يساعد الذكاء الاصطناعي في ترتيب الطلبات وفق معايير واحدة للجميع، ويتخذ فريق الاختيار كل قرار. لا يرى الذكاء الاصطناعي الجنس أو اسم العائلة أو الصور.', 'AI helps rank applications against one rubric, and the selection team makes every decision. The AI never sees gender, family name or photos.')],
    [L('متى أعرف النتيجة؟', 'When will I hear back?'), L('خلال 10 أيام: 7 أيام لتحدّي البداية، ثم المراجعة والقرار عبر HTUx.org والواتساب.', 'Within 10 days: a 7-day Starter Sprint, then review and a decision on HTUx.org and WhatsApp.')],
  ]
  return (
    <div className="faq">
      {items.map(([q, a], i) => (
        <div className={`faq-item ${open === i ? 'open' : ''}`} key={i}>
          <button className="faq-q" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
            {q}<ChevronDown size={20} />
          </button>
          <div className="faq-a"><div><p>{a}</p></div></div>
        </div>
      ))}
    </div>
  )
}

function PhoneMock() {
  const { L, pw } = useApp()
  return (
    <div className="phone" aria-hidden>
      <div className="phone-notch" />
      <div className="phone-screen">
        <div className="pm-head"><span className="pm-dot" /><span>{L('نتيجتك جاهزة 🎉', 'Your result 🎉')}</span></div>
        <div className="pm-card">
          <span className="pm-pct">{L('توافق 92%', '92% match')}</span>
          <b>📊 {pw('data').name}</b>
          <div className="pm-jobs">{pw('data').jobs.slice(0, 2).map(j => <span key={j}>{j}</span>)}</div>
        </div>
        <div className="pm-row"><span>🌐</span><b>{pw('fullstack').name}</b><em>78%</em></div>
        <div className="pm-row"><span>🐍</span><b>{pw('python').name}</b><em>71%</em></div>
        <div className="pm-btn">{L('تابع بهذا المسار', 'Continue with this pathway')}</div>
      </div>
    </div>
  )
}
