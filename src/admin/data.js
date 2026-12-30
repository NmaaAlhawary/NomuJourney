// Data layer for the selection + ambassador dashboards.
// Real applications and all staff work live in Postgres behind the FastAPI backend. The dashboard loads
// everything once (loadAdmin) into `cache` and reads from it synchronously; every change updates the cache
// at once and is sent to the API in the background. A seeded set of EXAMPLE applicants (clearly labelled)
// is generated here so the workflow can be shown — staff actions on them are stored in the database too.
import { PATHWAYS, QUIZ, setQuiz } from '../data.js'
import { rankPathways } from '../store.jsx'
import { api, send, getToken } from '../api.js'

export const cache = { apps: [], decisions: {}, notes: {}, ratings: {}, tags: {}, log: [], inbox: {}, settings: {}, staff: [], templates: {}, me: null }
const tok = () => getToken('staff')
const nowIso = () => new Date().toISOString()

export async function loadAdmin() {
  const b = await api('/admin/bootstrap', { token: tok() })
  Object.assign(cache, {
    apps: b.applications, decisions: b.decisions, notes: b.notes, ratings: b.ratings, tags: b.tags, log: b.log,
    inbox: b.inbox, settings: b.settings || {}, staff: b.staff, templates: b.templates || {}, me: b.me,
  })
  setAmbassadors(b.ambassadors)
  setQuiz(b.quiz)
}

// reviewer tags: [id, ar, en, colour]
export const TAG_LIST = [
  ['strong', 'قوي', 'Strong', '#1F9D55'], ['follow', 'متابعة', 'Follow up', '#3E5BD8'], ['priority', 'أولوية', 'Priority', '#C8102E'],
  ['docs', 'تحقق من المستندات', 'Check documents', '#E59E16'], ['call', 'اتصل به', 'Call them', '#7A3FD1'],
]

// ---------- settings (editable in the dashboard) ----------
export const DEFAULT_SETTINGS = {
  seatsPerUni: 350, acceptAt: 68, waitlistAt: 52, slaDays: 10,
  opens: '2027-01-10', closes: '2027-02-15', showDemo: true,
  // applications we aim for from each southern governorate (map on the overview)
  reach: { karak: 120, tafilah: 70, maan: 60 },
}
// the team list comes from the staff table; everything else from the 'settings' row
export const getSettings = () => ({ ...DEFAULT_SETTINGS, ...cache.settings, team: cache.staff })
export async function saveSettings(patch) {
  const { team, ...rest } = patch
  if (team) cache.staff = await api('/admin/staff', { method: 'PUT', token: tok(), body: team })
  cache.settings = { ...cache.settings, ...rest }
  await api('/admin/settings', { method: 'PUT', token: tok(), body: cache.settings })
  logLocal('settings', null, Object.keys(patch).join(', '))
}
export const SEATS_PER_UNI = 350
export const UNI_PREFIX = { ttu: 'TTU', mutah: 'MUT', ahu: 'AHU' }
// example ambassadors: one named student per code (fixed, so names never change between visits)
const AMB_F_AR = ['ريم', 'جود', 'لمى', 'سلمى', 'غدير', 'ديما', 'رغد', 'هيا', 'ألاء', 'ياسمين', 'روان', 'لين', 'حلا', 'تالا', 'نادين']
const AMB_F_EN = ['Reem', 'Joud', 'Lama', 'Salma', 'Ghadeer', 'Dima', 'Raghad', 'Haya', 'Alaa', 'Yasmeen', 'Rawan', 'Leen', 'Hala', 'Tala', 'Nadeen']
const AMB_M_AR = ['طارق', 'فارس', 'نزار', 'رامي', 'وسيم', 'آدم', 'كرم', 'إياد', 'مالك', 'عدي', 'هاشم', 'جهاد', 'أيمن', 'منذر', 'شادي']
const AMB_M_EN = ['Tareq', 'Fares', 'Nizar', 'Rami', 'Waseem', 'Adam', 'Karam', 'Iyad', 'Malek', 'Odai', 'Hashem', 'Jihad', 'Ayman', 'Munther', 'Shadi']
const AMB_L_AR = ['الزعبي', 'البطاينة', 'الشرع', 'العجارمة', 'الكركي', 'المعايطة', 'الفايز', 'الدعجة', 'الحمايدة', 'الطويسي', 'الربيحات', 'الشوبكي', 'القضاة']
const AMB_L_EN = ['Zoubi', 'Btoush', 'Sharaa', 'Ajarmeh', 'Karaki', 'Maaytah', 'Fayez', 'Daajeh', 'Hamaideh', 'Twaissi', 'Rbeihat', 'Shobaki', 'Qudah']
const SEED_AMBASSADORS = Object.entries(UNI_PREFIX).flatMap(([uni, p], u) =>
  Array.from({ length: 10 }, (_, i) => {
    const n = u * 10 + i, f = n % 2 === 0, k = (n * 7) % 15, l = (n * 5 + u) % 13
    return {
      code: `${p}-${String(i + 1).padStart(2, '0')}`, uni, gender: f ? 'f' : 'm',
      nameAr: `${(f ? AMB_F_AR : AMB_M_AR)[k]} ${AMB_L_AR[l]}`, nameEn: `${(f ? AMB_F_EN : AMB_M_EN)[k]} ${AMB_L_EN[l]}`,
    }
  }))

