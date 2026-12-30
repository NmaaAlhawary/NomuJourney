import { useEffect, useMemo, useState } from 'react'
import {
  Copy, Check, Download, MessageCircle, Mail, Send, Video, PenLine, Star, Trash2, Trophy, Moon, FileText, ChevronLeft, ChevronRight, Keyboard, Link2, Tag, UserCheck, SkipForward, BellRing,
  UserPlus, RotateCcw, Save, History, StickyNote, Settings, Users, Armchair, Megaphone, Clock, Ban, X,
  RefreshCw, ListChecks,
} from 'lucide-react'
import { Kpi, Bars } from './Shell.jsx'
import { useApp } from '../store.jsx'
import { PATHWAYS } from '../data.js'
import { AMBASSADORS, getSettings, saveSettings, DEFAULT_SETTINGS, getLog, logEvent, saveRating, resetStaffData, saveDecision, saveDecisions, sendSystemMessage, cache, saveTemplates, myRole } from './data.js'
import { uniName, uniShort, Select, Status, Submission, ScorePill, waitQueue } from './Admin.jsx'
import { openFile } from '../files.js'
import { openExampleDoc } from './report.js'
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
  const [copied, setCopied] = useState('')
  const linkFor = code => `${location.origin}${location.pathname}#/apply/1?ref=${code}`
  const copy = code => { navigator.clipboard?.writeText(linkFor(code)); setCopied(code); setTimeout(() => setCopied(''), 1500) }
  const ranked = [...stats].sort((a, b) => b.apps - a.apps || b.accepted - a.accepted)
  const exportCSV = () => download('nomu-ambassadors.csv', '﻿' + [['code', 'name', 'referral_link', 'university', 'referrals', 'women', 'sprint_finished_pct', 'accepted', 'last_referral'].join(','),
    ...stats.map(s => [s.code, s.nameEn, linkFor(s.code), s.uni, s.apps, s.women, s.sprint, s.accepted, s.last.slice(0, 10)].map(esc).join(','))].join('\n'), 'text/csv;charset=utf-8')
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
      <div className="podium">
        {[1, 0, 2].map(n => ranked[n] && (
          <div key={ranked[n].code} className={`pod pod-${n + 1}`}>
            <span className="pod-medal">{n + 1}</span>
            <b>{L(ranked[n].nameAr, ranked[n].nameEn)}</b>
            <small dir="ltr">{ranked[n].code}</small>
            <span className="pod-n">{ranked[n].apps}<small>{L('طلب', 'referrals')}</small></span>
            <span className="pod-bar" />
          </div>
        ))}
      </div>
      <div className="filters-bar">
        <Select value={uni} onChange={setUni} all={L('كل الجامعات', 'All universities')} options={UNIS.map(u => [u, uniName(u, L)])} />
        <Select value={sort} onChange={setSort} options={[['apps', L('الترتيب: الطلبات', 'Sort: referrals')], ['accepted', L('الترتيب: المقبولون', 'Sort: accepted')], ['sprint', L('الترتيب: إكمال التحدي', 'Sort: sprint finished')]]} />
      </div>
      <div className="amb-table">
        <div className="amb-row amb-head"><span>#</span><span>{L('السفير', 'Ambassador')}</span><span>{L('طلبات', 'Referrals')}</span><span>{L('نساء', 'Women')}</span><span>{L('أنهوا التحدي', 'Sprint done')}</span><span>{L('مقبولون', 'Accepted')}</span><span>{L('آخر طلب', 'Last referral')}</span><span>{L('رابط الإحالة', 'Referral link')}</span></div>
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
              <span><button className="link-copy" title={linkFor(s.code)} onClick={e => { e.stopPropagation(); copy(s.code) }}>{copied === s.code ? <Check size={14} /> : <Link2 size={14} />} {copied === s.code ? L('تم النسخ', 'Copied') : L('نسخ', 'Copy')}</button></span>
            </div>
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
            <button className="btn btn-primary btn-sm" disabled={!real.length} onClick={() => setWa(0)}><MessageCircle size={15} /> {L(`واتساب للجميع (${real.length})`, `WhatsApp all (${real.length})`)}</button>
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

