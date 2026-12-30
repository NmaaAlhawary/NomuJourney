import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { PATHWAYS, QUIZ, FACULTIES } from './data.js'

const KEY = 'nomu-journey-v2'
export const SUBMITTED = 'nomu-journey-submitted-v2'

export const blankApp = () => ({ p1: 0, info: {}, answers: [], qIndex: 0, quizDone: false, chosen: null, consents: {}, last: null })

export function readJSON(k) {
  try { return JSON.parse(localStorage.getItem(k)) } catch { return null }
}
export function writeJSON(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* private mode */ }
}

const Ctx = createContext(null)

export function AppProvider({ children }) {
  const [S, setS] = useState(() => ({ lang: 'ar', brand: 'htux', ...blankApp(), ...(readJSON(KEY) || {}) }))
  useEffect(() => { writeJSON(KEY, S) }, [S])
  useEffect(() => {
    const el = document.documentElement
    el.lang = S.lang
    el.dir = S.lang === 'ar' ? 'rtl' : 'ltr'
    el.dataset.brand = S.brand
    document.title = S.lang === 'ar' ? 'نمو الجنوب · HTUx' : 'Nomu South · HTUx'
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', S.brand === 'agf' ? '#87189D' : '#E30645')
  }, [S.lang, S.brand])

  const value = useMemo(() => {
    const set = patch => setS(prev => ({ ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) }))
    const setInfo = patch => setS(prev => ({ ...prev, info: { ...prev.info, ...patch } }))
    const L = (ar, en) => (S.lang === 'ar' ? ar : en)
    const pw = k => PATHWAYS[k][S.lang]
    return { S, set, setInfo, L, pw, isAr: S.lang === 'ar' }
  }, [S])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useApp = () => useContext(Ctx)

// ---------- Pathway matching ----------
// Each pathway gets a fit % = points earned / best possible points for that pathway.
// The applicant's faculty adds a small boost to pathways in the same area.
// Fair ranking: pathways can earn different maximum points in the quiz, so raw or %-of-max scores
// favour some pathways. Each pathway is scored against its own spread over the answered questions
// (z-score), so no pathway wins more often by design. Faculty adds a small, equal nudge.
const erf = x => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y }
const phi = z => 0.5 * (1 + erf(z / Math.SQRT2))

export function rankPathways(answers, faculty) {
  const area = (FACULTIES.find(f => f.id === faculty) || {}).area
  const keys = Object.keys(PATHWAYS)
  const raw = {}, mean = {}, vari = {}
  for (const k of keys) { raw[k] = 0; mean[k] = 0; vari[k] = 0 }
  QUIZ.forEach((q, i) => {
    const a = answers[i]
    if (a == null) return
    for (const k of keys) {
      const v = q.opts.map(o => o.s[k] || 0)
      const m = v.reduce((x, y) => x + y, 0) / v.length
      mean[k] += m; vari[k] += v.reduce((x, y) => x + (y - m) ** 2, 0) / v.length
      raw[k] += q.opts[a].s[k] || 0
    }
  })
  return keys.map(k => {
    const sd = Math.sqrt(vari[k]) || 1
    const z = (raw[k] - mean[k]) / sd + (area && PATHWAYS[k].area === area ? 0.5 : 0)
    return { k, z, raw: raw[k], pct: Math.round(100 * phi(z)) }
  }).sort((a, b) => b.z - a.z || b.raw - a.raw)
}

export function age(dob) {
  const d = new Date(dob), n = new Date()
  let a = n.getFullYear() - d.getFullYear()
  if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--
  return a
}

