import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  FilePen, Send as SendIc, Copy,
  LayoutDashboard, Users, Scale, Search, Download, X, Check, Clock, Ban, Flag, ShieldCheck, Armchair,
  AlertTriangle, Timer, UserCheck, ChevronDown, Sparkles, Phone, Lock, FileText, BriefcaseBusiness, CodeXml, Globe, Award, Eye,
  Mail, MessageCircle, CalendarClock, CalendarDays, ChevronLeft, ChevronRight, StickyNote, Send, History, Settings, Megaphone,
  LayoutGrid, Hourglass, CircleCheck, ListChecks, Video, PenLine, Star, Play, Tag, FileSpreadsheet, Printer, Map as MapIc,
} from 'lucide-react'
import Shell, { Kpi, Bars, LoginCard } from './Shell.jsx'
import { useApp, AREAS, UPDATE_FIELDS } from '../store.jsx'
import { PATHWAYS, UNIVERSITIES, FACULTIES, GOVERNORATES } from '../data.js'
import { allApplicants, saveDecision, saveDecisions, toCSV, getSettings, addNote, saveRating, getLog, TAG_LIST, saveTags, bulkTag, sendSystemMessage, getInbox, loadAdmin, myRole } from './data.js'
import { api, setToken, getToken } from '../api.js'
import Questions from './Questions.jsx'
import ReachMap from './ReachMap.jsx'
import { exportExcel, openReport, openExampleDoc } from './report.js'
import Dropdown from '../components/Dropdown.jsx'
import { Seats, Ambassadors, Messages, Activity, SettingsTab, download } from './AdminTabs.jsx'
import { QUIZ } from '../data.js'
import Icon from '../icons.jsx'
import { openFile, fmtSize, fetchFile } from '../files.js'

const SESSION = 'nomu-admin-session'
// identity colours (validated for colour-blind separation): universities and pathway areas
export const UNI_COLOR = { ttu: '#2563EB', mutah: '#0D9488', ahu: '#D97706', other: '#8A8290' }
export const AREA_COLOR = { biz: '#6D62A8', comp: '#E59E16', eng: '#22A086' }

export default function Admin() {
  const [signedIn, setSignedIn] = useState(() => !!getToken('staff'))
  const out = () => { setToken('staff', null); try { sessionStorage.removeItem(SESSION) } catch {} setSignedIn(false) }
  useEffect(() => { window.addEventListener('nomu-signed-out', out); return () => window.removeEventListener('nomu-signed-out', out) }, [])
  if (!signedIn) return <AdminLogin onIn={() => setSignedIn(true)} />
  return <Loader onOut={out} />
}

// loads everything from the API once, then shows the dashboard; failed background saves show a banner
function Loader({ onOut }) {
  const { L } = useApp()
  const [state, setState] = useState('loading')
  const [err, setErr] = useState('')
  useEffect(() => { loadAdmin().then(() => setState('ok')).catch(e => { setErr(e.message); setState('error') }) }, [])
  useEffect(() => {
    const k = e => setErr(e.detail)
    window.addEventListener('nomu-api-error', k); return () => window.removeEventListener('nomu-api-error', k)
  }, [])
  if (state === 'loading') return <div className="api-wait"><span className="spinner" />{L('جارٍ تحميل البيانات…', 'Loading data…')}</div>
  if (state === 'error') return <div className="api-wait err"><b>{L('تعذّر الاتصال بالخادم', 'Couldn’t reach the server')}</b><small>{err}</small><button className="btn btn-primary btn-sm" onClick={() => location.reload()}>{L('إعادة المحاولة', 'Try again')}</button><button className="text-btn" onClick={onOut}>{L('تسجيل الخروج', 'Sign out')}</button></div>
  return <>{err && <div className="api-toast" role="alert">{L('لم يُحفظ آخر تغيير: ', 'Last change wasn’t saved: ')}{err}<button onClick={() => setErr('')}><X size={14} /></button></div>}<Dashboard onOut={onOut} /></>
}

function AdminLogin({ onIn }) {
  const { L } = useApp()
  const [email, setEmail] = useState('selection@htux.org')
  // local development only: the seeded password is filled in so you can go straight in
  const [pw, setPw] = useState(import.meta.env.DEV ? 'nomu2026' : '')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async e => {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      const r = await api('/auth/staff', { method: 'POST', body: { email: email.trim(), password: pw } })
      setToken('staff', r.token); try { sessionStorage.setItem(SESSION, r.staff.email) } catch {}
      onIn()
    } catch (x) { setErr(x.status === 401 ? L('البريد أو كلمة المرور غير صحيحة', 'Wrong email or password') : L('تعذّر الاتصال بالخادم', 'Couldn’t reach the server')) }
    setBusy(false)
  }
  return (
    <LoginCard icon={<Lock size={26} />} title={L('لوحة فريق الاختيار', 'Selection team dashboard')} sub={L('فريق التفعيل في الجامعات وHTUX', 'University Activation Teams and HTUX central')}>
      <form className="login-form" onSubmit={submit}>
        <label>{L('البريد الإلكتروني', 'Email')}<input value={email} onChange={e => setEmail(e.target.value)} dir="ltr" /></label>
        <label>{L('كلمة المرور', 'Password')}<input type="password" value={pw} onChange={e => setPw(e.target.value)} dir="ltr" /></label>
        {import.meta.env.DEV && <small className="dash-muted">{L('للتجربة: selection@htux.org · nomu2026', 'For testing: selection@htux.org · nomu2026')}</small>}
        {err && <p className="err-msg">{err}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy || !pw}>{L('دخول', 'Sign in')}</button>
      </form>
    </LoginCard>
  )
}

const DEC_META = {
  accept: { icon: Check, ar: 'مقبول', en: 'Accepted', cls: 'ok' },
  waitlist: { icon: Clock, ar: 'انتظار', en: 'Waitlist', cls: 'warn' },
  notnow: { icon: Ban, ar: 'مرفوض', en: 'Declined', cls: 'muted' },
  update: { icon: FilePen, ar: 'بانتظار التحديث', en: 'Update requested', cls: 'info' },
  review: { icon: Flag, ar: 'مراجعة', en: 'Review', cls: 'danger' },
}

function Dashboard({ onOut }) {
  const { L, S } = useApp()
  const [tab, setTab] = useState('overview')
  const [ver, setVer] = useState(0)
  const rows = useMemo(() => allApplicants(), [ver]) // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useState(null)
  const [order, setOrder] = useState([])
  const [preset, setPreset] = useState(null)
  const refresh = () => setVer(v => v + 1)
  const cfg = getSettings()

  const needReview = rows.filter(a => a.s.suggest === 'review' && !a.decision).length
  const toRate = rows.filter(a => a.submission && !a.rating && !a.decision).length
  const tabs = [
    ['overview', <LayoutDashboard key="i" size={18} />, L('نظرة عامة', 'Overview')],
    ['applicants', <Users key="i" size={18} />, L('المتقدمون', 'Applicants'), rows.length],
    ['seats', <LayoutGrid key="i" size={18} />, L('المقاعد والمسارات', 'Seats & pathways')],
    ['ambassadors', <Megaphone key="i" size={18} />, L('السفراء', 'Ambassadors')],
    ['messages', <Send key="i" size={18} />, L('الرسائل', 'Messages')],
    ['questions', <ListChecks key="i" size={18} />, L('الأسئلة', 'Questions')],
    ['fairness', <Scale key="i" size={18} />, L('العدالة', 'Fairness')],
    ['activity', <History key="i" size={18} />, L('سجل النشاط', 'Activity log')],
    ['settings', <Settings key="i" size={18} />, L('الإعدادات', 'Settings')],
  ]
  const current = open && rows.find(a => a.id === open)
  const go = (t, p = null) => { setPreset(p); setTab(t) }
  const [startTab, setStartTab] = useState('sum')
  const openFrom = (id, ids, tab = 'sum') => { setOrder(ids || []); setStartTab(tab); setOpen(id) }

  return (
    <Shell title={L('الاختيار · نمو الجنوب', 'Selection · Nomu South')} role={L('الدورة 1', 'Intake 1')} tabs={tabs} tab={tab} setTab={t => go(t)} onSignOut={onOut}>
      {tab === 'overview' && <Overview rows={rows} cfg={cfg} needReview={needReview} go={go} onOpen={openFrom} />}
      {tab === 'applicants' && <Applicants key={JSON.stringify(preset)} rows={rows} cfg={cfg} preset={preset} onOpen={openFrom} refresh={refresh} go={go} />}
      {tab === 'seats' && <Seats rows={rows} cfg={cfg} go={go} onOpen={openFrom} refresh={refresh} />}
      {tab === 'ambassadors' && <Ambassadors rows={rows} go={go} />}
      {tab === 'messages' && <Messages key={JSON.stringify(preset)} rows={rows} preset={preset} refresh={refresh} />}
      {tab === 'fairness' && <Fairness rows={rows} />}
      {tab === 'questions' && <Questions rows={rows} />}
      {tab === 'activity' && <Activity rows={rows} ver={ver} onOpen={openFrom} />}
      {tab === 'settings' && <SettingsTab refresh={refresh} />}
      <AnimatePresence>
        {current && <Drawer key="drawer" a={current} rows={rows} order={order} cfg={cfg} startTab={startTab} onNav={setOpen} onClose={() => setOpen(null)} refresh={refresh}
          onDecide={(d, note, fields) => { saveDecision(current.id, d, note, false, fields); refresh() }} lang={S.lang} />}
      </AnimatePresence>
    </Shell>
  )
}

