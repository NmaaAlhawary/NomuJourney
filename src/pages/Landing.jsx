import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, ChevronDown, Sparkles, ShieldCheck, ScanLine, Compass, ClipboardCheck, Play, UserPlus, MailCheck, ClipboardList, ListChecks, Rocket, IdCard, GraduationCap, BadgeCheck, Users, Clock, BriefcaseBusiness, Cpu, TrendingUp, Languages, Video, PenLine, Signpost } from 'lucide-react'
import Header, { Pixels } from '../components/Header.jsx'
import Footer from '../components/Footer.jsx'
import Icon from '../icons.jsx'
import JourneyLine from '../components/JourneyLine.jsx'
import VideoModal from '../components/VideoModal.jsx'
import { useApp, AREAS } from '../store.jsx'
import { PATHWAYS, UNIVERSITIES } from '../data.js'

const base = import.meta.env.BASE_URL
const img = f => `${base}nomu/${f}`
const AREA_IMG = { biz: 'area-business.png', comp: 'area-computing.png', eng: 'area-engineering.png' }
// display order as on htux.org
const ORDER = ['freelance', 'data', 'python', 'fullstack', 'prog', 'clinical', 'elec', 'matlab', 'robotix', 'proto']

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
}
const delay = i => ({ ...reveal, transition: { ...reveal.transition, delay: i * 0.07 } })

// Masked PNG icon from htux.org — recolours with the theme
const MaskIcon = ({ src, className = '' }) => <span className={`mask-ic ${className}`} style={{ WebkitMaskImage: `url(${src})`, maskImage: `url(${src})` }} aria-hidden />

