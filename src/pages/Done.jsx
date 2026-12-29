import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Check, Copy, Download, Share2, Home, Rocket, Search, Flag } from 'lucide-react'
import Header from '../components/Header.jsx'
import { useApp, blankApp } from '../store.jsx'
import Icon from '../icons.jsx'
import { PATHWAYS } from '../data.js'

export default function Done() {
  const { S, set, L, pw } = useApp()
  const nav = useNavigate()
  const [copied, setCopied] = useState(false)
  const r = S.last
  if (!r) return <Navigate to="/" replace />

  const first = (S.lang === 'ar' ? r.info.nameAr : r.info.nameEn || '').split(/\s+/)[0]
  const shareText = L(
    `قدّمت على برنامج نمو الغرير على HTUx في مسار «${pw(r.pathway).name}» قدّم أنت كمان: ${location.origin}${location.pathname}`,
    `I applied to Nomu AlGhurair on HTUx — ${pw(r.pathway).name} pathway Apply too: ${location.origin}${location.pathname}`,
  )
  const copy = async () => {
    try { await navigator.clipboard.writeText(r.ref); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* ignore */ }
  }
  const download = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' }))
    a.download = `${r.ref}.json`
    a.click()
  }
  const home = () => { set({ ...blankApp() }); nav('/') }

  const steps = [
    [<Check key="i" size={16} strokeWidth={3} />, L('اليوم · تم التقديم', 'Today · submitted'), <>{L('سنتواصل معك عبر الواتساب', 'We’ll message you on WhatsApp')} <span dir="ltr">+962 {r.info.phone}</span></>, true],
    [<Rocket key="i" size={16} />, L('الأيام 1–7 · تحدّي البداية', 'Days 1–7 · Starter Sprint'), L('20 دقيقة يومياً من مسارك — أقوى عامل في تقييمك (30%)', '20 minutes a day — the strongest factor in your score (30%)')],
    [<Search key="i" size={16} />, L('الأيام 8–9 · المراجعة', 'Days 8–9 · review'), L('يراجع فريق الاختيار كل طلب', 'The selection team reviews every application')],
    [<Flag key="i" size={16} />, L('اليوم 10 · النتيجة', 'Day 10 · result'), L('مقبول، قائمة انتظار، أو فرصة في الدورة القادمة', 'Accepted, waitlist, or another chance next intake')],
  ]

  return (
    <>
      <Header compact />
      <main className="done-page">
        <motion.div className="done-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <motion.div className="done-tick" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.15 }}>
            <Check size={44} strokeWidth={3} />
          </motion.div>
          <h1>{r.updated ? L(`تم تحديث طلبك يا ${first}!`, `Your application is updated, ${first}!`) : L(`تم استلام طلبك يا ${first}!`, `You’re in the running, ${first}!`)}</h1>
          <p className="muted">{L('احتفظ برقم طلبك للمتابعة', 'Keep your reference number')}</p>
          <button className="ref" onClick={copy} dir="ltr">{r.ref} {copied ? <Check size={18} /> : <Copy size={18} />}</button>

          <div className="chosen">
            <span className={`chosen-ic area-${PATHWAYS[r.pathway].area}`}><Icon name={PATHWAYS[r.pathway].icon} size={24} /></span>
            <div><b>{pw(r.pathway).name}</b><small>{L('مسارك المختار', 'Your chosen pathway')}</small></div>
          </div>

          <ol className="timeline">
            {steps.map(([ic, t, d, now], i) => (
              <li key={i} className={now ? 'now' : ''}><span className="tl-dot">{ic}</span><div><b>{t}</b><small>{d}</small></div></li>
            ))}
          </ol>

          <div className="done-actions">
            <a className="btn btn-primary btn-lg" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer">
              <Share2 size={18} /> {L('شارك مع أصدقائك', 'Share with friends')}
            </a>
            <button className="btn btn-ghost btn-lg" onClick={download}><Download size={18} /> {L('نسخة من الطلب', 'Download copy')}</button>
          </div>
          <button className="text-btn center" onClick={home}><Home size={15} /> {L('العودة للرئيسية', 'Back to home')}</button>
        </motion.div>
      </main>
    </>
  )
}
