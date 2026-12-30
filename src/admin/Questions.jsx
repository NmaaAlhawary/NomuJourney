import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ListChecks, Pencil, Trash2, Plus, ArrowUp, ArrowDown, RotateCcw, Save, X, CircleCheck, CircleAlert, CircleMinus, Info, Users, Shuffle, GitFork, Target } from 'lucide-react'
import { Kpi, Bars } from './Shell.jsx'
import { useApp, rankPathways } from '../store.jsx'
import { PATHWAYS, QUIZ, QUIZ_DEFAULT, saveQuiz, quizEdited } from '../data.js'
import { logEvent, resetDemo } from './data.js'
import Icon, { ICON_NAMES } from '../icons.jsx'

const KEYS = Object.keys(PATHWAYS)
const AREA_COLOR = { biz: '#6D62A8', comp: '#E59E16', eng: '#22A086' }

// How much a question tells us. Three plain signals, each 0–100:
//  spread     — do applicants actually split across the options? (normalised entropy of the answers)
//  separation — do the options point to different pathways? (1 − average overlap between option score vectors)
//  match      — does the answer agree with the pathway the applicant finally chose? (vs. picking an option at random)
function analyse(q, i, rows) {
  const k = q.opts.length
  const answered = rows.filter(a => { const x = a.quiz?.answers?.[i]; return x != null && x < k })
  const n = answered.length
  const counts = q.opts.map((_, j) => answered.filter(a => a.quiz.answers[i] === j).length)
  const dist = counts.map(c => (n ? c / n : 0))
  const H = -dist.reduce((s, p) => s + (p > 0 ? p * Math.log(p) : 0), 0)
  const spread = n && k > 1 ? Math.round((H / Math.log(k)) * 100) : 0
  const vec = o => KEYS.map(p => o.s?.[p] || 0)
  const cos = (a, b) => { const d = a.reduce((s, x, t) => s + x * b[t], 0), m = Math.hypot(...a) * Math.hypot(...b); return m ? d / m : 0 }
  let sum = 0, pairs = 0
  for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) { sum += cos(vec(q.opts[a]), vec(q.opts[b])); pairs++ }
  const separation = pairs ? Math.round((1 - sum / pairs) * 100) : 0
  const reach = new Set(q.opts.flatMap(o => Object.keys(o.s || {}).filter(p => o.s[p] > 0))).size
  const hit = a => (q.opts[a.quiz.answers[i]].s?.[a.pathway] || 0) > 0
  const base = a => q.opts.filter(o => (o.s?.[a.pathway] || 0) > 0).length / k
  const hits = answered.filter(hit).length, exp = answered.reduce((s, a) => s + base(a), 0)
  const lift = exp ? hits / exp : 0
  const match = Math.round(Math.min(1, lift / 2) * 100)
  const top = Math.max(0, ...dist)
  const why = []
  if (n && top >= 0.6) why.push(['bad', `${Math.round(top * 100)}%`, 'top'])
  else if (n && spread < 60) why.push(['bad', `${spread}%`, 'spread'])
  if (separation < 45) why.push(['bad', `${separation}%`, 'sep'])
  if (reach < 4) why.push(['bad', reach, 'reach'])
  if (n >= 20 && lift < 1.1) why.push(['bad', lift.toFixed(1), 'lift'])
  if (spread >= 80 && n) why.push(['ok', `${spread}%`, 'spreadOk'])
  if (separation >= 70) why.push(['ok', `${separation}%`, 'sepOk'])
  if (n >= 20 && lift >= 1.5) why.push(['ok', lift.toFixed(1), 'liftOk'])
  const bad = why.filter(w => w[0] === 'bad').length
  const verdict = !n && separation >= 55 ? 'new' : bad === 0 ? 'good' : bad === 1 ? 'mid' : 'weak'
  return { n, counts, dist, spread, separation, reach, lift, match, verdict, why }
}

