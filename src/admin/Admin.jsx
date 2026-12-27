import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  LayoutDashboard, Users, Scale, Search, Download, X, Check, Clock, Ban, Flag, ShieldCheck, Armchair,
  AlertTriangle, Timer, UserCheck, ChevronDown, Sparkles, Phone, Lock, FileText, BriefcaseBusiness, CodeXml, Globe, Award, Eye,
} from 'lucide-react'
import Shell, { Kpi, Bars, LoginCard } from './Shell.jsx'
import { useApp, AREAS } from '../store.jsx'
import { PATHWAYS, UNIVERSITIES, FACULTIES, GOVERNORATES } from '../data.js'
import { allApplicants, saveDecision, toCSV, SEATS_PER_UNI } from './data.js'
import Icon from '../icons.jsx'
import { openFile, fmtSize } from '../files.js'

const SESSION = 'nomu-admin-session'

export default function Admin() {
  const [signedIn, setSignedIn] = useState(() => { try { return !!sessionStorage.getItem(SESSION) } catch { return false } })
  if (!signedIn) return <AdminLogin onIn={() => { try { sessionStorage.setItem(SESSION, '1') } catch {} setSignedIn(true) }} />
  return <Dashboard onOut={() => { try { sessionStorage.removeItem(SESSION) } catch {} setSignedIn(false) }} />
}

function AdminLogin({ onIn }) {
  const { L } = useApp()
  const [email, setEmail] = useState('selection@htux.org')
  const [pw, setPw] = useState('nomu2026')
  return (
    <LoginCard icon={<Lock size={26} />} title={L('لوحة فريق الاختيار', 'Selection team dashboard')} sub={L('فريق التفعيل في الجامعات وHTUX', 'University Activation Teams and HTUX central')}>
      <form className="login-form" onSubmit={e => { e.preventDefault(); onIn() }}>
        <label>{L('البريد الإلكتروني', 'Email')}<input value={email} onChange={e => setEmail(e.target.value)} dir="ltr" /></label>
        <label>{L('كلمة المرور', 'Password')}<input type="password" value={pw} onChange={e => setPw(e.target.value)} dir="ltr" /></label>
        <button className="btn btn-primary btn-lg btn-block">{L('دخول', 'Sign in')}</button>
      </form>
    </LoginCard>
  )
}

const DEC_META = {
  accept: { icon: Check, ar: 'مقبول', en: 'Accepted', cls: 'ok' },
  waitlist: { icon: Clock, ar: 'انتظار', en: 'Waitlist', cls: 'warn' },
  notnow: { icon: Ban, ar: 'ليس هذه المرة', en: 'Not this time', cls: 'muted' },
  review: { icon: Flag, ar: 'مراجعة', en: 'Review', cls: 'danger' },
}

function Dashboard({ onOut }) {
  const { L, S } = useApp()
  const [tab, setTab] = useState('overview')
  const [ver, setVer] = useState(0)
  const rows = useMemo(() => allApplicants(), [ver])
  const [open, setOpen] = useState(null)
  const refresh = () => setVer(v => v + 1)

  const needReview = rows.filter(a => a.s.suggest === 'review' && !a.decision).length
  const tabs = [
    ['overview', <LayoutDashboard key="i" size={18} />, L('نظرة عامة', 'Overview')],
    ['applicants', <Users key="i" size={18} />, L('المتقدمون', 'Applicants'), rows.length],
    ['fairness', <Scale key="i" size={18} />, L('العدالة', 'Fairness')],
  ]
  const current = open && rows.find(a => a.id === open)

  return (
    <Shell title={L('الاختيار · نمو الجنوب', 'Selection · Nomu South')} role={L('الدورة 1', 'Intake 1')} tabs={tabs} tab={tab} setTab={setTab} onSignOut={onOut}>
      {tab === 'overview' && <Overview rows={rows} needReview={needReview} goReview={() => setTab('applicants')} />}
      {tab === 'applicants' && <Applicants rows={rows} onOpen={setOpen} />}
      {tab === 'fairness' && <Fairness rows={rows} />}
      <AnimatePresence>
        {current && <Drawer key={current.id} a={current} onClose={() => setOpen(null)} onDecide={(d, note) => { saveDecision(current.id, d, note); refresh() }} lang={S.lang} />}
      </AnimatePresence>
    </Shell>
  )
}