export function validateInfo(i, L) {
  const e = {}
  const req = L('هذا الحقل مطلوب', 'This field is required')
  if (!i.nameAr || i.nameAr.trim().split(/\s+/).length < 3) e.nameAr = L('اكتب اسمك الثلاثي على الأقل', 'Enter at least three names')
  else if (!/^[\u0600-\u06FF\s]+$/.test(i.nameAr.trim())) e.nameAr = L('اكتب الاسم بالأحرف العربية', 'Use Arabic letters')
  if (!i.nameEn || i.nameEn.trim().split(/\s+/).length < 2) e.nameEn = L('اكتب اسمك بالإنجليزية', 'Enter your name in English')
  if (!/^\d{10}$/.test(i.nid || '')) e.nid = L('الرقم الوطني 10 أرقام', 'National ID must be 10 digits')
  if (!i.dob) e.dob = req
  else {
    const a = age(i.dob)
    if (a < 18 || a > 35) e.dob = L(`عمرك ${a} — البرنامج للفئة 18–35 سنة`, `You are ${a} — the programme is for ages 18–35`)
  }
  if (!i.gender) e.gender = req
  if (!i.gov) e.gov = req
  if (!/^7[789]\d{7}$/.test(i.phone || '')) e.phone = L('رقم أردني يبدأ بـ 77 أو 78 أو 79', 'A Jordanian mobile starting 77, 78 or 79')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(i.email || '')) e.email = L('بريد إلكتروني غير صحيح', 'Invalid email')
  for (const k of ['uni', 'faculty', 'major', 'year']) if (!i[k]) e[k] = req
  if (i.uni === 'other' && !(i.uniOther || '').trim()) e.uniOther = L('اختر جامعتك من القائمة أو اكتب اسمها', 'Pick your university or type its name')
  if (i.faculty === 'other' && !(i.facultyOther || '').trim()) e.facultyOther = req
  if (!i.cv) e.cv = L('ارفع سيرتك الذاتية (صفحة واحدة تكفي)', 'Upload your CV (one page is fine)')
  if (!i.intro?.kind) e.intro = L('اختر: فيديو تعريفي أو رسالة تعريفية', 'Choose: an intro video or a cover letter')
  else if (i.intro.kind === 'video' && !i.intro.file) e.intro = L('ارفع الفيديو (دقيقة واحدة)', 'Upload your video (one minute)')
  else if (i.intro.kind === 'letter' && (i.intro.text || '').trim().length < 80) e.intro = L('اكتب 80 حرفاً على الأقل: لماذا تريد هذا البرنامج؟', 'Write at least 80 characters: why do you want this programme?')
  if (i.linkedin && !/^(https?:\/\/)?([a-z]{2,3}\.)?linkedin\.com\/in\/[^\s/?]+\/?(\?\S*)?$/i.test(i.linkedin.trim())) e.linkedin = L('رابط لينكدإن بالشكل linkedin.com/in/اسمك', 'Use the form linkedin.com/in/your-name')
  for (const k of ['github', 'portfolio']) if (i[k] && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(i[k].trim())) e[k] = L('رابط غير صحيح', 'Invalid link')
  if (!i.jordanian) e.jordanian = L('البرنامج مخصص للأردنيين', 'The programme is for Jordanian nationals')
  return e
}

// add https:// so saved links open
export const toUrl = v => !v ? '' : /^https?:\/\//i.test(v.trim()) ? v.trim() : 'https://' + v.trim()

export const YEARS = [
  ['1', 'أولى', '1st'], ['2', 'ثانية', '2nd'], ['3', 'ثالثة', '3rd'],
  ['4', 'رابعة', '4th'], ['5', 'خامسة+', '5th+'], ['grad', 'خريج/ة', 'Graduate'],
]

export const AREAS = {
  biz: ['تكنولوجيا الأعمال', 'Business Technology'],
  comp: ['الحوسبة والمعلوماتية', 'Computing & Informatics'],
  eng: ['الهندسة', 'Engineering'],
}

// what the selection team can send an application back for; `page` is the application screen to open
export const UPDATE_FIELDS = [
  ['id', 'صورة الهوية', 'ID photo', 'scan'],
  ['personal', 'البيانات الشخصية', 'Personal details', 'about'],
  ['contact', 'الهاتف والبريد', 'Phone and email', 'contact'],
  ['study', 'بيانات الدراسة', 'Study details', 'study'],
  ['cv', 'السيرة الذاتية', 'CV', 'docs'],
  ['links', 'LinkedIn وGitHub ومعرض الأعمال', 'LinkedIn, GitHub, portfolio', 'docs'],
  ['certs', 'الشهادات', 'Certificates', 'docs'],
  ['intro', 'الفيديو أو الرسالة التعريفية', 'Intro video or cover letter', 'docs'],
]