export default function Questions({ rows }) {
  const { L, pw } = useApp()
  const [quiz, setQuiz] = useState(QUIZ)
  const [editing, setEditing] = useState(null) // index being edited, or 'new'
  const [ver, setVer] = useState(0)
  const stats = useMemo(() => quiz.map((q, i) => analyse(q, i, rows)), [quiz, rows])
  const took = rows.filter(a => a.quiz?.answers?.some(x => x != null)).length
  const good = stats.filter(s => s.verdict === 'good').length

  const commit = (next, what) => {
    saveQuiz(next); resetDemo(); setQuiz(next); setVer(v => v + 1); logEvent('questions', null, what)
  }
  const move = (i, d) => { const q = [...quiz]; [q[i], q[i + d]] = [q[i + d], q[i]]; commit(q, `move ${i + 1}→${i + 1 + d}`) }
  const remove = i => { if (confirm(L('حذف هذا السؤال؟', 'Delete this question?'))) commit(quiz.filter((_, k) => k !== i), `delete ${i + 1}`) }
  const reset = () => { if (confirm(L('استعادة الأسئلة الأصلية؟ ستُحذف كل التعديلات.', 'Restore the original questions? All edits will be lost.'))) { saveQuiz(null); resetDemo(); setQuiz(QUIZ_DEFAULT); setVer(v => v + 1); logEvent('questions', null, 'reset') } }

  // pathway balance: the most points each pathway can collect across the whole quiz, and who it ends up suggested to
  const reachable = KEYS.map(k => ({ k, max: quiz.reduce((s, q) => s + Math.max(0, ...q.opts.map(o => o.s?.[k] || 0)), 0) }))
  const firsts = useMemo(() => {
    const c = Object.fromEntries(KEYS.map(k => [k, 0]))
    rows.forEach(a => { if (a.quiz?.answers?.some(x => x != null)) c[rankPathways(a.quiz.answers, a.info.faculty)[0].k]++ })
    return c
  }, [rows, ver]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="dash-head row">
        <div><h1>{L('أسئلة الاهتمام', 'Interest questions')}</h1><p>{L('ما يجيب عنه المتقدمون، ومدى فائدة كل سؤال في اقتراح المسار — وعدّلها بسهولة', 'What applicants answer, how useful each question is for suggesting a pathway — and edit them easily')}</p></div>
        <div className="q-head-actions">
          {quizEdited() && <button className="btn btn-ghost btn-sm" onClick={reset}><RotateCcw size={16} /> {L('الأسئلة الأصلية', 'Restore original')}</button>}
          <button className="btn btn-primary btn-sm" onClick={() => setEditing('new')}><Plus size={16} /> {L('سؤال جديد', 'New question')}</button>
        </div>
      </div>

      <div className="kpis">
        <Kpi icon={<ListChecks size={20} />} value={quiz.length} label={L('سؤال في الاختبار', 'questions in the quiz')} />
        <Kpi icon={<Users size={20} />} value={`${rows.length ? Math.round((took / rows.length) * 100) : 0}%`} label={L('أجابوا عن الأسئلة', 'answered the quiz')} />
        <Kpi icon={<CircleCheck size={20} />} value={`${good}/${quiz.length}`} label={L('أسئلة مفيدة', 'useful questions')} tone="ok" />
        <Kpi icon={<CircleAlert size={20} />} value={stats.filter(s => s.verdict === 'weak').length} label={L('بحاجة لتحسين', 'need work')} tone="warn" />
      </div>

      <section className="q-legend2" aria-label={L('كيف نقيس الفائدة', 'How usefulness is measured')}>
        <h3><Info size={16} /> {L('كيف نقيس فائدة كل سؤال', 'How we measure each question')}</h3>
        <div className="ql-items">
          <div className="ql"><span className="ql-ic"><Shuffle size={18} /></span><div><b>{L('التوزيع', 'Spread')}</b><small>{L('هل تتوزع الإجابات على الخيارات؟', 'Do answers split across the options?')}</small></div></div>
          <div className="ql"><span className="ql-ic"><GitFork size={18} /></span><div><b>{L('التمييز', 'Separation')}</b><small>{L('هل يشير كل خيار لمسارات مختلفة؟', 'Does each option point to different pathways?')}</small></div></div>
          <div className="ql"><span className="ql-ic"><Target size={18} /></span><div><b>{L('التوافق', 'Match')}</b><small>{L('هل تتفق الإجابة مع المسار الذي اختاره المتقدم؟', 'Does the answer agree with the pathway chosen?')}</small></div></div>
        </div>
      </section>

      {editing === 'new' && <Editor q={{ ar: '', en: '', opts: [blankOpt(), blankOpt()] }} onCancel={() => setEditing(null)} onSave={q => { commit([...quiz, q], 'add'); setEditing(null) }} />}

      <div className="q-list">
        {quiz.map((q, i) => editing === i
          ? <Editor key={i} q={q} n={i + 1} onCancel={() => setEditing(null)} onSave={nq => { commit(quiz.map((x, k) => (k === i ? nq : x)), `edit ${i + 1}`); setEditing(null) }} />
          : <QCard key={i} q={q} i={i} st={stats[i]} last={i === quiz.length - 1} onEdit={() => setEditing(i)} onMove={d => move(i, d)} onDelete={() => remove(i)} />)}
      </div>

      <div className="dgrid">
        <section className="dcard">
          <div className="dcard-head"><h3>{L('النقاط الممكنة لكل مسار', 'Points each pathway can reach')}</h3></div>
          <p className="dash-muted small">{L('المسار ذو النقاط القليلة يصعب اقتراحه — أضف خيارات تشير إليه.', 'A pathway with few points is hard to suggest — add options that point to it.')}</p>
          <Bars rows={reachable.sort((a, b) => b.max - a.max).map(({ k, max }) => ({ label: pw(k).name, value: max, color: AREA_COLOR[PATHWAYS[k].area], dot: true }))} />
        </section>
        <section className="dcard">
          <div className="dcard-head"><h3>{L('المسار المقترح أولاً', 'Pathway suggested first')}</h3></div>
          <p className="dash-muted small">{L('توزيع متقارب يعني أن الأسئلة لا تميل لمسار واحد.', 'An even spread means the questions do not lean to one pathway.')}</p>
          <Bars total={took} rows={KEYS.map(k => ({ label: pw(k).name, value: firsts[k], color: AREA_COLOR[PATHWAYS[k].area], dot: true })).sort((a, b) => b.value - a.value)} />
        </section>
      </div>
      <p className="dash-muted small q-note"><Info size={14} /> {L('التعديلات تُحفظ على هذا الجهاز وتُطبّق على المتقدمين الجدد. حذف سؤال أو تغيير ترتيبه يغيّر قراءة إجابات المتقدمين السابقين.', 'Edits are saved on this device and apply to new applicants. Deleting or reordering a question changes how earlier answers are read.')}</p>
    </>
  )
}

