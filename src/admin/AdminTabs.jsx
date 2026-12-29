import { useMemo, useState } from 'react'
import {
  Copy, Check, Download, MessageCircle, Mail, Send, CalendarClock, Video, MapPin, Trash2, Trophy, Moon,
  UserPlus, RotateCcw, Save, History, StickyNote, Settings, Users, Armchair, Megaphone, Clock, Ban, X,
  RefreshCw, ListChecks,
} from 'lucide-react'
import { Kpi, Bars } from './Shell.jsx'
import { useApp } from '../store.jsx'
import { PATHWAYS } from '../data.js'
import { AMBASSADORS, getSettings, saveSettings, DEFAULT_SETTINGS, getLog, logEvent, saveInterview, resetStaffData } from './data.js'
import { uniName, uniShort, Select, Status } from './Admin.jsx'
import Icon from '../icons.jsx'

export function download(name, text, type = 'text/plain') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
const UNIS = ['ttu', 'mutah', 'ahu']
const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`

// ---------- Seats & pathways ----------
export function Seats({ rows, cfg, go }) {
  const { L, pw } = useApp()
  const count = (list, d) => list.filter(a => a.decision?.decision === d).length
  const accepted = rows.filter(a => a.decision?.decision === 'accept')
  return (
    <>
      <div className="dash-head"><h1>{L('المقاعد والمسارات', 'Seats & pathways')}</h1><p>{L(`${cfg.seatsPerUni} مقعداً لكل جامعة — اضغط أي خانة لفتح المتقدمين`, `${cfg.seatsPerUni} seats per university — tap any cell to open those applicants`)}</p></div>
      <div className="kpis">
        {UNIS.map(u => {
          const acc = accepted.filter(a => a.info.uni === u).length
          return <Kpi key={u} icon={<Armchair size={20} />} value={`${cfg.seatsPerUni - acc}`} label={L(`مقعد متبقٍ · ${uniName(u, L)}`, `seats left · ${uniName(u, L)}`)} />
        })}
        <Kpi icon={<Clock size={20} />} value={count(rows, 'waitlist')} label={L('في قائمة الانتظار', 'on the waitlist')} tone="warn" />
      </div>
      <section className="dcard">
        <div className="seat-table">
          <div className="st-row st-head">
            <span>{L('المسار', 'Pathway')}</span>
            {UNIS.map(u => <span key={u}>{uniShort(u)}</span>)}
            <span>{L('المجموع', 'Total')}</span>
          </div>
          {Object.keys(PATHWAYS).map(k => {
            const inPath = rows.filter(a => a.pathway === k)
            return (
              <div className="st-row" key={k}>
                <span className="st-path"><span className={`mini-ic area-${PATHWAYS[k].area}`}><Icon name={PATHWAYS[k].icon} size={14} /></span>{pw(k).name}</span>
                {UNIS.map(u => {
                  const c = inPath.filter(a => a.info.uni === u)
                  return (
                    <button key={u} className="st-cell" onClick={() => go('applicants', { uni: u, path: k })} title={L('افتح المتقدمين', 'Open applicants')}>
                      <b>{count(c, 'accept')}</b><small>{L('مقبول', 'acc.')} · {c.length} {L('طلب', 'apps')}</small>
                    </button>
                  )
                })}
                <span className="st-total"><b>{count(inPath, 'accept')}</b><small>{inPath.length}</small></span>
              </div>
            )
          })}
          <div className="st-row st-foot">
            <span>{L('المقاعد المشغولة', 'Seats filled')}</span>
            {UNIS.map(u => {
              const acc = accepted.filter(a => a.info.uni === u).length
              return <span key={u} className="st-fill"><i style={{ width: `${Math.min(100, (acc / cfg.seatsPerUni) * 100)}%` }} /><small>{acc}/{cfg.seatsPerUni}</small></span>
            })}
            <span className="st-total"><b>{accepted.length}</b><small>/{cfg.seatsPerUni * 3}</small></span>
          </div>
        </div>
      </section>
    </>
  )
}

// ---------- Ambassadors ----------
export function Ambassadors({ rows, go }) {
  const { L } = useApp()
  const [uni, setUni] = useState('')
  const [sort, setSort] = useState('apps')
  const stats = AMBASSADORS.filter(a => !uni || a.uni === uni).map(a => {
    const mine = rows.filter(r => r.info.referral === a.code)
    const last = mine.reduce((m, r) => r.submittedAt > m ? r.submittedAt : m, '')
    return {
      ...a, apps: mine.length, women: mine.filter(r => r.info.gender === 'f').length,
      sprint: mine.length ? Math.round((mine.filter(r => r.sprint === 7).length / mine.length) * 100) : 0,
      accepted: mine.filter(r => r.decision?.decision === 'accept').length, last,
    }
  }).sort((a, b) => b[sort] - a[sort] || b.apps - a.apps)
  const referred = rows.filter(r => r.info.referral).length
  const quiet = stats.filter(s => !s.apps || (s.last && Date.now() - new Date(s.last) > 4 * 864e5))
  const exportCSV = () => download('nomu-ambassadors.csv', '﻿' + [['code', 'university', 'referrals', 'women', 'sprint_finished_pct', 'accepted', 'last_referral'].join(','),
    ...stats.map(s => [s.code, s.uni, s.apps, s.women, s.sprint, s.accepted, s.last.slice(0, 10)].map(esc).join(','))].join('\n'), 'text/csv;charset=utf-8')
  return (
    <>
      <div className="dash-head row">
        <div><h1>{L('السفراء', 'Ambassadors')}</h1><p>{L('30 سفيراً · 10 في كل جامعة', '30 ambassadors · 10 per university')}</p></div>
        <button className="btn btn-ghost btn-sm" onClick={exportCSV}><Download size={16} /> CSV</button>
      </div>
      <div className="kpis">
        <Kpi icon={<Megaphone size={20} />} value={`${rows.length ? Math.round((referred / rows.length) * 100) : 0}%`} label={L('من الطلبات جاءت عبر سفير', 'of applications came via an ambassador')} />
        <Kpi icon={<Trophy size={20} />} value={stats[0]?.code || '—'} label={L('الأعلى', 'top ambassador')} />
        <Kpi icon={<Moon size={20} />} value={quiet.length} label={L('هادئون منذ 4 أيام+', 'quiet for 4+ days')} tone="warn" />
        <Kpi icon={<Users size={20} />} value={referred} label={L('طلب عبر السفراء', 'referred applications')} />
      </div>
      <div className="filters-bar">
        <Select value={uni} onChange={setUni} all={L('كل الجامعات', 'All universities')} options={UNIS.map(u => [u, uniName(u, L)])} />
        <Select value={sort} onChange={setSort} options={[['apps', L('الترتيب: الطلبات', 'Sort: referrals')], ['accepted', L('الترتيب: المقبولون', 'Sort: accepted')], ['sprint', L('الترتيب: إكمال التحدي', 'Sort: sprint finished')]]} />
      </div>
      <div className="amb-table">
        <div className="amb-row amb-head"><span>#</span><span>{L('السفير', 'Ambassador')}</span><span>{L('طلبات', 'Referrals')}</span><span>{L('نساء', 'Women')}</span><span>{L('أنهوا التحدي', 'Sprint done')}</span><span>{L('مقبولون', 'Accepted')}</span><span>{L('آخر طلب', 'Last referral')}</span></div>
        {stats.map((s, n) => {
          const isQuiet = quiet.includes(s)
          return (
            <button className="amb-row" key={s.code} onClick={() => go('applicants', { q: s.code })}>
              <span className={`rank ${n < 3 ? 'top' : ''}`}>{n + 1}</span>
              <span className="amb-code"><b dir="ltr">{s.code}</b><small>{uniName(s.uni, L)}</small></span>
              <span><b>{s.apps}</b></span>
              <span>{s.apps ? Math.round((s.women / s.apps) * 100) : 0}%</span>
              <span><span className="mini-bar"><i style={{ width: `${s.sprint}%` }} /></span> {s.sprint}%</span>
              <span>{s.accepted}</span>
              <span className={isQuiet ? 'amb-quiet' : ''} dir="ltr">{s.last ? s.last.slice(0, 10) : '—'}{isQuiet && <Moon size={12} />}</span>
            </button>
          )
        })}
      </div>
    </>
  )
}

// ---------- Messages ----------
const TEMPLATES = {
  accept: ['مبروك {name}! تم قبولك في نمو الجنوب — مسار {pathway}. رقم طلبك {ref}. سنرسل لك تفاصيل البداية قريباً.', 'Congratulations {name}! You’ve been accepted to Nomu South — {pathway}. Your reference is {ref}. We’ll send the start details soon.'],
  waitlist: ['مرحباً {name}، طلبك ({ref}) في قائمة الانتظار لمسار {pathway}. سنتواصل معك فور توفر مقعد.', 'Hi {name}, your application ({ref}) is on the waitlist for {pathway}. We’ll contact you as soon as a seat opens.'],
  notnow: ['مرحباً {name}، شكراً لتقديمك على نمو الجنوب. لم يُتح لنا قبولك هذه المرة، ويمكنك الاعتراض خلال 7 أيام أو التقديم في الدورة القادمة.', 'Hi {name}, thank you for applying to Nomu South. We couldn’t offer you a place this time — you can appeal within 7 days or apply next intake.'],
  nocv: ['مرحباً {name}، ينقص طلبك ({ref}) السيرة الذاتية. صفحة واحدة تكفي — ارفعها حتى نكمل المراجعة.', 'Hi {name}, your application ({ref}) is missing a CV. One page is enough — upload it so we can finish the review.'],
  sprint: ['مرحباً {name}، لاحظنا أنك توقفت في تحدّي البداية. أكمل الأيام المتبقية — الالتزام جزء مهم من التقييم', 'Hi {name}, we noticed you paused the Starter Sprint. Finish the remaining days — commitment is a big part of the review.'],
  interview: ['مرحباً {name}، موعد مقابلتك لنمو الجنوب: {date}. نراك قريباً!', 'Hi {name}, your Nomu South interview is on {date}. See you soon!'],
}

export function Messages({ rows, refresh }) {
  const { L, pw, isAr } = useApp()
  const [aud, setAud] = useState('accept')
  const [text, setText] = useState(() => TEMPLATES.accept[isAr ? 0 : 1])
  const [copied, setCopied] = useState('')
  const audiences = [
    ['accept', L('المقبولون', 'Accepted'), r => r.decision?.decision === 'accept'],
    ['waitlist', L('قائمة الانتظار', 'Waitlist'), r => r.decision?.decision === 'waitlist'],
    ['notnow', L('ليس هذه المرة', 'Not this time'), r => r.decision?.decision === 'notnow'],
    ['nocv', L('بدون سيرة ذاتية', 'Missing CV'), r => !r.info.cv && !r.decision],
    ['sprint', L('متوقفون في التحدي', 'Stalled in the sprint'), r => r.sprint < 7 && r.lastActive >= 2 && !r.decision],
    ['interview', L('لديهم مقابلة', 'Have an interview'), r => !!r.interview],
  ]
  const pickAud = k => { setAud(k); setText(TEMPLATES[k][isAr ? 0 : 1]) }
  const list = rows.filter(audiences.find(a => a[0] === aud)[2])
  const fill = r => text.replace(/\{name\}/g, L(r.info.nameAr, r.info.nameEn).split(' ')[0]).replace(/\{pathway\}/g, pw(r.pathway).name).replace(/\{ref\}/g, r.ref)
    .replace(/\{date\}/g, r.interview ? `${r.interview.date} ${r.interview.time}` : '—')
  const real = list.filter(r => !r.demo)
  const copy = (k, v) => { navigator.clipboard?.writeText(v); setCopied(k); setTimeout(() => setCopied(''), 1500) }
  const exportCSV = () => download(`nomu-messages-${aud}.csv`, '﻿' + [['ref', 'name', 'phone', 'email', 'message', 'example_data'].join(','),
    ...list.map(r => [r.ref, L(r.info.nameAr, r.info.nameEn), r.info.phone ? '+962' + r.info.phone : '', r.info.email, fill(r), r.demo ? 'yes' : 'no'].map(esc).join(','))].join('\n'), 'text/csv;charset=utf-8')
  const bcc = real.map(r => r.info.email).filter(Boolean)
  return (
    <>
      <div className="dash-head"><h1>{L('الرسائل', 'Messages')}</h1><p>{L('اختر مجموعة، عدّل الرسالة، ثم أرسلها عبر واتساب أو البريد', 'Pick a group, edit the message, then send it on WhatsApp or by email')}</p></div>
      <div className="aud-chips">
        {audiences.map(([k, l, f]) => <button key={k} className={`chip ${aud === k ? 'on' : ''}`} onClick={() => pickAud(k)}>{l} <em>{rows.filter(f).length}</em></button>)}
      </div>
      <div className="dash-grid msg-grid">
        <section className="dcard">
          <h3>{L('نص الرسالة', 'Message')}</h3>
          <textarea className="msg-text" value={text} onChange={e => setText(e.target.value)} rows={6} dir="auto" />
          <p className="dash-muted small">{L('المتغيرات:', 'Placeholders:')} <code>{'{name}'}</code> <code>{'{pathway}'}</code> <code>{'{ref}'}</code> <code>{'{date}'}</code></p>
          {list[0] && <><h3>{L('معاينة', 'Preview')}</h3><div className="msg-preview" dir="auto">{fill(list[0])}</div></>}
          <div className="msg-actions">
            <button className="btn btn-primary btn-sm" disabled={!bcc.length} onClick={() => { location.href = `mailto:?bcc=${bcc.join(',')}&subject=${encodeURIComponent('Nomu South')}&body=${encodeURIComponent(text.replace(/\{name\}/g, ''))}`; logEvent('message', null, `${aud} · email × ${bcc.length}`); refresh() }}><Mail size={15} /> {L(`بريد جماعي (${bcc.length})`, `Email all (${bcc.length})`)}</button>
            <button className="btn btn-ghost btn-sm" disabled={!real.length} onClick={() => copy('nums', real.map(r => '+962' + r.info.phone).join('\n'))}>{copied === 'nums' ? <Check size={15} /> : <Copy size={15} />} {L('نسخ الأرقام', 'Copy numbers')}</button>
            <button className="btn btn-ghost btn-sm" onClick={exportCSV}><Download size={15} /> CSV</button>
          </div>
          {list.length > real.length && <p className="dash-muted small">{L(`${list.length - real.length} من هذه المجموعة بيانات توضيحية — لا تُرسل لهم رسائل.`, `${list.length - real.length} in this group are example data — no messages are sent to them.`)}</p>}
        </section>
        <section className="dcard">
          <h3>{L(`المستلمون (${list.length})`, `Recipients (${list.length})`)}</h3>
          <div className="recip">
            {!list.length && <p className="dash-muted small">{L('لا أحد في هذه المجموعة بعد.', 'No one in this group yet.')}</p>}
            {list.slice(0, 80).map(r => (
              <div className="rc" key={r.id}>
                <i className={`av av-${r.info.gender}`}>{L(r.info.nameAr, r.info.nameEn)[0]}</i>
                <span><b>{L(r.info.nameAr, r.info.nameEn)}</b><small dir="ltr">{r.ref}</small></span>
                {r.demo ? <span className="cbtn off" title={L('بيانات توضيحية', 'Example data')}><MessageCircle size={14} /></span>
                  : <a className="cbtn" href={`https://wa.me/962${r.info.phone}?text=${encodeURIComponent(fill(r))}`} target="_blank" rel="noreferrer" onClick={() => logEvent('message', r.id, `${aud} · WhatsApp`)}><MessageCircle size={14} /> WhatsApp</a>}
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}

