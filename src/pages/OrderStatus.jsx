import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../api/endpoints'
import StateScreen from '../components/StateScreen.jsx'
import { useOrder } from '../hooks/useOrder'
import { formatMoney, formatTime } from '../lib/format'
import { useI18n } from '../lib/i18n.jsx'
import { useOrderToken } from '../lib/orderToken'
import { useSession } from '../state/SessionContext.jsx'
import styles from './OrderStatus.module.css'

function stepsFor(mode) {
  return mode === 'pickup'
    ? ['paid', 'preparing', 'ready', 'delivered']
    : ['paid', 'preparing', 'ready', 'delivering', 'delivered']
}

function statusLabel(t, status, mode) {
  if (mode === 'pickup' && (status === 'ready' || status === 'delivered')) return t(`status.${status}.pickup`)
  return t(`status.${status}`)
}

export default function OrderStatus() {
  const { orderId } = useParams()
  // ?paid=1 after the pay page or a bank redirect: the webhook confirms within seconds.
  const [params] = useSearchParams()
  const justPaid = params.get('paid') === '1' || params.get('redirect_status') === 'succeeded'
  const token = useOrderToken(orderId)
  const { order, error, live, done, refetch } = useOrder(orderId, token)
  const { token: sessionToken } = useSession()
  const { t, lang } = useI18n()
  const [simulating, setSimulating] = useState(false)

  if (!token || error?.code === 'order_not_found') {
    return <StateScreen icon="error" title={t('status.not_found')} />
  }
  if (!order && error) {
    return (
      <StateScreen
        icon="error"
        title={error.code === 'network_error' ? t('common.network_error') : t('common.generic_error')}
        action={
          <button type="button" className="btn btn-primary btn-block" onClick={refetch}>
            {t('common.retry')}
          </button>
        }
      />
    )
  }
  if (!order) return <StateScreen icon="loading" title={t('common.loading')} />

  const money = (c) => formatMoney(c, order.currency, lang)
  const steps = stepsFor(order.delivery_mode)
  const current = steps.indexOf(order.status)
  const failed = order.status === 'cancelled' || order.status === 'payment_failed'
  const reachedAt = Object.fromEntries(order.history.map((h) => [h.status, h.created_at]))

  const simulatePayment = async () => {
    setSimulating(true)
    try {
      await api.devSimulatePayment(order.id)
    } finally {
      setSimulating(false)
      refetch()
    }
  }

  return (
    <main className={`page stack ${styles.page}`}>
      <header className={styles.top}>
        <p className={styles.where}>
          {order.cinema_name} · {t('common.screen_seat', { screen: order.auditorium_name, seat: order.seat_label })}
        </p>
        {!done ? (
          <span className={`${styles.live} ${live ? styles.liveOn : ''}`}>
            {live ? t('status.live') : t('status.reconnecting')}
          </span>
        ) : null}
      </header>

      <section className={styles.codeCard}>
        <p className={styles.codeLabel}>{t('status.show_code')}</p>
        <p className={styles.code} aria-label={t('status.title', { code: order.code })}>
          {order.code}
        </p>
        <p className={styles.headline} aria-live="polite">
          {statusLabel(t, order.status, order.delivery_mode)}
        </p>
      </section>

      {failed ? (
        <div className="stack">
          <p className={styles.failed}>
            {t(order.status === 'cancelled' ? 'status.cancelled_body' : 'status.payment_failed_body')}
          </p>
          {order.refund_status ? (
            <p className={order.refund_status === 'failed' ? styles.failed : styles.refund}>
              {t(`status.refund.${order.refund_status === 'failed' ? 'failed' : order.refund_status === 'succeeded' ? 'succeeded' : 'pending'}`, {
                price: money(order.total_cents),
              })}
            </p>
          ) : null}
          {order.status === 'payment_failed' && order.payment_provider === 'stripe' ? (
            <Link to={`/o/${order.id}/pay`} className="btn btn-primary btn-block">
              {t('status.try_again')}
            </Link>
          ) : null}
        </div>
      ) : (
        <ol className={styles.timeline}>
          {steps.map((s, i) => {
            const state = i < current ? 'done' : i === current ? (s === 'delivered' ? 'done' : 'current') : 'todo'
            return (
              <li key={s} className={`${styles.step} ${styles[state]}`}>
                <span className={styles.dot} aria-hidden="true" />
                <span className={styles.stepLabel}>{statusLabel(t, s, order.delivery_mode)}</span>
                {reachedAt[s] ? (
                  <span className={`${styles.stepTime} tabular`}>{formatTime(reachedAt[s], lang)}</span>
                ) : null}
              </li>
            )
          })}
        </ol>
      )}

      {order.status === 'pending_payment' && order.payment_provider === 'stripe' ? (
        justPaid ? (
          <p className={styles.confirming} role="status">
            {t('status.confirming')}
          </p>
        ) : (
          <div className="stack">
            <p className="muted">{t('status.unpaid')}</p>
            <Link to={`/o/${order.id}/pay`} className="btn btn-primary btn-block">
              {t('status.pay_now')}
            </Link>
          </div>
        )
      ) : null}

      {order.status === 'pending_payment' && order.payment_provider !== 'stripe' && import.meta.env.DEV ? (
        <button type="button" className="btn btn-ghost btn-block" onClick={simulatePayment} disabled={simulating}>
          {t('status.dev_pay')}
        </button>
      ) : null}

      {order.status === 'delivered' ? <p className={styles.enjoy}>{t('status.enjoy')}</p> : null}

      <section className="card">
        <h2 className={styles.label}>{t('status.items')}</h2>
        <ul className={styles.items}>
          {order.items.map((i) => (
            <li key={`${i.product_id}:${i.variant_id}`}>
              <span>
                {i.quantity} × {i.product_name}
                {i.variant_name ? <span className="muted"> · {i.variant_name}</span> : null}
              </span>
              <span className="tabular">{money(i.line_total_cents)}</span>
            </li>
          ))}
          {order.tip_cents > 0 ? (
            <li className="muted">
              <span>{t('checkout.tip')}</span>
              <span className="tabular">{money(order.tip_cents)}</span>
            </li>
          ) : null}
        </ul>
        <p className={`${styles.total} tabular`}>
          <span>
            {t('checkout.total')} <span className={styles.vat}>{t('checkout.vat_included')}</span>
          </span>
          <span>{money(order.total_cents)}</span>
        </p>
        {order.notes ? <p className={styles.notes}>“{order.notes}”</p> : null}
      </section>

      <div className="stack">
        <Link to={`/o/${order.id}/help`} className="btn btn-ghost btn-block">
          {t('status.help')}
        </Link>
        {sessionToken ? (
          <Link to="/menu" className={styles.more}>
            {t('status.new_order')}
          </Link>
        ) : null}
      </div>
    </main>
  )
}