function uniName(id, L) { const u = UNIVERSITIES.find(x => x.id === id); return u ? L(u.ar, u.en.replace(/ \(.*\)$/, '')) : '—' }
function uniShort(id) { return { ttu: 'TTU', mutah: 'Mutah', ahu: 'AHU', other: '—' }[id] || '—' }

// ---------- Overview ----------
function Overview({ rows, needReview, goReview }) {
  const { L, pw } = useApp()
  const unis = ['ttu', 'mutah', 'ahu']
  const accepted = rows.filter(a => a.decision?.decision === 'accept')
  const women = rows.filter(a => a.info.gender === 'f').length
  const byPath = Object.keys(PATHWAYS).map(k => ({ label: pw(k).name, value: rows.filter(a => a.pathway === k).length })).sort((a, b) => b.value - a.value)
  const sprintDone = rows.filter(a => a.sprint === 7).length
  return (
    <>
      <div className="dash-head"><h1>{L('نظرة عامة', 'Overview')}</h1><p>{L('الدورة الأولى · القرار خلال 10 أيام من التقديم', 'Intake 1 · decision within 10 days of applying')}</p></div>
      <div className="kpis">
        <Kpi icon={<Users size={20} />} value={rows.length} label={L('طلب', 'applications')} />
        <Kpi icon={<Armchair size={20} />} value={SEATS_PER_UNI * 3} label={L('مقعد (350 لكل جامعة)', 'seats (350 per university)')} />
        <Kpi icon={<AlertTriangle size={20} />} value={needReview} label={L('بحاجة لمراجعة', 'need review')} tone="warn" />
        <Kpi icon={<UserCheck size={20} />} value={`${Math.round((women / rows.length) * 100)}%`} label={L('نساء (الهدف 50%)', 'women (target 50%)')} />
      </div>

      {needReview > 0 && (
        <button className="review-banner" onClick={goReview}>
          <AlertTriangle size={18} /> <span>{L(`${needReview} طلباً بحاجة لمراجعة بشرية — لا يُرفض أي طلب دون مراجعة`, `${needReview} applications need a human review — nothing is rejected unreviewed`)}</span><b>{L('راجع الآن', 'Review now')}</b>
        </button>
      )}

      <div className="dash-grid">
        <section className="dcard">
          <h3>{L('المقاعد حسب الجامعة', 'Seats by university')}</h3>
          <div className="uni-seats">
            {unis.map(u => {
              const apps = rows.filter(a => a.info.uni === u).length
              const acc = accepted.filter(a => a.info.uni === u).length
              return (
                <div key={u} className="us">
                  <div className="us-top"><b>{uniName(u, L)}</b><span>{apps} {L('طلب', 'apps')}</span></div>
                  <div className="us-bar"><i style={{ width: `${(acc / SEATS_PER_UNI) * 100}%` }} /></div>
                  <small>{acc} / {SEATS_PER_UNI} {L('مقعد مُشغول', 'seats filled')}</small>
                </div>
              )
            })}
          </div>
        </section>
        <section className="dcard">
          <h3>{L('تحدّي البداية', 'Starter Sprint')}</h3>
          <div className="big-stat"><b>{Math.round((sprintDone / rows.length) * 100)}%</b><span>{L('أنهوا الأيام السبعة', 'finished all 7 days')}</span></div>
          <Bars rows={Array.from({ length: 7 }, (_, d) => ({ label: L(`اليوم ${d + 1}`, `Day ${d + 1}`), value: rows.filter(a => a.sprint >= d + 1).length }))} max={rows.length} />
        </section>
        <section className="dcard span2">
          <h3>{L('الطلبات حسب المسار', 'Applications by pathway')}</h3>
          <Bars rows={byPath} />
        </section>
      </div>
    </>
  )
}

