import styles from './StateScreen.module.css'

/** Full-page message: loading, errors, closed ordering, empty states. */
export default function StateScreen({ icon = 'info', title, children, action }) {
  return (
    <main className={`page ${styles.wrap}`}>
      <div className={`${styles.icon} ${styles[icon]}`} aria-hidden="true">
        {icon === 'loading' ? <span className={styles.spinner} /> : ICONS[icon]}
      </div>
      {title ? <h1 className={styles.title}>{title}</h1> : null}
      {children ? <div className={styles.body}>{children}</div> : null}
      {action ? <div className={styles.action}>{action}</div> : null}
    </main>
  )
}

const ICONS = {
  info: (
    <svg viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  ),
  error: (
    <svg viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9l6 6M15 9l-6 6" />
    </svg>
  ),
  success: (
    <svg viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l2.5 2.5L16 9.5" />
    </svg>
  ),
  qr: (
    <svg viewBox="0 0 24 24">
      <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2" />
    </svg>
  ),
  clock: (
    <svg viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
}
