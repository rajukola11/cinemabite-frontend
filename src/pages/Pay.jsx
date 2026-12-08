import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js'
// "pure" loads Stripe.js only when loadStripe() is called, not on import.
import { loadStripe } from '@stripe/stripe-js/pure'
import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api/endpoints'
import StateScreen from '../components/StateScreen.jsx'
import { formatMoney } from '../lib/format'
import { useI18n } from '../lib/i18n.jsx'
import { useOrderToken } from '../lib/orderToken'
import styles from './Pay.module.css'

// One Stripe instance per publishable key for the whole page life.
const stripePromises = new Map()
function getStripe(key) {
  if (!stripePromises.has(key)) stripePromises.set(key, loadStripe(key))
  return stripePromises.get(key)
}

// Matches the app's dark design tokens (src/index.css).
const APPEARANCE = {
  theme: 'night',
  variables: {
    colorPrimary: '#f2b544',
    colorBackground: '#1e1e26',
    colorText: '#ece8df',
    colorTextSecondary: '#9c98a6',
    colorDanger: '#ff7a6b',
    borderRadius: '10px',
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    spacingUnit: '4px',
  },
}

const PAYABLE = new Set(['pending_payment', 'payment_failed'])

/** /o/:orderId/pay — Stripe Payment Element (cards, Apple Pay, Google Pay where available). */
export default function Pay() {
  const { orderId } = useParams()
  const token = useOrderToken(orderId)
  const { t, lang } = useI18n()
  const [state, setState] = useState({ phase: 'loading' })

  useEffect(() => {
    if (!token) return undefined
    let cancelled = false
    ;(async () => {
      try {
        const [order, payment] = await Promise.all([api.getOrder(orderId, token), api.getPayment(orderId, token)])
        if (cancelled) return
        if (!PAYABLE.has(order.status) || payment.provider !== 'stripe' || !payment.client_secret) {
          setState({ phase: 'done' })
          return
        }
        const stripe = await getStripe(payment.publishable_key)
        if (cancelled) return
        if (!stripe) throw new Error('stripe_unavailable')
        setState({ phase: 'ready', order, payment, stripe })
      } catch (err) {
        if (!cancelled) setState({ phase: 'error', err })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [orderId, token])

  if (!token) return <StateScreen icon="error" title={t('status.not_found')} />
  if (state.phase === 'done') return <Navigate to={`/o/${orderId}`} replace />
  if (state.phase === 'loading') return <StateScreen icon="loading" title={t('common.loading')} />
  if (state.phase === 'error') {
    const notFound = state.err?.code === 'order_not_found'
    return (
      <StateScreen
        icon="error"
        title={notFound ? t('status.not_found') : t('pay.load_error')}
        action={
          notFound ? null : (
            <button type="button" className="btn btn-primary btn-block" onClick={() => window.location.reload()}>
              {t('common.retry')}
            </button>
          )
        }
      />
    )
  }

  const { order, payment, stripe } = state
  return (
    <main className={`page stack ${styles.page}`}>
      <header className={styles.head}>
        <h1>{t('pay.title')}</h1>
        <p className="muted">
          {t('status.title', { code: order.code })} · {t('common.screen_seat', { screen: order.auditorium_name, seat: order.seat_label })}
        </p>
      </header>
      <div className={styles.total}>
        <span>{t('pay.total')}</span>
        <strong className="tabular">{formatMoney(payment.amount_cents, payment.currency, lang)}</strong>
      </div>
      <Elements stripe={stripe} options={{ clientSecret: payment.client_secret, appearance: APPEARANCE, locale: lang }}>
        <PayForm orderId={orderId} amount={formatMoney(payment.amount_cents, payment.currency, lang)} />
      </Elements>
      <p className={styles.secure}>{t('pay.secure')}</p>
    </main>
  )
}

function PayForm({ orderId, amount }) {
  const stripe = useStripe()
  const elements = useElements()
  const navigate = useNavigate()
  const { t } = useI18n()
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const submit = async (e) => {
    e.preventDefault()
    if (!stripe || !elements) return
    setBusy(true)
    setError(null)
    const { error: err, paymentIntent } = await stripe.confirmPayment({
      elements,
      // Used only when the bank needs a redirect (3-D Secure, some wallets).
      confirmParams: { return_url: `${window.location.origin}/o/${orderId}?paid=1` },
      redirect: 'if_required',
    })
    if (err) {
      // Stripe's message is already in the guest's language ("Your card was declined.").
      setError(err.message)
      setBusy(false)
      return
    }
    // The webhook marks the order paid; the status page shows "Confirming…" until then.
    navigate(`/o/${orderId}?paid=${paymentIntent?.status === 'succeeded' ? 1 : 0}`, { replace: true })
  }

  return (
    <form className="stack" onSubmit={submit}>
      <PaymentElement options={{ layout: 'tabs' }} onReady={() => setReady(true)} />
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" className={`btn btn-primary btn-block ${styles.pay}`} disabled={!stripe || !ready || busy}>
        {busy ? t('pay.processing') : t('pay.button', { price: amount })}
      </button>
    </form>
  )
}
