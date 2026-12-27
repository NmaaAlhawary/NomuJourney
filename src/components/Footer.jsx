import { Link } from 'react-router-dom'
import { ExternalLink, Megaphone, ShieldCheck, ArrowUp } from 'lucide-react'
import { useApp } from '../store.jsx'
import { Logos } from './Header.jsx'

export default function Footer() {
  const { L } = useApp()
  return (
    <footer className="footer2">
      <div className="wrap">
        <div className="f2-top">
          <div className="f2-brand">
            <Logos />
            <p>{L('مبادرة من جامعة الحسين التقنية (مركز D.Learn) بدعم من مؤسسة عبدالله الغرير وبالشراكة مع مؤسسة ولي العهد.',
              'An Al Hussein Technical University (D.Learn Center) initiative, funded by the Abdulla Al Ghurair Foundation, in partnership with the Crown Prince Foundation.')}</p>
          </div>
          <div className="f2-col">
            <h4>{L('البرنامج', 'Programme')}</h4>
            <Link to="/apply/1">{L('قدّم الآن', 'Apply now')}</Link>
            <a href="#pathways" onClick={e => { const el = document.getElementById('pathways'); if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth' }) } }}>{L('المسارات المتاحة', 'Pathways')}</a>
            <a href="https://htux.org/product-category/uncategorized/nomu/" target="_blank" rel="noreferrer">{L('صفحة نمو على HTUx', 'Nomu on HTUx')} <ExternalLink size={13} /></a>
            <a href="https://htux.org/" target="_blank" rel="noreferrer">htux.org <ExternalLink size={13} /></a>
          </div>
          <div className="f2-col">
            <h4>{L('للفريق', 'For staff')}</h4>
            <Link to="/ambassador"><Megaphone size={15} /> {L('دخول السفراء', 'Ambassadors')}</Link>
            <Link to="/admin"><ShieldCheck size={15} /> {L('فريق الاختيار', 'Selection team')}</Link>
          </div>
        </div>
        <div className="f2-bottom">
          <span>© 2026 {L('جامعة الحسين التقنية · جميع الحقوق محفوظة', 'Al Hussein Technical University · All rights reserved')}</span>
          <button className="f2-up" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label={L('للأعلى', 'Back to top')}><ArrowUp size={18} /></button>
        </div>
      </div>
    </footer>
  )
}
