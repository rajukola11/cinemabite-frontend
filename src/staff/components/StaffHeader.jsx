import { NavLink } from 'react-router-dom'
import { useI18n } from '../../lib/i18n.jsx'
import { useStaffAuth } from '../StaffAuth.jsx'
import styles from './StaffHeader.module.css'

const MANAGER_NAV = [
  ['/staff', 'mgr.nav.board', true],
  ['/staff/manage/menu', 'mgr.nav.menu'],
  ['/staff/manage/showtimes', 'mgr.nav.showtimes'],
  ['/staff/manage/screens', 'mgr.nav.screens'],
  ['/staff/manage/team', 'mgr.nav.team'],
  ['/staff/manage/settings', 'mgr.nav.settings'],
]

/** Top bar for every staff page. Managers also get the navigation tabs. `children` go on the right. */
export default function StaffHeader({ children }) {
  const { staff, logout } = useStaffAuth()
  const { t, lang, setLang } = useI18n()

  return (
    <header className={styles.header}>
      <div className={styles.row}>
        <div className={styles.who}>
          <strong>{staff.cinema.name}</strong>
          <span className={styles.muted}>
            {staff.name} · {t(`staff.role.${staff.role}`)}
          </span>
        </div>
        {children}
        <button type="button" className={styles.hbtn} onClick={() => setLang(lang === 'de' ? 'en' : 'de')}>
          {lang === 'de' ? 'EN' : 'DE'}
        </button>
        <button type="button" className={styles.hbtn} onClick={logout}>
          {t('staff.logout')}
        </button>
      </div>
      {staff.role === 'manager' ? (
        <nav className={styles.nav} aria-label="Manager">
          {MANAGER_NAV.map(([to, key, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `${styles.tab} ${isActive ? styles.on : ''}`}>
              {t(key)}
            </NavLink>
          ))}
        </nav>
      ) : null}
    </header>
  )
}

export { styles as headerStyles }