export function uniName(id, L) { const u = UNIVERSITIES.find(x => x.id === id); return u ? L(u.ar, u.en.replace(/ \(.*\)$/, '')) : '—' }
export function uniShort(id) { return { ttu: 'TTU', mutah: 'Mutah', ahu: 'AHU', other: '—' }[id] || '—' }

// ---------- Overview ----------
function Overview({ rows, cfg, needReview, go, onOpen }) {
  const { L, pw } = useApp()
  const unis = ['ttu', 'mutah', 'ahu']
  const accepted = rows.filter(a => a.decision?.decision === 'accept')
  const women = rows.filter(a => a.info.gender === 'f').length
  const byPath = Object.keys(PATHWAYS).map(k => ({ label: pw(k).name, value: rows.filter(a => a.pathway === k).length, color: AREA_COLOR[PATHWAYS[k].area], dot: true, onClick: () => go('applicants', { path: k }) })).sort((a, b) => b.value - a.value)
  const sprintDone = rows.filter(a => a.sprint === 7).length
  const overdue = rows.filter(a => !a.decision && a.waiting >= cfg.slaDays - 2)
  const noCv = rows.filter(a => !a.info.cv).length
  const today = new Date().toISOString().slice(0, 10)
  const toRate = rows.filter(a => a.submission && !a.rating && !a.decision)
  const free = ['ttu', 'mutah', 'ahu'].reduce((n, u) => n + Math.min(rows.filter(a => a.info.uni === u && a.decision?.decision === 'waitlist').length, Math.max(0, cfg.seatsPerUni - accepted.filter(a => a.info.uni === u).length)), 0)
  const flagged = rows.filter(a => a.flag && !a.decision).length
  const pct = n => rows.length ? Math.round((n / rows.length) * 100) : 0
  // application window
  const now = new Date(), opens = new Date(cfg.opens), closes = new Date(cfg.closes + 'T23:59')
  const phase = now < opens ? 'soon' : now > closes ? 'closed' : 'open'
  const daysTo = d => Math.max(0, Math.ceil((d - now) / 864e5))
  // last 14 days
  const days = Array.from({ length: 14 }, (_, k) => { const d = new Date(Date.now() - (13 - k) * 864e5).toISOString().slice(0, 10); return { d, n: rows.filter(a => a.submittedAt.slice(0, 10) === d).length } })
  const maxDay = Math.max(1, ...days.map(x => x.n))
  const week = days.slice(7).reduce((n, x) => n + x.n, 0)
  const funnel = [
    [L('قدّموا', 'Applied'), rows.length, '#9E0430', () => go('applicants')],
    [L('بدأوا التحدي', 'Started sprint'), rows.filter(a => a.sprint > 0).length, '#C8102E', () => go('applicants', { sort: 'sprint' })],
    [L('أنهوا التحدي', 'Finished sprint'), sprintDone, '#E8453C', () => go('applicants', { sort: 'sprint' })],
    [L('قرار مُتخذ', 'Decided'), rows.filter(a => a.decision).length, '#F07B2C', () => go('applicants', { status: 'decided' })],
    [L('مقبولون', 'Accepted'), accepted.length, '#1F9D55', () => go('applicants', { status: 'accept' })],
  ]
  return (
    <>
      <div className="dash-head row">
        <div><h1>{L('نظرة عامة', 'Overview')}</h1><p>{L(`الدورة الأولى · القرار خلال ${cfg.slaDays} أيام من التقديم`, `Intake 1 · decision within ${cfg.slaDays} days of applying`)}</p></div>
        <span className={`window-pill ${phase}`}><CalendarDays size={15} />
          {phase === 'open' ? L(`التقديم مفتوح · يغلق بعد ${daysTo(closes)} يوم`, `Applications open · close in ${daysTo(closes)} days`)
            : phase === 'soon' ? L(`يفتح التقديم بعد ${daysTo(opens)} يوم`, `Opens in ${daysTo(opens)} days`) : L('التقديم مغلق', 'Applications closed')}
        </span>
      </div>
      <div className="kpis">
        <Kpi icon={<Users size={20} />} value={rows.length} label={L('طلب', 'applications')}
          sub={L(`${week} هذا الأسبوع · ${days[13].n} اليوم`, `${week} this week · ${days[13].n} today`)} />
        <Kpi icon={<Armchair size={20} />} value={`${accepted.length} / ${cfg.seatsPerUni * 3}`} label={L('مقعد مشغول', 'seats filled')}
          bar={(accepted.length / (cfg.seatsPerUni * 3)) * 100} sub={L(`${cfg.seatsPerUni} لكل جامعة`, `${cfg.seatsPerUni} per university`)} />
        <Kpi icon={<AlertTriangle size={20} />} value={needReview} label={L('بحاجة لمراجعة', 'need review')} tone="warn"
          sub={L(`${rows.filter(a => !a.decision).length} بلا قرار بعد`, `${rows.filter(a => !a.decision).length} not decided yet`)} />
        <Kpi icon={<UserCheck size={20} />} value={`${pct(women)}%`} label={L('نساء', 'women')} tone={pct(women) >= 50 ? 'ok' : ''}
          bar={pct(women)} mark={50} sub={L('الهدف 50%', 'target 50%')} />
      </div>

      <div className="todo">
        <h3><ListChecks size={18} /> {L('مهام اليوم', 'To do today')}</h3>
        <div className="todo-list">
          <button onClick={() => go('applicants', { status: 'review' })} className={needReview ? 'warn' : 'done'}>
            {needReview ? <AlertTriangle size={17} /> : <CircleCheck size={17} />}<span><b>{needReview}</b> {L('طلباً بحاجة لمراجعة بشرية', 'applications need a human review')}</span><ChevronLeft className="flip" size={16} />
          </button>
          <button onClick={() => go('applicants', { status: 'undecided', overdue: true })} className={overdue.length ? 'danger' : 'done'}>
            {overdue.length ? <Hourglass size={17} /> : <CircleCheck size={17} />}<span><b>{overdue.length}</b> {L(`قريبة من مهلة ${cfg.slaDays} أيام أو تجاوزتها`, `near or past the ${cfg.slaDays}-day deadline`)}</span><ChevronLeft className="flip" size={16} />
          </button>
          <button onClick={() => go('applicants', { docs: 'torate' })} className={toRate.length ? 'info' : 'done'}>
            <Video size={17} /><span><b>{toRate.length}</b> {L('فيديو أو رسالة بانتظار التقييم', 'videos or letters waiting for a rating')}</span><ChevronLeft className="flip" size={16} />
          </button>
          {free > 0 && <button onClick={() => go('seats')} className="info">
            <Clock size={17} /><span><b>{free}</b> {L('من قائمة الانتظار يمكن قبولهم — توجد مقاعد فارغة', 'waitlisted can move up — there are free seats')}</span><ChevronLeft className="flip" size={16} />
          </button>}
          {flagged > 0 && <button onClick={() => go('applicants', { docs: 'flag' })} className="warn">
            <Flag size={17} /><span><b>{flagged}</b> {L('طلب عليه تنبيه تكرار أو نسخ', 'applications flagged as duplicate or copied')}</span><ChevronLeft className="flip" size={16} />
          </button>}
          <button onClick={() => go('messages', { audience: 'nocv' })} className={noCv ? 'info' : 'done'}>
            <FileText size={17} /><span><b>{noCv}</b> {L('بدون سيرة ذاتية — ذكّرهم', 'without a CV — remind them')}</span><ChevronLeft className="flip" size={16} />
          </button>
        </div>
        <p className="todo-clear"><CircleCheck size={17} /> {L('لا مهام متبقية اليوم', 'Nothing left to do today')}</p>
      </div>

      <div className="dash-grid">
        <section className="dcard">
          <h3>{L('الطلبات اليومية · آخر 14 يوماً', 'New applications · last 14 days')}</h3>
          <div className="vcols">
            {days.map(x => (
              <span key={x.d} className={x.d === today ? 'today' : ''} tabIndex={0}>
                <em className="vc-tip"><b>{x.n}</b> {L('طلب', 'apps')}<br /><small dir="ltr">{x.d}</small></em>
                <i style={{ height: `${Math.max(2, (x.n / maxDay) * 100)}%` }} /><small dir="ltr">{x.d.slice(8)}</small>
              </span>
            ))}
          </div>
        </section>
        <section className="dcard">
          <h3>{L('مسار المتقدم', 'Applicant funnel')}</h3>
          <div className="funnel">
            {funnel.map(([l, n, c, on]) => (
              <button type="button" key={l} className="fn" onClick={on} style={{ '--bar': c }}>
                <span>{l}</span><span className="fn-bar"><i style={{ width: `${Math.max(pct(n), n ? 2 : 0)}%` }} /><em className="hb-tip"><b>{n}</b> · {pct(n)}%</em></span><b>{n}</b><small>{pct(n)}%</small>
              </button>
            ))}
          </div>
        </section>
        <section className="dcard">
          <h3>{L('المقاعد حسب الجامعة', 'Seats by university')}</h3>
          <div className="uni-seats">
            {unis.map(u => {
              const apps = rows.filter(a => a.info.uni === u).length
              const acc = accepted.filter(a => a.info.uni === u).length
              return (
                <button type="button" key={u} className="us click" style={{ '--bar': UNI_COLOR[u] }} onClick={() => go('applicants', { uni: u })}>
                  <div className="us-top"><b><i className="hb-dot" style={{ background: UNI_COLOR[u] }} />{uniName(u, L)}</b><span>{apps} {L('طلب', 'apps')}</span></div>
                  <div className="us-bar"><i style={{ width: `${Math.max(1, (acc / cfg.seatsPerUni) * 100)}%` }} /><span className="us-apps" style={{ width: `${Math.min(100, (apps / cfg.seatsPerUni) * 100)}%` }} /></div>
                  <small>{acc} / {cfg.seatsPerUni} {L('مقعد مُشغول', 'seats filled')} · {L(`${Math.round((apps / cfg.seatsPerUni) * 100)}% من المقاعد تقدّم لها`, `${Math.round((apps / cfg.seatsPerUni) * 100)}% of seats applied for`)}</small>
                </button>
              )
            })}
          </div>
        </section>
        <section className="dcard">
          <h3>{L('تحدّي البداية', 'Starter Sprint')}</h3>
          <div className="big-stat"><b>{pct(sprintDone)}%</b><span>{L('أنهوا الأيام السبعة', 'finished all 7 days')}</span></div>
          <Bars total={rows.length} max={rows.length} rows={Array.from({ length: 7 }, (_, d) => ({
            label: L(`اليوم ${d + 1}`, `Day ${d + 1}`), value: rows.filter(a => a.sprint >= d + 1).length,
            color: ['#F9A8B8', '#F47A93', '#EC4E6F', '#E30645', '#C2053B', '#9E0430', '#7A0325'][d],
            onClick: () => go('applicants', { sort: 'sprint' }),
          }))} />
        </section>
        <section className="dcard span2">
          <div className="dcard-head"><h3><MapIc size={17} /> {L('الوصول في الجنوب', 'Reach in the south')}</h3><small className="dash-muted">{L('الحلقة = التقدّم نحو هدف المحافظة · اضغط لفتح المتقدمين', 'Ring = progress to the governorate target · tap to open applicants')}</small></div>
          <ReachMap rows={rows} targets={cfg.reach} onPick={g => go('applicants', { gov: g })} />
        </section>
        <section className="dcard span2">
          <div className="dcard-head"><h3>{L('الطلبات حسب المسار', 'Applications by pathway')}</h3>
            <span className="legend">{Object.entries(AREA_COLOR).map(([k, c]) => <span key={k}><i style={{ background: c }} />{L(...AREAS[k])}</span>)}</span></div>
          <Bars rows={byPath} total={rows.length} />
        </section>
        {overdue.length > 0 && (
          <section className="dcard span2">
            <h3>{L('الأقدم بانتظار قرار', 'Waiting longest for a decision')}</h3>
            <div className="mini-list">
              {overdue.sort((a, b) => b.waiting - a.waiting).slice(0, 6).map(a => (
                <button key={a.id} onClick={() => onOpen(a.id, overdue.map(x => x.id))}>
                  <i className="av av-path" style={{ '--c': AREA_COLOR[PATHWAYS[a.pathway].area] }}><Icon name={PATHWAYS[a.pathway].icon} size={20} /></i>
                  <span><b>{L(a.info.nameAr, a.info.nameEn)}</b><small>{uniShort(a.info.uni)} · {pw(a.pathway).name}</small></span>
                  <Waiting a={a} cfg={getSettings()} />
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  )
}

export function Waiting({ a, cfg }) {
  const { L } = useApp()
  if (a.decision) return null
  const left = cfg.slaDays - a.waiting
  return <span className={`wait ${left < 0 ? 'late' : left <= 2 ? 'soon' : ''}`} title={L('أيام منذ التقديم', 'Days since applying')}><Hourglass size={12} /> {left < 0 ? L(`متأخر ${-left} يوم`, `${-left}d late`) : L(`${left} يوم متبقٍ`, `${left}d left`)}</span>
}

// ---------- Applicants ----------
function Applicants({ rows, cfg, preset, onOpen, refresh, go }) {
  const { L, pw } = useApp()
  const [q, setQ] = useState(preset?.q || '')
  const [uni, setUni] = useState(preset?.uni || '')
  const [path, setPath] = useState(preset?.path || '')
  const [status, setStatus] = useState(preset?.status || '')
  const [gender, setGender] = useState('')
  const [gov, setGov] = useState(preset?.gov || '')
  const [docs, setDocs] = useState(preset?.docs || '')
  const [tag, setTag] = useState(preset?.tag || '')
  const [overdue, setOverdue] = useState(!!preset?.overdue)
  const [sort, setSort] = useState(preset?.sort || (preset?.overdue ? 'waiting' : 'score'))
  const [sel, setSel] = useState(() => new Set())
  const [more, setMore] = useState(!!(preset?.gov || preset?.docs || preset?.tag))
  const [limit, setLimit] = useState(60)

  const list = rows.filter(a => {
    if (uni && a.info.uni !== uni) return false
    if (path && a.pathway !== path) return false
    if (gender && a.info.gender !== gender) return false
    if (gov && a.info.gov !== gov) return false
    if (docs === 'cv' && !a.info.cv) return false
    if (docs === 'nocv' && a.info.cv) return false
    if (docs === 'linkedin' && !a.info.linkedin) return false
    if (docs === 'flag' && !a.flag) return false
    if (docs === 'video' && a.submission?.kind !== 'video') return false
    if (docs === 'letter' && a.submission?.kind !== 'letter') return false
    if (docs === 'nosub' && a.submission) return false
    if (docs === 'torate' && !(a.submission && !a.rating && !a.decision)) return false
    if (tag && !a.tags.includes(tag)) return false
    if (overdue && (a.decision || a.waiting < cfg.slaDays - 2)) return false
    if (status === 'undecided' && a.decision) return false
    if (status === 'decided' && !a.decision) return false
    if (status === 'review' && !(a.s.suggest === 'review' && !a.decision)) return false
    if (status && !['undecided', 'review', 'decided'].includes(status) && a.decision?.decision !== status) return false
    if (q) {
      const t = q.toLowerCase()
      if (![a.info.nameAr, a.info.nameEn, a.info.nid, a.ref, a.info.referral, a.info.email, a.info.phone].some(v => String(v || '').toLowerCase().includes(t))) return false
    }
    return true
  }).sort((a, b) => sort === 'score' ? b.s.total - a.s.total : sort === 'sprint' ? b.sprint - a.sprint : sort === 'waiting' ? b.waiting - a.waiting : new Date(b.submittedAt) - new Date(a.submittedAt))

  const shown = list.slice(0, limit)
  const allOn = shown.length > 0 && shown.every(a => sel.has(a.id))
  const toggle = id => setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  const toggleAll = () => setSel(s => { const n = new Set(s); shown.forEach(a => allOn ? n.delete(a.id) : n.add(a.id)); return n })
  const bulk = d => { saveDecisions([...sel], d); setSel(new Set()); refresh() }
  const exportCSV = (only) => download(`nomu-applicants-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(only ? list.filter(a => sel.has(a.id)) : list), 'text/csv;charset=utf-8')
  const active = [uni, path, status, gender, gov, docs, tag, overdue && 'o'].filter(Boolean).length
  const clear = () => { setUni(''); setPath(''); setStatus(''); setGender(''); setGov(''); setDocs(''); setTag(''); setOverdue(false); setQ('') }

  return (
    <>
      <div className="dash-head row">
        <div><h1>{L('قائمة الاختيار', 'Selection queue')}</h1><p>{L('مرتبة حسب نقاط الذكاء الاصطناعي — الفريق يقرر', 'Ranked by AI score — the team decides')}</p></div>
        <div className="head-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => exportCSV(false)}><Download size={16} /> CSV</button>
          <button className="btn btn-ghost btn-sm" onClick={() => exportExcel(list, `nomu-applicants-${new Date().toISOString().slice(0, 10)}.xls`)}><FileSpreadsheet size={16} /> Excel</button>
          <button className="btn btn-ghost btn-sm" onClick={() => openReport(rows, cfg)}><Printer size={16} /> {L('تقرير PDF', 'PDF report')}</button>
        </div>
      </div>
      <div className="filters-bar">
        <label className="search"><Search size={16} /><input placeholder={L('بحث بالاسم، الرقم الوطني، الهاتف، البريد، رمز السفير…', 'Search name, national ID, phone, email, ambassador…')} value={q} onChange={e => setQ(e.target.value)} /></label>
        <Select value={uni} onChange={setUni} all={L('كل الجامعات', 'All universities')} options={['ttu', 'mutah', 'ahu'].map(u => [u, uniName(u, L), { color: UNI_COLOR[u] }])} />
        <Select value={path} onChange={setPath} all={L('كل المسارات', 'All pathways')} options={Object.keys(PATHWAYS).map(k => [k, pw(k).name, { color: AREA_COLOR[PATHWAYS[k].area] }])} />
        <Select value={status} onChange={setStatus} all={L('كل الحالات', 'All statuses')} options={[['review', L('بحاجة لمراجعة', 'Needs review'), { color: '#D92D20' }], ['undecided', L('بلا قرار', 'Undecided'), { color: '#B9B2BC' }], ['accept', L('مقبول', 'Accepted'), { color: '#1F9D55' }], ['waitlist', L('انتظار', 'Waitlist'), { color: '#E59E16' }], ['notnow', L('مرفوض', 'Declined'), { color: '#6B6470' }], ['update', L('بانتظار التحديث', 'Update requested'), { color: '#3E5BD8' }]]} />
        <Select value={sort} onChange={setSort} options={[['score', L('الترتيب: النقاط', 'Sort: score')], ['sprint', L('الترتيب: التحدي', 'Sort: sprint')], ['waiting', L('الترتيب: الأطول انتظاراً', 'Sort: waiting longest')], ['new', L('الترتيب: الأحدث', 'Sort: newest')]]} />
      </div>
      {more && (
        <div className="filters-bar more">
          <Select value={gender} onChange={setGender} all={L('الجنس: الكل', 'Gender: all')} options={[['f', L('نساء', 'Women')], ['m', L('رجال', 'Men')]]} />
          <Select value={gov} onChange={setGov} all={L('كل المحافظات', 'All governorates')} options={GOVERNORATES.map(([v, a, e]) => [v, L(a, e)])} />
          <Select value={docs} onChange={setDocs} all={L('المستندات: الكل', 'Documents: all')} options={[['cv', L('لديه سيرة ذاتية', 'Has CV')], ['nocv', L('بدون سيرة ذاتية', 'No CV')], ['linkedin', L('لديه LinkedIn', 'Has LinkedIn')], ['torate', L('فيديو/رسالة بانتظار التقييم', 'Video/letter to rate')], ['video', L('أرسل فيديو', 'Sent a video')], ['letter', L('أرسل رسالة', 'Sent a letter')], ['nosub', L('بلا فيديو أو رسالة', 'No video or letter')], ['flag', L('عليه علامة', 'Flagged')]]} />
          <Select value={tag} onChange={setTag} all={L('الوسوم: الكل', 'Tags: all')} options={TAG_LIST.map(([k, ar, en, c]) => [k, L(ar, en), { color: c }])} />
          <label className="check-pill"><input type="checkbox" checked={overdue} onChange={e => setOverdue(e.target.checked)} /> <Hourglass size={14} /> {L('قريب من المهلة', 'Near deadline')}</label>
        </div>
      )}
      <div className="count-line">{L(`${list.length} متقدم`, `${list.length} applicants`)}{active > 0 && <button className="text-btn" onClick={clear}><X size={13} /> {L('مسح الفلاتر', 'Clear filters')}</button>}
        <button className={`btn btn-ghost btn-sm more-btn ${more ? 'on' : ''}`} onClick={() => setMore(m => !m)}><ChevronDown size={15} /> {L('فلاتر أكثر', 'More filters')}</button></div>

      {sel.size > 0 && (
        <div className="bulk-bar">
          <b>{L(`${sel.size} محدد`, `${sel.size} selected`)}</b>
          <button className="dec ok" onClick={() => bulk('accept')}><Check size={15} /> {L('قبول', 'Accept')}</button>
          <button className="dec warn" onClick={() => bulk('waitlist')}><Clock size={15} /> {L('انتظار', 'Waitlist')}</button>
          <button className="dec muted" onClick={() => bulk('notnow')}><Ban size={15} /> {L('ليس الآن', 'Not now')}</button>
          <button className="dec" onClick={() => bulk(null)}><X size={15} /> {L('إلغاء القرار', 'Clear')}</button>
          <Dropdown className="bulk-tag" value="" onChange={t => { if (t) { bulkTag([...sel], t); refresh() } }} all={L('+ وسم', '+ Tag')} options={TAG_LIST.map(([k, ar, en, c]) => [k, L(ar, en), { color: c }])} />
          <button className="dec" onClick={() => go('messages', { ids: [...sel] })}><Send size={15} /> {L('مراسلة المحددين', 'Message selected')}</button>
          <span className="grow" />
          <button className="text-btn" onClick={() => exportCSV(true)}><Download size={14} /> CSV</button>
          <button className="text-btn" onClick={() => exportExcel(list.filter(a => sel.has(a.id)), 'nomu-selected.xls')}><FileSpreadsheet size={14} /> Excel</button>
          <button className="icon-btn sm" onClick={() => setSel(new Set())} title={L('إلغاء التحديد', 'Deselect')}><X size={16} /></button>
        </div>
      )}

      <div className="atable">
        <div className="at-head">
          <span className="at-namehead"><input type="checkbox" className="at-check" checked={allOn} onChange={toggleAll} aria-label={L('تحديد الكل', 'Select all')} />{L('المتقدم', 'Applicant')}</span><span>{L('الجامعة', 'Uni')}</span><span>{L('تنبيه', 'Flag')}</span><span>{L('المسار', 'Pathway')}</span>
          <span>{L('النقاط', 'Score')}</span><span>{L('التحدي', 'Sprint')}</span><span>{L('اقتراح AI', 'AI suggests')}</span><span>{L('القرار', 'Decision')}</span>
        </div>
        {shown.map(a => (
          <div role="button" tabIndex={0} className={`at-row ${sel.has(a.id) ? 'sel' : ''}`} key={a.id} onClick={() => onOpen(a.id, list.map(x => x.id), docs === 'torate' ? 'sub' : 'sum')}
            onKeyDown={e => { if (e.key === 'Enter') onOpen(a.id, list.map(x => x.id), docs === 'torate' ? 'sub' : 'sum') }}>
            <span className="at-name">
              <input type="checkbox" className="at-check" checked={sel.has(a.id)} onClick={e => e.stopPropagation()} onChange={() => toggle(a.id)} aria-label={L('تحديد', 'Select')} />
              <i className={`av av-${a.info.gender}`}>{(L(a.info.nameAr, a.info.nameEn) || '?').trim()[0]}</i>
              <b>{L(a.info.nameAr, a.info.nameEn)} {!a.demo && <em className="new-tag">{L('جديد', 'New')}</em>}</b>
              <small className="at-sub"><bdi dir="ltr">{a.ref}</bdi>
                <span className="doc-dots">
                  {a.info.cv && <i title={L('سيرة ذاتية', 'CV')}><FileText size={11} /></i>}
                  {a.info.linkedin && <i title="LinkedIn"><BriefcaseBusiness size={11} /></i>}
                  {a.info.github && <i title="GitHub"><CodeXml size={11} /></i>}
                  {a.info.certs?.length > 0 && <i title={L('شهادات', 'Certificates')}><Award size={11} /> {a.info.certs.length}</i>}
                  {a.submission
                    ? <i className={`sub-pill ${a.rating ? 'rated' : 'wait'}`} title={a.submission.kind === 'video' ? L('فيديو تعريفي', 'Intro video') : L('رسالة تعريفية', 'Cover letter')}>
                        {a.submission.kind === 'video' ? <Video size={11} /> : <PenLine size={11} />}
                        {a.submission.kind === 'video' ? L('فيديو', 'Video') : L('رسالة', 'Letter')}
                        {a.rating ? <b>★ {a.rating.v}</b> : <em>{L('للتقييم', 'to rate')}</em>}
                      </i>
                    : <i className="sub-pill none">{L('بلا فيديو/رسالة', 'No video/letter')}</i>}
                  {a.notes.length > 0 && <i title={L('ملاحظات', 'Notes')}><StickyNote size={11} /> {a.notes.length}</i>}
                  {a.tags.map(t => { const m = TAG_LIST.find(x => x[0] === t); return m && <i key={t} className="tag-dot" style={{ '--c': m[3] }} title={L(m[1], m[2])}>{L(m[1], m[2])}</i> })}
                </span></small>
            </span>
            <span className="at-uni">{uniShort(a.info.uni)}</span>
            <span className="at-flag">{a.flag && <i className={`flag-tag f-${a.flag}`}><Flag size={11} /> {a.flag === 'dup' ? L('رقم مكرر', 'Duplicate ID') : L('نص منسوخ', 'Copied text')}</i>}</span>
            <span className="at-path"><span className={`mini-ic area-${PATHWAYS[a.pathway].area}`}><Icon name={PATHWAYS[a.pathway].icon} size={14} /></span>{pw(a.pathway).name}</span>
            <span className="at-score"><ScorePill v={a.s.total} /></span>
            <span className="at-sprint"><SprintDots n={a.sprint} /></span>
            <span className="at-ai"><Status d={a.s.suggest} /></span>
            <span className="at-dec">{a.decision ? <Status d={a.decision.decision} solid /> : <Waiting a={a} cfg={cfg} />}</span>
          </div>
        ))}
        {list.length > limit && <button className="load-more" onClick={() => setLimit(l => l + 60)}>{L(`عرض المزيد (${list.length - limit} متبقٍ)`, `Show more (${list.length - limit} left)`)}</button>}
        {!list.length && <div className="empty">{L('لا نتائج', 'No results')}</div>}
      </div>
    </>
  )
}

export function Select({ value, onChange, options, all }) {
  return <Dropdown className="sel-dd" value={value} onChange={onChange} options={options} all={all} />
}
export const ScorePill = ({ v }) => <span className={`score-pill ${v >= 68 ? 'hi' : v >= 52 ? 'mid' : 'lo'}`}>{v}</span>
export const SprintDots = ({ n }) => <span className="sprint-dots" title={`${n}/7`}>{Array.from({ length: 7 }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}<b>{n}/7</b></span>
export function Status({ d, solid }) {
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
  const open = async f => { setMissing(''); if (f.example) return openExampleDoc(a, f); if (!(await openFile(f.key))) setMissing(L('الملف غير موجود على هذا الجهاز', 'File isn’t on this device')) }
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

// ---------- drawer sections ----------
function Contact({ a }) {
  const { L } = useApp()
  const i = a.info
  // example applicants have made-up numbers/emails: never link them (they could belong to real people)
  const off = a.demo
  const Btn = ({ href, I, t }) => off
    ? <span className="cbtn off" title={L('بيانات توضيحية', 'Example data')}><I size={15} /> {t}</span>
    : <a className="cbtn" href={href} target="_blank" rel="noreferrer"><I size={15} /> {t}</a>
  return (
    <div className="d-contact2">
      {i.phone && (
        <div className="dc-row">
          <span className="dc-ic"><Phone size={16} /></span>
          <span className="dc-val"><small>{L('الهاتف', 'Phone')}</small><bdi dir="ltr">+962 {i.phone}</bdi></span>
          <div className="dc-acts">
            <Btn href={`https://wa.me/962${i.phone}`} I={MessageCircle} t="WhatsApp" />
            <Btn href={`tel:+962${i.phone}`} I={Phone} t={L('اتصال', 'Call')} />
          </div>
        </div>
      )}
      {i.email && (
        <div className="dc-row">
          <span className="dc-ic"><Mail size={16} /></span>
          <span className="dc-val"><small>{L('البريد', 'Email')}</small><bdi dir="ltr">{i.email}</bdi></span>
          <div className="dc-acts"><Btn href={`mailto:${i.email}?subject=${encodeURIComponent('Nomu South · ' + a.ref)}`} I={Mail} t={L('مراسلة', 'Email')} /></div>
        </div>
      )}
    </div>
  )
}

function QuizAnswers({ a }) {
  const { L } = useApp()
  const ans = a.quiz?.answers || []
  if (!ans.some(x => x != null)) return <p className="dash-muted small">{L('اختار المسار مباشرة دون الأسئلة.', 'Chose the pathway directly, without the quiz.')}</p>
  return (
    <ol className="d-quiz">
      {QUIZ.map((q, n) => ans[n] != null && (
        <li key={n}><small>{L(q.ar, q.en)}</small><b><Icon name={q.opts[ans[n]].icon} size={14} /> {L(q.opts[ans[n]].ar, q.opts[ans[n]].en)}</b></li>
      ))}
    </ol>
  )
}

// ---------- intro video or cover letter + the team's 1–5 rating ----------
export const RATE_WORDS = [
  ['ضعيفة — عامة جداً', 'Weak — very general'], ['مقبولة', 'Fair'], ['جيدة', 'Good'],
  ['قوية — واضحة ومحددة', 'Strong — clear and specific'], ['ممتازة — دافع واضح وخطة', 'Excellent — clear drive and a plan'],
]
// real videos come from this device's file store; example applicants play a sample clip so the flow can be tried
function IntroVideo({ sub }) {
  const { L } = useApp()
  const [src, setSrc] = useState(sub.example ? `${import.meta.env.BASE_URL}video/nomu-hero-loop.mp4` : null)
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    if (sub.example || !sub.file?.key) return
    let url
    fetchFile(sub.file.key).then(b => { if (b) { url = URL.createObjectURL(b); setSrc(url) } else setMissing(true) }).catch(() => setMissing(true))
    return () => url && URL.revokeObjectURL(url)
  }, [sub])
  if (missing) return <div className="d-video"><small>{L('ملف الفيديو غير موجود على هذا الجهاز', 'The video file isn’t on this device')}</small></div>
  return (
    <div className="d-video has">
      {src && <video src={src} controls playsInline preload="metadata" />}
      {sub.example && <small className="d-video-tag">{L('مقطع تجريبي للعرض — ليس فيديو المتقدم', 'Sample clip for the demo — not the applicant')}</small>}
    </div>
  )
}

export function Submission({ a, refresh, onRate }) {
  const { L } = useApp()
  const sub = a.submission
  if (!sub) return <p className="dash-muted small">{L('لم يرسل فيديو أو رسالة بعد — نقاط الدافعية صفر حتى يرسل.', 'No video or letter yet — motivation scores zero until one arrives.')}</p>
  return (
    <div className="d-sub">
      {sub.kind === 'video'
        ? <IntroVideo sub={sub} />
        : <blockquote className="d-letter" dir="auto">{Array.isArray(sub.text) ? L(...sub.text) : sub.text}</blockquote>}
      <small className="dash-muted">{sub.kind === 'video' ? L('فيديو تعريفي', 'Intro video') : L('رسالة تعريفية', 'Cover letter')} · <bdi dir="ltr">{sub.at.slice(0, 10)}</bdi>
        {!a.rating && a.motivation != null && <> · {L(`تقدير AI: ${Math.round(a.motivation / 20)}/5`, `AI estimate: ${Math.round(a.motivation / 20)}/5`)}</>}</small>
      <div className="d-rate">
        <b>{L('تقييم الفريق', 'Team rating')}</b>
        <span className="stars" role="radiogroup">
          {[1, 2, 3, 4, 5].map(v => (
            <button key={v} type="button" role="radio" aria-checked={a.rating?.v === v} className={a.rating?.v >= v ? 'on' : ''} title={L(...RATE_WORDS[v - 1])}
              onClick={() => { const nv = a.rating?.v === v ? null : v; if (onRate && nv) onRate(nv); else { saveRating(a.id, nv); refresh() } }}><Star size={20} /></button>
          ))}
        </span>
        <small>{a.rating ? <>{L(...RATE_WORDS[a.rating.v - 1])} · <bdi dir="ltr">{a.rating.by}</bdi></> : L('لم يُقيّم بعد — النقاط من تقدير AI', 'Not rated yet — the score uses the AI estimate')}</small>
      </div>
    </div>
  )
}

function Notes({ a, refresh }) {
  const { L } = useApp()
  const [t, setT] = useState('')
  return (
    <div className="d-notes">
      {a.notes.map((n, k) => (
        <div key={k} className="d-note"><p>{n.text}</p><small dir="ltr">{n.by} · {n.at.slice(0, 16).replace('T', ' ')}</small></div>
      ))}
      <form className="d-note-add" onSubmit={e => { e.preventDefault(); if (!t.trim()) return; addNote(a.id, t.trim()); setT(''); refresh() }}>
        <input value={t} onChange={e => setT(e.target.value)} placeholder={L('أضف ملاحظة للفريق…', 'Add a note for the team…')} />
        <button className="icon-btn" disabled={!t.trim()} title={L('إضافة', 'Add')}><Send size={16} /></button>
      </form>
    </div>
  )
}

function Timeline({ a, cfg }) {
  const { L } = useApp()
  const due = new Date(new Date(a.submittedAt).getTime() + cfg.slaDays * 864e5).toISOString().slice(0, 10)
  const ev = [
    [a.submittedAt.slice(0, 10), L('قدّم الطلب', 'Applied'), true],
    [null, L(`تحدّي البداية: ${a.sprint}/7 أيام`, `Starter Sprint: ${a.sprint}/7 days`), a.sprint > 0],
    [a.submission?.at.slice(0, 10), a.submission ? (a.submission.kind === 'video' ? L('أرسل الفيديو التعريفي', 'Sent the intro video') : L('أرسل الرسالة التعريفية', 'Sent the cover letter')) : L('بانتظار الفيديو أو الرسالة', 'Waiting for the video or letter'), !!a.submission],
    ...(a.rating ? [[a.rating.at.slice(0, 10), L(`قيّم الفريق الدافعية ${a.rating.v}/5`, `Team rated motivation ${a.rating.v}/5`) + ` · ${a.rating.by}`, true]] : []),
    ...getLog().filter(e => e.id === a.id && (e.type === 'decision' || e.type === 'updated')).reverse().map(e => [e.at.slice(0, 10), e.type === 'updated' ? L('حدّث المتقدم طلبه', 'Applicant updated the application') : L(`قرار: ${DEC_META[e.detail]?.ar || e.detail}`, `Decision: ${DEC_META[e.detail]?.en || e.detail}`) + ` · ${e.by}`, true]),
    [due, a.decision ? L('أُبلغ بالنتيجة', 'Result sent') : L('آخر موعد للقرار', 'Decision due'), !!a.decision],
  ]
  return (
    <ol className="d-time">
      {ev.map(([d, t, done], k) => <li key={k} className={done ? 'done' : ''}><i /><span>{t}</span>{d && <small dir="ltr">{d}</small>}</li>)}
    </ol>
  )
}

const CHECK_TXT = {
  nid: ['نفس الرقم الوطني في طلب:', 'Same national ID as:'], phone: ['نفس رقم الهاتف في طلب:', 'Same phone number as:'],
  email: ['نفس البريد الإلكتروني في طلب:', 'Same email as:'], letter: ['نفس نص الرسالة حرفياً في طلب:', 'Word-for-word the same letter as:'],
}

// reviewer tags — tap to add/remove
function Tags({ a, refresh }) {
  const { L } = useApp()
  const toggle = t => { saveTags(a.id, a.tags.includes(t) ? a.tags.filter(x => x !== t) : [...a.tags, t]); refresh() }
  return (
    <div className="d-tags">
      <Tag size={14} />
      {TAG_LIST.map(([k, ar, en, c]) => (
        <button key={k} type="button" className={`tag-chip ${a.tags.includes(k) ? 'on' : ''}`} style={{ '--c': c }} aria-pressed={a.tags.includes(k)} onClick={() => toggle(k)}>{L(ar, en)}</button>
      ))}
    </div>
  )
}

// place in the university's waitlist (ranked by score)
export function waitQueue(rows, uni) {
  return rows.filter(a => a.info.uni === uni && a.decision?.decision === 'waitlist').sort((x, y) => y.s.total - x.s.total || new Date(x.submittedAt) - new Date(y.submittedAt))
}
function WaitPos({ a, rows, cfg }) {
  const { L } = useApp()
  const q = waitQueue(rows, a.info.uni), n = q.findIndex(x => x.id === a.id) + 1
  const free = Math.max(0, cfg.seatsPerUni - rows.filter(x => x.info.uni === a.info.uni && x.decision?.decision === 'accept').length)
  return <div className="d-wait"><Clock size={16} /><span>{L(`رقم ${n} من ${q.length} في قائمة انتظار ${uniShort(a.info.uni)}`, `#${n} of ${q.length} on the ${uniShort(a.info.uni)} waitlist`)}{free > 0 && n <= free ? L(' · يوجد مقعد له الآن', ' · a seat is free for them now') : ''}</span></div>
}

// ---------- Drawer ----------
function Drawer({ a, rows, order, cfg, startTab = 'sum', onNav, onClose, onDecide, refresh }) {
  const { L, pw, isAr } = useApp()
  const [note, setNote] = useState(a.decision?.note || '')
  const [dtab, setDtab] = useState(startTab)
  const [upd, setUpd] = useState(null) // fields picked for an update request, while the panel is open
  // the panel stays open while moving between applicants; only its content changes
  useEffect(() => { setNote(a.decision?.note || ''); setUpd(null) }, [a.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const idx = order.indexOf(a.id)
  const prev = idx > 0 ? order[idx - 1] : null, next = idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null
  useEffect(() => {
    const k = e => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowDown' || e.key === 'j') next && onNav(next)
      if (e.key === 'ArrowUp' || e.key === 'k') prev && onNav(prev)
      // on the video/letter tab: 1–5 rates it; coming from the "to rate" list, the next applicant opens
      if (dtab === 'sub' && a.submission && /^[1-5]$/.test(e.key)) {
        saveRating(a.id, +e.key); refresh()
        if (startTab === 'sub' && next) setTimeout(() => onNav(next), 250)
      }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [prev, next, onNav, onClose, dtab, a, startTab, refresh])
  const p = a.s.parts
  const rubric = [
    [L('الالتزام', 'Commitment'), p.commitment, 30, L(`${a.sprint} من 7 أيام في تحدّي البداية`, `${a.sprint} of 7 Starter Sprint days`)],
    [L('الدافعية', 'Motivation'), p.motivation, 25, a.rating ? L(`تقييم الفريق ${a.rating.v}/5 — ${RATE_WORDS[a.rating.v - 1][0]}`, `Team rating ${a.rating.v}/5 — ${RATE_WORDS[a.rating.v - 1][1]}`) : a.motivation == null ? L('بانتظار الفيديو أو الرسالة', 'Waiting for video or letter') : a.motivation >= 75 ? L('رسالة واضحة ومحددة', 'Clear, specific answer') : L('واضحة لكن عامة', 'Clear but general')],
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
            <small className="at-sub"><bdi dir="ltr">{a.ref}</bdi> · {a.info.nid}</small>
          </div>
          <div className="drawer-nav">
            {order.length > 1 && <>
              <button className="icon-btn" disabled={!prev} onClick={() => onNav(prev)} title={L('السابق (↑)', 'Previous (↑)')}>{isAr ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}</button>
              <small dir="ltr">{idx + 1}/{order.length}</small>
              <button className="icon-btn" disabled={!next} onClick={() => onNav(next)} title={L('التالي (↓)', 'Next (↓)')}>{isAr ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}</button>
            </>}
            <button className="icon-btn" onClick={onClose}><X size={18} /></button>
          </div>
        </div>
        <div className="drawer-tabs" role="tablist">
          {[['sum', L('الملخص', 'Summary')], ['sub', (a.submission?.kind === 'letter' ? L('الرسالة', 'Letter') : L('الفيديو', 'Video')) + (a.submission && !a.rating ? ' •' : '')], ['docs', L('المستندات', 'Documents')], ['ans', L('الإجابات', 'Answers')], ['notes', L('الملاحظات', 'Notes') + (a.notes.length ? ` (${a.notes.length})` : '')]].map(([k, t]) => (
            <button key={k} role="tab" aria-selected={dtab === k} className={dtab === k ? 'on' : ''} onClick={() => setDtab(k)}>{t}</button>
          ))}
        </div>
        <motion.div className="drawer-body" key={a.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
          {dtab === 'sum' && <>
            <div className="d-summary">
              <div className={`d-ring ${a.s.total >= cfg.acceptAt ? 'hi' : a.s.total >= cfg.waitlistAt ? 'mid' : 'lo'}`} style={{ '--p': a.s.total }}><b>{a.s.total}</b><small>/100</small></div>
              <div className="d-sum-txt">
                <span className="eyebrow"><Sparkles size={12} /> {L('اقتراح الذكاء الاصطناعي', 'AI suggests')}</span>
                <Status d={a.s.suggest} />
                <small>{L('لا يرى الجنس أو اسم العائلة أو الصور', 'Never sees gender, family name or photos')}</small>
              </div>
            </div>
            <Tags a={a} refresh={refresh} />
            {a.flag && (
              <div className={`d-flag2 f-${a.flag}`}><Flag size={16} /><div>
                {a.checks.length ? a.checks.map((c, k) => (
                  <b key={k} className="d-check">{CHECK_TXT[c.type] ? L(...CHECK_TXT[c.type]) : c.type}{' '}
                    {c.with.map(id => { const o = rows.find(r => r.id === id); return o && <button key={id} className="text-btn" onClick={() => onNav(id)}>{L(o.info.nameAr, o.info.nameEn)} (<bdi dir="ltr">{o.ref}</bdi>)</button> })}</b>
                )) : <b>{a.flag === 'dup' ? L('رقم وطني مشابه لطلب آخر', 'National ID resembles another application') : L('أجزاء من الرسالة تشبه طلباً آخر', 'Parts of the letter match another application')}</b>}
                <small>{L('يجب أن يراجعه شخص قبل القرار', 'A person must review before deciding')}</small></div></div>
            )}
            {a.decision?.decision === 'waitlist' && <WaitPos a={a} rows={rows} cfg={cfg} />}
            <Contact a={a} />

            <h4>{L(`لماذا ${a.s.total} نقطة؟`, `Why ${a.s.total} points?`)}</h4>
            <div className="d-rubric2">
              {rubric.map(([n, v, max, why]) => (
                <div key={n} className="dr2">
                  <div className="dr2-l"><b>{n}</b><small>{why}</small></div>
                  <div className="dr2-bar"><i style={{ width: `${(v / max) * 100}%` }} /></div>
                  <span className="dr2-v"><b>{v}</b>/{max}</span>
                </div>
              ))}
            </div>

            <h4>{L('المسار', 'Pathway')}</h4>
            <div className="chosen">
              <span className={`chosen-ic area-${PATHWAYS[a.pathway].area}`}><Icon name={PATHWAYS[a.pathway].icon} size={22} /></span>
              <div><b>{pw(a.pathway).name}</b><small>{L(...AREAS[PATHWAYS[a.pathway].area])}{a.quiz?.suggested && a.quiz.suggested[0].k !== a.pathway ? ' · ' + L('اختار غير المقترح', 'chose other than suggested') : ''}</small></div>
            </div>

            <h4>{L('البيانات', 'Details')}</h4>
            <dl className="kv">
              <div><dt>{L('الجامعة', 'University')}</dt><dd>{a.info.uni === 'other' && a.info.uniOther ? a.info.uniOther : uniName(a.info.uni, L)}</dd></div>
              <div><dt>{L('الكلية', 'Faculty')}</dt><dd>{a.info.faculty === 'other' && a.info.facultyOther ? a.info.facultyOther : fac ? L(fac.ar, fac.en) : '—'}</dd></div>
              <div><dt>{L('السنة', 'Year')}</dt><dd>{a.info.year === 'grad' ? L('خريج/ة', 'Graduate') : a.info.year}</dd></div>
              <div><dt>{L('المحافظة', 'Governorate')}</dt><dd>{gov ? L(gov[1], gov[2]) : '—'}</dd></div>
              <div><dt>{L('رمز السفير', 'Ambassador')}</dt><dd dir="ltr">{a.info.referral || '—'}</dd></div>
              <div><dt>{L('تاريخ التقديم', 'Applied')}</dt><dd dir="ltr">{a.submittedAt.slice(0, 10)}</dd></div>
            </dl>
          </>}
          {dtab === 'sub' && <><h4>{L('الفيديو التعريفي أو الرسالة', 'Intro video or cover letter')}</h4><Submission a={a} refresh={refresh} /></>}
          {dtab === 'docs' && <><h4>{L('السيرة الذاتية والحسابات', 'CV and profiles')}</h4><Docs a={a} /></>}
          {dtab === 'ans' && <><h4>{L('إجابات أسئلة الاهتمام', 'Interest quiz answers')}</h4><QuizAnswers a={a} /></>}
          {dtab === 'notes' && <>
            <h4>{L('ملاحظات الفريق', 'Team notes')} <small className="dash-muted">{L('داخلية — لا يراها المتقدم', 'internal — never shown to the applicant')}</small></h4>
            <Notes a={a} refresh={refresh} />
            <h4>{L('الخط الزمني', 'Timeline')}</h4>
            <Timeline a={a} cfg={cfg} />
          </>}
        </motion.div>

        <div className="drawer-foot">
          <textarea placeholder={L('ملاحظة للقرار (اختياري)', 'Decision note (optional)')} value={note} onChange={e => setNote(e.target.value)} rows={2} />
          {upd ? (
            <div className="upd-box">
              <b><FilePen size={16} /> {L('ما الذي يحتاج تحديثاً؟', 'What needs updating?')}</b>
              <div className="upd-fields">
                {UPDATE_FIELDS.map(([k, ar, en]) => (
                  <label key={k} className={upd.includes(k) ? 'on' : ''}>
                    <input type="checkbox" checked={upd.includes(k)} onChange={() => setUpd(u => u.includes(k) ? u.filter(x => x !== k) : [...u, k])} />
                    {upd.includes(k) ? <Check size={14} strokeWidth={3} /> : null}{L(ar, en)}
                  </label>
                ))}
              </div>
              <small className="dash-muted">{L('اكتب للمتقدم ما المطلوب بالتحديد في الملاحظة أعلاه — ستصله مع الرابط.', 'Tell the applicant exactly what to change in the note above — it is sent with the link.')}</small>
              <div className="upd-actions">
                <button className="text-btn" onClick={() => setUpd(null)}>{L('إلغاء', 'Cancel')}</button>
                <button className="btn btn-primary" disabled={!upd.length} onClick={() => { onDecide('update', note, upd); setUpd(null) }}><SendIc size={16} /> {L('إعادة الطلب للتحديث', 'Send back for update')}</button>
              </div>
            </div>
          ) : (
            <div className="dec-btns four">
              <button className={`dec ok ${a.decision?.decision === 'accept' ? 'on' : ''}`} onClick={() => onDecide('accept', note)}><Check size={16} /> {L('قبول', 'Accept')}</button>
              <button className={`dec warn ${a.decision?.decision === 'waitlist' ? 'on' : ''}`} onClick={() => onDecide('waitlist', note)}><Clock size={16} /> {L('انتظار', 'Waitlist')}</button>
              <button className={`dec bad ${a.decision?.decision === 'notnow' ? 'on' : ''}`} onClick={() => onDecide('notnow', note)}><Ban size={16} /> {L('رفض', 'Decline')}</button>
              <button className={`dec info ${a.decision?.decision === 'update' ? 'on' : ''}`} onClick={() => setUpd(a.decision?.fields || [])}><FilePen size={16} /> {L('طلب تحديث', 'Request update')}</button>
            </div>
          )}
          {a.decision && !upd && <Notify a={a} />}
          {a.decision && !upd && <button className="text-btn center" onClick={() => onDecide(null)}>{L('إلغاء القرار', 'Clear decision')}</button>}
        </div>
      </motion.aside>
    </>
  )
}

// tell the applicant about the decision: WhatsApp or email, with a link to their status page
function Notify({ a }) {
  const { L } = useApp()
  const [sent, setSent] = useState(() => getInbox(a.ref).some(m => m.from === 'team' && m.at >= a.decision.at))
  useEffect(() => setSent(getInbox(a.ref).some(m => m.from === 'team' && m.at >= a.decision.at)), [a.ref, a.decision.at])
  const d = a.decision.decision
  const first = L(a.info.nameAr, a.info.nameEn).split(' ')[0]
  const link = `${location.origin}${location.pathname}#/status?ref=${a.ref}`
  const fields = (a.decision.fields || []).map(k => UPDATE_FIELDS.find(f => f[0] === k)).filter(Boolean)
  const note = a.decision.note ? `\n\n${a.decision.note}` : ''
  const msg = {
    accept: L(`مبارك ${first}! تم قبولك في برنامج نمو الغرير على HTUx (${a.ref}). تفاصيل البداية هنا: ${link}`, `Congratulations ${first}! You have been accepted to Nomu AlGhurair on HTUx (${a.ref}). Next steps: ${link}`),
    waitlist: L(`مرحباً ${first}، طلبك (${a.ref}) على قائمة الانتظار لبرنامج نمو. سنبلغك فور توفر مقعد: ${link}`, `Hi ${first}, your application (${a.ref}) is on the Nomu waiting list. We will tell you as soon as a seat opens: ${link}`),
    notnow: L(`مرحباً ${first}، شكراً لتقديمك على برنامج نمو (${a.ref}). للأسف لم يتم قبولك في هذه الدورة، ونشجعك على التقديم في الدورة القادمة.`, `Hi ${first}, thank you for applying to Nomu (${a.ref}). Unfortunately you were not accepted this intake — we encourage you to apply again next time.`),
    update: L(`مرحباً ${first}، طلبك على برنامج نمو (${a.ref}) يحتاج تحديثاً قبل المراجعة: ${fields.map(f => f[1]).join('، ')}.${note}\n\nحدّث طلبك من هنا: ${link}`, `Hi ${first}, your Nomu application (${a.ref}) needs an update before review: ${fields.map(f => f[2]).join(', ')}.${note}\n\nUpdate it here: ${link}`),
  }[d]
  if (!msg) return null
  const subject = L('برنامج نمو الغرير — تحديث على طلبك', 'Nomu AlGhurair — an update on your application')
  return (
    <div className="notify">
      <span>{d === 'update' ? L('أرسل الرابط للمتقدم:', 'Send the link to the applicant:') : L('أبلغ المتقدم:', 'Tell the applicant:')}</span>
      {sent ? <span className="nt ok"><Check size={15} /> {L('وصلته في النظام', 'Delivered in the system')}</span>
        : <button className="nt sys" onClick={() => { sendSystemMessage([{ ref: a.ref, text: msg }]).catch(() => {}); setSent(true) }}><Send size={15} /> {L('عبر النظام', 'Through the system')}</button>}
      <button className="nt" onClick={() => navigator.clipboard?.writeText(msg)}><Copy size={15} /> {L('نسخ الرسالة', 'Copy message')}</button>
      {a.demo ? <small className="dash-muted">{L('واتساب والبريد مغلقان للبيانات التوضيحية', 'WhatsApp and email are off for example data')}</small> : <>
        {a.info.phone && <a className="nt wa" href={`https://wa.me/962${a.info.phone}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer"><MessageCircle size={15} /> WhatsApp</a>}
        {a.info.email && <a className="nt" href={`mailto:${a.info.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`}><Mail size={15} /> {L('بريد', 'Email')}</a>}
        {d === 'update' && <button className="nt" onClick={() => navigator.clipboard?.writeText(link)}><Copy size={15} /> {L('نسخ الرابط', 'Copy link')}</button>}
      </>}
    </div>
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
