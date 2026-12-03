import { formatMoney } from '../lib/format'
import { useI18n } from '../lib/i18n.jsx'
import { MAX_QTY, useCart } from '../state/CartContext.jsx'
import styles from './ProductCard.module.css'
import Stepper from './Stepper.jsx'

export default function ProductCard({ product, currency, canOrder, onChoose }) {
  const { t, lang, allergen } = useI18n()
  const cart = useCart()
  const hasVariants = product.variants.length > 0
  const inCart = cart.quantityOf(product.id)
  const soldOut = !product.is_available
  const price = formatMoney(product.price_cents, currency, lang)
  const simpleLine = !hasVariants && cart.lines.find((l) => l.productId === product.id)

  const addSimple = () =>
    cart.add({
      productId: product.id,
      variantId: null,
      name: product.name,
      variantName: null,
      unitPriceCents: product.price_cents,
    })

  let action
  if (soldOut) {
    action = <span className={styles.soldOut}>{t('menu.sold_out')}</span>
  } else if (!canOrder) {
    action = null
  } else if (simpleLine) {
    action = (
      <Stepper
        value={simpleLine.quantity}
        max={MAX_QTY}
        label={product.name}
        onChange={(q) => cart.setQty(simpleLine.key, q)}
      />
    )
  } else {
    action = (
      <button
        type="button"
        className={styles.add}
        onClick={hasVariants ? () => onChoose(product) : addSimple}
        aria-label={`${hasVariants ? t('menu.choose') : t('menu.add')}: ${product.name}`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
        {hasVariants && inCart > 0 ? <span className={styles.badge}>{inCart}</span> : null}
      </button>
    )
  }

  return (
    <article className={`${styles.card} ${soldOut ? styles.dim : ''}`}>
      {product.image_url ? <img className={styles.img} src={product.image_url} alt="" loading="lazy" /> : null}
      <div className={styles.body}>
        <h3 className={styles.name}>{product.name}</h3>
        {product.description ? <p className={styles.desc}>{product.description}</p> : null}
        {product.allergens.length > 0 ? (
          <p className={styles.allergens}>
            {t('menu.allergens', { list: product.allergens.map(allergen).join(', ') })}
          </p>
        ) : null}
        <p className={`${styles.price} tabular`}>{hasVariants ? t('menu.from', { price }) : price}</p>
      </div>
      <div className={styles.action}>{action}</div>
    </article>
  )
}
