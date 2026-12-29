import { useMemo, useState } from 'react'
import { LayoutDashboard, Users, Trophy, Megaphone, Copy, Check, MessageCircle, Send, Moon, Flame, UserCheck, Ticket, Link2, TrendingUp } from 'lucide-react'
import Shell, { Kpi, CountUp, Bars, LoginCard } from './Shell.jsx'
import { useApp } from '../store.jsx'
import { PATHWAYS, UNIVERSITIES } from '../data.js'
import { allApplicants, AMBASSADORS } from './data.js'
import Icon from '../icons.jsx'

const SESSION = 'nomu-amb-session'

export default function Ambassador() {
  const [code, setCode] = useState(() => { try { return sessionStorage.getItem(SESSION) || '' } catch { return '' } })
  if (!code) return <AmbLogin onIn={c => { try { sessionStorage.setItem(SESSION, c) } catch {} setCode(c) }} />
  return <AmbDashboard code={code} onOut={() => { try { sessionStorage.removeItem(SESSION) } catch {} setCode('') }} />
}

function AmbLogin({ onIn }) {
  const { L } = useApp()
  const [c, setC] = useState('TTU-07')
  const valid = AMBASSADORS.some(a => a.code === c.trim().toUpperCase())
  return (
    <LoginCard icon={<Megaphone size={26} />} title={L('لوحة سفير HTUx', 'HTUx Ambassador dashboard')} sub={L('ادخل برمز السفير الخاص بك', 'Sign in with your ambassador code')}>
      <form className="login-form" onSubmit={e => { e.preventDefault(); if (valid) onIn(c.trim().toUpperCase()) }}>
        <label>{L('رمز السفير', 'Ambassador code')}<input value={c} onChange={e => setC(e.target.value.toUpperCase())} dir="ltr" placeholder="TTU-07" /></label>
        <small className="dash-muted">{L('أمثلة: TTU-07، MUT-03، AHU-05', 'Examples: TTU-07, MUT-03, AHU-05')}</small>
        <button className="btn btn-primary btn-lg btn-block" disabled={!valid}>{L('دخول', 'Sign in')}</button>
      </form>
    </LoginCard>
  )
}

