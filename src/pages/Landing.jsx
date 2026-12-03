import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import StateScreen from '../components/StateScreen.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { closedMessage } from '../lib/ordering'
import { useSession } from '../state/SessionContext.jsx'

/** Target of the seat QR code: /s/<qr_token>. Resolves the seat, then opens the menu. */
export default function Landing() {
  const { qrToken } = useParams()
  const { start } = useSession()
  const { t, lang } = useI18n()
  const navigate = useNavigate()
  const [state, setState] = useState({ phase: 'loading' })
  const started = useRef(null)

  const run = () => {
    setState({ phase: 'loading' })
    start(qrToken)
      .then((res) => {
        if (res.session_token) navigate('/menu', { replace: true })
        else setState({ phase: 'closed', res })
      })
      .catch((err) => setState({ phase: 'error', err }))
  }

  useEffect(() => {
    // StrictMode runs effects twice in dev; one scan = one session.
    if (started.current === qrToken) return
    started.current = qrToken
    run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qrToken])

  if (state.phase === 'loading') return <StateScreen icon="loading" title={t('landing.checking')} />

  if (state.phase === 'closed') {
    const { res } = state
    return (
      <StateScreen icon="clock" title={res.cinema.name}>
        <p>{t('common.screen_seat', { screen: res.auditorium.name, seat: res.seat.label })}</p>
        <p style={{ marginTop: 'var(--space-3)', color: 'var(--text)' }}>
          {closedMessage(t, res.ordering, lang, res.cinema.timezone)}
        </p>
      </StateScreen>
    )
  }

  const { err } = state
  if (err.code === 'qr_invalid') {
    return (
      <StateScreen icon="error" title={t('landing.invalid_title')}>
        {t('landing.invalid_body')}
      </StateScreen>
    )
  }
  return (
    <StateScreen
      icon="error"
      title={err.code === 'network_error' ? t('common.network_error') : t('common.generic_error')}
      action={
        <button type="button" className="btn btn-primary btn-block" onClick={run}>
          {t('common.retry')}
        </button>
      }
    />
  )
}
