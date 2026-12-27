// Data layer for the selection + ambassador dashboards.
// No backend yet: real applications come from this browser's localStorage, and a seeded set of
// EXAMPLE applicants (clearly labelled in the UI) fills the dashboards so the workflow can be shown.
import { PATHWAYS, QUIZ } from '../data.js'
import { rankPathways, readJSON, writeJSON, SUBMITTED } from '../store.jsx'

export const DECISIONS = 'nomu-decisions-v1'
export const SEATS_PER_UNI = 350
export const UNI_PREFIX = { ttu: 'TTU', mutah: 'MUT', ahu: 'AHU' }
export const AMBASSADORS = Object.entries(UNI_PREFIX).flatMap(([uni, p]) =>
  Array.from({ length: 10 }, (_, i) => ({ code: `${p}-${String(i + 1).padStart(2, '0')}`, uni })))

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
export function demoApplicants() {
  if (_demo) return _demo
  const r = rng(2026)
  const pick = a => a[Math.floor(r() * a.length)]
  const out = []
  for (let n = 0; n < 186; n++) {
    const f = r() < 0.55
    const fi = Math.floor(r() * 15), li = Math.floor(r() * 12)
    const uni = pick(UNIS)
    const answers = QUIZ.map(() => Math.floor(r() * 4))
    const faculty = pick(FACS)
    const ranked = rankPathways(answers, faculty)
    const chosen = r() < 0.75 ? ranked[0].k : pick(Object.keys(PATHWAYS))
    const amb = AMBASSADORS.filter(a => a.uni === uni)
    const day = Math.floor(r() * 9) // days since applying
    const sprint = Math.min(7, Math.max(0, Math.round(Math.min(day, 7) * (0.35 + r() * 0.75))))
    out.push({
      id: `D${String(n + 1).padStart(3, '0')}`, demo: true,
      ref: `NOMU-26-${(n * 7919 + 10007).toString(36).toUpperCase().slice(-5)}`,
      submittedAt: new Date(Date.now() - day * 864e5 - r() * 864e5).toISOString(),
      info: {
        nameAr: `${(f ? F_AR : M_AR)[fi]} ${LAST_AR[li]}`, nameEn: `${(f ? F_EN : M_EN)[fi]} ${LAST_EN[li]}`,
        nid: `${f ? 2 : 9}${String(Math.floor(r() * 1e9)).padStart(9, '0')}`, gender: f ? 'f' : 'm',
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
      flag: r() < 0.035 ? 'dup' : r() < 0.05 ? 'copied' : null,
    })
  }
  return (_demo = out)
}

// ---------- real applications from this device ----------
export function realApplicants() {
  return (readJSON(SUBMITTED) || []).map((a, i) => ({
    ...a, id: `R${i + 1}`, demo: false, sprint: 0, lastActive: 0, motivation: null, flag: null,
  }))
}

// ---------- rubric (from the design document) ----------
// Commitment 30 · Motivation 25 · Pathway fit 20 · Career need 15 · Programme priorities 10
export function score(a) {
  const fitPct = (rankPathways(a.quiz?.answers || [], a.info.faculty).find(x => x.k === a.pathway) || { pct: 50 }).pct
  const careerByYear = { grad: 15, 5: 13, 4: 12, 3: 7, 2: 4, 1: 3 }
  const parts = {
    commitment: Math.round((a.sprint / 7) * 30),
    motivation: a.motivation == null ? 0 : Math.round((a.motivation / 100) * 25),
    fit: Math.round((Math.min(100, fitPct) / 100) * 20),
    career: careerByYear[a.info.year] ?? 6,
    priorities: (a.info.gender === 'f' ? 5 : 0) + (['karak', 'tafilah', 'maan'].includes(a.info.gov) ? 5 : 0),
  }
  const total = Object.values(parts).reduce((s, v) => s + v, 0)
  let suggest = total >= 68 ? 'accept' : total >= 52 ? 'waitlist' : 'notnow'
  // the team reviews every flag and every borderline case (design doc, p.11)
  if (a.flag || (total >= 64 && total < 68) || (total >= 49 && total < 52)) suggest = 'review'
  return { parts, total, suggest, fitPct }
}

export function allApplicants() {
  const dec = readJSON(DECISIONS) || {}
  return [...realApplicants(), ...demoApplicants()].map(a => ({ ...a, s: score(a), decision: dec[a.id] || null }))
}

export function saveDecision(id, decision, note = '') {
  const dec = readJSON(DECISIONS) || {}
  if (decision) dec[id] = { decision, note, at: new Date().toISOString() }
  else delete dec[id]
  writeJSON(DECISIONS, dec)
}

export function toCSV(rows) {
  const head = ['ref', 'name_ar', 'name_en', 'national_id', 'gender', 'university', 'faculty', 'year', 'governorate', 'pathway', 'ambassador', 'cv', 'linkedin', 'github', 'portfolio', 'certificates', 'sprint_days', 'score', 'ai_suggests', 'decision', 'example_data']
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = rows.map(a => [a.ref, a.info.nameAr, a.info.nameEn, a.info.nid, a.info.gender, a.info.uni, a.info.faculty, a.info.year, a.info.gov, PATHWAYS[a.pathway].en.name, a.info.referral, a.info.cv?.name, a.info.linkedin, a.info.github, a.info.portfolio, (a.info.certs || []).map(c => c.name).join('; '), a.sprint, a.s.total, a.s.suggest, a.decision?.decision || '', a.demo ? 'yes' : 'no'].map(esc).join(','))
  return '﻿' + [head.join(','), ...lines].join('\n')
}
