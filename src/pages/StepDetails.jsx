import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Lock, UserRound, Phone, GraduationCap, Ticket, AlertCircle, Check, ScanLine, Cog, Monitor, FlaskConical, ChartColumn, BookOpen, School, Ellipsis, BookMarked, FileUser, BriefcaseBusiness, CodeXml, Globe, Award, Upload, FileText, X, Eye, Loader2, FilePen, MapPin, Video, PenLine } from 'lucide-react'
import { useApp, validateInfo, YEARS, age, UPDATE_FIELDS } from '../store.jsx'
import { api } from '../api.js'
import { UNIVERSITIES, FACULTIES, GOVERNORATES, JO_UNIVERSITIES } from '../data.js'
import { ActionBar } from './Apply.jsx'
import IdScan from '../components/IdScan.jsx'
import Combo from '../components/Combo.jsx'
import Dropdown from '../components/Dropdown.jsx'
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

// Step 1 is a set of short app-style screens; each validates only its own fields
// date picker limits follow today: 18 to 35 years old
const iso = d => d.toISOString().slice(0, 10)
const _t = new Date()
const dobMax = iso(new Date(_t.getFullYear() - 18, _t.getMonth(), _t.getDate(), 12))
const dobMin = iso(new Date(_t.getFullYear() - 36, _t.getMonth(), _t.getDate() + 1, 12))

export const PAGES1 = [
  { id: 'scan', fields: [] },
  { id: 'about', fields: ['nameAr', 'nameEn', 'nid', 'dob', 'gender'] },
  { id: 'contact', fields: ['phone', 'email', 'gov'] },
  { id: 'study', fields: ['uni', 'uniOther', 'faculty', 'facultyOther', 'major', 'year'] },
  { id: 'docs', fields: ['cv', 'intro', 'linkedin', 'github', 'portfolio'] },
  { id: 'final', fields: ['jordanian'] },
]