// ---------- Intro video / cover letter review ----------
// One applicant at a time: watch or read, press 1–5, the next one opens by itself.
export function Submissions({ rows, preset, onOpen, go, refresh }) {
  const { L, pw } = useApp()
  const [view, setView] = useState(preset?.view || 'torate')
  const [kind, setKind] = useState('')
  const views = {
    torate: r => r.submission && !r.rating && !r.decision,
    rated: r => r.submission && r.rating,
    missing: r => !r.submission && !r.decision,
  }
  const list = rows.filter(r => views[view](r) && (!kind || r.submission?.kind === kind))
    .sort((a, b) => view === 'rated' ? new Date(b.rating.at) - new Date(a.rating.at) : (a.submission?.at || a.submittedAt).localeCompare(b.submission?.at || b.submittedAt))
  const [cur, setCur] = useState(null)
  const idx = Math.max(0, list.findIndex(r => r.id === cur))
  const a = view === 'missing' ? null : list[idx]
  const rate = v => { if (!a) return; saveRating(a.id, v); setCur(view === 'torate' ? (list[idx + 1] || list[idx - 1])?.id : a.id); refresh() }
  useEffect(() => {
    const k = e => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || !a) return
      if (/^[1-5]$/.test(e.key)) rate(+e.key)
      if (e.key === 'ArrowDown' || e.key === 'j') setCur(list[idx + 1]?.id || a.id)
      if (e.key === 'ArrowUp' || e.key === 'k') setCur(list[idx - 1]?.id || a.id)
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  })
  const count = f => rows.filter(f).length
  return (
    <>
      <div className="dash-head row">
        <div><h1>{L('الفيديو والرسالة', 'Video & letter')}</h1><p>{L('كل متقدم يرسل فيديو تعريفياً (دقيقة) أو رسالة تعريفية — قيّمها من 1 إلى 5 وتصبح نقاط الدافعية', 'Each applicant sends a one-minute intro video or a cover letter — rate it 1–5 and it becomes the motivation score')}</p></div>
        {view === 'missing' && <button className="btn btn-ghost btn-sm" onClick={() => go('messages', { audience: 'nosub' })}><Send size={16} /> {L('ذكّرهم', 'Remind them')}</button>}
      </div>
      <div className="filters-bar">
        <div className="seg-tabs">
          <button className={view === 'torate' ? 'on' : ''} onClick={() => { setView('torate'); setCur(null) }}>{L('بانتظار التقييم', 'To rate')} <em>{count(views.torate)}</em></button>
          <button className={view === 'rated' ? 'on' : ''} onClick={() => { setView('rated'); setCur(null) }}>{L('تم تقييمها', 'Rated')} <em>{count(views.rated)}</em></button>
          <button className={view === 'missing' ? 'on' : ''} onClick={() => { setView('missing'); setCur(null) }}>{L('لم يرسلوا', 'Not sent')} <em>{count(views.missing)}</em></button>
        </div>
        {view !== 'missing' && <Select value={kind} onChange={setKind} all={L('فيديو ورسائل', 'Videos and letters')} options={[['video', L('فيديو فقط', 'Videos only'), { icon: <Video size={15} /> }], ['letter', L('رسائل فقط', 'Letters only'), { icon: <PenLine size={15} /> }]]} />}
      </div>

      {a && (
        <section className="dcard rv-card">
          <div className="rv-head">
            <i className={`av av-${a.info.gender}`}>{L(a.info.nameAr, a.info.nameEn)[0]}</i>
            <button className="rv-who" onClick={() => onOpen(a.id, list.map(x => x.id))}><b>{L(a.info.nameAr, a.info.nameEn)}</b><small>{uniShort(a.info.uni)} · {pw(a.pathway).name} · <bdi dir="ltr">{a.ref}</bdi></small></button>
            <span className="grow" />
            <button className="icon-btn sm" disabled={idx === 0} onClick={() => setCur(list[idx - 1].id)} title={L('السابق (↑)', 'Previous (↑)')}><ChevronRight className="flip" size={16} /></button>
            <small dir="ltr">{idx + 1}/{list.length}</small>
            <button className="icon-btn sm" disabled={idx >= list.length - 1} onClick={() => setCur(list[idx + 1].id)} title={L('التالي (↓)', 'Next (↓)')}><ChevronLeft className="flip" size={16} /></button>
          </div>
          <div className="rv-body">
            <Submission a={a} refresh={refresh} onRate={rate} />
            <aside className="rv-side">
              <h4>{L('مستندات للمقارنة', 'Documents to compare')}</h4>
              {a.info.cv ? <button className="d-doc" onClick={() => a.info.cv.example ? openExampleDoc(a, a.info.cv) : openFile(a.info.cv.key)}>
                <span className="d-doc-ic"><FileText size={16} /></span><span className="d-doc-txt"><b><bdi>{a.info.cv.name}</bdi></b><small>{L('السيرة الذاتية', 'CV')}</small></span></button>
                : <p className="dash-muted small">{L('بدون سيرة ذاتية', 'No CV')}</p>}
              <dl className="rv-facts">
                <div><dt>{L('تحدّي البداية', 'Starter Sprint')}</dt><dd>{a.sprint}/7</dd></div>
                <div><dt>{L('النقاط الآن', 'Score now')}</dt><dd>{a.s.total}</dd></div>
                <div><dt>{L('السنة', 'Year')}</dt><dd>{a.info.year === 'grad' ? L('خريج/ة', 'Graduate') : a.info.year}</dd></div>
              </dl>
              <p className="rv-keys"><Keyboard size={14} /> {L('اضغط 1–5 للتقييم · ↑↓ للتنقل', 'Press 1–5 to rate · ↑↓ to move')}</p>
            </aside>
          </div>
        </section>
      )}

      {!list.length && <div className="review-banner static"><Check size={18} /> <span>{view === 'torate' ? L('لا شيء بانتظار التقييم — أحسنتم!', 'Nothing waiting for a rating — well done!') : L('لا أحد هنا.', 'No one here.')}</span></div>}
      {list.length > 0 && (
        <section className="dcard rv-list">
          {list.slice(0, 120).map(r => (
            <button key={r.id} className={`rv-row ${a?.id === r.id ? 'on' : ''}`} onClick={() => view === 'missing' ? onOpen(r.id, list.map(x => x.id)) : setCur(r.id)}>
              <span className="d-iv-ic">{!r.submission ? <Clock size={15} /> : r.submission.kind === 'video' ? <Video size={15} /> : <PenLine size={15} />}</span>
              <span className="rv-n"><b>{L(r.info.nameAr, r.info.nameEn)}</b><small>{uniShort(r.info.uni)} · {pw(r.pathway).name}</small></span>
              <span className="rv-stars">{r.rating ? <>{'★'.repeat(r.rating.v)}<i>{'★'.repeat(5 - r.rating.v)}</i></> : r.submission ? <small className="dash-muted">{L('بانتظار', 'waiting')}</small> : <small className="dash-muted">{L(`منذ ${r.waiting} يوم`, `${r.waiting}d since applying`)}</small>}</span>
            </button>
          ))}
        </section>
      )}
    </>
  )
}
// ---------- Activity log ----------
const LOG_META = {
  decision: [Check, 'قرار', 'Decision'], clear: [X, 'إلغاء قرار', 'Decision cleared'], bulk: [Users, 'قرار جماعي', 'Bulk decision'],
  note: [StickyNote, 'ملاحظة', 'Note'], tag: [Tag, 'وسم', 'Tag'], waitlist: [UserCheck, 'من قائمة الانتظار', 'From the waitlist'], rating: [Star, 'تقييم فيديو/رسالة', 'Video/letter rating'],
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
            {[['karak', 'الكرك', 'Karak'], ['tafilah', 'الطفيلة', 'Tafilah'], ['maan', 'معان', "Ma'an"], ['aqaba', 'العقبة', 'Aqaba']].map(([g, ar, en]) => (
              <label key={g} className="set-field"><span>{L(ar, en)}</span><input type="number" min={0} value={f.reach?.[g] ?? ''} onChange={e => set('reach', { ...f.reach, [g]: +e.target.value || 0 })} dir="ltr" /></label>
            ))}
          </div>
          <label className="check-pill block"><input type="checkbox" checked={f.showDemo} onChange={e => set('showDemo', e.target.checked)} /> {L('إظهار المتقدمين التوضيحيين (186)', 'Show the example applicants (186)')}</label>
        </section>
        <section className="dcard span2">
          <h3>{L('أعضاء الفريق', 'Team members')}</h3>
          <div className="team">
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
