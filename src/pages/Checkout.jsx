import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api } from '../api/endpoints'
import SeatHeader from '../components/SeatHeader.jsx'
import Stepper from '../components/Stepper.jsx'
import { indexMenu, useMenu } from '../hooks/useMenu'
import { formatMoney } from '../lib/format'
import { useI18n } from '../lib/i18n.jsx'
import { closedMessage } from '../lib/ordering'
import { KEYS, load, rememberOrder, save } from '../lib/storage'
import { uuid } from '../lib/uuid'
import { MAX_QTY, useCart } from '../state/CartContext.jsx'
import { useSession } from '../state/SessionContext.jsx'
import styles from './Checkout.module.css'

const TIP_OPTIONS = [0, 100, 200, 300]

/**
 * One Idempotency-Key per checkout attempt. Same cart + tip + note → same key, so a retry
 * after a timeout can't create a second order. Any change → new key. Survives a reload.
 */
function idempotencyKeyFor(signature) {
  const stored = load(KEYS.checkoutKey)
  if (stored?.signature === signature) return stored.key
  const key = uuid()
  save(KEYS.checkoutKey, { signature, key })
  return key
}

export default function Checkout() {
  const { token, info, refresh, clear: clearSession } = useSession()
  const cart = useCart()
  const { t, lang } = useI18n()
  const navigate = useNavigate()
  const { menu } = useMenu(info?.cinema.id)
  const [tip, setTip] = useState(0)
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [unavailable, setUnavailable] = useState(() => new Set())

  const products = useMemo(() => indexMenu(menu), [menu])

  if (!token) return <Navigate to="/" replace />

  const currency = info.cinema.currency
  const money = (c) => formatMoney(c, currency, lang)

  // Lines the latest menu says are sold out.
  const isUnavailable = (line) => {
    if (unavailable.has(line.productId)) return true
    const p = products.get(line.productId)
    if (!p) return false
    if (!p.is_available) return true
    if (line.variantId) return !p.variants.find((v) => v.id === line.variantId)?.is_available
    return false
  }
  const hasUnavailable = cart.lines.some(isUnavailable)
  const closedText = closedMessage(t, info.ordering, lang, info.cinema.timezone)
  // Sold-out lines can't be ordered, so they don't count toward the shown total.
  const subtotal = cart.lines.reduce((n, l) => (isUnavailable(l) ? n : n + l.unitPriceCents * l.quantity), 0)
  const total = subtotal + tip

  if (cart.lines.length === 0) {
    return (
      <>
        <SeatHeader info={info} backTo="/menu" />
        <main className="page stack">
          <h1>{t('checkout.title')}</h1>
          <p className="muted">{t('checkout.empty')}</p>
          <Link to="/menu" className="btn btn-ghost btn-block">
            {t('checkout.to_menu')}
          </Link>
        </main>
      </>
    )
  }

  const pay = async () => {
    setSubmitting(true)
    setError(null)
    const body = {
      items: cart.lines.map((l) => ({ product_id: l.productId, variant_id: l.variantId, quantity: l.quantity })),
      tip_cents: tip,
      notes: notes.trim() || null,
    }
    const key = idempotencyKeyFor(JSON.stringify(body))
    try {
      const res = await api.createOrder(token, key, body)
      rememberOrder(res.order.id, res.access_token)
      save(KEYS.checkoutKey, null)
      cart.clear()
      // Stripe: pay on the next page. Dev provider: the status page has a simulate button.
      const next = res.payment.provider === 'stripe' ? `/o/${res.order.id}/pay` : `/o/${res.order.id}`
      navigate(next, { replace: true })
    } catch (err) {
      setSubmitting(false)
      handleError(err)
    }
  }

  const handleError = (err) => {
    switch (err.code) {
      case 'product_unavailable': {
        const id = err.details?.product_id
        const line = cart.lines.find((l) => l.productId === id)
        setUnavailable((s) => new Set(s).add(id))
        setError(line ? t('checkout.unavailable', { name: line.name }) : t('checkout.changed'))
        break
      }
      case 'product_not_found':
      case 'variant_required':
      case 'variant_invalid':
        setError(t('checkout.changed'))
        break
      case 'ordering_closed':
        refresh()
        setError(t(`closed.${err.details?.reason}`, { time: '' }))
        break
      case 'session_expired':
      case 'session_invalid':
      case 'session_required':
        clearSession()
        setError(t('checkout.session_ended'))
        break
      case 'network_error':
        setError(t('common.network_error'))
        break
      case 'payment_unavailable':
        // The order exists; tapping Pay again reuses it (same Idempotency-Key).
        setError(t('pay.load_error'))
        break
      default:
        setError(t('common.generic_error'))
    }
  }

  return (
    <>
      <SeatHeader info={info} backTo="/menu" />
      <main className={`page stack ${styles.page}`}>
        <h1>{t('checkout.title')}</h1>

        <ul className={styles.lines}>
          {cart.lines.map((l) => {
            const off = isUnavailable(l)
            return (
              <li key={l.key} className={`${styles.line} ${off ? styles.off : ''}`}>
                <div className={styles.lineText}>
                  <p className={styles.lineName}>{l.name}</p>
                  {l.variantName ? <p className="muted">{l.variantName}</p> : null}
                  {off ? <p className={styles.soldOut}>{t('menu.sold_out')}</p> : null}
                  <p className={`${styles.linePrice} tabular`}>{money(l.unitPriceCents * l.quantity)}</p>
                </div>
                {off ? (
                  <button
                    type="button"
                    className={styles.remove}
                    onClick={() => {
                      cart.remove(l.key)
                      setError(null)
                    }}
                  >
                    {t('checkout.remove')}
                  </button>
                ) : (
                  <Stepper value={l.quantity} max={MAX_QTY} label={l.name} onChange={(q) => cart.setQty(l.key, q)} />
                )}
              </li>
            )
          })}
        </ul>

        <section className="card">
          <h2 className={styles.label}>{t('checkout.delivery')}</h2>
          <p>{t(`checkout.mode.${info.ordering.delivery_mode}`, { seat: info.seat.label })}</p>
        </section>

        <section>
          <h2 className={styles.label}>{t('checkout.tip')}</h2>
          <div className={styles.tips} role="radiogroup" aria-label={t('checkout.tip')}>
            {TIP_OPTIONS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={tip === c}
                className={`${styles.tip} ${tip === c ? styles.tipOn : ''}`}
                onClick={() => setTip(c)}
              >
                {c === 0 ? t('checkout.no_tip') : money(c)}
              </button>
            ))}
          </div>
        </section>

        <section>
          <label htmlFor="notes" className={styles.label}>
            {t('checkout.notes')}
          </label>
          <textarea
            id="notes"
            className={styles.notes}
            rows={2}
            maxLength={300}
            value={notes}
            placeholder={t('checkout.notes_placeholder')}
            onChange={(e) => setNotes(e.target.value)}
          />
        </section>

        <dl className={`${styles.totals} tabular`}>
          <div>
            <dt>{t('checkout.subtotal')}</dt>
            <dd>{money(subtotal)}</dd>
          </div>
          {tip > 0 ? (
            <div>
              <dt>{t('checkout.tip')}</dt>
              <dd>{money(tip)}</dd>
            </div>
          ) : null}
          <div className={styles.grand}>
            <dt>
              {t('checkout.total')} <span className={styles.vat}>{t('checkout.vat_included')}</span>
            </dt>
            <dd>{money(total)}</dd>
          </div>
        </dl>
      </main>

      <div className={styles.payBar}>
        <div className={styles.payInner}>
          {error ? (
            <p className={styles.error} role="alert">
              {error}
            </p>
          ) : closedText ? (
            <p className={styles.error} role="status">
              {closedText}
            </p>
          ) : null}
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={submitting || !info.ordering.open || hasUnavailable}
            onClick={pay}
          >
            {submitting ? t('checkout.paying') : t('checkout.pay', { price: money(total) })}
          </button>
        </div>
      </div>
    </>
  )
}