// ---------- Applicants ----------
function Applicants({ rows, onOpen }) {
  const { L, pw } = useApp()
  const [q, setQ] = useState('')
  const [uni, setUni] = useState('')
  const [path, setPath] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('score')

  const list = rows.filter(a => {
    if (uni && a.info.uni !== uni) return false
    if (path && a.pathway !== path) return false
    if (status === 'undecided' && a.decision) return false
    if (status === 'review' && !(a.s.suggest === 'review' && !a.decision)) return false
    if (status && !['undecided', 'review'].includes(status) && a.decision?.decision !== status) return false
    if (q) {
      const t = q.toLowerCase()
      if (![a.info.nameAr, a.info.nameEn, a.info.nid, a.ref, a.info.referral].some(v => String(v || '').toLowerCase().includes(t))) return false
    }
    return true
  }).sort((a, b) => sort === 'score' ? b.s.total - a.s.total : sort === 'sprint' ? b.sprint - a.sprint : new Date(b.submittedAt) - new Date(a.submittedAt))

  const exportCSV = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([toCSV(list)], { type: 'text/csv;charset=utf-8' }))
    a.download = `nomu-applicants-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  return (
    <>
      <div className="dash-head row">
        <div><h1>{L('قائمة الاختيار', 'Selection queue')}</h1><p>{L('مرتبة حسب نقاط الذكاء الاصطناعي — الفريق يقرر', 'Ranked by AI score — the team decides')}</p></div>
        <button className="btn btn-ghost btn-sm" onClick={exportCSV}><Download size={16} /> CSV</button>
      </div>
      <div className="filters-bar">
        <label className="search"><Search size={16} /><input placeholder={L('بحث بالاسم، الرقم الوطني، رمز السفير…', 'Search name, national ID, ambassador…')} value={q} onChange={e => setQ(e.target.value)} /></label>
        <Select value={uni} onChange={setUni} all={L('كل الجامعات', 'All universities')} options={['ttu', 'mutah', 'ahu'].map(u => [u, uniName(u, L)])} />
        <Select value={path} onChange={setPath} all={L('كل المسارات', 'All pathways')} options={Object.keys(PATHWAYS).map(k => [k, pw(k).name])} />
        <Select value={status} onChange={setStatus} all={L('كل الحالات', 'All statuses')} options={[['review', L('بحاجة لمراجعة', 'Needs review')], ['undecided', L('بلا قرار', 'Undecided')], ['accept', L('مقبول', 'Accepted')], ['waitlist', L('انتظار', 'Waitlist')], ['notnow', L('ليس هذه المرة', 'Not this time')]]} />
        <Select value={sort} onChange={setSort} options={[['score', L('الترتيب: النقاط', 'Sort: score')], ['sprint', L('الترتيب: التحدي', 'Sort: sprint')], ['new', L('الترتيب: الأحدث', 'Sort: newest')]]} />
      </div>
      <div className="count-line">{L(`${list.length} متقدم`, `${list.length} applicants`)}</div>

      <div className="atable">
        <div className="at-head">
          <span>{L('المتقدم', 'Applicant')}</span><span>{L('الجامعة', 'Uni')}</span><span>{L('المسار', 'Pathway')}</span>
          <span>{L('النقاط', 'Score')}</span><span>{L('التحدي', 'Sprint')}</span><span>{L('اقتراح AI', 'AI suggests')}</span><span>{L('القرار', 'Decision')}</span>
        </div>
        {list.slice(0, 120).map(a => (
          <button className="at-row" key={a.id} onClick={() => onOpen(a.id)}>
            <span className="at-name">
              <i className={`av av-${a.info.gender}`}>{(L(a.info.nameAr, a.info.nameEn) || '?').trim()[0]}</i>
              <b>{L(a.info.nameAr, a.info.nameEn)} {!a.demo && <em className="new-tag">{L('جديد', 'New')}</em>}</b>
              <small dir="ltr">{a.ref}{a.flag && <i className="flag-tag"><Flag size={11} /> {a.flag === 'dup' ? L('رقم مكرر؟', 'Duplicate ID?') : L('نص منسوخ؟', 'Copied text?')}</i>}
                <span className="doc-dots">
                  {a.info.cv && <i title={L('سيرة ذاتية', 'CV')}><FileText size={11} /></i>}
                  {a.info.linkedin && <i title="LinkedIn"><BriefcaseBusiness size={11} /></i>}
                  {a.info.github && <i title="GitHub"><CodeXml size={11} /></i>}
                  {a.info.certs?.length > 0 && <i title={L('شهادات', 'Certificates')}><Award size={11} /> {a.info.certs.length}</i>}
                </span></small>
            </span>
            <span className="at-uni">{uniShort(a.info.uni)}</span>
            <span className="at-path"><span className={`mini-ic area-${PATHWAYS[a.pathway].area}`}><Icon name={PATHWAYS[a.pathway].icon} size={14} /></span>{pw(a.pathway).name}</span>
            <span className="at-score"><ScorePill v={a.s.total} /></span>
            <span className="at-sprint"><SprintDots n={a.sprint} /></span>
            <span className="at-ai"><Status d={a.s.suggest} /></span>
            <span className="at-dec">{a.decision ? <Status d={a.decision.decision} solid /> : <span className="dash-muted">—</span>}</span>
          </button>
        ))}
        {list.length > 120 && <div className="count-line">{L('يُعرض أول 120 — استخدم الفلاتر', 'Showing first 120 — use the filters')}</div>}
        {!list.length && <div className="empty">{L('لا نتائج', 'No results')}</div>}
      </div>
    </>
  )
}

function Select({ value, onChange, options, all }) {
  return (
    <label className="sel">
      <select value={value} onChange={e => onChange(e.target.value)}>
        {all && <option value="">{all}</option>}
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <ChevronDown size={15} />
    </label>
  )
}
const ScorePill = ({ v }) => <span className={`score-pill ${v >= 68 ? 'hi' : v >= 52 ? 'mid' : 'lo'}`}>{v}</span>
const SprintDots = ({ n }) => <span className="sprint-dots" title={`${n}/7`}>{Array.from({ length: 7 }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}<b>{n}/7</b></span>
function Status({ d, solid }) {
  const { L } = useApp()
  const m = DEC_META[d]; if (!m) return null
  const I = m.icon
  return <span className={`status ${m.cls} ${solid ? 'solid' : ''}`}><I size={12} strokeWidth={2.5} /> {L(m.ar, m.en)}</span>
}

// ---------- CV, certificates and profile links ----------
function Docs({ a }) {
  const { L } = useApp()
  const [missing, setMissing] = useState('')
  const i = a.info
  const open = async f => { setMissing(''); if (f.example || !(await openFile(f.key))) setMissing(f.example ? L('ملف توضيحي — غير متوفر', 'Example file — not available') : L('الملف غير موجود على هذا الجهاز', 'File isn’t on this device')) }
  const links = [['linkedin', BriefcaseBusiness, 'LinkedIn'], ['github', CodeXml, 'GitHub'], ['portfolio', Globe, L('معرض الأعمال', 'Portfolio')]].filter(([k]) => i[k])
  const files = [...(i.cv ? [[i.cv, FileText, L('السيرة الذاتية', 'CV')]] : []), ...(i.certs || []).map(c => [c, Award, L('شهادة', 'Certificate')])]
  if (!files.length && !links.length) return <p className="dash-muted small">{L('لم يرفع مستندات أو روابط.', 'No documents or links.')}</p>
  return (
    <div className="d-docs">
      {files.map(([f, I, t]) => (
        <button type="button" key={f.key || f.name} className="d-doc" onClick={() => open(f)}>
          <span className="d-doc-ic"><I size={18} /></span>
          <span className="d-doc-txt"><b><bdi>{f.name}</bdi></b><small>{t} · {fmtSize(f.size)}</small></span>
          <Eye size={16} className="d-doc-go" />
        </button>
      ))}
      {links.map(([k, I, t]) => a.demo
        ? <span key={k} className="d-doc link off" title={L('رابط توضيحي', 'Example link')}><span className="d-doc-ic"><I size={18} /></span><span className="d-doc-txt"><b>{t}</b><small dir="ltr">{i[k].replace(/^https?:\/\/(www\.)?/, '')}</small></span></span>
        : <a key={k} className="d-doc link" href={i[k]} target="_blank" rel="noreferrer"><span className="d-doc-ic"><I size={18} /></span><span className="d-doc-txt"><b>{t}</b><small dir="ltr">{i[k].replace(/^https?:\/\/(www\.)?/, '')}</small></span><Eye size={16} className="d-doc-go" /></a>)}
      {missing && <span className="dash-muted small">{missing}</span>}
    </div>
  )
}

// ---------- Drawer ----------
function Drawer({ a, onClose, onDecide }) {
  const { L, pw } = useApp()
  const [note, setNote] = useState(a.decision?.note || '')
  const p = a.s.parts
  const rubric = [
    [L('الالتزام', 'Commitment'), p.commitment, 30, L(`${a.sprint} من 7 أيام في تحدّي البداية`, `${a.sprint} of 7 Starter Sprint days`)],
    [L('الدافعية', 'Motivation'), p.motivation, 25, a.motivation == null ? L('بانتظار الفيديو أو الرسالة', 'Waiting for video or letter') : a.motivation >= 75 ? L('رسالة واضحة ومحددة', 'Clear, specific answer') : L('واضحة لكن عامة', 'Clear but general')],
    [L('ملاءمة المسار', 'Pathway fit'), p.fit, 20, L(`توافق ${a.s.fitPct}% مع إجاباته وتخصصه`, `${a.s.fitPct}% match with answers and major`)],
    [L('الحاجة المهنية', 'Career need'), p.career, 15, a.info.year === 'grad' ? L('خريج/ة', 'Graduate') : L(`سنة ${a.info.year}`, `Year ${a.info.year}`)],
    [L('أولويات البرنامج', 'Programme priorities'), p.priorities, 10, L('تُطبّق من الفريق بشفافية', 'Applied openly by the team')],
  ]
  const fac = FACULTIES.find(f => f.id === a.info.faculty)
  const gov = GOVERNORATES.find(g => g[0] === a.info.gov)
  return (
    <>
      <motion.div className="drawer-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.aside className="drawer" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}>
        <div className="drawer-head">
          <div>
            <h2>{L(a.info.nameAr, a.info.nameEn)}</h2>
            <small dir="ltr">{a.ref} · {a.info.nid}</small>
          </div>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="drawer-body">
          <div className="d-score">
            <div className={`d-ring ${a.s.total >= 68 ? 'hi' : a.s.total >= 52 ? 'mid' : 'lo'}`} style={{ '--p': a.s.total }}><b>{a.s.total}</b><small>/100</small></div>
            <div>
              <span className="eyebrow"><Sparkles size={12} /> {L('اقتراح الذكاء الاصطناعي', 'AI suggests')}</span>
              <div><Status d={a.s.suggest} /></div>
              <p className="dash-muted small">{L('الذكاء الاصطناعي لا يرى الجنس أو اسم العائلة أو الصور.', 'The AI never sees gender, family name or photos.')}</p>
            </div>
          </div>

          {a.flag && (
            <div className="d-flag"><Flag size={16} /> {a.flag === 'dup' ? L('رقم وطني مشابه لطلب آخر — يجب أن يراجعه شخص.', 'National ID resembles another application — a person must review.') : L('أجزاء من الرسالة تشبه طلباً آخر — يجب أن يراجعه شخص.', 'Parts of the letter match another application — a person must review.')}</div>
          )}

          <h4>{L(`لماذا ${a.s.total} نقطة؟`, `Why ${a.s.total} points?`)}</h4>
          <div className="d-rubric">
            {rubric.map(([n, v, max, why]) => (
              <div key={n} className="dr">
                <div className="dr-top"><b>{n}</b><span>{v}/{max}</span></div>
                <div className="dr-bar"><i style={{ width: `${(v / max) * 100}%` }} /></div>
                <small>{why}</small>
              </div>
            ))}
          </div>

          <h4>{L('المسار', 'Pathway')}</h4>
          <div className="chosen">
            <span className={`chosen-ic area-${PATHWAYS[a.pathway].area}`}><Icon name={PATHWAYS[a.pathway].icon} size={22} /></span>
            <div><b>{pw(a.pathway).name}</b><small>{L(...AREAS[PATHWAYS[a.pathway].area])}{a.quiz?.suggested && a.quiz.suggested[0].k !== a.pathway ? ' · ' + L('اختار غير المقترح', 'chose other than suggested') : ''}</small></div>
          </div>

          <h4>{L('السيرة الذاتية والحسابات', 'CV and profiles')}</h4>
          <Docs a={a} />

          <h4>{L('البيانات', 'Details')}</h4>
          <dl className="kv">
            <div><dt>{L('الجامعة', 'University')}</dt><dd>{uniName(a.info.uni, L)}</dd></div>
            <div><dt>{L('الكلية', 'Faculty')}</dt><dd>{fac ? L(fac.ar, fac.en) : '—'}</dd></div>
            <div><dt>{L('السنة', 'Year')}</dt><dd>{a.info.year === 'grad' ? L('خريج/ة', 'Graduate') : a.info.year}</dd></div>
            <div><dt>{L('المحافظة', 'Governorate')}</dt><dd>{gov ? L(gov[1], gov[2]) : '—'}</dd></div>
            <div><dt>{L('رمز السفير', 'Ambassador')}</dt><dd dir="ltr">{a.info.referral || '—'}</dd></div>
            <div><dt>{L('تاريخ التقديم', 'Applied')}</dt><dd dir="ltr">{a.submittedAt.slice(0, 10)}</dd></div>
          </dl>
          {a.info.phone && <a className="btn btn-ghost btn-sm" href={`https://wa.me/962${a.info.phone}`} target="_blank" rel="noreferrer"><Phone size={15} /> WhatsApp</a>}
        </div>

        <div className="drawer-foot">
          <textarea placeholder={L('ملاحظة للقرار (اختياري)', 'Decision note (optional)')} value={note} onChange={e => setNote(e.target.value)} rows={2} />
          <div className="dec-btns">
            <button className={`dec ok ${a.decision?.decision === 'accept' ? 'on' : ''}`} onClick={() => onDecide('accept', note)}><Check size={16} /> {L('قبول', 'Accept')}</button>
            <button className={`dec warn ${a.decision?.decision === 'waitlist' ? 'on' : ''}`} onClick={() => onDecide('waitlist', note)}><Clock size={16} /> {L('انتظار', 'Waitlist')}</button>
            <button className={`dec muted ${a.decision?.decision === 'notnow' ? 'on' : ''}`} onClick={() => onDecide('notnow', note)}><Ban size={16} /> {L('ليس الآن', 'Not now')}</button>
          </div>
          {a.decision && <button className="text-btn center" onClick={() => onDecide(null)}>{L('إلغاء القرار', 'Clear decision')}</button>}
        </div>
      </motion.aside>
    </>
  )
}

