import { useEffect, useMemo, useState } from 'react'
import {
  Copy, Check, Download, MessageCircle, Mail, Send, Star, Trash2, Trophy, Moon, Link2, Tag, UserCheck, SkipForward, BellRing, Flame, Power, UserPlus, RotateCcw, Save, History, StickyNote, Settings, Users, Armchair, Megaphone, Clock, Ban, X, RefreshCw, ListChecks,
} from 'lucide-react'
import { Kpi, Bars } from './Shell.jsx'
import { useApp } from '../store.jsx'
import { PATHWAYS } from '../data.js'
import { AMBASSADORS, activeAmbassadors, addAmbassador, updateAmbassador, streak, getSettings, saveSettings, DEFAULT_SETTINGS, getLog, logEvent, resetStaffData, saveDecision, saveDecisions, sendSystemMessage, cache, saveTemplates, myRole } from './data.js'
import { uniName, uniShort, Select, Status, ScorePill, waitQueue } from './Admin.jsx'
import Icon from '../icons.jsx'
import Dropdown from '../components/Dropdown.jsx'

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
export function Seats({ rows, cfg, go, onOpen, refresh }) {
  const { L, pw } = useApp()
  const count = (list, d) => list.filter(a => a.decision?.decision === d).length
  const accepted = rows.filter(a => a.decision?.decision === 'accept')
  // four bands of how many applied, relative to the busiest cell: green most, then yellow, blue, red least
  const level = h => h >= 0.75 ? 4 : h >= 0.5 ? 3 : h >= 0.25 ? 2 : 1
  const maxCell = Math.max(1, ...Object.keys(PATHWAYS).flatMap(k => UNIS.map(u => rows.filter(a => a.pathway === k && a.info.uni === u).length)))
  return (
    <>
      <div className="dash-head"><h1>{L('المقاعد والمسارات', 'Seats & pathways')}</h1><p>{L(`${cfg.seatsPerUni} مقعداً لكل جامعة — اضغط أي خانة لفتح المتقدمين`, `${cfg.seatsPerUni} seats per university — tap any cell to open those applicants`)}</p></div>
      <div className="kpis">
        {UNIS.map(u => {
          const acc = accepted.filter(a => a.info.uni === u).length
          return <Kpi key={u} icon={<Armchair size={20} />} value={`${cfg.seatsPerUni - acc}`} label={L(`مقعد متبقٍ في ${uniShort(u)}`, `seats left at ${uniShort(u)}`)}
            bar={(acc / cfg.seatsPerUni) * 100} sub={L(`${acc} من ${cfg.seatsPerUni} مشغول`, `${acc} of ${cfg.seatsPerUni} filled`)} />
        })}
        <Kpi icon={<Clock size={20} />} value={count(rows, 'waitlist')} label={L('في قائمة الانتظار', 'on the waitlist')} tone="warn"
          sub={L('مرتبة بالنقاط أسفل الصفحة', 'ranked by score below')} />
      </div>
      <section className="dcard">
        <div className="st-legend">
          <span>{L('عدد الطلبات:', 'Applications:')}</span>
          <span><i className="lv-4" />{L('الأعلى', 'Most')}</span><span><i className="lv-3" />{L('مرتفع', 'High')}</span>
          <span><i className="lv-2" />{L('متوسط', 'Medium')}</span><span><i className="lv-1" />{L('الأقل', 'Fewest')}</span>
        </div>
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
                    <button key={u} className={`st-cell ${!c.length ? 'empty' : `lv-${level(c.length / maxCell)}`}`} onClick={() => go('applicants', { uni: u, path: k })} title={L('افتح المتقدمين', 'Open applicants')}>
                      <b>{c.length} <span>{L('طلب', 'apps')}</span></b>{count(c, 'accept') > 0 && <small>{L(`${count(c, 'accept')} مقبول`, `${count(c, 'accept')} accepted`)}</small>}
                    </button>
                  )
                })}
                <span className="st-total"><b>{inPath.length} <span>{L('طلب', 'apps')}</span></b>{count(inPath, 'accept') > 0 && <small>{L(`${count(inPath, 'accept')} مقبول`, `${count(inPath, 'accept')} accepted`)}</small>}</span>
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
      <Waitlist rows={rows} cfg={cfg} onOpen={onOpen} refresh={refresh} />
    </>
  )
}

