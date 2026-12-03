import { useEffect, useId, useRef, useState } from 'react'
import { formatMoney } from '../lib/format'
import { useI18n } from '../lib/i18n.jsx'
import { MAX_QTY, useCart } from '../state/CartContext.jsx'
import styles from './OptionSheet.module.css'
import Stepper from './Stepper.jsx'

/** Bottom sheet for products with variants (sizes). Stays on the menu instead of a separate page. */
export default function OptionSheet({ product, currency, onClose }) {
  const { t, lang, allergen } = useI18n()
  const cart = useCart()
  const titleId = useId()
  const firstAvailable = product.variants.find((v) => v.is_available)
  const [variantId, setVariantId] = useState(firstAvailable?.id ?? null)
  const [qty, setQty] = useState(1)
  const sheetRef = useRef(null)

  const variant = product.variants.find((v) => v.id === variantId)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    sheetRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [onClose])

  const add = () => {
    cart.add(
      {
        productId: product.id,
        variantId: variant.id,
        name: product.name,
        variantName: variant.name,
        unitPriceCents: variant.price_cents,
      },
      qty,
    )
    onClose()
  }

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div
        ref={sheetRef}
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.grip} aria-hidden="true" />
        <div className={styles.head}>
          <h2 id={titleId}>{product.name}</h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label={t('sheet.close')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        {product.description ? <p className="muted">{product.description}</p> : null}
        {product.allergens.length > 0 ? (
          <p className={styles.allergens}>
            {t('menu.allergens', { list: product.allergens.map(allergen).join(', ') })}
          </p>
        ) : null}

        <fieldset className={styles.options}>
          <legend className={styles.label}>{t('sheet.choose_option')}</legend>
          {product.variants.map((v) => (
            <label key={v.id} className={`${styles.option} ${!v.is_available ? styles.optionOff : ''}`}>
              <input
                type="radio"
                name="variant"
                value={v.id}
                checked={variantId === v.id}
                disabled={!v.is_available}
                onChange={() => setVariantId(v.id)}
              />
              <span className={styles.optionName}>{v.name}</span>
              <span className="tabular">
                {v.is_available ? formatMoney(v.price_cents, currency, lang) : t('menu.sold_out')}
              </span>
            </label>
          ))}
        </fieldset>

        <div className={styles.qtyRow}>
          <span className={styles.label}>{t('sheet.quantity')}</span>
          <Stepper value={qty} onChange={setQty} min={1} max={MAX_QTY} size="lg" label={t('sheet.quantity')} />
        </div>

        <button type="button" className="btn btn-primary btn-block" disabled={!variant} onClick={add}>
          {t('sheet.add', { price: formatMoney((variant?.price_cents ?? 0) * qty, currency, lang) })}
        </button>
      </div>
    </div>
  )
}
