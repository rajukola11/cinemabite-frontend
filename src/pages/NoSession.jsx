import { Link, Navigate } from 'react-router-dom'
import StateScreen from '../components/StateScreen.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { KEYS, load } from '../lib/storage'
import { useSession } from '../state/SessionContext.jsx'

export default function NoSession() {
  const { token } = useSession()
  const { t } = useI18n()
  if (token) return <Navigate to="/menu" replace />

  const lastOrder = load(KEYS.orders, [])[0]
  return (
    <StateScreen
      icon="qr"
      title={t('landing.no_session_title')}
      action={
        lastOrder ? (
          <Link to={`/o/${lastOrder.id}`} className="btn btn-ghost btn-block">
            {t('help.back_to_order')}
          </Link>
        ) : null
      }
    >
      {t('landing.no_session_body')}
    </StateScreen>
  )
}