export default function Landing() {
  const { L, S, isAr } = useApp()
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const started = !!S.info.nid
  const [filter, setFilter] = useState('all')
  const [showBar, setShowBar] = useState(false)
  const [video, setVideo] = useState(false)
  const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const wrapRef = useRef(null), heroRef = useRef(null), pts = useRef([])
  const jp = i => el => { pts.current[i] = el }
  const dropP = useDrop(), dropE = useDrop(), dropF = useDrop()
  const partnersRef = useRef(null), pts2 = useRef([])
  const jp2 = i => el => { pts2.current[i] = el }

  useEffect(() => {
    const onScroll = () => setShowBar(window.scrollY > 640)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const applyLabel = started ? L('أكمل طلبك', 'Continue application') : L('قدّم الآن', 'Apply now')
  const keys = ORDER.filter(k => filter === 'all' || PATHWAYS[k].area === filter)

  const stages = [
    [BriefcaseBusiness, L('مسار نمو', 'Nomu Track'), L('مهارات البحث عن عمل، والسيرة الذاتية، والمقابلات — لكل المشاركين.', 'Job-search skills, CV and interviews — for every learner.')],
    [Cpu, L('المسار التقني', 'Technical Track'), L('مسار تقني واحد من المسارات العشرة المجانية على HTUx.org.', 'One of the 10 free technical pathways on HTUx.org.')],
    [TrendingUp, L('مخرجات مهنية ايجابية', 'Positive Career Outcomes'), L('وظيفة، تدريب، عمل حر أو ترقية تعزز فرصك في سوق العمل.', 'A job, internship, freelance work or promotion.')],
  ]
  const joinSteps = [
    [UserPlus, L('إنشاء حساب على منصة HTUX.org', 'Create an account on HTUX.org')],
    [MailCheck, L('تفعيل الحساب من خلال الرابط المرسل على البريد الالكتروني', 'Activate your account from the link sent to your email')],
    [ClipboardList, L('التسجيل في مسار نمو', 'Register in the Nomu Track')],
    [ListChecks, L('استكمال متطلبات نمو ابدأ', 'Complete the Nomu Start requirements')],
    [Rocket, L('بدء رحلتك التعلمية بالمسار التقني', 'Start your learning journey in the technical pathway')],
  ]
  const reqs = [
    [ClipboardList, L('الاستبيان الأولي', 'Initial survey'), L('بمعلوماتك الشخصية', 'Your personal details')],
    [Languages, L('امتحان الإنجليزية', 'English test'), L('العلامة لا تؤثر على القبول', 'Score doesn’t affect admission')],
    [Video, L('فيديو تعريفي', 'Intro video'), L('دقيقة واحدة تعرّف فيها بنفسك', 'One minute about you')],
    [PenLine, L('خطاب النوايا', 'Statement of intent'), L('لماذا اخترت هذا المسار؟', 'Why this pathway?')],
    [Signpost, L('اختيار المسار', 'Choose a pathway'), L('واحد من 10 مسارات مجانية', 'One of 10 free pathways')],
  ]

  return (
    <>
      <Header cta />

      <div className="journey-wrap" ref={wrapRef}>
      <JourneyLine wrapRef={wrapRef} pointsRef={pts} bendRef={heroRef} enterLast />
      {/* ---------- Hero ---------- */}
      <section className="hero2 hero-center" ref={heroRef}>
        <div className="hero2-bg" aria-hidden>
          <video className="hero2-video" src={`${base}video/nomu-hero-loop.mp4?v=3`} poster={`${base}video/nomu-hero-poster.jpg?v=3`} autoPlay={!reduceMotion} muted loop playsInline preload="auto" />
          <span className="hero2-veil" /><span className="glow g1" /><span className="glow g2" /><span className="dots" />
        </div>
        <div className="wrap hero2-grid">
          <motion.div className="hero2-text" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <img src={`${base}nomu-title.png`} alt={L('نمو الغرير', 'Nomu AlGhurair')} className="hero2-nomu" />
            <h1 className="hero2-title">{L('مهاراتك اليوم،', 'Your skills today,')}<br /><span>{L('فرصتك غداً', 'your chance tomorrow')}</span></h1>
            <p className="hero2-sub"><span>{L('٤ آلاف فرصة مجانية على منصة HTUX.ORG', '4,000 free places on HTUX.ORG')}</span><span>{L('مسارات تقنية مسرّعة لا تتجاوز ستة أشهر', 'Accelerated tech pathways of up to six months')}</span></p>
            <div className="hero-ctas">
              <Link to="/apply/1" className="btn btn-primary btn-lg">{applyLabel} <Arrow size={20} /></Link>
              <a href="#pathways" onClick={e => { e.preventDefault(); document.getElementById('pathways').scrollIntoView({ behavior: 'smooth' }) }} className="btn btn-outline-light btn-lg">
                {L('المسارات المتاحة', 'Available pathways')}
              </a>
            </div>
            <button className="watch-btn icon-only" onClick={() => setVideo(true)} aria-label={L('شاهد الفيديو', 'Watch the video')} title={L('شاهد الفيديو', 'Watch the video')}>
              <span className="watch-ic"><Play size={18} fill="currentColor" /></span>
            </button>
          </motion.div>
        </div>
        <span className="journey-node gutter-node" ref={jp(0)} aria-hidden><img className="node-x" src={`${base}htux-x.png`} alt="" /></span>
      </section>

      {/* ---------- Story (htux.org intro) ---------- */}
      <section className="story">
        <div className="wrap story-grid">
          <motion.h2 className="story-title" {...reveal}>{L('جيلٌ يمتلك مهارات المستقبل', 'A generation with future-ready skills')}</motion.h2>
          <div className="story-body">
            <span className="ring-label has-dot"><span className="ring-dot j-ring-story" ref={jp(1)} />{L('عن المبادرة', 'About the initiative')}</span>
            <p className="story-lead">{L('إذا كنت طالبًا في السنة الأخيرة من دراستك الجامعية أو خريجًا وتبحث عن فرصة لتطوير مهاراتك المهنية في مجالات الهندسة وتكنولوجيا المعلومات والأعمال، هذه المبادرة صُممت خصيصًا لك.',
              'If you are a final-year university student or a graduate looking to grow your professional skills in engineering, IT or business, this initiative was designed for you.')}</p>
            <p className="story-text">
              {isAr ? <>تهدف هذه المبادرة إلى توفير <mark>٤ آلاف فرصة مجانية</mark> لتطوير مهارات الشباب والشابات من خريجي الجامعات الأردنية أو طلبة السنة الأخيرة، من خلال مسارات تعليمية مسرعة لا تتجاوز مدتها ستة أشهر، عبر منصة التعلم الرقمي <b>HTUX.org</b>. تشمل المبادرة تدريبًا تقنيًا متكاملاً ودعمًا لتطوير مهارات البحث عن عمل، لتحقيق <b>مخرجات مهنية إيجابية</b> تعزز من فرصك في سوق العمل.</>
                : <>The initiative offers <mark>4,000 free places</mark> for young graduates of Jordanian universities and final-year students, through accelerated pathways of no more than six months on the <b>HTUX.org</b> digital learning platform — complete technical training plus job-search support, for <b>positive career outcomes</b>.</>}
            </p>
            <ul className="hero-ticks">
              <li><span className="tk-ic"><Sparkles size={15} /></span>{L('مجاني بالكامل', 'Fully free')}</li>
              <li><span className="tk-ic"><Clock size={15} /></span>{L('حتى 6 أشهر', 'Up to 6 months')}</li>
              <li><span className="tk-ic"><GraduationCap size={15} /></span>{L('شهادة إتمام', 'Certificate')}</li>
            </ul>
            <Link to="/apply/1" className="btn story-cta">{applyLabel} <span className="cta-arrow"><Arrow size={18} /></span></Link>
          </div>
        </div>
      </section>

      {/* ---------- مراحل المبادرة ---------- */}
      <section className="section on-journey">
        <div className="wrap">
          <motion.div className="sec-head" {...reveal}>
            <span className="eyebrow"><span className="j-ring" ref={jp(2)} />{L('رحلتك', 'Your journey')}</span>
            <h2>{L('مراحل المبادرة', 'Initiative stages')}</h2>
          </motion.div>
          <div className="stages">
            {stages.map(([icon, t, d], i) => (
              <motion.div className="stage" key={i} {...delay(i)}>
                <span className="stage-n">{String(i + 1).padStart(2, '0')}</span>
                <span className="stage-ic">{(() => { const I = icon; return <I size={30} strokeWidth={1.4} /> })()}</span>
                <h3>{t}</h3>
                <p>{d}</p>
                {i < 2 && <span className="stage-arrow" aria-hidden><Arrow size={18} /></span>}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- خطوات الإلتحاق ---------- */}
      <section className="section tinted on-journey">
        <div className="wrap">
          <motion.div className="sec-head steps-head" {...reveal}>
            <span className="eyebrow"><span className="j-ring" ref={jp(3)} />{L('كيف تلتحق', 'How to join')}</span>
            <h2>{L('خطوات الإلتحاق', 'Steps to join')}</h2>
            <div className="steps-head-row">
              <p>{L('خمس خطوات من إنشاء الحساب حتى بدء رحلتك التعلمية. ابدأ هنا بطلب قصير: امسح هويتك، اكتشف مسارك، ثم راجع وأرسل.', 'Five steps from creating your account to starting your learning journey. Start here with a short application: scan your ID, find your pathway, then review and submit.')}</p>
            </div>
          </motion.div>
          <ol className="steps6">
            {joinSteps.map(([, t], i) => (
              <motion.li key={i} className={`s6 ${i === joinSteps.length - 1 ? 'last' : ''}`} {...delay(i)}>
                <span className="s6-num">{String(i + 1).padStart(2, '0')}</span>
                <p className="s6-t">{t}</p>
                {i < joinSteps.length - 1 && <span className="s6-arrow" aria-hidden><Arrow size={16} /></span>}
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- متطلبات نمو ابدأ ---------- */}
      <section className="section on-journey">
        <div className="wrap">
          <motion.div className="sec-head" {...reveal}>
            <span className="eyebrow"><span className="j-ring" ref={jp(4)} />{L('نمو ابدأ', 'Nomu Start')}</span>
            <h2>{L('متطلبات نمو ابدأ', 'Nomu Start requirements')}</h2>
          </motion.div>
          <div className="reqs">
            {reqs.map(([icon, t, d], i) => (
              <motion.div className="req" key={i} {...delay(i)}>
                <span className="req-ic">{(() => { const I = icon; return <I size={56} strokeWidth={1.2} /> })()}</span>
                <h3>{t}</h3>
                <p>{d}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <div className="journey-wrap np-wrap" ref={dropP.wrap}>
      <JourneyLine wrapRef={dropP.wrap} pointsRef={dropP.pts} startTurn />
      {/* ---------- الأرقام ---------- */}
      <section className="section numbers-sec">
        <div className="wrap">
          <LineTitle joined bare ringRef={jp(5)} endRef={dropP.a}>{L('نمو بالأرقام', 'Nomu in numbers')}</LineTitle>
          <div className="num-circles">
            {[
              [Users, 4000, L('فرصة مجانية', 'free places')],
              [Compass, 10, L('مسارات تقنية', 'tech pathways')],
              [Clock, 6, L('أشهر كحد أقصى', 'months at most')],
              [GraduationCap, 47, L('مدرباً خبيراً على HTUx', 'expert instructors on HTUx')],
            ].map(([Ic, n, label], i) => (
              <motion.div className="num-c" key={i} initial={{ opacity: 0, scale: 0.3, y: 60 }} whileInView={{ opacity: 1, scale: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }}
                transition={{ type: 'spring', stiffness: 260, damping: 14, mass: 0.9, delay: i * 0.14 }} whileHover={{ y: -8, scale: 1.04 }}>
                <motion.span className="num-ic" initial={{ scale: 0, rotate: -30 }} whileInView={{ scale: 1, rotate: 0 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 320, damping: 12, delay: 0.25 + i * 0.14 }}><Ic size={40} strokeWidth={1.4} /></motion.span>
                <b><CountUp to={n} /></b>
                <span>{label}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- المسارات المتاحة ---------- */}
      <section className="section tinted" id="pathways">
        <div className="wrap">
          <motion.div className="sec-head" {...reveal}>
            <span className="eyebrow has-dot2"><span className="ring-dot2" ref={dropP.b} />{L('10 مسارات مجانية', '10 free pathways')}</span>
            <h2>{L('المسارات المتاحة', 'Available pathways')}</h2>
          </motion.div>
          <div className="filters" role="tablist">
            {[['all', L('الكل', 'All')], ...Object.entries(AREAS).map(([k, v]) => [k, L(v[0], v[1])])].map(([k, label]) => (
              <button key={k} role="tab" aria-selected={filter === k} className={`filter ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>
                {label}<span>{k === 'all' ? 10 : ORDER.filter(p => PATHWAYS[p].area === k).length}</span>
              </button>
            ))}
          </div>
          <motion.div className="paths" layout>
            {keys.map(k => <PathCard key={k} k={k} />)}
          </motion.div>
        </div>
      </section>

      </div>

      {/* ---------- الأهلية ---------- */}
      <div className="journey-wrap ef-wrap" ref={dropE.wrap}>
      <JourneyLine wrapRef={dropE.wrap} pointsRef={dropE.pts} fadeStart />
      <section className="section">
        <span className="j-anchor2" ref={dropE.a} aria-hidden />
        <div className="wrap">
          <motion.div className="sec-head" {...reveal}>
            <span className="eyebrow has-dot2"><span className="ring-dot2" ref={dropE.b} />{L('قبل أن تقدّم', 'Before you apply')}</span>
            <h2>{L('من يمكنه التقديم؟', 'Who can apply?')}</h2>
          </motion.div>
          <div className="elig">
            {[
              [IdCard, L('أردني/ة الجنسية', 'Jordanian national'), L('من عمر 18 إلى 35 سنة', 'Aged 18 to 35')],
              [GraduationCap, L('طالب/ة سنة أخيرة أو خريج/ة', 'Final-year student or graduate'), L('من الجامعات الأردنية', 'Of a Jordanian university')],
            ].map(([Ic, t, d], i) => (
              <motion.div className="elig-card" key={i} {...delay(i)}>
                <span className="elig-ic"><Ic size={26} strokeWidth={1.7} /></span>
                <div><h3>{t}</h3><p>{d}</p></div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- أسئلة شائعة ---------- */}
      <section className="section tinted faq-sec">
        <div className="wrap faq-wrap">
          <motion.div className="sec-head" {...reveal}>
            <span className="eyebrow"><span className="ring-dot2 ghost" ref={dropE.c} aria-hidden />FAQ</span>
            <h2>{L('أسئلة شائعة', 'Common questions')}</h2>
          </motion.div>
          <Faq />
        </div>
      </section>
      </div>

      {/* ---------- الشركاء ---------- */}
      <section className="section partners-sec" ref={partnersRef}>
        <JourneyLine wrapRef={partnersRef} pointsRef={pts2} enterLast />
        <span className="j-anchor" ref={jp2(0)} aria-hidden />
        <div className="wrap">
          <LineTitle joined short ringRef={jp2(1)}>{L('الشركاء', 'Partners')}</LineTitle>
          <div className="partners2">
            {[
              [img('ghorair.jpg'), L('مؤسسة عبدالله الغرير', 'Abdulla Al Ghurair Foundation'), L('الجهة الممولة', 'Funding partner')],
              [img('prince.jpg'), L('مؤسسة ولي العهد', 'Crown Prince Foundation'), L('شريك استراتيجي', 'Strategic partner')],
              [`${base}htux-logo.png`, 'HTUx', L('منصة التعلم', 'Learning platform')],
            ].map(([src, name], i) => (
              <motion.figure key={i} {...delay(i)}>
                <div className="p-logo"><img src={src} alt={name} /></div>
                <figcaption><b>{name}</b></figcaption>
              </motion.figure>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="wrap cta-sec">
        <motion.div className="cta2" {...reveal}>
          <video className="cta2-video" src={`${base}video/nomu-hero-loop.mp4?v=3`} poster={`${base}video/nomu-hero-poster.jpg?v=3`} autoPlay={!reduceMotion} muted loop playsInline preload="none" aria-hidden />
          <span className="cta2-veil" aria-hidden />
          <div className="cta2-body">
            <span className="cta2-kicker"><Sparkles size={14} /> {L('٤ آلاف فرصة مجانية', '4,000 free places')}</span>
            <h2>{L('جاهز تبدأ رحلتك مع نمو؟', 'Ready to start your Nomu journey?')}</h2>
            <p>{L('امسح هويتك، أجب عن 8 أسئلة، واختر مسارك — المقاعد محدودة.', 'Scan your ID, answer 8 questions, pick your pathway — seats are limited.')}</p>
            <div className="cta2-actions">
              <Link to="/apply/1" className="btn btn-white btn-lg">{applyLabel} <Arrow size={20} /></Link>
              <button className="btn btn-outline-light btn-lg" onClick={() => setVideo(true)}><Play size={16} fill="currentColor" /> {L('شاهد الفيديو', 'Watch the video')}</button>
            </div>
          </div>
        </motion.div>
      </section>
      </div>

      <AnimatePresence>{video && <VideoModal onClose={() => setVideo(false)} />}</AnimatePresence>

      <Footer />

      <div className={`mobile-bar ${showBar ? 'show' : ''}`}>
        <div><b>{L('٤ آلاف فرصة مجانية', '4,000 free places')}</b><small>{L('قدّم خلال دقائق', 'Apply in minutes')}</small></div>
        <Link to="/apply/1" className="btn btn-primary">{applyLabel}</Link>
      </div>
    </>
  )
}

function useDrop() {
  const wrap = useRef(null), pts = useRef([])
  return useRef({ wrap, pts, a: el => { pts.current[0] = el }, b: el => { pts.current[1] = el }, c: el => { pts.current[2] = el } }).current
}

function LineTitle({ children, joined, short, ringRef, endRef, bare }) {
  // joined: the journey line itself arrives from the side and forms the first rule
  return (
    <div className={`line-title ${joined ? 'joined' : ''} ${short ? 'short' : ''}`}>
      <i className="lt-line" /><span className={`lt-ring ${bare ? 'bare' : ''}`} ref={ringRef} /><h2>{children}</h2><i className={`lt-line ${endRef ? 'has-end' : ''}`}>{endRef && <span className="lt-end" ref={endRef} />}</i>
    </div>
  )
}

function CountUp({ to, ms = 1400 }) {
  const ref = useRef(null)
  const [v, setV] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now()
      const tick = t => { const p = Math.min(1, (t - t0) / ms); setV(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(tick) }
      requestAnimationFrame(tick)
    }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [to, ms])
  return <span ref={ref}>{v.toLocaleString('en-US')}</span>
}

function PathCard({ k }) {
  const { pw, L } = useApp()
  const p = PATHWAYS[k]
  return (
    <motion.article layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className={`path area-${p.area}`}>
      <div className="path-cover" style={{ backgroundImage: `url(${img(AREA_IMG[p.area])})` }}>
        <span className="path-area">{L(...AREAS[p.area])}</span>
        <h4>{pw(k).name}</h4>
        <span className="path-free">{L('مجاني', 'FREE')}</span>
      </div>
      <div className="path-body">
        <span className="path-ic"><Icon name={p.icon} size={22} /></span>
        <p>{pw(k).desc}</p>
        <div className="path-jobs">{pw(k).jobs.slice(0, 2).map(j => <span key={j}>{j}</span>)}</div>
      </div>
    </motion.article>
  )
}

function Faq() {
  const { L } = useApp()
  const [open, setOpen] = useState(0)
  const items = [
    [L('هل البرنامج مجاني فعلاً؟', 'Is it really free?'), L('نعم. المقعد ممول بالكامل من مؤسسة عبدالله الغرير، ولا توجد أي رسوم.', 'Yes. Your seat is fully funded by the Abdulla Al Ghurair Foundation.')],
    [L('هل علامة امتحان الإنجليزي تؤثر على القبول؟', 'Does the English test score affect admission?'), L('لا. علامة النجاح ليست من معايير القبول.', 'No. The pass mark is not an admission criterion.')],
    [L('هل يجب أن يكون المسار من تخصصي؟', 'Must the pathway match my major?'), L('لا. أسئلة الاهتمامات تقترح مساراً يناسبك، ويمكنك اختيار أي مسار آخر.', 'No. The questions suggest a pathway; you can choose any other.')],
    [L('هل صورة هويتي آمنة؟', 'Is my ID photo safe?'), L('نعم. تُقرأ الهوية على جهازك ولا تُرفع الصورة إلى أي خادم.', 'Yes. Your ID is read on your device and the photo is never uploaded.')],
  ]
  return (
    <div className="faq">
      {items.map(([q, a], i) => (
        <div className={`faq-item ${open === i ? 'open' : ''}`} key={i}>
          <button className="faq-q" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>{q}<ChevronDown size={20} /></button>
          <div className="faq-a"><div><p>{a}</p></div></div>
        </div>
      ))}
    </div>
  )
}