// ---------- Interviews ----------
export function Interviews({ rows, onOpen, refresh }) {
  const { L, pw } = useApp()
  const today = new Date().toISOString().slice(0, 10)
  const [past, setPast] = useState(false)
  const list = rows.filter(r => r.interview && (past ? r.interview.date < today : r.interview.date >= today))
    .sort((a, b) => (a.interview.date + a.interview.time).localeCompare(b.interview.date + b.interview.time) * (past ? -1 : 1))
  const byDay = list.reduce((m, r) => { (m[r.interview.date] ||= []).push(r); return m }, {})
  const ics = () => download('nomu-interviews.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HTUx//Nomu//EN',
    ...list.flatMap(r => { const d = r.interview.date.replace(/-/g, ''), t = r.interview.time.replace(':', '') + '00'
      return ['BEGIN:VEVENT', `UID:${r.ref}@nomu`, `DTSTART:${d}T${t}`, `DURATION:PT20M`, `SUMMARY:Nomu interview · ${r.info.nameEn}`, `LOCATION:${r.interview.place || (r.interview.mode === 'online' ? 'Online' : '')}`, 'END:VEVENT'] }),
    'END:VCALENDAR'].join('\r\n'), 'text/calendar')
  return (
    <>
      <div className="dash-head row">
        <div><h1>{L('المقابلات', 'Interviews')}</h1><p>{L('جدولة المقابلة من ملف المتقدم', 'Schedule interviews from the applicant’s panel')}</p></div>
        <button className="btn btn-ghost btn-sm" disabled={!list.length} onClick={ics}><CalendarClock size={16} /> {L('إضافة للتقويم', 'Add to calendar')} (.ics)</button>
      </div>
      <div className="seg-tabs">
        <button className={!past ? 'on' : ''} onClick={() => setPast(false)}>{L('القادمة', 'Upcoming')}</button>
        <button className={past ? 'on' : ''} onClick={() => setPast(true)}>{L('السابقة', 'Past')}</button>
      </div>
      {!list.length && <div className="review-banner static"><CalendarClock size={18} /> <span>{L('لا مقابلات هنا — افتح أي متقدم واضغط «جدولة مقابلة».', 'No interviews here — open any applicant and press “Schedule an interview”.')}</span></div>}
      {Object.entries(byDay).map(([d, items]) => (
        <section className="dcard iv-day" key={d}>
          <h3 dir="ltr">{d}{d === today && <em className="new-tag">{L('اليوم', 'Today')}</em>}</h3>
          {items.map(r => (
            <div className="iv-row" key={r.id}>
              <b className="iv-time" dir="ltr">{r.interview.time}</b>
              <span className="d-iv-ic">{r.interview.mode === 'online' ? <Video size={16} /> : <MapPin size={16} />}</span>
              <button className="iv-who" onClick={() => onOpen(r.id, list.map(x => x.id))}><b>{L(r.info.nameAr, r.info.nameEn)}</b><small>{uniShort(r.info.uni)} · {pw(r.pathway).name}{r.interview.place ? ' · ' + r.interview.place : ''}</small></button>
              {r.decision ? <Status d={r.decision.decision} solid /> : <span />}
              <button className="icon-btn sm" title={L('إلغاء', 'Cancel')} onClick={() => { saveInterview(r.id, null); refresh() }}><Trash2 size={15} /></button>
            </div>
          ))}
        </section>
      ))}
    </>
  )
}

