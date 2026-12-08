import { formatTime } from '../../lib/format'
import { useI18n } from '../../lib/i18n.jsx'
import styles from './OrderCard.module.css'

// Minutes in the current step before the card turns amber / red.
const LIMITS = { paid: [3, 6], preparing: [8, 12], ready: [3, 6], delivering: [6, 10] }

function urgency(status, minutes) {
  const [warn, late] = LIMITS[status] ?? [Infinity, Infinity]
  if (minutes >= late) return 'late'
  if (minutes >= warn) return 'warn'
  return 'ok'
}

export default function OrderCard({ order, now, busy, onAction, onCancel, onResolveIssue, timeZone }) {
  const { t, lang } = useI18n()
  const done = order.status === 'delivered' || order.status === 'cancelled'
  const minutes = Math.max(0, Math.floor((now - new Date(order.status_changed_at).getTime()) / 60_000))
  const level = done ? 'ok' : urgency(order.status, minutes)
  const primary = order.allowed_next.find((s) => s !== 'cancelled')
  const canCancel = order.allowed_next.includes('cancelled')

  const issues = order.open_issues.map((issue) => (
    <div key={issue.id} className={styles.issue}>
      <div>
        <strong>{t('staff.issue')}</strong> · {t(`help.kind.${issue.kind}`)}
        {issue.description ? <p className={styles.issueText}>{issue.description}</p> : null}
      </div>
      <button type="button" className={styles.issueBtn} onClick={() => onResolveIssue(issue.id)}>
        {t('staff.issue.resolve')}
      </button>
    </div>
  ))

  const actionLabel = (s) =>
    s === 'delivered' && order.delivery_mode === 'pickup' ? t('staff.action.delivered.pickup') : t(`staff.action.${s}`)

  if (done) {
    const needsAttention = order.open_issues.length > 0
    return (
      <article
        className={`${styles.card} ${needsAttention ? styles.late : styles.compact}`}
        data-testid={`order-${order.code}`}
      >
        <div className={styles.top}>
          <span className={styles.code}>{order.code}</span>
          <span className={`${styles.badge} ${order.status === 'cancelled' ? styles.badgeBad : styles.badgeGood}`}>
            {t(`staff.status.${order.status}`)}
          </span>
        </div>
        <p className={styles.seatSmall}>
          {order.auditorium_name} · {order.seat_label} · {formatTime(order.status_changed_at, lang, timeZone)}
        </p>
        {order.cancel_reason ? <p className={styles.reason}>{order.cancel_reason}</p> : null}
        {order.refund_status ? (
          <p className={order.refund_status === 'failed' ? styles.refundFailed : styles.reason}>
            {t(`staff.refund.${['pending', 'succeeded', 'failed'].includes(order.refund_status) ? order.refund_status : 'pending'}`)}
          </p>
        ) : null}
        {needsAttention ? (
          <ul className={styles.items}>
            {order.items.map((i, idx) => (
              <li key={idx}>
                <span className={styles.qty}>{i.quantity}×</span>
                <span>
                  {i.product_name}
                  {i.variant_name ? <strong className={styles.variant}> {i.variant_name}</strong> : null}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        {issues}
      </article>
    )
  }

  return (
    <article className={`${styles.card} ${styles[level]}`} data-testid={`order-${order.code}`}>
      <div className={styles.top}>
        <span className={styles.code}>{order.code}</span>
        <span className={`${styles.timer} ${styles[`timer_${level}`]}`}>{t('staff.minutes', { n: minutes })}</span>
      </div>

      <p className={styles.seat}>
        <span className={styles.screen}>{order.auditorium_name}</span>
        <span className={styles.seatLabel}>{order.seat_label}</span>
        {order.delivery_mode !== 'seat' ? (
          <span className={styles.mode}>{t(`staff.mode.${order.delivery_mode}`)}</span>
        ) : null}
      </p>

      <ul className={styles.items}>
        {order.items.map((i, idx) => (
          <li key={idx}>
            <span className={styles.qty}>{i.quantity}×</span>
            <span>
              {i.product_name}
              {i.variant_name ? <strong className={styles.variant}> {i.variant_name}</strong> : null}
            </span>
          </li>
        ))}
      </ul>

      {order.notes ? <p className={styles.note}>“{order.notes}”</p> : null}

      {issues}

      {primary || canCancel ? (
        <div className={styles.actions}>
          {primary ? (
            <button
              type="button"
              className={`btn btn-primary ${styles.primary}`}
              disabled={busy}
              onClick={() => onAction(order, primary)}
            >
              {actionLabel(primary)}
            </button>
          ) : null}
          {canCancel ? (
            <button type="button" className={styles.cancel} disabled={busy} onClick={() => onCancel(order)}>
              {t('staff.action.cancel')}
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}
