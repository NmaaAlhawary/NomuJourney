import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Lock, UserRound, Phone, GraduationCap, Ticket, AlertCircle, Check, ScanLine, Cog, Monitor, FlaskConical, ChartColumn, BookOpen, School, Ellipsis, BookMarked } from 'lucide-react'
import { useApp, validateInfo, readJSON, SUBMITTED, YEARS } from '../store.jsx'
import { UNIVERSITIES, FACULTIES, GOVERNORATES } from '../data.js'
import { ActionBar } from './Apply.jsx'
import IdScan from '../components/IdScan.jsx'

const FAC_ICONS = { eng: Cog, it: Monitor, sci: FlaskConical, biz: ChartColumn, arts: BookOpen, edu: School, other: Ellipsis }
const MAJORS = {
  eng: [['هندسة كهربائية', 'Electrical Engineering'], ['هندسة ميكانيكية', 'Mechanical Engineering'], ['هندسة مدنية', 'Civil Engineering'], ['هندسة طبية حيوية', 'Biomedical Engineering'], ['هندسة الحاسوب', 'Computer Engineering'], ['هندسة الطاقة المتجددة', 'Renewable Energy Engineering'], ['هندسة كيميائية', 'Chemical Engineering']],
  it: [['علم الحاسوب', 'Computer Science'], ['هندسة البرمجيات', 'Software Engineering'], ['نظم المعلومات', 'Information Systems'], ['الأمن السيبراني', 'Cybersecurity'], ['الذكاء الاصطناعي', 'Artificial Intelligence'], ['علم البيانات', 'Data Science']],
  sci: [['الرياضيات', 'Mathematics'], ['الفيزياء', 'Physics'], ['الكيمياء', 'Chemistry'], ['الأحياء', 'Biology'], ['الجيولوجيا', 'Geology']],
  biz: [['إدارة الأعمال', 'Business Administration'], ['المحاسبة', 'Accounting'], ['التمويل والمصارف', 'Finance and Banking'], ['التسويق', 'Marketing'], ['نظم المعلومات الإدارية', 'Management Information Systems'], ['الاقتصاد', 'Economics']],
  arts: [['اللغة الإنجليزية', 'English Language'], ['اللغة العربية', 'Arabic Language'], ['التاريخ', 'History'], ['الإعلام', 'Media'], ['علم الاجتماع', 'Sociology']],
  edu: [['معلم صف', 'Class Teacher'], ['تربية خاصة', 'Special Education'], ['تكنولوجيا التعليم', 'Educational Technology'], ['الإرشاد النفسي', 'Counselling']],
}