const VERDICT = {
  good: [CircleCheck, 'ok', 'مفيد', 'Useful'],
  mid: [CircleMinus, 'warn', 'متوسط', 'Fair'],
  weak: [CircleAlert, 'bad', 'ضعيف', 'Weak'],
  new: [Info, 'info', 'لا إجابات بعد', 'No answers yet'],
}
const WHY = {
  top: ['خيار واحد يأخذ {v} من الإجابات', 'one option takes {v} of answers'],
  spread: ['الإجابات متكدسة (توزيع {v})', 'answers are bunched (spread {v})'],
  sep: ['الخيارات تشير لنفس المسارات (تمييز {v})', 'options point to the same pathways (separation {v})'],
  reach: ['يصل إلى {v} مسارات فقط', 'reaches only {v} pathways'],
  lift: ['لا يتنبأ بالمسار المختار (×{v})', 'does not predict the chosen pathway (×{v})'],
  spreadOk: ['الإجابات متوزعة جيداً', 'answers are well spread'],
  sepOk: ['كل خيار يقود لمسار مختلف', 'each option leads somewhere different'],
  liftOk: ['يتنبأ بالمسار المختار ×{v}', 'predicts the chosen pathway ×{v}'],
}

function QCard({ q, i, st, last, onEdit, onMove, onDelete }) {
  const { L, pw } = useApp()
  const [VI, tone, ar, en] = VERDICT[st.verdict]
  return (
    <motion.article layout className={`q-card v-${st.verdict}`}>
      <header>
        <span className="q-num">{i + 1}</span>
        <div className="q-title"><h3>{L(q.ar, q.en)}</h3><small>{L(`${st.n} إجابة`, `${st.n} answers`)} · {L(`${q.opts.length} خيارات`, `${q.opts.length} options`)}</small></div>
        <span className={`q-verdict ${tone}`}><VI size={15} /> {L(ar, en)}</span>
        <div className="q-tools">
          <button className="icon-btn sm" disabled={i === 0} onClick={() => onMove(-1)} title={L('للأعلى', 'Move up')}><ArrowUp size={15} /></button>
          <button className="icon-btn sm" disabled={last} onClick={() => onMove(1)} title={L('للأسفل', 'Move down')}><ArrowDown size={15} /></button>
          <button className="icon-btn sm" onClick={onDelete} title={L('حذف', 'Delete')}><Trash2 size={15} /></button>
          <button className="btn btn-ghost btn-sm" onClick={onEdit}><Pencil size={14} /> {L('تعديل', 'Edit')}</button>
        </div>
      </header>

      <ul className="q-opts">
        {q.opts.map((o, j) => {
          const pct = Math.round(st.dist[j] * 100)
          return (
            <li key={j}>
              <span className="q-oic"><Icon name={o.icon} size={18} /></span>
              <div className="q-otext">
                <b>{L(o.ar, o.en)}</b>
                <span className="q-paths">{Object.entries(o.s || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
                  <em key={k} className={v >= 2 ? 'strong' : ''} style={{ '--c': AREA_COLOR[PATHWAYS[k]?.area] }}>{pw(k)?.name} +{v}</em>
                ))}</span>
              </div>
              <span className="q-bar" title={`${st.counts[j]}`}><i style={{ width: `${pct}%` }} /></span>
              <span className="q-pct"><bdi dir="ltr">{pct}%</bdi></span>
            </li>
          )
        })}
      </ul>

      <footer>
        <Meter label={L('التوزيع', 'Spread')} v={st.spread} />
        <Meter label={L('التمييز', 'Separation')} v={st.separation} />
        <Meter label={L('التوافق', 'Match')} v={st.match} />
        <span className="q-reach">{L(`يصل إلى ${st.reach} من ${KEYS.length} مسارات`, `reaches ${st.reach} of ${KEYS.length} pathways`)}</span>
      </footer>
      {st.why.length > 0 && (
        <div className="q-why">
          {st.why.map(([t, v, k]) => <span key={k} className={t}>{t === 'ok' ? <CircleCheck size={13} /> : <CircleAlert size={13} />} {L(WHY[k][0], WHY[k][1]).replace('{v}', v)}</span>)}
        </div>
      )}
    </motion.article>
  )
}