export default function StepDetails() {
  const { S, set, setInfo, L, isAr } = useApp()
  const nav = useNavigate()
  const i = S.info
  const pg = Math.min(S.p1 || 0, PAGES1.length - 1)
  const page = PAGES1[pg]
  const [tried, setTried] = useState({})
  const [dup, setDup] = useState(false)
  const [dir, setDir] = useState(1)
  const all = validateInfo(i, L)
  const errors = tried[page.id] ? Object.fromEntries(Object.entries(all).filter(([k]) => page.fields.includes(k))) : {}
  if (dup && page.id === 'about') errors.nid = L('هذا الرقم الوطني قدّم طلباً مسبقاً', 'This national ID has already applied')
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const Back = isAr ? ChevronRight : ChevronLeft

  const go = to => { setDir(to > pg ? 1 : -1); set({ p1: to }); window.scrollTo({ top: 0 }) }
  const bad = () => setTimeout(() => document.querySelector('.field.bad')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 30)
  const next = async () => {
    setTried(t => ({ ...t, [page.id]: true }))
    if (page.fields.some(k => all[k])) return bad()
    if (page.id === 'about') {
      const q = new URLSearchParams({ nid: i.nid, ...(S.editing?.ref ? { except_ref: S.editing.ref } : {}) })
      const exists = await api(`/applications/nid-exists?${q}`).then(r => r.exists).catch(() => false)
      setDup(exists)
      if (exists) return bad()
    }
    if (pg < PAGES1.length - 1) return go(pg + 1)
    // last screen: jump back to the first screen that still has a problem
    const firstBad = PAGES1.findIndex(p => p.fields.some(k => all[k]))
    if (firstBad >= 0) { setTried(t => ({ ...t, [PAGES1[firstBad].id]: true })); return go(firstBad) }
    nav(S.editing ? '/apply/3' : '/apply/2') // an update keeps the quiz answers and pathway
  }
  const titles = {
    scan: [<ScanLine key="i" size={22} />, L('امسح هويتك', 'Scan your ID'), L('أسرع طريقة — نعبّئ البيانات عنك', 'The fastest way — we fill it in for you')],
    about: [<UserRound key="i" size={22} />, L('عنك', 'About you'), L('كما في هويتك الشخصية', 'As on your ID card')],
    contact: [<Phone key="i" size={22} />, L('التواصل', 'Contact'), L('لنرسل لك التذكيرات والنتيجة', 'So we can send reminders and your result')],
    study: [<GraduationCap key="i" size={22} />, L('الدراسة', 'Study'), L('جامعتك وتخصصك', 'Your university and major')],
    docs: [<FileUser key="i" size={22} />, L('السيرة الذاتية وحساباتك', 'CV and profiles'), L('السيرة الذاتية مطلوبة، والباقي اختياري', 'The CV is required, the rest is optional')],
    final: [<Ticket key="i" size={22} />, L('خطوة أخيرة', 'One last thing'), L('رمز السفير والتأكيد', 'Ambassador code and confirmation')],
  }
  const [tIc, tTitle, tSub] = titles[page.id]

  const text = (id, props = {}) => (
    <input id={id} value={i[id] || ''} onChange={e => { if (id === 'nid') setDup(false); setInfo({ [id]: props.clean ? props.clean(e.target.value) : e.target.value }) }}
      {...Object.fromEntries(Object.entries(props).filter(([k]) => k !== 'clean'))} />
  )
  const errCount = Object.keys(errors).length

  return (
    <>
      <div className="p1-head">
        <span className="p1-ic">{tIc}</span>
        <div>
          <span className="eyebrow">{L(`${pg + 1} من ${PAGES1.length}`, `${pg + 1} of ${PAGES1.length}`)}</span>
          <h1>{tTitle}</h1>
          {page.id !== 'scan' && <p>{tSub}</p>}
        </div>
      </div>
      <div className="p1-dots">{PAGES1.map((p, k) => <button key={p.id} type="button" aria-label={titles[p.id][1]} className={k < pg ? 'done' : k === pg ? 'cur' : ''} onClick={() => (k < pg || S.editing) && go(k)} />)}</div>
      {S.editing && <EditBanner fields={S.editing.fields} page={page.id} go={id => go(PAGES1.findIndex(p => p.id === id))} />}

      <AnimatePresence mode="wait" custom={dir}>
        <motion.div key={page.id} initial={{ opacity: 0, x: (isAr ? -1 : 1) * dir * 36 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: (isAr ? 1 : -1) * dir * 36 }} transition={{ duration: 0.22 }}>
          {Object.keys(errors).length > 0 && (
            <div className="alert" role="alert"><AlertCircle size={18} /> {L(`يرجى تصحيح ${Object.keys(errors).length} من الحقول`, `Please fix ${Object.keys(errors).length} field${Object.keys(errors).length > 1 ? 's' : ''}`)}</div>
          )}
          {page.id === 'scan' && <>
            <IdScan />
            <button type="button" className="manual-btn" onClick={() => go(1)}>{L('أفضّل التعبئة يدوياً', 'I’d rather type it in')} <Arrow size={16} /></button>
          </>}
          {page.id === 'about' && <div className="form-sec"><div className="form-grid">
        <Field id="nameAr" label={L('الاسم الكامل بالعربية', 'Full name in Arabic')} err={errors.nameAr} full>
          {text('nameAr', { placeholder: 'أحمد محمد علي العمري', autoComplete: 'name', dir: 'rtl' })}
        </Field>
        <Field id="nameEn" label={L('الاسم بالإنجليزية (كما على الشهادة)', 'Name in English (as on your certificate)')} err={errors.nameEn} full>
          {text('nameEn', { placeholder: 'Ahmad Mohammad Al-Omari', dir: 'ltr' })}
        </Field>
        <Field id="nid" label={L('الرقم الوطني', 'National ID number')} err={errors.nid}>
          {text('nid', { inputMode: 'numeric', maxLength: 10, placeholder: '9xxxxxxxxx', dir: 'ltr', clean: v => v.replace(/\D/g, '') })}
        </Field>
        <Field id="dob" label={L('تاريخ الميلاد', 'Date of birth')} err={errors.dob}
          hint={i.dob && !isNaN(age(i.dob)) ? (age(i.dob) >= 18 && age(i.dob) <= 35
            ? <span className="age-ok"><Check size={12} strokeWidth={3} /> {L(`عمرك ${age(i.dob)} سنة — ضمن الفئة 18–35`, `You are ${age(i.dob)} — within 18–35`)}</span>
            : <span className="age-bad">{L(`عمرك ${age(i.dob)} سنة — البرنامج للفئة 18–35`, `You are ${age(i.dob)} — the programme is for 18–35`)}</span>)
            : L('العمر المطلوب 18–35', 'Age 18–35')}>
          {text('dob', { type: 'date', dir: 'ltr', max: dobMax, min: dobMin })}
        </Field>
        <Field id="gender" label={L('الجنس', 'Gender')} err={errors.gender} full>
          <Chips value={i.gender} onChange={v => setInfo({ gender: v })} options={[['f', L('أنثى', 'Female')], ['m', L('ذكر', 'Male')]]} />
        </Field>
          </div></div>}
          {page.id === 'contact' && <div className="form-sec"><div className="form-grid">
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
          <Dropdown id="gov" className="field-dd" value={i.gov || ''} onChange={gov => setInfo({ gov })} placeholder={L('اختر المحافظة', 'Choose governorate')} invalid={!!errors.gov}
            options={GOVERNORATES.map(([v, a, en]) => [v, L(a, en), { icon: <MapPin size={15} /> }])} />
        </Field>
          </div></div>}
          {page.id === 'study' && <div className="form-sec"><div className="form-grid">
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
        {i.uni === 'other' && (
          <Field id="uniOther" label={L('اسم جامعتك', 'Your university')} err={errors.uniOther} full>
            <Combo id="uniOther" value={i.uniOther || ''} onChange={v => setInfo({ uniOther: v })} icon={School}
              placeholder={L('ابحث عن جامعتك…', 'Search your university…')}
              groups={{ pub: L('جامعات حكومية', 'Public universities'), prv: L('جامعات خاصة', 'Private universities') }}
              items={JO_UNIVERSITIES.map(u => ({ value: L(u[0], u[1]), label: L(u[0], u[1]), sub: L(u[1], u[0]), group: u[2] }))} />
          </Field>
        )}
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
        {i.faculty === 'other' && (
          <Field id="facultyOther" label={L('اسم الكلية', 'Faculty name')} err={errors.facultyOther} full>
            <div className="input-ic"><School size={18} />{text('facultyOther', { placeholder: L('مثال: كلية الصيدلة', 'e.g. Faculty of Pharmacy'), autoComplete: 'off' })}</div>
          </Field>
        )}
        <Field id="major" label={L('التخصص', 'Major')} err={errors.major} full>
          <Combo id="major" value={i.major || ''} onChange={v => setInfo({ major: v })} icon={BookMarked}
            placeholder={L('ابحث أو اكتب تخصصك…', 'Search or type your major…')}
            items={(MAJORS[i.faculty] || Object.values(MAJORS).flat()).map(m => ({ value: L(m[0], m[1]), label: L(m[0], m[1]), sub: L(m[1], m[0]) }))} />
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
          </div></div>}
          {page.id === 'docs' && <div className="form-sec"><div className="form-grid">
        <Field id="cv" label={L('السيرة الذاتية (CV)', 'CV / résumé')} err={errors.cv} full
          hint={L('PDF أو Word، حتى 5 MB. صفحة واحدة تكفي — لا بأس إن كانت خبرتك قليلة.', 'PDF or Word, up to 5 MB. One page is fine — little experience is OK.')}>
          <FileDrop id="cv" slot="cv" files={i.cv ? [i.cv] : []} onChange={f => setInfo({ cv: f[0] || null })} accept=".pdf,.doc,.docx" />
        </Field>
        <Field id="intro" label={L('عرّفنا بنفسك: فيديو أو رسالة', 'Introduce yourself: video or letter')} err={errors.intro} full
          hint={L('واحد منهما يكفي. لماذا تريد نمو، ولماذا هذا المسار؟ لا نقيّم جودة التصوير أو اللغة — نريد أن نعرفك.', 'One of the two is enough. Why Nomu, and why this pathway? We don’t judge filming or language — we want to know you.')}>
          <div className="seg intro-seg" role="radiogroup">
            <button type="button" role="radio" aria-checked={i.intro?.kind === 'video'} className={`seg-opt ${i.intro?.kind === 'video' ? 'on' : ''}`} onClick={() => setInfo({ intro: { ...i.intro, kind: 'video' } })}><Video size={16} /><span>{L('فيديو (دقيقة)', 'Video (1 min)')}</span></button>
            <button type="button" role="radio" aria-checked={i.intro?.kind === 'letter'} className={`seg-opt ${i.intro?.kind === 'letter' ? 'on' : ''}`} onClick={() => setInfo({ intro: { ...i.intro, kind: 'letter' } })}><PenLine size={16} /><span>{L('رسالة تعريفية', 'Cover letter')}</span></button>
          </div>
          {i.intro?.kind === 'video' && <FileDrop id="intro-video" slot="video" files={i.intro.file ? [i.intro.file] : []} onChange={f => setInfo({ intro: { ...i.intro, file: f[0] || null } })} accept=".mp4,.mov,.webm,.m4v" maxBytes={60 * 1024 * 1024} />}
          {i.intro?.kind === 'letter' && <>
            <textarea id="intro-letter" className="intro-letter" rows={6} dir="auto" value={i.intro.text || ''} maxLength={1500} onChange={e => setInfo({ intro: { ...i.intro, text: e.target.value } })}
              placeholder={L('مثال: أعيش في الطفيلة وأريد أن أعمل في تحليل البيانات لأن…', 'e.g. I live in Tafilah and want to work in data analysis because…')} />
            <small className="intro-count" dir="ltr">{(i.intro.text || '').trim().length} / 1500</small>
          </>}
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
          </div></div>}
          {page.id === 'final' && <div className="form-sec"><div className="form-grid">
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
          </div></div>}
        </motion.div>
      </AnimatePresence>

      <ActionBar>
        {pg > 0 && <button className="btn btn-ghost btn-lg back-sq" onClick={() => go(pg - 1)} aria-label={L('السابق', 'Back')}><Back size={22} /></button>}
        <button className="btn btn-primary btn-lg btn-block" onClick={next}>
          {pg === PAGES1.length - 1 ? L('التالي: اكتشف مسارك', 'Next: find your pathway') : pg === 0 ? (i._auto?.length ? L('متابعة', 'Continue') : L('التالي', 'Next')) : L('التالي', 'Next')} <Arrow size={20} />
        </button>
      </ActionBar>
    </>
  )
}