// Waitlist: one queue per university, best score first. When a seat frees up (an accepted
// student is declined or withdraws), the next people can be moved up in one click.
function Waitlist({ rows, cfg, onOpen, refresh }) {
  const { L, pw } = useApp()
  const queues = UNIS.map(u => {
    const q = waitQueue(rows, u)
    const free = Math.max(0, cfg.seatsPerUni - rows.filter(a => a.info.uni === u && a.decision?.decision === 'accept').length)
    return { u, q, free, movable: Math.min(free, q.length) }
  })
  if (!queues.some(x => x.q.length)) return (
    <section className="dcard"><h3><Clock size={17} /> {L('قائمة الانتظار', 'Waitlist')}</h3><p className="dash-muted small">{L('لا أحد في قائمة الانتظار بعد. ضع المتقدمين القريبين من الحد في «انتظار» وسيظهرون هنا بالترتيب.', 'No one on the waitlist yet. Put borderline applicants on “Waitlist” and they appear here in order.')}</p></section>
  )
  const promote = (list) => { saveDecisions(list.map(a => a.id), 'accept', L('انتقل من قائمة الانتظار', 'Moved up from the waitlist'), 'waitlist'); refresh() }
  return (
    <section className="dcard">
      <div className="dcard-head"><h3><Clock size={17} /> {L('قائمة الانتظار', 'Waitlist')}</h3><small className="dash-muted">{L('مرتبة حسب النقاط — الأعلى أولاً', 'Ranked by score — highest first')}</small></div>
      <div className="wl-cols">
        {queues.map(({ u, q, free, movable }) => (
          <div className="wl-col" key={u}>
            <div className="wl-head"><b>{uniName(u, L)}</b><small>{L(`${q.length} بالانتظار · ${free} مقعد فارغ`, `${q.length} waiting · ${free} free seats`)}</small></div>
            {movable > 0 && <button className="btn btn-primary btn-sm" onClick={() => promote(q.slice(0, movable))}><UserCheck size={15} /> {L(`اقبل أول ${movable}`, `Accept the next ${movable}`)}</button>}
            <ol className="wl-list">
              {q.slice(0, 12).map((a, n) => (
                <li key={a.id} className={n < free ? 'fits' : ''}>
                  <span className="wl-n">{n + 1}</span>
                  <button className="wl-who" onClick={() => onOpen(a.id, q.map(x => x.id))}><b>{L(a.info.nameAr, a.info.nameEn)}</b><small>{pw(a.pathway).name}</small></button>
                  <ScorePill v={a.s.total} />
                </li>
              ))}
              {!q.length && <li className="dash-muted small">{L('لا أحد', 'No one')}</li>}
            </ol>
            {q.length > 12 && <small className="dash-muted">{L(`+${q.length - 12} آخرون`, `+${q.length - 12} more`)}</small>}
          </div>
        ))}
      </div>
    </section>
  )
}

