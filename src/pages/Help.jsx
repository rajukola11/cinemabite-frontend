import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api/endpoints'
import StateScreen from '../components/StateScreen.jsx'
import { useOrder } from '../hooks/useOrder'
import { useI18n } from '../lib/i18n.jsx'
import { useOrderToken } from '../lib/orderToken'
import styles from './Help.module.css'

const KINDS = ['not_delivered', 'missing_item', 'wrong_item', 'payment_issue', 'other']

export default function Help() {
  const { orderId } = useParams()
  const token = useOrderToken(orderId)
  const { order } = useOrder(orderId, token)
  const { t } = useI18n()
  const [kind, setKind] = useState(null)
  const [description, setDescription] = useState('')
  const [phase, setPhase] = useState('form') // form | sending | sent | duplicate
  const [error, setError] = useState(null)

  if (!token) return <StateScreen icon="error" title={t('status.not_found')} />

  const backLink = (
    <Link to={`/o/${orderId}`} className="btn btn-ghost btn-block">
      {t('help.back_to_order')}
    </Link>
  )

  if (phase === 'sent' || phase === 'duplicate') {
    return (
      <StateScreen icon="success" title={t('help.sent_title')} action={backLink}>
        {phase === 'sent' ? t('help.sent_body', { seat: order?.seat_label ?? '' }) : t('help.too_many')}
      </StateScreen>
    )
  }

  const submit = async (e) => {
    e.preventDefault()
    setPhase('sending')
    setError(null)
    try {
      await api.reportIssue(orderId, token, { kind, description: description.trim() })
      setPhase('sent')
    } catch (err) {
      if (err.code === 'too_many_issues') return setPhase('duplicate')
      setPhase('form')
      setError(err.code === 'network_error' ? t('common.network_error') : t('common.generic_error'))
    }
  }

  return (
    <main className="page">
      <form className={`stack ${styles.form}`} onSubmit={submit}>
        <Link to={`/o/${orderId}`} className={styles.back}>
          ← {t('help.back_to_order')}
        </Link>
        <h1>{t('help.title')}</h1>
        {order ? <p className="muted">{t('status.title', { code: order.code })}</p> : null}

        <fieldset className={styles.kinds}>
          <legend className={styles.label}>{t('help.what')}</legend>
          {KINDS.map((k) => (
            <label key={k} className={styles.kind}>
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} />
              <span>{t(`help.kind.${k}`)}</span>
            </label>
          ))}
        </fieldset>

        <div>
          <label htmlFor="desc" className={styles.label}>
            {t('help.describe')}
          </label>
          <textarea
            id="desc"
            className={styles.textarea}
            rows={3}
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}

        <button type="submit" className="btn btn-primary btn-block" disabled={!kind || phase === 'sending'}>
          {t('help.submit')}
        </button>
      </form>
    </main>
  )
}
