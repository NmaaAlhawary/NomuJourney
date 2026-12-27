import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Lock, UserRound, Phone, GraduationCap, Ticket, AlertCircle, Check, ScanLine, Cog, Monitor, FlaskConical, ChartColumn, BookOpen, School, Ellipsis, BookMarked, FileUser, BriefcaseBusiness, CodeXml, Globe, Award, Upload, FileText, X, Eye, Loader2 } from 'lucide-react'
import { useApp, validateInfo, readJSON, SUBMITTED, YEARS } from '../store.jsx'
import { UNIVERSITIES, FACULTIES, GOVERNORATES } from '../data.js'
import { ActionBar } from './Apply.jsx'
import IdScan from '../components/IdScan.jsx'
import { putFile, delFile, openFile, fmtSize } from '../files.js'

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

      <Section icon={<FileUser size={18} />} title={L('السيرة الذاتية وحساباتك', 'CV and profiles')}>
        <Field id="cv" label={L('السيرة الذاتية (CV)', 'CV / résumé')} err={errors.cv} full
          hint={L('PDF أو Word، حتى 5 MB. صفحة واحدة تكفي — لا بأس إن كانت خبرتك قليلة.', 'PDF or Word, up to 5 MB. One page is fine — little experience is OK.')}>
          <FileDrop id="cv" slot="cv" files={i.cv ? [i.cv] : []} onChange={f => setInfo({ cv: f[0] || null })} accept=".pdf,.doc,.docx" />
        </Field>
        <Field id="linkedin" label={<><BriefcaseBusiness size={14} /> LinkedIn <span className="opt">{L('اختياري', 'optional')}</span></>} err={errors.linkedin}
          hint={L('ليس لديك حساب؟ أنشئه — سنساعدك في تحسينه خلال نمو', 'No profile yet? Nomu Forward helps you build one')}>
          <div className="input-ic"><BriefcaseBusiness size={18} />{text('linkedin', { placeholder: 'linkedin.com/in/your-name', dir: 'ltr', inputMode: 'url', autoComplete: 'url' })}</div>
        </Field>
        <Field id="github" label={<><CodeXml size={14} /> GitHub <span className="opt">{L('اختياري', 'optional')}</span></>} err={errors.github}>
          <div className="input-ic"><CodeXml size={18} />{text('github', { placeholder: 'github.com/your-name', dir: 'ltr', inputMode: 'url' })}</div>
        </Field>
        <Field id="portfolio" label={<>{L('معرض أعمال أو موقع شخصي', 'Portfolio or website')} <span className="opt">{L('اختياري', 'optional')}</span></>} err={errors.portfolio} full
          hint={L('Behance، Kaggle، مدونة، أو أي رابط لعمل قمت به', 'Behance, Kaggle, a blog — any link to your work')}>
          <div className="input-ic"><Globe size={18} />{text('portfolio', { placeholder: 'behance.net/your-name', dir: 'ltr', inputMode: 'url' })}</div>
        </Field>
        <Field id="certs" label={<><Award size={14} /> {L('شهادات ودورات', 'Certificates and courses')} <span className="opt">{L('اختياري · حتى 3', 'optional · up to 3')}</span></>} full>
          <FileDrop id="certs" slot="cert" multiple max={3} files={i.certs || []} onChange={f => setInfo({ certs: f })} accept=".pdf,.png,.jpg,.jpeg" />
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

const MAX = 5 * 1024 * 1024
// Upload box: stores the file in IndexedDB, keeps only its name/size/key in the form state
function FileDrop({ id, slot, files, onChange, accept, multiple, max = 1 }) {
  const { L } = useApp()
  const ref = useRef()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [over, setOver] = useState(false)
  const full = files.length >= max

  const add = async list => {
    setErr('')
    const picked = [...list].slice(0, max - (multiple ? files.length : 0))
    const ok = picked.filter(f => f.size <= MAX && new RegExp(`\\.(${accept.replace(/[.\s]/g, '').split(',').join('|')})$`, 'i').test(f.name))
    if (ok.length < picked.length) setErr(L('بعض الملفات مرفوضة: الصيغة غير مدعومة أو الحجم أكبر من 5 MB', 'Some files were skipped: unsupported type or larger than 5 MB'))
    if (!ok.length) return
    setBusy(true)
    try {
      const saved = []
      for (const f of ok) {
        const key = `draft/${slot}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
        await putFile(key, f)
        saved.push({ key, name: f.name, size: f.size, type: f.type })
      }
      if (!multiple) for (const f of files) delFile(f.key).catch(() => {})
      onChange(multiple ? [...files, ...saved] : saved)
    } catch (e) {
      console.error(e); setErr(L('تعذّر حفظ الملف على هذا الجهاز', 'Couldn’t save the file on this device'))
    }
    setBusy(false)
  }
  const remove = f => { delFile(f.key).catch(() => {}); onChange(files.filter(x => x.key !== f.key)) }

  return (
    <div className="fdrop-wrap">
      <input ref={ref} id={id} type="file" hidden accept={accept} multiple={multiple} onChange={e => { add(e.target.files); e.target.value = '' }} />
      {files.map(f => (
        <div className="fitem" key={f.key}>
          <span className="fitem-ic"><FileText size={18} /></span>
          <span className="fitem-name"><b><bdi>{f.name}</bdi></b><small>{fmtSize(f.size)}</small></span>
          <button type="button" className="icon-btn sm" title={L('عرض', 'View')} onClick={() => openFile(f.key)}><Eye size={16} /></button>
          <button type="button" className="icon-btn sm" title={L('حذف', 'Remove')} onClick={() => remove(f)}><X size={16} /></button>
        </div>
      ))}
      {(!full || !multiple) && !(files.length && !multiple) && (
        <button type="button" className={`fdrop ${over ? 'over' : ''}`} disabled={busy} onClick={() => ref.current?.click()}
          onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
          onDrop={e => { e.preventDefault(); setOver(false); add(e.dataTransfer.files) }}>
          <span className="fdrop-ic">{busy ? <Loader2 size={20} className="spin" /> : <Upload size={20} />}</span>
          <span><b>{L('اضغط للرفع', 'Tap to upload')}</b> <small>{L('أو اسحب الملف هنا', 'or drag the file here')} · {accept.replace(/\./g, '').toUpperCase().split(',').join(' / ')}</small></span>
        </button>
      )}
      {files.length > 0 && !multiple && <button type="button" className="text-btn" onClick={() => ref.current?.click()}><Upload size={14} /> {L('استبدال الملف', 'Replace file')}</button>}
      {err && <span className="err"><AlertCircle size={13} /> {err}</span>}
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