// The real list lives in the database (add, move university, deactivate from the dashboard);
// `AMBASSADORS` is a live binding, replaced by what the API returns. The seed only shapes the example data.
export let AMBASSADORS = SEED_AMBASSADORS.map(a => ({ ...a, active: true }))
export const activeAmbassadors = () => AMBASSADORS.filter(a => a.active !== false)
export function setAmbassadors(list) { if (Array.isArray(list) && list.length) AMBASSADORS = list }
export async function addAmbassador(body) {
  const a = await api('/admin/ambassadors', { method: 'POST', token: tok(), body })
  AMBASSADORS = [...AMBASSADORS, a]; logLocal('ambassador', null, `added ${a.code}`)
  return a
}
export async function updateAmbassador(code, patch) {
  const a = await api(`/admin/ambassadors/${encodeURIComponent(code)}`, { method: 'PATCH', token: tok(), body: patch })
  AMBASSADORS = AMBASSADORS.map(x => x.code === code ? a : x)
  return a
}

// ---------- streaks: consecutive days with at least one referral or reminder ----------
// The streak stays alive through today: a run that ended yesterday still counts until midnight.
export const STREAK_GOALS = [3, 7, 14, 30]
export function streak(days) {
  const set = new Set(days.filter(Boolean))
  const day = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10)
  const from = set.has(day(0)) ? 0 : set.has(day(1)) ? 1 : -1
  let current = 0
  if (from >= 0) while (set.has(day(from + current))) current++
  let best = 0, run = 0, prev = null
  for (const d of [...set].sort()) { run = prev && (new Date(d) - new Date(prev)) / 864e5 === 1 ? run + 1 : 1; best = Math.max(best, run); prev = d }
  const next = STREAK_GOALS.find(g => g > current) || null
  return { current, best, today: set.has(day(0)), next, last14: Array.from({ length: 14 }, (_, i) => ({ d: day(13 - i), on: set.has(day(13 - i)) })) }
}

// ---------- seeded example applicants ----------
function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const F_AR = ['لينا', 'سارة', 'رنا', 'دانا', 'هبة', 'نور', 'رزان', 'آية', 'مرام', 'تسنيم', 'بيان', 'شهد', 'ملك', 'رهف', 'جنى']
const F_EN = ['Lina', 'Sara', 'Rana', 'Dana', 'Heba', 'Noor', 'Razan', 'Aya', 'Maram', 'Tasneem', 'Bayan', 'Shahd', 'Malak', 'Rahaf', 'Jana']
const M_AR = ['عمر', 'يزن', 'حمزة', 'علي', 'محمد', 'أحمد', 'زيد', 'خالد', 'ليث', 'معاذ', 'سيف', 'مهند', 'باسل', 'أنس', 'قصي']
const M_EN = ['Omar', 'Yazan', 'Hamza', 'Ali', 'Mohammad', 'Ahmad', 'Zaid', 'Khaled', 'Laith', 'Muath', 'Saif', 'Mohannad', 'Basel', 'Anas', 'Qusai']
const LAST_AR = ['الطراونة', 'المجالي', 'الحويطات', 'العمري', 'القرالة', 'السعودي', 'الخصاونة', 'النوايسة', 'الرواشدة', 'الصرايرة', 'العساسفة', 'الحجايا']
const LAST_EN = ['Tarawneh', 'Majali', 'Huwaitat', 'Omari', 'Qaralleh', 'Saudi', 'Khasawneh', 'Nawaiseh', 'Rawashdeh', 'Sarayreh', 'Asasfeh', 'Hajaya']
const GOVS = ['karak', 'karak', 'tafilah', 'tafilah', 'maan', 'maan', 'aqaba', 'amman', 'madaba']
const UNIS = ['ttu', 'ttu', 'mutah', 'mutah', 'mutah', 'ahu', 'ahu']
const FACS = ['eng', 'eng', 'it', 'it', 'biz', 'sci', 'arts']
const YEARS = ['3', '4', '4', '5', 'grad', 'grad']

