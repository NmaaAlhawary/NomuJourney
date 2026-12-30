import { useEffect, useState } from 'react'
import { BellRing } from 'lucide-react'
import { LayoutDashboard, Users, Trophy, Megaphone, Copy, Check, MessageCircle, Send, Moon, Flame, UserCheck, Ticket, Link2, TrendingUp, Medal } from 'lucide-react'
import Shell, { Kpi, CountUp, Bars, LoginCard } from './Shell.jsx'
import { SprintDots } from './Admin.jsx'
import { useApp } from '../store.jsx'
import { PATHWAYS, UNIVERSITIES } from '../data.js'
import { demoApplicants, AMBASSADORS, activeAmbassadors, setAmbassadors, streak } from './data.js'
import { api, send, getToken, setToken } from '../api.js'
import Icon from '../icons.jsx'

const SESSION = 'nomu-amb-session'

export default function Ambassador() {
  const [code, setCode] = useState(() => { try { return getToken('amb') && sessionStorage.getItem(SESSION) || '' } catch { return '' } })
  const out = () => { setToken('amb', null); try { sessionStorage.removeItem(SESSION) } catch {} setCode('') }
  useEffect(() => { window.addEventListener('nomu-signed-out', out); return () => window.removeEventListener('nomu-signed-out', out) }, [])
  if (!code) return <AmbLogin onIn={c => { try { sessionStorage.setItem(SESSION, c) } catch {} setCode(c) }} />
  return <AmbLoader code={code} onOut={out} />
}

// own referrals + anonymous leaderboard counts from the API; example applicants are added in the browser
function AmbLoader({ code, onOut }) {
  const { L } = useApp()
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => { api('/ambassador/bootstrap', { token: getToken('amb') }).then(setData).catch(e => setErr(e.message)) }, [])
  if (err) return <div className="api-wait err"><b>{L('تعذّر الاتصال بالخادم', 'Couldn’t reach the server')}</b><small>{err}</small><button className="btn btn-primary btn-sm" onClick={() => location.reload()}>{L('إعادة المحاولة', 'Try again')}</button><button className="text-btn" onClick={onOut}>{L('تسجيل الخروج', 'Sign out')}</button></div>
  if (!data) return <div className="api-wait"><span className="spinner" />{L('جارٍ التحميل…', 'Loading…')}</div>
  setAmbassadors(data.ambassadors)
  const all = [...data.mine, ...data.board.map((b, i) => ({ id: `B${i}`, info: { referral: b.referral }, sprint: b.sprint, submittedAt: b.day })), ...(data.showDemo ? demoApplicants() : [])]
  return <AmbDashboard code={code} all={all} sent0={data.sent} nudgeDays={data.nudgeDays || []} onOut={onOut} />
}