function Meter({ label, v }) {
  return (
    <span className={`q-meter ${v >= 70 ? 'hi' : v >= 45 ? 'mid' : 'lo'}`}>
      <small>{label}</small>
      <span><i style={{ width: `${v}%` }} /></span>
      <b><bdi dir="ltr">{v}%</bdi></b>
    </span>
  )
}

const blankOpt = () => ({ icon: 'Box', ar: '', en: '', s: {} })

function Editor({ q, n, onSave, onCancel }) {
  const { L, pw } = useApp()
  const [f, setF] = useState(() => JSON.parse(JSON.stringify(q)))
  const [tried, setTried] = useState(false)
  const setOpt = (j, patch) => setF(x => ({ ...x, opts: x.opts.map((o, k) => (k === j ? { ...o, ...patch } : o)) }))
  const cycle = (j, k) => {
    const v = ((f.opts[j].s?.[k] || 0) + 1) % 3
    const s = { ...f.opts[j].s }; if (v) s[k] = v; else delete s[k]
    setOpt(j, { s })
  }
  const missing = !f.ar.trim() || !f.en.trim() || f.opts.some(o => !o.ar.trim() || !o.en.trim() || !Object.keys(o.s || {}).length)
  const save = () => { setTried(true); if (!missing) onSave(f) }
  const bad = v => tried && !String(v).trim()
  return (
    <AnimatePresence>
      <motion.article className="q-card q-edit" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <header>
          <span className="q-num">{n || <Plus size={16} />}</span>
          <div className="q-title"><h3>{n ? L('تعديل السؤال', 'Edit question') : L('سؤال جديد', 'New question')}</h3><small>{L('اضغط على المسار لتغيير نقاطه: 0 ← +1 ← +2', 'Tap a pathway to change its points: 0 → +1 → +2')}</small></div>
          <button className="icon-btn sm" onClick={onCancel}><X size={16} /></button>
        </header>
        <div className="qe-row">
          <label>{L('السؤال بالعربية', 'Question (Arabic)')}<input dir="rtl" className={bad(f.ar) ? 'bad' : ''} value={f.ar} onChange={e => setF({ ...f, ar: e.target.value })} /></label>
          <label>{L('السؤال بالإنجليزية', 'Question (English)')}<input dir="ltr" className={bad(f.en) ? 'bad' : ''} value={f.en} onChange={e => setF({ ...f, en: e.target.value })} /></label>
        </div>
        <div className="qe-opts">
          {f.opts.map((o, j) => (
            <div className="qe-opt" key={j}>
              <div className="qe-opt-top">
                <IconPick value={o.icon} onChange={icon => setOpt(j, { icon })} />
                <input dir="rtl" placeholder={L('الخيار بالعربية', 'Option (Arabic)')} className={bad(o.ar) ? 'bad' : ''} value={o.ar} onChange={e => setOpt(j, { ar: e.target.value })} />
                <input dir="ltr" placeholder={L('الخيار بالإنجليزية', 'Option (English)')} className={bad(o.en) ? 'bad' : ''} value={o.en} onChange={e => setOpt(j, { en: e.target.value })} />
                <button className="icon-btn sm" disabled={f.opts.length <= 2} onClick={() => setF({ ...f, opts: f.opts.filter((_, k) => k !== j) })} title={L('حذف الخيار', 'Remove option')}><Trash2 size={15} /></button>
              </div>
              <div className={`qe-paths ${tried && !Object.keys(o.s || {}).length ? 'bad' : ''}`}>
                {KEYS.map(k => {
                  const v = o.s?.[k] || 0
                  return <button type="button" key={k} className={`v${v}`} style={{ '--c': AREA_COLOR[PATHWAYS[k].area] }} onClick={() => cycle(j, k)}>{pw(k).name}{v ? <b>+{v}</b> : null}</button>
                })}
              </div>
            </div>
          ))}
          {f.opts.length < 6 && <button className="qe-add" onClick={() => setF({ ...f, opts: [...f.opts, blankOpt()] })}><Plus size={16} /> {L('إضافة خيار', 'Add option')}</button>}
        </div>
        {tried && missing && <p className="qe-err"><CircleAlert size={15} /> {L('أكمل نص السؤال والخيارات باللغتين، واختر مساراً واحداً على الأقل لكل خيار.', 'Fill in the question and options in both languages, and give every option at least one pathway.')}</p>}
        <div className="qe-actions">
          <button className="text-btn" onClick={onCancel}>{L('إلغاء', 'Cancel')}</button>
          <button className="btn btn-primary" onClick={save}><Save size={16} /> {L('حفظ السؤال', 'Save question')}</button>
        </div>
      </motion.article>
    </AnimatePresence>
  )
}

function IconPick({ value, onChange }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="qe-icon">
      <button type="button" className="q-oic" onClick={() => setOpen(o => !o)}><Icon name={value} size={18} /></button>
      {open && (
        <span className="qe-icons" onMouseLeave={() => setOpen(false)}>
          {ICON_NAMES.map(n => <button type="button" key={n} className={n === value ? 'on' : ''} onClick={() => { onChange(n); setOpen(false) }} title={n}><Icon name={n} size={18} /></button>)}
        </span>
      )}
    </span>
  )
}