let _demo
export const resetDemo = () => { _demo = null }
export function demoApplicants() {
  if (_demo) return _demo
  const r = rng(2026)
  const pick = a => a[Math.floor(r() * a.length)]
  const out = []
  for (let n = 0; n < 186; n++) {
    const f = r() < 0.55
    const fi = Math.floor(r() * 15), li = Math.floor(r() * 12)
    const uni = pick(UNIS)
    const answers = QUIZ.map((q, i) => {
      const w = q.opts.map((_, j) => i === 4 ? (j === 1 ? 9 : 1) : 1 + ((i * 3 + j * 5) % 4))
      let x = r() * w.reduce((a, b) => a + b, 0), j = 0
      while (j < w.length - 1 && (x -= w[j]) > 0) j++
      return j
    })
    const faculty = pick(FACS)
    const ranked = rankPathways(answers, faculty)
    const chosen = r() < 0.75 ? ranked[0].k : pick(Object.keys(PATHWAYS))
    const amb = SEED_AMBASSADORS.filter(a => a.uni === uni)
    const day = Math.floor(r() * 9) // days since applying
    const sprint = Math.min(7, Math.max(0, Math.round(Math.min(day, 7) * (0.35 + r() * 0.75))))
    out.push({
      id: `D${String(n + 1).padStart(3, '0')}`, demo: true,
      ref: `NOMU-26-${(n * 7919 + 10007).toString(36).toUpperCase().slice(-5)}`,
      submittedAt: new Date(Date.now() - day * 864e5 - r() * 864e5).toISOString(),
      info: {
        nameAr: `${(f ? F_AR : M_AR)[fi]} ${LAST_AR[li]}`, nameEn: `${(f ? F_EN : M_EN)[fi]} ${LAST_EN[li]}`,
        nid: `${f ? 2 : 9}${String(Math.floor(r() * 1e9)).padStart(9, '0')}`, gender: f ? 'f' : 'm',
        email: `${(f ? F_EN : M_EN)[fi].toLowerCase()}.${LAST_EN[li].toLowerCase()}${n}@example.com`,
        uni, faculty, year: pick(YEARS), gov: pick(GOVS), phone: `7${pick(['7', '8', '9'])}${String(Math.floor(r() * 1e7)).padStart(7, '0')}`,
        referral: r() < 0.72 ? pick(amb).code : '',
        // example documents/profiles — placeholders only, never links to real people
        cv: { name: `CV-${(f ? F_EN : M_EN)[fi]}-${LAST_EN[li]}.pdf`, size: Math.round(90e3 + r() * 600e3), example: true },
        linkedin: r() < 0.62 ? `linkedin.com/in/${(f ? F_EN : M_EN)[fi].toLowerCase()}-${LAST_EN[li].toLowerCase()}-example` : '',
        github: faculty === 'it' || faculty === 'eng' ? (r() < 0.45 ? `github.com/${(f ? F_EN : M_EN)[fi].toLowerCase()}${n}` : '') : '',
        certs: Array.from({ length: Math.floor(r() * 3) }, (_, k) => ({ name: ['Coursera-Python.pdf', 'Google-Data-Analytics.pdf', 'ICDL.pdf', 'Udemy-React.pdf', 'Cisco-CCNA.pdf'][(n + k) % 5], size: 2e5, example: true })),
      },
      quiz: { answers, suggested: ranked.slice(0, 2) },
      pathway: chosen,
      sprint, lastActive: Math.min(day, Math.floor(r() * 4)),
      motivation: Math.round(40 + r() * 55),
      submission: demoSubmission(n, day),
      flag: r() < 0.035 ? 'dup' : r() < 0.05 ? 'copied' : null,
    })
  }
  // no video or letter yet → nothing to judge motivation on
  return (_demo = out.map(a => a.submission ? a : { ...a, motivation: null }))
}