// ---------- Ambassadors ----------
export function Ambassadors({ rows, go }) {
  const { L } = useApp()
  const [uni, setUni] = useState('')
  const [sort, setSort] = useState('apps')
  const [, bump] = useState(0)
  const stats = activeAmbassadors().filter(a => !uni || a.uni === uni).map(a => {
    const mine = rows.filter(r => r.info.referral === a.code)
    const last = mine.reduce((m, r) => r.submittedAt > m ? r.submittedAt : m, '')
    return {
      ...a, apps: mine.length, women: mine.filter(r => r.info.gender === 'f').length,
      sprint: mine.length ? Math.round((mine.filter(r => r.sprint === 7).length / mine.length) * 100) : 0,
      accepted: mine.filter(r => r.decision?.decision === 'accept').length, last,
      streak: streak(mine.map(r => r.submittedAt.slice(0, 10))).current,
    }
  }).sort((a, b) => b[sort] - a[sort] || b.apps - a.apps)
  const referred = rows.filter(r => r.info.referral).length
  const quiet = stats.filter(s => !s.apps || (s.last && Date.now() - new Date(s.last) > 4 * 864e5))
  const [copied, setCopied] = useState('')
  const linkFor = code => `${location.origin}${location.pathname}#/apply/1?ref=${code}`
  const copy = code => { navigator.clipboard?.writeText(linkFor(code)); setCopied(code); setTimeout(() => setCopied(''), 1500) }
  const ranked = [...stats].sort((a, b) => b.apps - a.apps || b.accepted - a.accepted)
  const exportCSV = () => download('nomu-ambassadors.csv', '﻿' + [['code', 'name', 'referral_link', 'university', 'referrals', 'women', 'sprint_finished_pct', 'accepted', 'last_referral'].join(','),
    ...stats.map(s => [s.code, s.nameEn, linkFor(s.code), s.uni, s.apps, s.women, s.sprint, s.accepted, s.last.slice(0, 10)].map(esc).join(','))].join('\n'), 'text/csv;charset=utf-8')
  return (
    <>
      <div className="dash-head row">
        <div><h1>{L('السفراء', 'Ambassadors')}</h1><p>{L(`${activeAmbassadors().length} سفيراً فعّالاً في ${UNIS.length} جامعات`, `${activeAmbassadors().length} active ambassadors across ${UNIS.length} universities`)}</p></div>
        <button className="btn btn-ghost btn-sm" onClick={exportCSV}><Download size={16} /> CSV</button>
      </div>
      <div className="kpis">
        <Kpi icon={<Megaphone size={20} />} value={`${rows.length ? Math.round((referred / rows.length) * 100) : 0}%`} label={L('من الطلبات جاءت عبر سفير', 'of applications came via an ambassador')} />
        <Kpi icon={<Trophy size={20} />} value={stats[0]?.code || '—'} label={L('الأعلى', 'top ambassador')} />
        <Kpi icon={<Moon size={20} />} value={quiet.length} label={L('هادئون منذ 4 أيام+', 'quiet for 4+ days')} tone="warn" />
        <Kpi icon={<Users size={20} />} value={referred} label={L('طلب عبر السفراء', 'referred applications')} />
      </div>
      <div className="podium">
        {[1, 0, 2].map(n => ranked[n] && (
          <div key={ranked[n].code} className={`pod pod-${n + 1}`}>
            <span className="pod-av">{L(ranked[n].nameAr, ranked[n].nameEn)[0]}<i>{n + 1}</i></span>
            <b>{L(ranked[n].nameAr, ranked[n].nameEn)}</b>
            <small><bdi dir="ltr">{ranked[n].code}</bdi> · {uniName(ranked[n].uni, L)}</small>
            <span className="pod-n"><bdi dir="ltr">{ranked[n].apps}</bdi> {L('طلب', 'referrals')}</span>
            <span className="pod-step"><em>{n + 1}</em></span>
          </div>
        ))}
      </div>
      <div className="filters-bar">
        <Select value={uni} onChange={setUni} all={L('كل الجامعات', 'All universities')} options={UNIS.map(u => [u, uniName(u, L)])} />
        <Select value={sort} onChange={setSort} options={[['apps', L('الترتيب: الطلبات', 'Sort: referrals')], ['accepted', L('الترتيب: المقبولون', 'Sort: accepted')], ['sprint', L('الترتيب: إكمال التحدي', 'Sort: sprint finished')]]} />
      </div>
      <div className="amb-table">
        <div className="amb-row amb-head"><span>#</span><span>{L('السفير', 'Ambassador')}</span><span>{L('طلبات', 'Referrals')}</span><span>{L('نساء', 'Women')}</span><span>{L('أنهوا التحدي', 'Sprint done')}</span><span>{L('مقبولون', 'Accepted')}</span><span>{L('آخر طلب', 'Last referral')}</span><span>{L('السلسلة', 'Streak')}</span><span>{L('رابط الإحالة', 'Referral link')}</span></div>
        {stats.map((s, n) => {
          const isQuiet = quiet.includes(s)
          return (
            <div role="button" tabIndex={0} className="amb-row" key={s.code} onClick={() => go('applicants', { q: s.code })} onKeyDown={e => e.key === 'Enter' && go('applicants', { q: s.code })}>
              <span className={`rank ${n < 3 ? 'top' : ''}`}>{n + 1}</span>
              <span className="amb-code"><b>{L(s.nameAr, s.nameEn)}</b><small><bdi dir="ltr">{s.code}</bdi> · {uniName(s.uni, L)}</small></span>
              <span><b>{s.apps}</b></span>
              <span>{s.apps ? Math.round((s.women / s.apps) * 100) : 0}%</span>
              <span><span className="mini-bar"><i style={{ width: `${s.sprint}%` }} /></span> {s.sprint}%</span>
              <span>{s.accepted}</span>
              <span className={isQuiet ? 'amb-quiet' : ''} dir="ltr">{s.last ? s.last.slice(0, 10) : '—'}{isQuiet && <Moon size={12} />}</span>
              <span><span className={`b-streak ${s.streak ? 'on' : ''}`}><Flame size={14} />{s.streak}</span></span>
              <span><button className="link-copy" title={linkFor(s.code)} onClick={e => { e.stopPropagation(); copy(s.code) }}>{copied === s.code ? <Check size={14} /> : <Link2 size={14} />} {copied === s.code ? L('تم النسخ', 'Copied') : L('نسخ', 'Copy')}</button></span>
            </div>
          )
        })}
      </div>
      <ManageAmbassadors onChange={() => bump(x => x + 1)} />
    </>
  )
}