// ---------- Activity log ----------
const LOG_META = {
  decision: [Check, 'قرار', 'Decision'], clear: [X, 'إلغاء قرار', 'Decision cleared'], bulk: [Users, 'قرار جماعي', 'Bulk decision'],
  note: [StickyNote, 'ملاحظة', 'Note'], interview: [CalendarClock, 'مقابلة', 'Interview'], 'interview-cancel': [Trash2, 'إلغاء مقابلة', 'Interview cancelled'],
  message: [Send, 'رسالة', 'Message'], settings: [Settings, 'إعدادات', 'Settings'], updated: [RefreshCw, 'تحديث من المتقدم', 'Applicant update'],
  questions: [ListChecks, 'الأسئلة', 'Questions'],
}
const DEC_WORD = { accept: ['قبول', 'accept'], waitlist: ['انتظار', 'waitlist'], notnow: ['رفض', 'decline'], update: ['طلب تحديث', 'update request'] }

export function Activity({ rows, ver, onOpen }) {
  const { L } = useApp()
  const [type, setType] = useState('')
  const log = useMemo(() => getLog(), [ver]) // eslint-disable-line react-hooks/exhaustive-deps
  const list = log.filter(e => !type || e.type === type)
  const who = id => rows.find(r => r.id === id)
  const exportCSV = () => download('nomu-activity-log.csv', '﻿' + [['time', 'by', 'type', 'applicant', 'detail'].join(','),
    ...list.map(e => [e.at, e.by, e.type, who(e.id)?.ref || '', e.detail].map(esc).join(','))].join('\n'), 'text/csv;charset=utf-8')
  return (
    <>
      <div className="dash-head row">
        <div><h1>{L('سجل النشاط', 'Activity log')}</h1><p>{L('كل قرار وملاحظة ورسالة — من قام بها ومتى', 'Every decision, note and message — who did it and when')}</p></div>
        <button className="btn btn-ghost btn-sm" disabled={!list.length} onClick={exportCSV}><Download size={16} /> CSV</button>
      </div>
      <div className="filters-bar">
        <Select value={type} onChange={setType} all={L('كل الأنواع', 'All types')} options={Object.entries(LOG_META).map(([k, m]) => [k, L(m[1], m[2])])} />
      </div>
      {!list.length && <div className="review-banner static"><History size={18} /> <span>{L('لا نشاط بعد — القرارات والملاحظات تظهر هنا.', 'No activity yet — decisions and notes show up here.')}</span></div>}
      <div className="log">
        {list.slice(0, 200).map((e, k) => {
          const [I, ar, en] = LOG_META[e.type] || [History, e.type, e.type]
          const a = who(e.id)
          const [dw, times] = e.detail.split(' × ')
          const detail = DEC_WORD[dw] ? L(...DEC_WORD[dw]) + (times ? ` × ${times}` : '') : e.detail
          return (
            <div className={`log-row t-${e.type} d-${e.detail}`} key={k}>
              <span className="log-ic"><I size={15} /></span>
              <span className="log-txt">
                <b>{L(ar, en)}</b>{detail && <> · {detail}</>}
                {a && <> · <button className="text-btn" onClick={() => onOpen(a.id, [a.id])}>{L(a.info.nameAr, a.info.nameEn)}</button></>}
                <small dir="ltr">{e.by} · {e.at.slice(0, 16).replace('T', ' ')}</small>
              </span>
            </div>
          )
        })}
      </div>
    </>
  )
}

