import { Link } from 'react-router-dom'
import { useApp } from '../store.jsx'
import { Logos } from './Header.jsx'

export default function Footer() {
  const { L } = useApp()
  return (
    <footer className="footer">
      <div className="wrap footer-row">
        <div>
          <Logos />
          <p>{L('مبادرة من جامعة الحسين التقنية (مركز D.Learn) بدعم من مؤسسة عبدالله الغرير وبالشراكة مع مؤسسة ولي العهد.',
            'An Al Hussein Technical University (D.Learn Center) initiative, funded by the Abdulla Al Ghurair Foundation, in partnership with the Crown Prince Foundation.')}</p>
        </div>
        <div className="footer-links">
          <a href="https://htux.org/" target="_blank" rel="noreferrer">htux.org</a>
          <a href="https://htux.org/product-category/uncategorized/nomu/" target="_blank" rel="noreferrer">{L('صفحة نمو', 'Nomu page')}</a>
          <Link to="/ambassador">{L('دخول السفراء', 'Ambassadors')}</Link>
          <Link to="/admin">{L('فريق الاختيار', 'Selection team')}</Link>
        </div>
      </div>
      <div className="wrap footer-copy">© 2026 {L('جامعة الحسين التقنية', 'Al Hussein Technical University')}</div>
    </footer>
  )
}
