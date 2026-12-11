import { Link } from 'react-router-dom'
import { useLang } from '../i18n'
import Icon from '../components/ui/Icon'

export default function NotFound() {
  const { t } = useLang()
  return (
    <div className="container page-head" style={{ textAlign: 'center', padding: '80px 20px' }}>
      <div className="eyebrow">404</div>
      <h1>{t({ id: 'Halaman tidak ditemukan', en: 'Page not found' })}</h1>
      <p className="subtle">{t({ id: 'Sistem kehilangan setpoint-nya. Mari kembali ke jalur.', en: 'The system lost its setpoint. Let’s get back on track.' })}</p>
      <Link to="/" className="btn btn-primary">
        <Icon name="home" size={16} /> {t({ id: 'Ke beranda', en: 'Go home' })}
      </Link>
    </div>
  )
}
