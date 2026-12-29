import { useNavigate, Link } from 'react-router-dom'
import { useState } from 'react'
import { Pencil, Check, Send, UserRound, Compass, FileText, Loader2 } from 'lucide-react'
import { useApp, rankPathways, age, readJSON, writeJSON, SUBMITTED, YEARS, blankApp, toUrl } from '../store.jsx'
import { claimFiles, openFile } from '../files.js'
import { resubmit } from '../admin/data.js'
import Icon from '../icons.jsx'
import { PATHWAYS, UNIVERSITIES, FACULTIES, GOVERNORATES } from '../data.js'
import { ActionBar } from './Apply.jsx'

export default function StepReview() {
  const { S, set, L, pw } = useApp()
  const nav = useNavigate()
  const i = S.info, c = S.consents
  const name = (list, v) => (list.find(o => o.id === v) || {})[S.lang] || '—'
  const gov = GOVERNORATES.find(g => g[0] === i.gov)
  const yr = YEARS.find(y => y[0] === i.year)
  const answered = S.answers.some(a => a != null)
  const ranked = rankPathways(S.answers, i.faculty)
  const top = ranked[0]
  const allOk = c.truth && c.share && c.follow && c.ai

  const [sending, setSending] = useState(false)
  const submit = async () => {
    setSending(true)
    const editing = S.editing?.ref
    const ref = editing || 'NOMU-26-' + Math.random().toString(36).slice(2, 7).toUpperCase()
    // only new uploads are still drafts; files kept from the original application already belong to it
    const docs = [i.cv, ...(i.certs || [])].filter(d => d && String(d.key).startsWith('draft/'))
    let moved = {}
    try { moved = await claimFiles(docs.map(d => d.key), ref) } catch (e) { console.error(e) }
    const re = d => d && ({ ...d, key: moved[d.key] || d.key })
    const info = { ...i, cv: re(i.cv), certs: (i.certs || []).map(re), linkedin: toUrl(i.linkedin), github: toUrl(i.github), portfolio: toUrl(i.portfolio) }
    const record = {
      ref, submittedAt: new Date().toISOString(), info,
      quiz: { answers: S.answers, suggested: answered ? ranked.slice(0, 2) : null },
      pathway: S.chosen, pathwayName: PATHWAYS[S.chosen].en.name, consents: c,
    }
    if (editing && resubmit(editing, { nid: i.nid, ...record })) { set({ ...blankApp(), last: { ...record, updated: true } }); return nav('/done') }
    writeJSON(SUBMITTED, [...(readJSON(SUBMITTED) || []), { nid: i.nid, ...record }])
    set({ ...blankApp(), last: record })
    nav('/done')
  }

  const rows = [
    [L('الاسم', 'Name'), <>{i.nameAr}<br /><span dir="ltr">{i.nameEn}</span></>],
    [L('الرقم الوطني', 'National ID'), <span dir="ltr">{i.nid}</span>],
    [L('تاريخ الميلاد', 'Date of birth'), <><span dir="ltr">{i.dob}</span> · {age(i.dob)} {L('سنة', 'yrs')}</>],
    [L('الجنس', 'Gender'), i.gender === 'f' ? L('أنثى', 'Female') : L('ذكر', 'Male')],
    [L('الواتساب', 'WhatsApp'), <span dir="ltr">+962 {i.phone}</span>],
    [L('البريد', 'Email'), <span dir="ltr">{i.email}</span>],
    [L('المحافظة', 'Governorate'), gov ? L(gov[1], gov[2]) : '—'],
    [L('الجامعة', 'University'), i.uni === 'other' ? i.uniOther : name(UNIVERSITIES, i.uni)],
    [L('الكلية', 'Faculty'), i.faculty === 'other' ? i.facultyOther : name(FACULTIES, i.faculty)],
    [L('التخصص', 'Major'), i.major],
    [L('السنة', 'Year'), yr ? L(yr[1], yr[2]) : '—'],
    [L('السيرة الذاتية', 'CV'), i.cv ? <button type="button" className="file-link" onClick={() => openFile(i.cv.key)}><FileText size={14} /> <span dir="auto">{i.cv.name}</span></button> : '—'],
    ...['linkedin', 'github', 'portfolio'].filter(k => i[k]).map(k => [{ linkedin: 'LinkedIn', github: 'GitHub', portfolio: L('معرض الأعمال', 'Portfolio') }[k], <a href={toUrl(i[k])} target="_blank" rel="noreferrer" dir="ltr" className="file-link">{i[k].replace(/^https?:\/\/(www\.)?/, '')}</a>]),
    ...(i.certs?.length ? [[L('الشهادات', 'Certificates'), <span className="file-list">{i.certs.map(c => <button type="button" key={c.key} className="file-link" onClick={() => openFile(c.key)}><FileText size={14} /> <span dir="auto">{c.name}</span></button>)}</span>]] : []),
    ...(i.referral ? [[L('رمز السفير', 'Ambassador'), <span dir="ltr">{i.referral}</span>]] : []),
  ]
  const consents = [
    ['truth', L('أقرّ بأن جميع المعلومات صحيحة، وأن هذا طلبي الوحيد.', 'All information is correct and this is my only application.')],
    ['share', L('أوافق على مشاركة بياناتي مع مؤسسة عبدالله الغرير ومؤسسة ولي العهد لأغراض البرنامج.', 'I agree to share my data with the Abdulla Al Ghurair Foundation and the Crown Prince Foundation for programme purposes.')],
    ['follow', L('أوافق على التواصل معي لمتابعة مساري المهني بعد التخرج.', 'I agree to be contacted about my career after graduation.')],
    ['ai', L('أفهم أن الذكاء الاصطناعي يساعد في المراجعة وأن فريق الاختيار يتخذ القرار.', 'I understand AI assists the review and the selection team decides.')],
  ]

  return (
    <>
      <div className="step-intro">
        <span className="eyebrow">{L('الخطوة 3 من 3', 'Step 3 of 3')}</span>
        <h1>{L('نظرة أخيرة قبل الإرسال', 'One last look before you submit')}</h1>
        <p>{L('تأكّد من صحة بياناتك — لا يمكن تعديلها بعد الإرسال.', 'Check your details — they can’t be changed after submitting.')}</p>
      </div>

      <section className="review">
        <div className="review-head">
          <h2><Compass size={18} /> {L('مسارك', 'Your pathway')}</h2>
          <Link to="/apply/2" className="edit"><Pencil size={14} /> {L('تغيير', 'Change')}</Link>
        </div>
        <div className="chosen">
          <span className={`chosen-ic area-${PATHWAYS[S.chosen].area}`}><Icon name={PATHWAYS[S.chosen].icon} size={24} /></span>
          <div><b>{pw(S.chosen).name}</b><small>{pw(S.chosen).jobs.join(' · ')}</small></div>
        </div>
        <p className="muted small">
          {!answered ? L('اخترت مسارك مباشرة.', 'You chose directly.')
            : S.chosen === top.k ? L('✓ اخترت المسار المقترح لك.', '✓ You chose your suggested pathway.')
              : L(`اخترت مساراً غير المقترح (${pw(top.k).name}) — لا بأس، القرار لك.`, `You picked a different pathway from the suggestion (${pw(top.k).name}) — your call.`)}
          {' '}{L('+ مسار نمو للجاهزية المهنية.', '+ Nomu Forward career readiness.')}
        </p>
      </section>

      <section className="review">
        <div className="review-head">
          <h2><UserRound size={18} /> {L('بياناتك', 'Your details')}</h2>
          <Link to="/apply/1" className="edit"><Pencil size={14} /> {L('تعديل', 'Edit')}</Link>
        </div>
        <dl className="kv">{rows.map(([k, v], n) => <div key={n}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </section>

      <section className="review">
        <div className="review-head"><h2>{L('الموافقات', 'Consent')}</h2>
          <button className="edit" onClick={() => set({ consents: allOk ? {} : { truth: true, share: true, follow: true, ai: true } })}>
            {allOk ? L('إلغاء الكل', 'Clear all') : L('موافق على الكل', 'Agree to all')}
          </button>
        </div>
        <div className="consents">
          {consents.map(([k, label]) => (
            <label key={k} className={`check-card ${c[k] ? 'on' : ''}`}>
              <input type="checkbox" checked={!!c[k]} onChange={e => set({ consents: { ...c, [k]: e.target.checked } })} />
              <span className="box"><Check size={14} strokeWidth={3} /></span>
              <span>{label}</span>
            </label>
          ))}
        </div>
      </section>

      <ActionBar>
        <button className="btn btn-primary btn-lg btn-block" disabled={!allOk || sending} onClick={submit}>
          {sending ? <Loader2 size={18} className="spin" /> : <Send size={18} />} {allOk ? L('إرسال الطلب', 'Submit application') : L('وافق على الشروط للإرسال', 'Agree to the terms to submit')}
        </button>
      </ActionBar>
    </>
  )
}
