import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useApp } from '../store.jsx'

const base = import.meta.env.BASE_URL

export default function VideoModal({ onClose }) {
  const { L } = useApp()
  const ref = useRef(null)
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    ref.current?.focus()
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose])
  return (
    <motion.div className="vmodal" role="dialog" aria-modal="true" aria-label={L('فيديو نمو', 'Nomu video')}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="vmodal-box" initial={{ scale: 0.94, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, opacity: 0 }}
        transition={{ type: 'spring', damping: 26, stiffness: 260 }} onClick={e => e.stopPropagation()}>
        <button className="vmodal-x" onClick={onClose} aria-label={L('إغلاق', 'Close')}><X size={22} /></button>
        <video ref={ref} src={`${base}video/nomu-career-day.mp4`} poster={`${base}video/nomu-poster.jpg`} controls autoPlay playsInline preload="metadata" />
        <p className="vmodal-cap">{L('يوم نمو المهني — من إطلاق HTUx إلى شراكات الجامعات وانطلاق المتعلمين', 'Nomu Career Day — from the HTUx launch to university partnerships and learner onboarding')}</p>
      </motion.div>
    </motion.div>
  )
}