// Every applicant sends ONE of: a one-minute intro video or a short cover letter (statement of intent).
// Separate seed so the rest of the example data stays the same.
const LETTERS = [
  ['أعيش في الكرك وأحلم بالعمل في التقنية دون أن أترك مدينتي. أريد هذا المسار لأنه يعطيني مهارة حقيقية أستطيع العمل بها عن بُعد، وأنا مستعد لساعات التدريب كلها.', 'I live in Karak and want a tech career without leaving my city. This pathway gives me a real skill I can work with remotely, and I am ready for every training hour.'],
  ['جرّبت تعلّم البرمجة وحدي من يوتيوب وتوقفت أكثر من مرة. أحتاج برنامجاً منظماً وزملاء يكملون معي، وأعدكم أن أكمل الأيام السبعة وما بعدها.', 'I tried learning to code alone from YouTube and stopped more than once. I need a structured programme and peers who keep going with me — I promise to finish the seven days and beyond.'],
  ['أنا في سنتي الأخيرة ولا أعرف بعد أين أبدأ. أحب حل المشكلات وأريد أن أفهم كيف تُبنى الأنظمة.', 'I am in my final year and still don’t know where to start. I like solving problems and want to understand how systems are built.'],
  ['أريد أن أكون أول من يعمل في هذا المجال في عائلتي، وأن أعود لأعلّم طلاب مدرستي ما تعلمته.', 'I want to be the first in my family to work in this field, and to go back and teach the students at my old school what I learn.'],
  ['سمعت عن البرنامج من صديق وأحببت فكرته.', 'I heard about the programme from a friend and liked the idea.'],
]
function demoSubmission(n, day) {
  const r = rng(9000 + n)
  if (r() < 0.2 || day === 0) return null
  const at = new Date(Date.now() - Math.floor(r() * day) * 864e5).toISOString()
  return r() < 0.55 ? { kind: 'video', secs: 40 + Math.floor(r() * 35), at, example: true }
    : { kind: 'letter', text: LETTERS[Math.floor(r() * LETTERS.length)], at, example: true }
}

// ---------- real applications (from the API) ----------
export function realApplicants() {
  return cache.apps.map(a => ({ ...a, demo: false, motivation: null, flag: null }))
}

// ---------- rubric (from the design document) ----------
// Commitment 30 · Motivation 25 · Pathway fit 20 · Career need 15 · Programme priorities 10
export function score(a) {
  const fitPct = (rankPathways(a.quiz?.answers || [], a.info.faculty).find(x => x.k === a.pathway) || { pct: 50 }).pct
  const careerByYear = { grad: 15, 5: 13, 4: 12, 3: 7, 2: 4, 1: 3 }
  const parts = {
    commitment: Math.round((a.sprint / 7) * 30),
    // the team's rating (1–5) replaces the AI estimate once someone has watched/read it
    motivation: a.rating ? Math.round((a.rating.v / 5) * 25) : a.motivation == null ? 0 : Math.round((a.motivation / 100) * 25),
    fit: Math.round((Math.min(100, fitPct) / 100) * 20),
    career: careerByYear[a.info.year] ?? 6,
    priorities: (a.info.gender === 'f' ? 5 : 0) + (['karak', 'tafilah', 'maan'].includes(a.info.gov) ? 5 : 0),
  }
  const total = Object.values(parts).reduce((s, v) => s + v, 0)
  const { acceptAt: A, waitlistAt: W } = getSettings()
  let suggest = total >= A ? 'accept' : total >= W ? 'waitlist' : 'notnow'
  // the team reviews every flag and every borderline case (design doc, p.11)
  if (a.flag || (total >= A - 4 && total < A) || (total >= W - 3 && total < W)) suggest = 'review'
  return { parts, total, suggest, fitPct }
}

