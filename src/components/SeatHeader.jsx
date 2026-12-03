import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import styles from './SeatHeader.module.css'

export default function SeatHeader({ info, backTo, title }) {
  const { t, lang, setLang } = useI18n()

  return (
    <header className={styles.header}>
      <div className={styles.row}>
        {backTo ? (
          <Link to={backTo} className={styles.back} aria-label={t('common.back')}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </Link>
        ) : null}
        <div className={styles.titles}>
          <p className={styles.cinema}>{title ?? info?.cinema.name}</p>
          {info ? (
            <p className={styles.seat}>
              {t('common.screen_seat', { screen: info.auditorium.name, seat: info.seat.label })}
              {info.showtime ? <span className={styles.movie}> · {info.showtime.movie_title}</span> : null}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          className={styles.lang}
          onClick={() => setLang(lang === 'de' ? 'en' : 'de')}
          aria-label={lang === 'de' ? 'Switch to English' : 'Auf Deutsch wechseln'}
        >
          {lang === 'de' ? 'EN' : 'DE'}
        </button>
      </div>
    </header>
  )
}