function AmbLogin({ onIn }) {
  const { L } = useApp()
  const [c, setC] = useState('TTU-07')
  const [err, setErr] = useState('')
  const valid = /^[A-Z]{2,4}-\d{1,3}$/.test(c.trim().toUpperCase()) // the server checks the code itself
  const submit = async e => {
    e.preventDefault(); if (!valid) return
    try { const r = await api('/auth/ambassador', { method: 'POST', body: { code: c.trim() } }); setToken('amb', r.token); onIn(c.trim().toUpperCase()) }
    catch (x) { setErr(x.status === 401 ? L('رمز غير معروف', 'Unknown code') : L('تعذّر الاتصال بالخادم', 'Couldn’t reach the server')) }
  }
  return (
    <LoginCard icon={<Megaphone size={26} />} title={L('لوحة سفير HTUx', 'HTUx Ambassador dashboard')} sub={L('ادخل برمز السفير الخاص بك', 'Sign in with your ambassador code')}>
      <form className="login-form" onSubmit={submit}>
        <label>{L('رمز السفير', 'Ambassador code')}<input value={c} onChange={e => setC(e.target.value.toUpperCase())} dir="ltr" placeholder="TTU-07" /></label>
        <small className="dash-muted">{L('أمثلة: TTU-07، MUT-03، AHU-05', 'Examples: TTU-07, MUT-03, AHU-05')}</small>
        {err && <p className="err-msg">{err}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={!valid}>{L('دخول', 'Sign in')}</button>
      </form>
    </LoginCard>
  )
}

function AmbDashboard({ code, all, sent0, nudgeDays, onOut }) {
  const { L, pw } = useApp()
  const [tab, setTab] = useState('overview')
  const [copied, setCopied] = useState(false)
  const mine = all.filter(a => a.info.referral === code)
  const amb = AMBASSADORS.find(a => a.code === code)
  const uni = UNIVERSITIES.find(u => u.id === amb?.uni)
  const link = `${location.origin}${location.pathname}#/apply/1?ref=${code}`
  const quiet = mine.filter(a => a.sprint < 7 && a.lastActive >= 2)
  const inSprint = mine.filter(a => a.sprint > 0 && a.sprint < 7).length
  const finished = mine.filter(a => a.sprint === 7).length
  const women = mine.length ? Math.round((mine.filter(a => a.info.gender === 'f').length / mine.length) * 100) : 0

  const board = activeAmbassadors().map(a => {
    const list = all.filter(x => x.info.referral === a.code)
    return { ...a, n: list.length, done: list.filter(x => x.sprint === 7).length, streak: streak(list.map(x => x.submittedAt?.slice(0, 10))).current }
  }).sort((a, b) => b.n - a.n || b.done - a.done)
  const rank = board.findIndex(b => b.code === code) + 1

  const copy = async (what = 'link') => { try { await navigator.clipboard.writeText(what === 'code' ? code : link); setCopied(what); setTimeout(() => setCopied(false), 1500) } catch {} }
  const ahead = rank > 1 ? board[rank - 2].n - mine.length + 1 : 0
  const shareMsg = L(`قدّم على برنامج نمو الغرير على HTUx — 10 مسارات تقنية مجانية. استخدم رابطي: ${link}`, `Apply to Nomu AlGhurair on HTUx — 10 free tech pathways. Use my link: ${link}`)
  // reminders go through the system inbox (applicant sees them on the status page), in their language pair
  const nudgeText = a => L(`مرحباً ${a.info.nameAr.split(' ')[0]}! أنا سفير/ة HTUx (${code}). باقي لك ${7 - a.sprint} أيام في تحدّي البداية — 20 دقيقة اليوم بتفرق في اختيارك`, `Hi ${a.info.nameEn.split(' ')[0]}! I'm your HTUx ambassador (${code}). You have ${7 - a.sprint} Starter Sprint days left — 20 minutes today makes a difference`)
  const [sent, setSent] = useState(sent0 || {})
  const myStreak = streak([...mine.map(a => a.submittedAt?.slice(0, 10)), ...nudgeDays, ...Object.values(sent).map(t => t.slice(0, 10))])
  const sentToday = a => sent[a.ref] && Date.now() - new Date(sent[a.ref]) < 864e5
  const nudge = list => {
    const items = list.filter(a => !sentToday(a)).map(a => ({ ref: a.ref, text: nudgeText(a) }))
    if (!items.length) return
    const at = new Date().toISOString()
    setSent(s => ({ ...s, ...Object.fromEntries(items.map(i => [i.ref, at])) }))
    send('/ambassador/nudge', { method: 'POST', token: getToken('amb'), body: { items } }).catch(() => setSent(s => { const n = { ...s }; items.forEach(i => delete n[i.ref]); return n }))
  }
  const NudgeBtn = ({ a }) => sentToday(a)
    ? <span className="nudge sent"><Check size={14} /> {L('تم التذكير', 'Reminded')}</span>
    : <button className="nudge" onClick={() => nudge([a])}><BellRing size={14} /> {L('ذكّره', 'Nudge')}</button>

  const tabs = [
    ['overview', <LayoutDashboard key="i" size={18} />, L('نظرة عامة', 'Overview')],
    ['applicants', <Users key="i" size={18} />, L('متقدّميّ', 'My applicants'), mine.length],
    ['board', <Trophy key="i" size={18} />, L('لوحة الصدارة', 'Leaderboard')],
  ]

  return (
    <Shell title={L(`السفير ${code}`, `Ambassador ${code}`)} role={uni ? L(uni.ar, uni.en.replace(/ \(.*\)$/, '')) : ''} tabs={tabs} tab={tab} setTab={setTab} onSignOut={onOut}>
      {tab === 'overview' && (
        <>
          <div className="dash-head"><h1>{L('أهلاً بك، سفيرنا', 'Welcome, ambassador')}</h1><p>{L('تابع من قدّم برمزك، ومن توقف عن تحدّي البداية.', 'See who applied with your code and who has gone quiet in the sprint.')}</p></div>

          <section className="ref-card2">
            <img className="rc-mark" src={`${import.meta.env.BASE_URL}htux-x.png`} alt="" aria-hidden />
            <div className="rc-top">
              <div className="rc-code">
                <small><Ticket size={14} /> {L('رمز الإحالة الخاص بك', 'Your referral code')}</small>
                <button className="rc-codebtn" onClick={() => copy('code')} title={L('نسخ الرمز', 'Copy code')}>
                  <b dir="ltr">{code}</b>{copied === 'code' ? <Check size={18} /> : <Copy size={18} />}
                </button>
              </div>
              <div className="rc-rank">
                <span className="rc-rank-ic"><Trophy size={22} /></span>
                <div>
                  <b><bdi dir="ltr">#<CountUp value={rank} /></bdi> <small>{L(`من ${board.length}`, `of ${board.length}`)}</small></b>
                  <span>{rank === 1 ? L('أنت في الصدارة!', 'You are top of the board!') : <><TrendingUp size={13} /> {L(`${ahead} متقدّم/ة للمركز #${rank - 1}`, `${ahead} more to reach #${rank - 1}`)}</>}</span>
                </div>
              </div>
            </div>
            <div className="rc-share">
              <div className="rc-link">
                <Link2 size={17} />
                <span dir="ltr">{link.replace(/^https?:\/\//, '')}</span>
                <button onClick={() => copy('link')}>{copied === 'link' ? <Check size={15} /> : <Copy size={15} />} {copied === 'link' ? L('تم النسخ', 'Copied') : L('نسخ الرابط', 'Copy link')}</button>
              </div>
              <a className="rc-wa" href={`https://wa.me/?text=${encodeURIComponent(shareMsg)}`} target="_blank" rel="noreferrer"><MessageCircle size={17} /> {L('مشاركة عبر واتساب', 'Share on WhatsApp')}</a>
            </div>
          </section>

          <StreakCard s={myStreak} L={L} />

          <div className="kpis">
            <Kpi icon={<Users size={20} />} value={mine.length} label={L('قدّموا برمزك', 'applied with your code')}
              sub={rank === 1 ? L('أنت في المركز الأول', 'you are first') : L(`ينقصك ${ahead} للمركز ${rank - 1}`, `${ahead} more to reach #${rank - 1}`)} />
            <Kpi icon={<Flame size={20} />} value={inSprint} label={L('في تحدّي البداية', 'in the sprint')}
              bar={mine.length ? (inSprint / mine.length) * 100 : 0} sub={L(`${quiet.length} توقفوا يومين+`, `${quiet.length} paused 2+ days`)} />
            <Kpi icon={<Check size={20} />} value={finished} label={L('أنهوا التحدّي', 'finished the sprint')} tone="ok"
              bar={mine.length ? (finished / mine.length) * 100 : 0} sub={L(`من ${mine.length} متقدم`, `of ${mine.length} applicants`)} />
            <Kpi icon={<UserCheck size={20} />} value={`${women}%`} label={L('نساء', 'women')} tone={women >= 50 ? 'ok' : ''}
              bar={women} mark={50} sub={L('الهدف 50%', 'target 50%')} />
          </div>

          <div className="dash-grid">
            <section className="dcard">
              <h3>{L('التحدّي يوماً بيوم', 'Sprint, day by day')}</h3>
              <Bars rows={Array.from({ length: 7 }, (_, d) => ({ label: L(`ي${d + 1}`, `D${d + 1}`), value: mine.filter(a => a.sprint >= d + 1).length }))} max={Math.max(1, mine.length)} />
            </section>
            <section className="dcard">
              <h3><Moon size={16} /> {L('توقفوا منذ يومين أو أكثر', 'Gone quiet for 2+ days')} <em className="count-badge">{quiet.length}</em>
                {quiet.some(a => !sentToday(a)) && <button className="text-btn nudge-all" onClick={() => nudge(quiet)}><BellRing size={14} /> {L('ذكّر الجميع', 'Nudge all')}</button>}</h3>
              {!quiet.length && <p className="dash-muted">{L('الجميع نشط — عمل رائع!', 'Everyone is active — great work!')}</p>}
              <div className="quiet-list">
                {quiet.slice(0, 6).map(a => (
                  <div className="quiet" key={a.id}>
                    <span className="q-av">{a.info.nameAr[0]}</span>
                    <div><b>{L(a.info.nameAr, a.info.nameEn)}</b><small>{a.sprint}/7 · {L(`آخر نشاط قبل ${a.lastActive} أيام`, `last active ${a.lastActive} days ago`)}</small></div>
                    <NudgeBtn a={a} />
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}

      {tab === 'applicants' && (
        <>
          <div className="dash-head row"><div><h1>{L('متقدّميّ', 'My applicants')}</h1><p>{L('من قدّم باستخدام رمزك وتقدّمه في تحدّي البداية — التذكير يصلهم كرسالة في النظام', 'Everyone who applied with your code and their sprint progress — nudges arrive as a system message')}</p></div>
            {mine.some(a => a.sprint < 7 && a.lastActive >= 2 && !sentToday(a)) && <button className="btn btn-primary btn-sm" onClick={() => nudge(mine.filter(a => a.sprint < 7 && a.lastActive >= 2))}><BellRing size={15} /> {L('ذكّر كل المتوقفين', 'Nudge everyone who paused')}</button>}</div>
          <div className="amb-list">
            <div className="amb-row amb-lhead" aria-hidden><span /><span>{L('المتقدم', 'Applicant')}</span><span>{L('تحدّي البداية', 'Starter Sprint')}</span><span>{L('آخر نشاط', 'Last active')}</span><span>{L('الحالة', 'Status')}</span></div>
            {mine.sort((a, b) => b.sprint - a.sprint).map(a => (
              <div className="amb-row" key={a.id}>
                <span className="q-av">{a.info.nameAr[0]}</span>
                <div className="ar-main"><b>{L(a.info.nameAr, a.info.nameEn)}</b>
                  <small><span className={`mini-ic area-${PATHWAYS[a.pathway].area}`}><Icon name={PATHWAYS[a.pathway].icon} size={12} /></span> {pw(a.pathway).name}</small></div>
                <div className="ar-sprint"><SprintDots n={a.sprint} /></div>
                <small className="ar-last">{a.lastActive ? L(`قبل ${a.lastActive} يوم`, `${a.lastActive}d ago`) : L('اليوم', 'today')}</small>
                {a.sprint === 7 ? <span className="status ok"><Check size={12} /> {L('أنهى', 'Done')}</span>
                  : a.lastActive >= 2 ? <NudgeBtn a={a} />
                    : <span className="status warn"><Flame size={12} /> {L('نشط', 'Active')}</span>}
              </div>
            ))}
            {!mine.length && <div className="empty">{L('لا متقدمين بعد — شارك رابطك!', 'No applicants yet — share your link!')}</div>}
          </div>
        </>
      )}

      {tab === 'board' && (
        <>
          <div className="dash-head"><h1>{L('لوحة الصدارة', 'Leaderboard')}</h1><p>{L('أكثر رموز السفراء جلباً للمتقدمين', 'Ambassador codes that brought the most applicants')}</p></div>
          <div className="board">
            {board.slice(0, 15).map((b, i) => (
              <div className={`board-row ${b.code === code ? 'me' : ''}`} key={b.code}>
                <span className={`b-rank r${i + 1}`}>{i + 1}</span>
                <span className="b-who">
                  <span className={`b-av ${b.gender}`}>{L(b.nameAr, b.nameEn).trim()[0]}</span>
                  <span className="b-name"><b>{L(b.nameAr, b.nameEn)}{b.code === code && <em>{L('أنت', 'You')}</em>}</b><small><bdi dir="ltr">{b.code}</bdi> · {L(UNIVERSITIES.find(u => u.id === b.uni)?.ar, UNIVERSITIES.find(u => u.id === b.uni)?.en.replace(/ \(.*\)$/, ''))}</small></span>
                </span>
                <span className="b-bar"><i style={{ width: `${(b.n / Math.max(1, board[0].n)) * 100}%` }} /></span>
                <span className="b-n">{b.n} <small>{L('متقدم', 'apps')}</small></span>
                <span className="b-done">{b.done} <small>{L('أنهوا', 'done')}</small></span>
                <span className={`b-streak ${b.streak ? 'on' : ''}`} title={L('أيام متتالية', 'days in a row')}><Flame size={14} />{b.streak}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </Shell>
  )
}

// Streak: days in a row with at least one new applicant or one reminder sent
function StreakCard({ s, L }) {
  const goal = s.next
  return (
    <section className={`streak-card ${s.today ? 'kept' : ''}`}>
      <div className="sk-main">
        <span className="sk-flame"><Flame size={30} /></span>
        <div>
          <b><bdi dir="ltr">{s.current}</bdi> {L(s.current === 1 ? 'يوم متتالٍ' : 'أيام متتالية', s.current === 1 ? 'day in a row' : 'days in a row')}</b>
          <span>{s.today
            ? L('أحسنت! حافظت على سلسلتك اليوم', 'Nice, you kept your streak today')
            : s.current ? L('حافظ عليها اليوم: شارك رابطك أو ذكّر أحد متقدميك', 'Keep it alive today: share your link or nudge an applicant')
              : L('ابدأ سلسلة جديدة اليوم: متقدّم واحد أو تذكير واحد يكفي', 'Start a streak today: one applicant or one reminder is enough')}</span>
        </div>
      </div>
      <div className="sk-days" aria-label={L('آخر 14 يوماً', 'Last 14 days')}>
        {s.last14.map(d => <i key={d.d} className={d.on ? 'on' : ''} title={d.d} />)}
      </div>
      <div className="sk-meta">
        <span><Medal size={15} /> {L(`أفضل سلسلة: ${s.best} يوم`, `Best: ${s.best} days`)}</span>
        {goal && <span className="sk-goal"><span className="sk-bar"><i style={{ width: `${(s.current / goal) * 100}%` }} /></span>{L(`${goal - s.current} يوم لشارة ${goal} أيام`, `${goal - s.current} to the ${goal}-day badge`)}</span>}
      </div>
    </section>
  )
}