// shown while an applicant updates a submitted application: what the team asked for, one tap to each screen
function EditBanner({ fields, page, go }) {
  const { L } = useApp()
  const list = (fields || []).map(k => UPDATE_FIELDS.find(f => f[0] === k)).filter(Boolean)
  return (
    <div className="edit-banner">
      <b><FilePen size={16} /> {L('تحديث طلبك', 'Updating your application')}</b>
      {list.length ? <div className="eb-chips">{list.map(([k, ar, en, pid]) => <button type="button" key={k} className={pid === page ? 'on' : ''} onClick={() => go(pid)}>{L(ar, en)}</button>)}</div>
        : <small>{L('عدّل ما تحتاج ثم أعد الإرسال.', 'Change what you need, then send it again.')}</small>}
    </div>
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
function FileDrop({ id, slot, files, onChange, accept, multiple, max = 1, maxBytes = MAX }) {
  const { L } = useApp()
  const ref = useRef()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [over, setOver] = useState(false)
  const full = files.length >= max

  const add = async list => {
    setErr('')
    const picked = [...list].slice(0, max - (multiple ? files.length : 0))
    const ok = picked.filter(f => f.size <= maxBytes && new RegExp(`\\.(${accept.replace(/[.\s]/g, '').split(',').join('|')})$`, 'i').test(f.name))
    if (ok.length < picked.length) setErr(L(`بعض الملفات مرفوضة: الصيغة غير مدعومة أو الحجم أكبر من ${fmtSize(maxBytes)}`, `Some files were skipped: unsupported type or larger than ${fmtSize(maxBytes)}`))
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