export default function StepDetails() {
  const { S, setInfo, L, isAr } = useApp()
  const nav = useNavigate()
  const i = S.info
  const [tried, setTried] = useState(false)
  const [dup, setDup] = useState(false)
  const errors = tried ? validateInfo(i, L) : {}
  if (dup) errors.nid = L('هذا الرقم الوطني قدّم طلباً مسبقاً', 'This national ID has already applied')
  const Arrow = isAr ? ArrowLeft : ArrowRight

  const next = () => {
    setTried(true)
    const e = validateInfo(i, L)
    if (Object.keys(e).length) {
      setTimeout(() => document.querySelector('.field.bad')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 30)
      return
    }
    if ((readJSON(SUBMITTED) || []).some(x => x.nid === i.nid)) {
      setDup(true)
      setTimeout(() => document.querySelector('.field.bad')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 30)
      return
    }
    nav('/apply/2')
  }

  const text = (id, props = {}) => (
    <input id={id} value={i[id] || ''} onChange={e => { if (id === 'nid') setDup(false); setInfo({ [id]: props.clean ? props.clean(e.target.value) : e.target.value }) }}
      {...Object.fromEntries(Object.entries(props).filter(([k]) => k !== 'clean'))} />
  )
  const errCount = Object.keys(errors).length

  return (
    <>
      <div className="step-intro">
        <span className="eyebrow">{L('الخطوة 1 من 3', 'Step 1 of 3')}</span>
        <h1>{L('لنتعرّف عليك', 'Let’s get to know you')}</h1>
        <p>{L('نحتاج هذه البيانات للتحقق من الأهلية وللتواصل معك. 5 دقائق تقريباً.', 'We need these to check eligibility and reach you. About 5 minutes.')}</p>
      </div>

      <IdScan />

      <div className="or-divider"><span>{L('أو عبّئ يدوياً', 'or fill in manually')}</span></div>

      {errCount > 0 && (
        <div className="alert" role="alert"><AlertCircle size={18} /> {L(`يرجى تصحيح ${errCount} من الحقول`, `Please fix ${errCount} field${errCount > 1 ? 's' : ''}`)}</div>
      )}

      <Section icon={<UserRound size={18} />} title={L('عنك', 'About you')}>
        <Field id="nameAr" label={L('الاسم الكامل بالعربية', 'Full name in Arabic')} err={errors.nameAr} full>
          {text('nameAr', { placeholder: 'أحمد محمد علي العمري', autoComplete: 'name', dir: 'rtl' })}
        </Field>
        <Field id="nameEn" label={L('الاسم بالإنجليزية (كما على الشهادة)', 'Name in English (as on your certificate)')} err={errors.nameEn} full>
          {text('nameEn', { placeholder: 'Ahmad Mohammad Al-Omari', dir: 'ltr' })}
        </Field>
        <Field id="nid" label={L('الرقم الوطني', 'National ID number')} err={errors.nid}
          hint={<><Lock size={12} /> {L('للتأكد من طلب واحد لكل متعلم', 'Ensures one application per learner')}</>}>
          {text('nid', { inputMode: 'numeric', maxLength: 10, placeholder: '9xxxxxxxxx', dir: 'ltr', clean: v => v.replace(/\D/g, '') })}
        </Field>
        <Field id="dob" label={L('تاريخ الميلاد', 'Date of birth')} err={errors.dob} hint={L('العمر المطلوب 18–35', 'Age 18–35')}>
          {text('dob', { type: 'date', dir: 'ltr', max: '2008-12-31', min: '1990-01-01' })}
        </Field>
        <Field id="gender" label={L('الجنس', 'Gender')} err={errors.gender} full
          hint={L('لمتابعة هدف 50% نساء فقط — لا يراه الذكاء الاصطناعي', 'Only to track the 50% women target — never seen by the AI')}>
          <Chips value={i.gender} onChange={v => setInfo({ gender: v })} options={[['f', L('أنثى', 'Female')], ['m', L('ذكر', 'Male')]]} />
        </Field>
      </Section>

      <Section icon={<Phone size={18} />} title={L('التواصل', 'Contact')}>
        <Field id="phone" label={L('رقم الواتساب', 'WhatsApp number')} err={errors.phone} hint={L('للتذكيرات والنتيجة', 'For reminders and your result')}>
          <div className="phone-input" dir="ltr">
            <span>🇯🇴 +962</span>
            {text('phone', { type: 'tel', inputMode: 'numeric', maxLength: 9, placeholder: '7X XXX XXXX', clean: v => v.replace(/\D/g, '').replace(/^0/, '') })}
          </div>
        </Field>
        <Field id="email" label={L('البريد الإلكتروني', 'Email')} err={errors.email}>
          {text('email', { type: 'email', placeholder: 'name@example.com', autoComplete: 'email', dir: 'ltr' })}
        </Field>
        <Field id="gov" label={L('محافظة السكن', 'Governorate')} err={errors.gov} full>
          <select id="gov" value={i.gov || ''} onChange={e => setInfo({ gov: e.target.value })}>
            <option value="">{L('اختر المحافظة', 'Choose governorate')}</option>
            {GOVERNORATES.map(([v, a, en]) => <option key={v} value={v}>{L(a, en)}</option>)}
          </select>
        </Field>
      </Section>

      <Section icon={<GraduationCap size={18} />} title={L('الدراسة', 'Study')}>
        <Field id="uni" label={L('الجامعة', 'University')} err={errors.uni} full>
          <div className="uni-grid">
            {UNIVERSITIES.map(u => (
              <button type="button" key={u.id} className={`uni ${i.uni === u.id ? 'on' : ''}`} onClick={() => setInfo({ uni: u.id })}>
                <span className="uni-badge">{{ ahu: 'AHU', ttu: 'TTU', mutah: 'MU', other: '…' }[u.id]}</span>
                <span className="uni-name">{u[isAr ? 'ar' : 'en'].replace(/ \(.*\)$/, '')}</span>
                {i.uni === u.id && <span className="uni-check"><Check size={14} strokeWidth={3} /></span>}
              </button>
            ))}
          </div>
        </Field>
        <Field id="faculty" label={L('الكلية', 'Faculty')} err={errors.faculty} full>
          <div className="fac-grid">
            {FACULTIES.map(f => {
              const FI = FAC_ICONS[f.id]
              return (
                <button type="button" key={f.id} className={`fac ${i.faculty === f.id ? 'on' : ''}`} aria-pressed={i.faculty === f.id}
                  onClick={() => setInfo({ faculty: f.id })}>
                  <span className="fac-ic"><FI size={20} strokeWidth={1.8} /></span>
                  <span className="fac-name">{L(f.ar, f.en)}</span>
                </button>
              )
            })}
          </div>
        </Field>
        <Field id="major" label={L('التخصص', 'Major')} err={errors.major} full>
          <div className="input-ic">
            <BookMarked size={18} />
            {text('major', { placeholder: L('اكتب تخصصك أو اختر من الاقتراحات', 'Type your major or pick a suggestion'), list: 'majors' })}
          </div>
          <datalist id="majors">{(MAJORS[i.faculty] || []).map(m => <option key={m[0]} value={L(m[0], m[1])} />)}</datalist>
          {MAJORS[i.faculty] && (
            <div className="sugg">
              {MAJORS[i.faculty].slice(0, 5).map(m => {
                const v = L(m[0], m[1])
                return <button type="button" key={m[0]} className={`sugg-chip ${i.major === v ? 'on' : ''}`} onClick={() => setInfo({ major: v })}>{v}</button>
              })}
            </div>
          )}
        </Field>
        <Field id="year" label={L('السنة الدراسية', 'Study year')} err={errors.year} full>
          <div className="seg" role="radiogroup">
            {YEARS.map(([v, a, en]) => (
              <button type="button" role="radio" aria-checked={i.year === v} key={v} className={`seg-opt ${i.year === v ? 'on' : ''} ${v === 'grad' ? 'grad' : ''}`} onClick={() => setInfo({ year: v })}>
                {v === 'grad' ? <GraduationCap size={16} /> : <b>{v === '5' ? '5+' : v}</b>}
                <span>{L(a, en)}</span>
              </button>
            ))}
          </div>
        </Field>
      </Section>

      <Section icon={<Ticket size={18} />} title={L('أخيراً', 'Finally')}>
        <Field id="referral" label={<>{L('رمز السفير', 'Ambassador code')} <span className="opt">{L('اختياري', 'optional')}</span></>}
          hint={L('إذا عرّفك أحد سفراء HTUx بالبرنامج', 'If an HTUx ambassador told you about Nomu')} full>
          {text('referral', { placeholder: 'TTU-07', dir: 'ltr', clean: v => v.toUpperCase() })}
        </Field>
        <div className={`field full ${errors.jordanian ? 'bad' : ''}`}>
          <label className="check-card">
            <input type="checkbox" checked={!!i.jordanian} onChange={e => setInfo({ jordanian: e.target.checked })} />
            <span className="box"><Check size={14} strokeWidth={3} /></span>
            <span>{L('أؤكد أنني أردني/ة الجنسية', 'I confirm I am a Jordanian national')}</span>
          </label>
          {errors.jordanian && <span className="err"><AlertCircle size={13} /> {errors.jordanian}</span>}
        </div>
      </Section>

      <ActionBar>
        <button className="btn btn-primary btn-lg btn-block" onClick={next}>
          {L('التالي: اكتشف مسارك', 'Next: find your pathway')} <Arrow size={20} />
        </button>
      </ActionBar>
    </>
  )
}

export function Section({ icon, title, children }) {
  return (
    <section className="form-sec">
      <h2 className="form-sec-title"><span>{icon}</span>{title}</h2>
      <div className="form-grid">{children}</div>
    </section>
  )
}

export function Field({ id, label, err, hint, full, children }) {
  const { S, L } = useApp()
  const auto = (S.info._auto || []).includes(id)
  return (
    <div className={`field ${full ? 'full' : ''} ${err ? 'bad' : ''} ${auto ? 'auto' : ''}`}>
      <label htmlFor={id}>{label}{auto && <span className="auto-tag"><ScanLine size={11} /> {L('من الهوية', 'from ID')}</span>}</label>
      {children}
      {err ? <span className="err"><AlertCircle size={13} /> {err}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  )
}

function Chips({ value, onChange, options }) {
  return (
    <div className="chips">
      {options.map(([v, label]) => (
        <button type="button" key={v} className={`chip ${value === v ? 'on' : ''}`} onClick={() => onChange(v)} aria-pressed={value === v}>{label}</button>
      ))}
    </div>
  )
}