// ---------- Fairness ----------
function Fairness({ rows }) {
  const { L } = useApp()
  const decided = rows.filter(a => a.decision)
  const rate = list => { const d = list.filter(a => a.decision); return d.length ? Math.round((d.filter(a => a.decision.decision === 'accept').length / d.length) * 100) : 0 }
  const w = rate(rows.filter(a => a.info.gender === 'f')), m = rate(rows.filter(a => a.info.gender === 'm'))
  const unreviewedRejections = rows.filter(a => a.decision?.decision === 'notnow' && !a.decision.at).length
  return (
    <>
      <div className="dash-head"><h1>{L('فحص العدالة', 'Fairness check')}</h1><p>{L('فحص شهري لنسب القبول بين الجامعات وبين النساء والرجال', 'Monthly check of acceptance rates across universities and between women and men')}</p></div>
      {!decided.length && <div className="review-banner static"><ShieldCheck size={18} /> <span>{L('لم تُتخذ قرارات بعد — افتح أي متقدم من «المتقدمون» واتخذ قراراً لترى الفحص.', 'No decisions yet — open any applicant under “Applicants” and decide to see the check.')}</span></div>}
      <div className="kpis">
        <Kpi icon={<UserCheck size={20} />} value={`${w}%`} label={L('من النساء المُقيَّمات قُبلن', 'of reviewed women accepted')} />
        <Kpi icon={<UserCheck size={20} />} value={`${m}%`} label={L('من الرجال المُقيَّمين قُبلوا', 'of reviewed men accepted')} />
        <Kpi icon={<ShieldCheck size={20} />} value={unreviewedRejections} label={L('رفض دون مراجعة', 'unreviewed rejections')} tone="ok" />
        <Kpi icon={<Timer size={20} />} value={decided.length} label={L('قرار مُتخذ', 'decisions made')} />
      </div>
      <div className="dash-grid">
        <section className="dcard">
          <h3>{L('نسبة القبول حسب الجامعة', 'Acceptance rate by university')}</h3>
          <Bars rows={['ttu', 'mutah', 'ahu'].map(u => ({ label: uniName(u, L), value: rate(rows.filter(a => a.info.uni === u)) }))} max={100} suffix="%" />
        </section>
        <section className="dcard">
          <h3>{L('ضمانات الذكاء الاصطناعي العادل', 'Guardrails for fair AI')}</h3>
          <ul className="ticks small-ticks">
            <li>{L('الذكاء الاصطناعي يقترح؛ شخص يقرر كل قبول ورفض', 'AI recommends; a person decides every acceptance and rejection')}</li>
            <li>{L('نفس المعايير ونفس الأسئلة للجميع', 'The same rubric and questions for everyone')}</li>
            <li>{L('العمل لا يستبعد أحداً', 'Being employed never disqualifies anyone')}</li>
            <li>{L('الحالات المشبوهة تُعلَّم للمراجعة ولا تُرفض تلقائياً', 'Suspicious cases are flagged, never auto-rejected')}</li>
            <li>{L('حق الاعتراض خلال 7 أيام', 'An appeal within 7 days')}</li>
          </ul>
        </section>
      </div>
    </>
  )
}
