import { useCallback, useState } from 'react'
import { Navigate } from 'react-router-dom'
import CartBar from '../components/CartBar.jsx'
import OptionSheet from '../components/OptionSheet.jsx'
import ProductCard from '../components/ProductCard.jsx'
import SeatHeader from '../components/SeatHeader.jsx'
import StateScreen from '../components/StateScreen.jsx'
import { useMenu } from '../hooks/useMenu'
import { useI18n } from '../lib/i18n.jsx'
import { closedMessage } from '../lib/ordering'
import { useSession } from '../state/SessionContext.jsx'
import styles from './Menu.module.css'

export default function Menu() {
  const { token, info } = useSession()
  const { t, lang } = useI18n()
  const { menu, error, reload } = useMenu(info?.cinema.id)
  const [sheetProduct, setSheetProduct] = useState(null)
  const closeSheet = useCallback(() => setSheetProduct(null), [])

  if (!token) return <Navigate to="/" replace />

  if (!menu && error) {
    return (
      <StateScreen
        icon="error"
        title={error.code === 'network_error' ? t('common.network_error') : t('common.generic_error')}
        action={
          <button type="button" className="btn btn-primary btn-block" onClick={reload}>
            {t('common.retry')}
          </button>
        }
      />
    )
  }
  if (!menu) return <StateScreen icon="loading" title={t('common.loading')} />

  const canOrder = info.ordering.open
  const closedText = closedMessage(t, info.ordering, lang, info.cinema.timezone)

  return (
    <>
      <SeatHeader info={info} />
      {menu.categories.length > 1 ? (
        <nav className={styles.chips} aria-label="Categories">
          <div className={styles.chipsInner}>
            {menu.categories.map((c) => (
              <a key={c.id} href={`#cat-${c.id}`} className={styles.chip}>
                {c.name}
              </a>
            ))}
          </div>
        </nav>
      ) : null}

      <main className={`page ${styles.page}`}>
        {closedText ? (
          <p className={styles.closed} role="status">
            {closedText}
          </p>
        ) : null}

        {menu.categories.length === 0 ? <p className="muted">{t('menu.empty')}</p> : null}

        {menu.categories.map((c) => (
          <section key={c.id} id={`cat-${c.id}`} className={styles.section}>
            <h2 className={styles.heading}>{c.name}</h2>
            {c.products.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                currency={menu.currency}
                canOrder={canOrder}
                onChoose={setSheetProduct}
              />
            ))}
          </section>
        ))}
      </main>

      <CartBar currency={menu.currency} />
      {sheetProduct ? <OptionSheet product={sheetProduct} currency={menu.currency} onClose={closeSheet} /> : null}
    </>
  )
}
