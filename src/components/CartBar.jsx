import { Link } from 'react-router-dom'
import { formatMoney } from '../lib/format'
import { useI18n } from '../lib/i18n.jsx'
import { useCart } from '../state/CartContext.jsx'
import styles from './CartBar.module.css'

export default function CartBar({ currency }) {
  const { t, lang } = useI18n()
  const { count, subtotalCents } = useCart()
  if (count === 0) return null

  return (
    <div className={styles.wrap}>
      <Link to="/checkout" className={styles.bar}>
        <span className={styles.count}>{count}</span>
        <span className={styles.label}>{t('menu.view_cart')}</span>
        <span className={`${styles.total} tabular`}>{formatMoney(subtotalCents, currency, lang)}</span>
      </Link>
    </div>
  )
}