export function allApplicants() {
  const { decisions: dec, notes, ratings: rt, tags } = cache
  const { showDemo } = getSettings()
  const base = [...realApplicants(), ...(showDemo ? demoApplicants() : [])]
  const checks = fraudChecks(base)
  return base.map(a => {
    const c = checks[a.id] || []
    const flag = a.flag || (c.some(x => x.type === 'letter') ? 'copied' : c.length ? 'dup' : null)
    return { ...a, rating: rt[a.id] || null, checks: c, flag }
  }).map(a => ({
    ...a, s: score(a), decision: dec[a.id] || null, notes: notes[a.id] || [], tags: tags[a.id] || [],
    waiting: Math.floor((Date.now() - new Date(a.submittedAt)) / 864e5),
  }))
}

// ---------- who is signed in ----------
export const staff = () => cache.me?.email || (() => { try { return sessionStorage.getItem('nomu-admin-session') || '' } catch { return '' } })()
export const myRole = () => cache.me?.role || 'viewer'

// ---------- activity log ----------
// the server writes the log for every change; logLocal mirrors it so the screen updates without a reload
function logLocal(type, id, detail = '') {
  cache.log.unshift({ type, id, detail, by: staff(), at: nowIso() })
  cache.log = cache.log.slice(0, 500)
}
// events that only the browser knows about (a WhatsApp chat opened, an email drafted)
export function logEvent(type, id, detail = '') {
  logLocal(type, id, detail)
  send('/admin/log', { method: 'POST', token: tok(), body: { type, id, detail } }).catch(() => {})
}
export const getLog = () => cache.log

export function saveDecision(id, decision, note = '', silent, fields) {
  if (decision) cache.decisions[id] = { decision, note, ...(fields ? { fields } : {}), by: staff(), at: nowIso() }
  else delete cache.decisions[id]
  if (!silent) logLocal(decision ? 'decision' : 'clear', id, decision || '')
  send(`/admin/decisions/${encodeURIComponent(id)}`, { method: 'PUT', token: tok(), body: { decision, note, fields: fields || null, silent: !!silent } }).catch(() => {})
}
export function saveDecisions(ids, decision, note = '', logType = 'bulk') {
  ids.forEach(id => { if (decision) cache.decisions[id] = { decision, note, by: staff(), at: nowIso() }; else delete cache.decisions[id] })
  logLocal(logType, null, `${decision} × ${ids.length}`)
  send('/admin/decisions/bulk', { method: 'POST', token: tok(), body: { ids, decision, note, log_type: logType } }).catch(() => {})
}

export function addNote(id, text) {
  cache.notes[id] = [...(cache.notes[id] || []), { text, by: staff(), at: nowIso() }]
  logLocal('note', id)
  send(`/admin/notes/${encodeURIComponent(id)}`, { method: 'POST', token: tok(), body: { text } }).catch(() => {})
}

// ---------- duplicate & fraud checks ----------
// Same national ID, phone or email on two applications, or the same cover letter word for word.
// Example letters are shared templates, so only real letters are compared.
export function fraudChecks(list) {
  const norm = { nid: v => String(v || '').replace(/\D/g, ''), phone: v => String(v || '').replace(/\D/g, '').slice(-9), email: v => String(v || '').trim().toLowerCase() }
  const out = {}
  const add = (type, ids) => ids.forEach(id => (out[id] ||= []).push({ type, with: ids.filter(x => x !== id) }))
  for (const k of ['nid', 'phone', 'email']) {
    const by = {}
    list.forEach(a => { const v = norm[k](a.info[k]); if (v.length >= 6) (by[v] ||= []).push(a.id) })
    Object.values(by).filter(ids => ids.length > 1).forEach(ids => add(k, ids))
  }
  const letters = {}
  list.forEach(a => {
    const t = a.submission?.kind === 'letter' && !a.submission.example && String(a.submission.text?.[0] || a.submission.text || '').replace(/\s+/g, ' ').trim()
    if (t && t.length > 40) (letters[t] ||= []).push(a.id)
  })
  Object.values(letters).filter(ids => ids.length > 1).forEach(ids => add('letter', ids))
  return out
}