function AmbDashboard({ code, onOut }) {
  const { L, pw } = useApp()
  const [tab, setTab] = useState('overview')
  const [copied, setCopied] = useState(false)
  const all = useMemo(() => allApplicants(), [])
  const mine = all.filter(a => a.info.referral === code)
  const amb = AMBASSADORS.find(a => a.code === code)
  const uni = UNIVERSITIES.find(u => u.id === amb?.uni)
  const link = `${location.origin}${location.pathname}#/apply/1?ref=${code}`
  const quiet = mine.filter(a => a.sprint < 7 && a.lastActive >= 2)
  const inSprint = mine.filter(a => a.sprint > 0 && a.sprint < 7).length
  const finished = mine.filter(a => a.sprint === 7).length
  const women = mine.length ? Math.round((mine.filter(a => a.info.gender === 'f').length / mine.length) * 100) : 0

  const board = AMBASSADORS.map(a => {
    const list = all.filter(x => x.info.referral === a.code)
    return { ...a, n: list.length, done: list.filter(x => x.sprint === 7).length }
  }).sort((a, b) => b.n - a.n || b.done - a.done)
  const rank = board.findIndex(b => b.code === code) + 1

  const copy = async (what = 'link') => { try { await navigator.clipboard.writeText(what === 'code' ? code : link); setCopied(what); setTimeout(() => setCopied(false), 1500) } catch {} }
  const ahead = rank > 1 ? board[rank - 2].n - mine.length + 1 : 0
  const shareMsg = L(`قدّم على برنامج نمو الغرير على HTUx — 10 مسارات تقنية مجانية. استخدم رابطي: ${link}`, `Apply to Nomu AlGhurair on HTUx — 10 free tech pathways. Use my link: ${link}`)
  const nudge = a => `https://wa.me/962${a.info.phone}?text=${encodeURIComponent(L(`مرحباً ${a.info.nameAr.split(' ')[0]}! أنا سفير/ة HTUx (${code}). باقي لك ${7 - a.sprint} أيام في تحدّي البداية — 20 دقيقة اليوم بتفرق في اختيارك`, `Hi ${a.info.nameEn.split(' ')[0]}! I'm your HTUx ambassador (${code}). You have ${7 - a.sprint} Starter Sprint days left — 20 minutes today makes a difference`))}`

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
                  <b><bdi dir="ltr">#<CountUp value={rank} /></bdi> <small>{L(`من ${AMBASSADORS.length}`, `of ${AMBASSADORS.length}`)}</small></b>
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

          <div className="kpis">
            <Kpi icon={<Users size={20} />} value={mine.length} label={L('قدّموا برمزك', 'applied with your code')} />
            <Kpi icon={<Flame size={20} />} value={inSprint} label={L('في تحدّي البداية', 'in the sprint')} />
            <Kpi icon={<Check size={20} />} value={finished} label={L('أنهوا التحدّي', 'finished the sprint')} tone="ok" />
            <Kpi icon={<UserCheck size={20} />} value={`${women}%`} label={L('نساء', 'women')} />
          </div>

          <div className="dash-grid">
            <section className="dcard">
              <h3>{L('التحدّي يوماً بيوم', 'Sprint, day by day')}</h3>
              <Bars rows={Array.from({ length: 7 }, (_, d) => ({ label: L(`ي${d + 1}`, `D${d + 1}`), value: mine.filter(a => a.sprint >= d + 1).length }))} max={Math.max(1, mine.length)} />
            </section>
            <section className="dcard">
              <h3><Moon size={16} /> {L('توقفوا منذ يومين أو أكثر', 'Gone quiet for 2+ days')} <em className="count-badge">{quiet.length}</em></h3>
              {!quiet.length && <p className="dash-muted">{L('الجميع نشط — عمل رائع!', 'Everyone is active — great work!')}</p>}
              <div className="quiet-list">
                {quiet.slice(0, 6).map(a => (
                  <div className="quiet" key={a.id}>
                    <span className="q-av">{a.info.nameAr[0]}</span>
                    <div><b>{L(a.info.nameAr, a.info.nameEn)}</b><small>{a.sprint}/7 · {L(`آخر نشاط قبل ${a.lastActive} أيام`, `last active ${a.lastActive} days ago`)}</small></div>
                    <a className="nudge" href={nudge(a)} target="_blank" rel="noreferrer"><MessageCircle size={15} /> {L('ذكّره', 'Nudge')}</a>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}

      {tab === 'applicants' && (
        <>
          <div className="dash-head"><h1>{L('متقدّميّ', 'My applicants')}</h1><p>{L('من قدّم باستخدام رمزك وتقدّمه في تحدّي البداية', 'Everyone who applied with your code and their sprint progress')}</p></div>
          <div className="amb-list">
            {mine.sort((a, b) => b.sprint - a.sprint).map(a => (
              <div className="amb-row" key={a.id}>
                <span className="q-av">{a.info.nameAr[0]}</span>
                <div className="ar-main"><b>{L(a.info.nameAr, a.info.nameEn)}</b>
                  <small><span className={`mini-ic area-${PATHWAYS[a.pathway].area}`}><Icon name={PATHWAYS[a.pathway].icon} size={12} /></span> {pw(a.pathway).name}</small></div>
                <div className="ar-sprint"><div className="spr-bar"><i style={{ width: `${(a.sprint / 7) * 100}%` }} /></div><small>{a.sprint}/7</small></div>
                {a.sprint === 7 ? <span className="status ok"><Check size={12} /> {L('أنهى', 'Done')}</span>
                  : a.lastActive >= 2 ? <a className="nudge" href={nudge(a)} target="_blank" rel="noreferrer"><MessageCircle size={14} /> {L('ذكّره', 'Nudge')}</a>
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
              </div>
            ))}
          </div>
        </>
      )}
    </Shell>
  )
}