// ---------- Settings ----------
export function SettingsTab({ refresh }) {
  const { L } = useApp()
  const [f, setF] = useState(getSettings)
  const [saved, setSaved] = useState(false)
  const [member, setMember] = useState({ name: '', email: '', role: 'reviewer', uni: 'all' })
  const set = (k, v) => { setF(x => ({ ...x, [k]: v })); setSaved(false) }
  const save = () => {
    const n = { ...f, seatsPerUni: +f.seatsPerUni || 1, acceptAt: +f.acceptAt, waitlistAt: Math.min(+f.waitlistAt, +f.acceptAt - 1), slaDays: +f.slaDays || 1 }
    saveSettings(n); setF(n); setSaved(true); refresh()
  }
  const num = (k, label, hint, props) => (
    <label className="set-field"><span>{label}</span><input type="number" value={f[k]} onChange={e => set(k, e.target.value)} dir="ltr" {...props} />{hint && <small>{hint}</small>}</label>
  )
  return (
    <>
      <div className="dash-head row">
        <div><h1>{L('الإعدادات', 'Settings')}</h1><p>{L('تنطبق فوراً على النقاط والاقتراحات والمقاعد', 'Applies right away to scores, suggestions and seats')}</p></div>
        <button className="btn btn-primary btn-sm" onClick={save}>{saved ? <Check size={16} /> : <Save size={16} />} {saved ? L('تم الحفظ', 'Saved') : L('حفظ', 'Save')}</button>
      </div>
      <div className="dash-grid">
        <section className="dcard">
          <h3>{L('الدورة والمقاعد', 'Intake and seats')}</h3>
          <div className="set-grid">
            <label className="set-field"><span>{L('يفتح التقديم', 'Applications open')}</span><input type="date" value={f.opens} onChange={e => set('opens', e.target.value)} dir="ltr" /></label>
            <label className="set-field"><span>{L('يغلق التقديم', 'Applications close')}</span><input type="date" value={f.closes} onChange={e => set('closes', e.target.value)} dir="ltr" /></label>
            {num('seatsPerUni', L('مقاعد لكل جامعة', 'Seats per university'), null, { min: 1 })}
            {num('slaDays', L('مهلة القرار (أيام)', 'Decision deadline (days)'), L('من تاريخ التقديم', 'from the application date'), { min: 1, max: 60 })}
          </div>
        </section>
        <section className="dcard">
          <h3>{L('حدود اقتراح الذكاء الاصطناعي', 'AI suggestion thresholds')}</h3>
          <div className="set-grid">
            {num('acceptAt', L('اقتراح القبول من', 'Suggest accept from'), L('من 100 نقطة', 'out of 100'), { min: 1, max: 100 })}
            {num('waitlistAt', L('اقتراح الانتظار من', 'Suggest waitlist from'), L('الأقل يُقترح «ليس الآن»', 'below this: “not now”'), { min: 0, max: 99 })}
          </div>
          <p className="dash-muted small">{L('الحالات القريبة من الحدود وكل حالة عليها علامة تذهب لمراجعة بشرية دائماً.', 'Cases near a threshold and every flagged case always go to a human review.')}</p>
          <label className="check-pill block"><input type="checkbox" checked={f.showDemo} onChange={e => set('showDemo', e.target.checked)} /> {L('إظهار المتقدمين التوضيحيين (186)', 'Show the example applicants (186)')}</label>
        </section>
        <section className="dcard span2">
          <h3>{L('أعضاء الفريق', 'Team members')}</h3>
          <div className="team">
            {f.team.map((m, k) => (
              <div className="tm" key={m.email}>
                <i className="av">{m.name[0]}</i>
                <span><b>{m.name}</b><small dir="ltr">{m.email}</small></span>
                <span className={`role-pill ${m.role}`}>{m.role === 'admin' ? L('مدير', 'Admin') : m.role === 'viewer' ? L('مشاهد', 'Viewer') : L('مراجع', 'Reviewer')}</span>
                <span className="dash-muted small">{m.uni === 'all' ? L('كل الجامعات', 'All universities') : uniShort(m.uni)}</span>
                <button className="icon-btn sm" title={L('إزالة', 'Remove')} disabled={f.team.length < 2} onClick={() => set('team', f.team.filter((_, j) => j !== k))}><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
          <form className="tm-add" onSubmit={e => { e.preventDefault(); if (!member.name || !member.email || f.team.some(m => m.email === member.email)) return; set('team', [...f.team, member]); setMember({ name: '', email: '', role: 'reviewer', uni: 'all' }) }}>
            <input placeholder={L('الاسم', 'Name')} value={member.name} onChange={e => setMember({ ...member, name: e.target.value })} />
            <input type="email" placeholder="name@htux.org" dir="ltr" value={member.email} onChange={e => setMember({ ...member, email: e.target.value })} />
            <select value={member.role} onChange={e => setMember({ ...member, role: e.target.value })}>
              <option value="reviewer">{L('مراجع', 'Reviewer')}</option><option value="admin">{L('مدير', 'Admin')}</option><option value="viewer">{L('مشاهد', 'Viewer')}</option>
            </select>
            <select value={member.uni} onChange={e => setMember({ ...member, uni: e.target.value })}>
              <option value="all">{L('كل الجامعات', 'All universities')}</option>{UNIS.map(u => <option key={u} value={u}>{uniShort(u)}</option>)}
            </select>
            <button className="btn btn-ghost btn-sm"><UserPlus size={15} /> {L('إضافة', 'Add')}</button>
          </form>
          <p className="dash-muted small">{L('نسخة تجريبية: الأدوار للعرض فقط حتى يُربط نظام دخول حقيقي.', 'Demo: roles are for display until real sign-in is connected.')}</p>
        </section>
        <section className="dcard span2 danger-zone">
          <h3>{L('إعادة الضبط', 'Reset')}</h3>
          <div className="msg-actions">
            <button className="btn btn-ghost btn-sm" onClick={() => { setF(DEFAULT_SETTINGS); setSaved(false) }}><RotateCcw size={15} /> {L('الإعدادات الافتراضية', 'Default settings')}</button>
            <button className="btn btn-ghost btn-sm danger" onClick={() => { if (confirm(L('حذف كل القرارات والملاحظات والمقابلات والسجل على هذا الجهاز؟', 'Delete all decisions, notes, interviews and the log on this device?'))) { resetStaffData(); refresh() } }}><Ban size={15} /> {L('مسح بيانات الفريق', 'Clear team data')}</button>
          </div>
        </section>
      </div>
    </>
  )
}