export function saveTags(id, list) {
  if (list.length) cache.tags[id] = list; else delete cache.tags[id]
  logLocal('tag', id, list.join(', '))
  send(`/admin/tags/${encodeURIComponent(id)}`, { method: 'PUT', token: tok(), body: { tags: list } }).catch(() => {})
}
export function bulkTag(ids, tag) {
  ids.forEach(id => { const t = new Set(cache.tags[id] || []); t.add(tag); cache.tags[id] = [...t] })
  logLocal('tag', null, `${tag} × ${ids.length}`)
  send('/admin/tags/bulk', { method: 'POST', token: tok(), body: { ids, tag } }).catch(() => {})
}

// team rating of the intro video / cover letter: 1–5, or null to clear
export function saveRating(id, v) {
  if (v) cache.ratings[id] = { v, by: staff(), at: nowIso() }; else delete cache.ratings[id]
  logLocal('rating', id, v ? `${v}/5` : '')
  send(`/admin/ratings/${encodeURIComponent(id)}`, { method: 'PUT', token: tok(), body: { v: v || null } }).catch(() => {})
}

// ---------- system messages (in-app inbox, keyed by application reference) ----------
// The selection team sends here (ambassadors through their own endpoint); the applicant reads them on the status page.
export function sendSystemMessage(list) {
  const at = nowIso()
  list.forEach(({ ref, text }) => { (cache.inbox[ref] ||= []).push({ id: `local-${at}-${ref}`, from: 'team', by: staff(), text, at, read: false }) })
  logLocal('message', list.length === 1 ? list[0].ref : null, `system × ${list.length}`)
  return send('/admin/messages', { method: 'POST', token: tok(), body: { items: list } })
}
export const getInbox = ref => cache.inbox[ref] || []

export async function saveTemplates(t) {
  cache.templates = t
  await send('/admin/templates', { method: 'PUT', token: tok(), body: t })
}

export async function resetStaffData() {
  await api('/admin/reset', { method: 'POST', token: tok() })
  Object.assign(cache, { decisions: {}, notes: {}, ratings: {}, tags: {}, log: [], inbox: {} })
}

export function toCSV(rows) {
  const head = ['ref', 'name_ar', 'name_en', 'national_id', 'gender', 'phone', 'email', 'university', 'faculty', 'year', 'governorate', 'pathway', 'ambassador', 'cv', 'linkedin', 'github', 'portfolio', 'certificates', 'sprint_days', 'video_or_letter', 'motivation_rating', 'tags', 'checks', 'score', 'ai_suggests', 'decision', 'example_data']
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = rows.map(a => [a.ref, a.info.nameAr, a.info.nameEn, a.info.nid, a.info.gender, a.info.phone ? '+962' + a.info.phone : '', a.info.email, a.info.uni, a.info.faculty, a.info.year, a.info.gov, PATHWAYS[a.pathway].en.name, a.info.referral, a.info.cv?.name, a.info.linkedin, a.info.github, a.info.portfolio, (a.info.certs || []).map(c => c.name).join('; '), a.sprint, a.submission?.kind || '', a.rating ? `${a.rating.v}/5` : '', (a.tags || []).join('; '), (a.checks || []).map(c => c.type).join('; '), a.s.total, a.s.suggest, a.decision?.decision || '', a.demo ? 'yes' : 'no'].map(esc).join(','))
  return '﻿' + [head.join(','), ...lines].join('\n')
}

// applicant side: reference + national ID → application, decision and system messages (from the API).
// Example applicants are generated in the browser, so their record comes from here and only staff data from the server.
export async function lookupStatus(ref, nid) {
  const demo = demoApplicants().find(x => x.ref === ref && x.info.nid === nid)
  const r = await api('/status', { method: 'POST', body: { ref, nid, demo_id: demo?.id || null } })
  return { rec: r.application || { ...demo, nid: demo.info.nid }, decision: r.decision, inbox: r.messages, token: r.token, demo: !!demo }
}