// Assign ambassadors to universities: add one (the code follows the university), move one, switch one off.
function ManageAmbassadors({ onChange }) {
  const { L } = useApp()
  const [f, setF] = useState({ nameAr: '', nameEn: '', gender: 'f', uni: 'ttu' })
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const run = async (key, fn) => { setBusy(key); setErr(''); try { await fn(); onChange() } catch (e) { setErr(e.message) } setBusy('') }
  const add = e => { e.preventDefault(); if (!f.nameAr.trim()) return; run('add', async () => { await addAmbassador(f); setF({ ...f, nameAr: '', nameEn: '' }) }) }
  const list = AMBASSADORS.filter(a => !q || [a.code, a.nameAr, a.nameEn].some(v => String(v || '').toLowerCase().includes(q.toLowerCase())))
  return (
    <section className="dcard amb-manage">
      <div className="dcard-head"><h3><Users size={17} /> {L('إدارة السفراء والجامعات', 'Manage ambassadors and universities')}</h3>
        <small className="dash-muted">{L('غيّر الجامعة من القائمة · الرمز يبقى كما هو', 'Change the university from the list · the code stays the same')}</small></div>
      <form className="am-add" onSubmit={add}>
        <input placeholder={L('الاسم بالعربية', 'Name in Arabic')} value={f.nameAr} onChange={e => setF({ ...f, nameAr: e.target.value })} dir="rtl" />
        <input placeholder={L('الاسم بالإنجليزية', 'Name in English')} value={f.nameEn} onChange={e => setF({ ...f, nameEn: e.target.value })} dir="ltr" />
        <Dropdown value={f.gender} onChange={gender => setF({ ...f, gender })} options={[['f', L('أنثى', 'Female')], ['m', L('ذكر', 'Male')]]} />
        <Dropdown value={f.uni} onChange={u => setF({ ...f, uni: u })} options={UNIS.map(u => [u, uniName(u, L)])} />
        <button className="btn btn-primary btn-sm" disabled={busy === 'add' || !f.nameAr.trim()}><UserPlus size={15} /> {L('إضافة سفير', 'Add ambassador')}</button>
      </form>
      {err && <p className="err-msg">{err}</p>}
      <label className="search am-search"><input placeholder={L('ابحث بالاسم أو الرمز…', 'Search name or code…')} value={q} onChange={e => setQ(e.target.value)} /></label>
      <div className="am-table">
        <div className="am-row am-head" aria-hidden><span>{L('السفير', 'Ambassador')}</span><span>{L('الرمز', 'Code')}</span><span>{L('الجامعة', 'University')}</span><span>{L('الحالة', 'Status')}</span></div>
        {list.map(a => (
          <div className={`am-row ${a.active === false ? 'off' : ''}`} key={a.code}>
            <span className="am-who"><i className={`b-av ${a.gender}`}>{L(a.nameAr, a.nameEn).trim()[0]}</i><span><b>{L(a.nameAr, a.nameEn)}</b><small>{L(a.nameEn, a.nameAr)}</small></span></span>
            <bdi dir="ltr" className="am-code">{a.code}</bdi>
            <Dropdown value={a.uni} onChange={u => run(a.code, () => updateAmbassador(a.code, { uni: u }))} options={UNIS.map(u => [u, uniName(u, L)])} />
            <button className={`am-toggle ${a.active === false ? '' : 'on'}`} disabled={busy === a.code} onClick={() => run(a.code, () => updateAmbassador(a.code, { active: a.active === false }))}>
              <Power size={14} /> {a.active === false ? L('متوقف', 'Off') : L('فعّال', 'Active')}
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}

// ---------- Messages ----------
const TEMPLATES = {
  accept: ['مبروك {name}! تم قبولك في نمو الجنوب — مسار {pathway}. رقم طلبك {ref}. سنرسل لك تفاصيل البداية قريباً.', 'Congratulations {name}! You’ve been accepted to Nomu South — {pathway}. Your reference is {ref}. We’ll send the start details soon.'],
  waitlist: ['مرحباً {name}، طلبك ({ref}) في قائمة الانتظار لمسار {pathway}. سنتواصل معك فور توفر مقعد.', 'Hi {name}, your application ({ref}) is on the waitlist for {pathway}. We’ll contact you as soon as a seat opens.'],
  notnow: ['مرحباً {name}، شكراً لتقديمك على نمو الجنوب. لم يُتح لنا قبولك هذه المرة، ويمكنك الاعتراض خلال 7 أيام أو التقديم في الدورة القادمة.', 'Hi {name}, thank you for applying to Nomu South. We couldn’t offer you a place this time — you can appeal within 7 days or apply next intake.'],
  nocv: ['مرحباً {name}، ينقص طلبك ({ref}) السيرة الذاتية. صفحة واحدة تكفي — ارفعها حتى نكمل المراجعة.', 'Hi {name}, your application ({ref}) is missing a CV. One page is enough — upload it so we can finish the review.'],
  sprint: ['مرحباً {name}، لاحظنا أنك توقفت في تحدّي البداية. أكمل الأيام المتبقية — الالتزام جزء مهم من التقييم', 'Hi {name}, we noticed you paused the Starter Sprint. Finish the remaining days — commitment is a big part of the review.'],
  nosub: ['مرحباً {name}، ينقص طلبك ({ref}) الفيديو التعريفي أو الرسالة التعريفية. دقيقة فيديو واحدة أو بضعة أسطر عن سبب اختيارك لمسار {pathway} تكفي.', 'Hi {name}, your application ({ref}) is missing the intro video or cover letter. One minute of video or a few lines on why you chose {pathway} is enough.'],
}

const MY_TPL = 'nomu-templates-v1'
const myTemplates = () => cache.templates || {}

export function Messages({ rows, preset, refresh }) {
  const { L, pw, isAr } = useApp()
  const ids = preset?.ids
  const first = ids ? 'selected' : preset?.audience || 'accept'
  const tplFor = k => myTemplates()[`${k}-${isAr ? 'ar' : 'en'}`] || (TEMPLATES[k] || ['مرحباً {name}، ', 'Hi {name}, '])[isAr ? 0 : 1]
  const [aud, setAud] = useState(first)
  const [text, setText] = useState(() => tplFor(first))
  const [copied, setCopied] = useState('')
  const [wa, setWa] = useState(null) // index while stepping through WhatsApp one by one
  const audiences = [
    ...(ids ? [['selected', L('المحددون', 'Selected'), r => ids.includes(r.id)]] : []),
    ['accept', L('المقبولون', 'Accepted'), r => r.decision?.decision === 'accept'],
    ['waitlist', L('قائمة الانتظار', 'Waitlist'), r => r.decision?.decision === 'waitlist'],
    ['notnow', L('ليس هذه المرة', 'Not this time'), r => r.decision?.decision === 'notnow'],
    ['nocv', L('بدون سيرة ذاتية', 'Missing CV'), r => !r.info.cv && !r.decision],
    ['sprint', L('متوقفون في التحدي', 'Stalled in the sprint'), r => r.sprint < 7 && r.lastActive >= 2 && !r.decision],
    ['nosub', L('بلا فيديو أو رسالة', 'No video or letter'), r => !r.submission && !r.decision],
  ]
  const pickAud = k => { setAud(k); setText(tplFor(k)); setWa(null) }
  const saveTpl = () => { const all = myTemplates(); all[`${aud}-${isAr ? 'ar' : 'en'}`] = text; saveTemplates({ ...all }).catch(() => {}); setCopied('tpl'); setTimeout(() => setCopied(''), 1500) }
  const list = rows.filter(audiences.find(a => a[0] === aud)[2])
  const fill = r => text.replace(/\{name\}/g, L(r.info.nameAr, r.info.nameEn).split(' ')[0]).replace(/\{pathway\}/g, pw(r.pathway).name).replace(/\{ref\}/g, r.ref)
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
          <p className="dash-muted small">{L('المتغيرات:', 'Placeholders:')} <code>{'{name}'}</code> <code>{'{pathway}'}</code> <code>{'{ref}'}</code></p>
          {list[0] && <><h3>{L('معاينة', 'Preview')}</h3><div className="msg-preview" dir="auto">{fill(list[0])}</div></>}
          <div className="msg-actions">
            <button className="btn btn-primary btn-sm" disabled={!list.length} onClick={() => { sendSystemMessage(list.map(r => ({ ref: r.ref, text: fill(r) }))).catch(() => {}); setCopied('sys'); setTimeout(() => setCopied(''), 2500); refresh() }}>{copied === 'sys' ? <Check size={15} /> : <BellRing size={15} />} {copied === 'sys' ? L('أُرسلت عبر النظام', 'Sent through the system') : L(`إرسال عبر النظام (${list.length})`, `Send through the system (${list.length})`)}</button>
            <button className="btn btn-ghost btn-sm" disabled={!bcc.length} onClick={() => { location.href = `mailto:?bcc=${bcc.join(',')}&subject=${encodeURIComponent('Nomu South')}&body=${encodeURIComponent(text.replace(/\{name\}/g, ''))}`; logEvent('message', null, `${aud} · email × ${bcc.length}`); refresh() }}><Mail size={15} /> {L(`بريد جماعي (${bcc.length})`, `Email all (${bcc.length})`)}</button>
            <button className="btn btn-ghost btn-sm" disabled={!real.length} onClick={() => copy('nums', real.map(r => '+962' + r.info.phone).join('\n'))}>{copied === 'nums' ? <Check size={15} /> : <Copy size={15} />} {L('نسخ الأرقام', 'Copy numbers')}</button>
            <button className="btn btn-ghost btn-sm" disabled={!real.length} onClick={() => setWa(0)}><MessageCircle size={15} /> {L(`واتساب للجميع (${real.length})`, `WhatsApp all (${real.length})`)}</button>
            <button className="btn btn-ghost btn-sm" onClick={exportCSV}><Download size={15} /> CSV</button>
            <button className="btn btn-ghost btn-sm" onClick={saveTpl}>{copied === 'tpl' ? <Check size={15} /> : <Save size={15} />} {L('حفظ كقالب', 'Save as template')}</button>
          </div>
          {wa != null && real[wa] && (
            <div className="wa-step">
              <span><b>{wa + 1}/{real.length}</b> · {L(real[wa].info.nameAr, real[wa].info.nameEn)}</span>
              <a className="btn btn-primary btn-sm" href={`https://wa.me/962${real[wa].info.phone}?text=${encodeURIComponent(fill(real[wa]))}`} target="_blank" rel="noreferrer"
                onClick={() => { logEvent('message', real[wa].id, `${aud} · WhatsApp`); setTimeout(() => setWa(i => i + 1 < real.length ? i + 1 : null), 300) }}><MessageCircle size={15} /> {L('افتح واتساب ثم التالي', 'Open WhatsApp, then next')}</a>
              <button className="icon-btn sm" title={L('تخطٍّ', 'Skip')} onClick={() => setWa(i => i + 1 < real.length ? i + 1 : null)}><SkipForward size={15} /></button>
              <button className="icon-btn sm" title={L('إيقاف', 'Stop')} onClick={() => setWa(null)}><X size={15} /></button>
            </div>
          )}
          <p className="dash-muted small">{L('واتساب لا يسمح بالإرسال الجماعي من المتصفح، لذلك يفتح محادثة لكل شخص بالترتيب والرسالة جاهزة. للإرسال الآلي الكامل نحتاج WhatsApp Business API.', 'WhatsApp doesn’t allow bulk sending from a browser, so this opens each chat in turn with the message ready. Fully automatic sending needs the WhatsApp Business API.')}</p>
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

// ---------- Activity log ----------
const LOG_META = {
  decision: [Check, 'قرار', 'Decision'], clear: [X, 'إلغاء قرار', 'Decision cleared'], bulk: [Users, 'قرار جماعي', 'Bulk decision'],
  note: [StickyNote, 'ملاحظة', 'Note'], tag: [Tag, 'وسم', 'Tag'], waitlist: [UserCheck, 'من قائمة الانتظار', 'From the waitlist'], rating: [Star, 'تقييم فيديو/رسالة', 'Video/letter rating'],
  message: [Send, 'رسالة', 'Message'], settings: [Settings, 'إعدادات', 'Settings'], updated: [RefreshCw, 'تحديث من المتقدم', 'Applicant update'],
  applied: [UserPlus, 'طلب جديد', 'New application'], questions: [ListChecks, 'الأسئلة', 'Questions'],
}
const DEC_WORD = { accept: ['قبول', 'accept'], waitlist: ['انتظار', 'waitlist'], notnow: ['رفض', 'decline'], update: ['طلب تحديث', 'update request'] }
const DEC_VERB = { accept: ['قبِل', 'accepted'], waitlist: ['وضع في قائمة الانتظار', 'waitlisted'], notnow: ['رفض', 'declined'], update: ['طلب تحديثاً من', 'asked for an update from'] }
const TAG_NAME = { strong: ['قوي', 'Strong'], follow: ['متابعة', 'Follow up'], priority: ['أولوية', 'Priority'], docs: ['تحقق من المستندات', 'Check documents'], call: ['اتصل به', 'Call them'] }

// one plain sentence per event: [verb before the applicant, chips after it]
function describe(e, L) {
  const [word, times] = (e.detail || '').split(' × ')
  const n = times ? +times : null
  switch (e.type) {
    case 'decision': return [L(...(DEC_VERB[e.detail] || ['قرّر بشأن', 'decided on']))]
    case 'clear': return [L('ألغى قرار', 'cleared the decision on')]
    case 'bulk': return [L(`قرار جماعي: ${DEC_WORD[word]?.[0] || word} لـ ${n} طلب`, `bulk decision: ${DEC_WORD[word]?.[1] || word} for ${n} applications`)]
    case 'waitlist': return [L(`نقل ${n} من قائمة الانتظار إلى القبول`, `moved ${n} up from the waitlist`)]
    case 'note': return [L('أضاف ملاحظة على', 'added a note on')]
    case 'tag': return n
      ? [L(`وسم ${n} طلب`, `tagged ${n} applications`), [L(...(TAG_NAME[word] || [word, word]))]]
      : [e.detail ? L('وسم', 'tagged') : L('أزال الوسوم عن', 'removed the tags from'), e.detail ? e.detail.split(', ').map(t => L(...(TAG_NAME[t] || [t, t]))) : []]
    case 'rating': return [e.detail ? L('قيّم فيديو/رسالة', 'rated the video/letter of') : L('ألغى تقييم', 'cleared the rating of'), e.detail ? ['★'.repeat(+e.detail[0]) + ` ${e.detail}`] : []]
    case 'message':
      if (word === 'system') return [n === 1 ? L('أرسل رسالة عبر النظام إلى', 'sent a system message to') : L(`أرسل رسالة عبر النظام إلى ${n} متقدم`, `sent a system message to ${n} applicants`)]
      return [L('أرسل رسالة إلى', 'messaged'), [e.detail.replace('WhatsApp', 'واتساب').replace('email', L('بريد', 'email'))]]
    case 'settings': return [e.detail === 'team' ? L('عدّل فريق العمل', 'changed the team') : L('عدّل الإعدادات', 'changed the settings')]
    case 'questions': return [e.detail === 'reset' ? L('أعاد الأسئلة الأصلية', 'restored the original questions') : L('عدّل أسئلة الاهتمام', 'edited the interest questions')]
    case 'updated': return [L('حدّث طلبه', 'updated their application')]
    case 'applied': return [L('قدّم طلباً جديداً', 'submitted an application')]
    default: return [e.type, e.detail ? [e.detail] : []]
  }
}
const TONE = { decision: 'ok', bulk: 'ok', waitlist: 'ok', clear: 'muted', note: 'info', tag: 'info', rating: 'warn', message: 'brand', settings: 'muted', questions: 'muted', updated: 'brand', applied: 'brand' }

export function Activity({ rows, ver, onOpen }) {
  const { L } = useApp()
  const [type, setType] = useState('')
  const log = useMemo(() => getLog(), [ver]) // eslint-disable-line react-hooks/exhaustive-deps
  const list = log.filter(e => !type || e.type === type)
  const who = id => rows.find(r => r.id === id)
  const staffName = email => cache.staff.find(s => s.email === email)?.name || email
  const exportCSV = () => download('nomu-activity-log.csv', '﻿' + [['time', 'by', 'type', 'applicant', 'detail'].join(','),
    ...list.map(e => [e.at, e.by, e.type, who(e.id)?.ref || '', e.detail].map(esc).join(','))].join('\n'), 'text/csv;charset=utf-8')
  const today = new Date().toISOString().slice(0, 10), yday = new Date(Date.now() - 864e5).toISOString().slice(0, 10)
  const days = list.slice(0, 300).reduce((m, e) => { const d = e.at.slice(0, 10); (m[d] ||= []).push(e); return m }, {})
  const dayName = d => d === today ? L('اليوم', 'Today') : d === yday ? L('أمس', 'Yesterday') : new Date(d).toLocaleDateString(L('ar-JO', 'en-GB'), { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <>
      <div className="dash-head row">
        <div><h1>{L('سجل النشاط', 'Activity log')}</h1><p>{L('كل قرار وملاحظة ورسالة، من قام بها ومتى', 'Every decision, note and message: who did it and when')}</p></div>
        <button className="btn btn-ghost btn-sm" disabled={!list.length} onClick={exportCSV}><Download size={16} /> CSV</button>
      </div>
      <div className="filters-bar">
        <Select value={type} onChange={setType} all={L('كل الأنواع', 'All types')} options={Object.entries(LOG_META).map(([k, [I, ar, en]]) => [k, L(ar, en), { icon: <I size={15} /> }])} />
      </div>
      {!list.length && <div className="review-banner static"><History size={18} /> <span>{L('لا نشاط بعد. القرارات والملاحظات تظهر هنا.', 'No activity yet. Decisions and notes show up here.')}</span></div>}
      {Object.entries(days).map(([d, items]) => (
        <section className="log2" key={d}>
          <h3>{dayName(d)} <small>{L(`${items.length} نشاط`, `${items.length} events`)}</small></h3>
          <ol>
            {items.map((e, k) => {
              const [I] = LOG_META[e.type] || [History]
              const a = who(e.id)
              const [verb, chips = []] = describe(e, L)
              const actor = e.by === 'applicant' ? null : staffName(e.by)
              return (
                <li key={k} className={`lg tone-${e.detail === 'notnow' ? 'muted' : e.detail === 'waitlist' ? 'warn' : TONE[e.type] || 'muted'}`}>
                  <span className="lg-ic"><I size={16} /></span>
                  <div className="lg-body">
                    <p>
                      {actor ? <b>{actor}</b> : a ? <button className="lg-who" onClick={() => onOpen(a.id, [a.id])}>{L(a.info.nameAr, a.info.nameEn)}</button> : <b>{L('متقدم', 'An applicant')}</b>}
                      {' '}{verb}{' '}
                      {actor && a && <button className="lg-who" onClick={() => onOpen(a.id, [a.id])}>{L(a.info.nameAr, a.info.nameEn)}</button>}
                    </p>
                    {chips.length > 0 && <span className="lg-chips">{chips.map((c, x) => <em key={x}>{c}</em>)}</span>}
                  </div>
                  <time dir="ltr" title={e.at}>{e.at.slice(11, 16)}</time>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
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
  const [err, setErr] = useState('')
  const save = async () => {
    const n = { ...f, seatsPerUni: +f.seatsPerUni || 1, acceptAt: +f.acceptAt, waitlistAt: Math.min(+f.waitlistAt, +f.acceptAt - 1), slaDays: +f.slaDays || 1 }
    setErr('')
    try { await saveSettings(n); setF(getSettings()); setSaved(true); refresh() } catch (e) { setErr(e.message) }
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
          <h3 className="set-sub">{L('أهداف الوصول (طلبات من كل محافظة)', 'Reach targets (applications per governorate)')}</h3>
          <div className="set-grid">
            {[['karak', 'الكرك', 'Karak'], ['tafilah', 'الطفيلة', 'Tafilah'], ['maan', 'معان', "Ma'an"]].map(([g, ar, en]) => (
              <label key={g} className="set-field"><span>{L(ar, en)}</span><input type="number" min={0} value={f.reach?.[g] ?? ''} onChange={e => set('reach', { ...f.reach, [g]: +e.target.value || 0 })} dir="ltr" /></label>
            ))}
          </div>
          <label className="check-pill block"><input type="checkbox" checked={f.showDemo} onChange={e => set('showDemo', e.target.checked)} /> {L('إظهار المتقدمين التوضيحيين (186)', 'Show the example applicants (186)')}</label>
        </section>
        <section className="dcard span2">
          <h3>{L('أعضاء الفريق', 'Team members')}</h3>
          <div className="team">
            <div className="tm tm-head" aria-hidden><span /><span>{L('العضو', 'Member')}</span><span>{L('الدور', 'Role')}</span><span>{L('الجامعة', 'University')}</span><span /></div>
            {f.team.map((m, k) => (
              <div className="tm" key={m.email}>
                <i className="av">{m.name[0]}</i>
                <span><b>{m.name}</b><small><bdi dir="ltr">{m.email}</bdi></small></span>
                <span className={`role-pill ${m.role}`}>{m.role === 'admin' ? L('مدير', 'Admin') : m.role === 'viewer' ? L('مشاهد', 'Viewer') : L('مراجع', 'Reviewer')}</span>
                <span className="dash-muted small">{m.uni === 'all' ? L('كل الجامعات', 'All universities') : uniShort(m.uni)}</span>
                <button className="icon-btn sm" title={L('إزالة', 'Remove')} disabled={f.team.length < 2} onClick={() => set('team', f.team.filter((_, j) => j !== k))}><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
          <form className="tm-add" onSubmit={e => { e.preventDefault(); if (!member.name || !member.email || (member.password || '').length < 8 || f.team.some(m => m.email === member.email)) return; set('team', [...f.team, { ...member, email: member.email.trim().toLowerCase() }]); setMember({ name: '', email: '', role: 'reviewer', uni: 'all', password: '' }) }}>
            <input placeholder={L('الاسم', 'Name')} value={member.name} onChange={e => setMember({ ...member, name: e.target.value })} />
            <input type="email" placeholder="name@htux.org" dir="ltr" value={member.email} onChange={e => setMember({ ...member, email: e.target.value })} />
            <input type="password" placeholder={L('كلمة مرور (8+)', 'Password (8+)')} dir="ltr" minLength={8} value={member.password || ''} onChange={e => setMember({ ...member, password: e.target.value })} />
            <Dropdown value={member.role} onChange={role => setMember({ ...member, role })} options={[['reviewer', L('مراجع', 'Reviewer')], ['admin', L('مدير', 'Admin')], ['viewer', L('مشاهد', 'Viewer')]]} />
            <Dropdown value={member.uni} onChange={uni => setMember({ ...member, uni })} options={[['all', L('كل الجامعات', 'All universities')], ...UNIS.map(u => [u, uniShort(u)])]} />
            <button className="btn btn-ghost btn-sm"><UserPlus size={15} /> {L('إضافة', 'Add')}</button>
          </form>
          <p className="dash-muted small">{L('المدير يغيّر الإعدادات والفريق · المراجع يقرر ويقيّم · المشاهد يطّلع فقط. اضغط «حفظ» لتطبيق تغييرات الفريق.', 'Admins change settings and the team · reviewers decide and rate · viewers only look. Press “Save” to apply team changes.')}</p>
          {err && <p className="err-msg">{err}</p>}
        </section>
        <section className="dcard span2 danger-zone">
          <h3>{L('إعادة الضبط', 'Reset')}</h3>
          <div className="msg-actions">
            <button className="btn btn-ghost btn-sm" onClick={() => { setF(DEFAULT_SETTINGS); setSaved(false) }}><RotateCcw size={15} /> {L('الإعدادات الافتراضية', 'Default settings')}</button>
            <button className="btn btn-ghost btn-sm danger" onClick={() => { if (confirm(L('حذف كل القرارات والملاحظات والتقييمات والرسائل والسجل من قاعدة البيانات؟ الطلبات نفسها تبقى.', 'Delete all decisions, notes, ratings, messages and the log from the database? The applications themselves stay.'))) { resetStaffData().then(refresh).catch(e => setErr(e.message)) } }}><Ban size={15} /> {L('مسح بيانات الفريق', 'Clear team data')}</button>
          </div>
        </section>
      </div>
    </>
  )
}
