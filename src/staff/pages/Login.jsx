import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useI18n } from '../../lib/i18n.jsx'
import { useStaffAuth } from '../StaffAuth.jsx'
import styles from './Login.module.css'

export default function Login() {
  const { token, login } = useStaffAuth()
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)

  if (token) return <Navigate to="/staff" replace />

  const submit = async (e) => {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      await login(email, password)
    } catch (err) {
      setSending(false)
      setError(
        err.code === 'invalid_credentials'
          ? t('staff.login.invalid')
          : err.code === 'too_many_attempts'
            ? t('staff.login.too_many')
            : err.code === 'network_error'
              ? t('common.network_error')
              : t('common.generic_error'),
      )
    }
  }

  return (
    <main className={styles.wrap}>
      <form className={styles.form} onSubmit={submit}>
        <div className={styles.brand}>
          <img src="/favicon.svg" alt="" width="40" height="40" />
          <span>CinemaBite</span>
        </div>
        <h1>{t('staff.login.title')}</h1>
        <label className={styles.field}>
          <span>{t('staff.login.email')}</span>
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className={styles.field}>
          <span>{t('staff.login.password')}</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="btn btn-primary btn-block" disabled={sending}>
          {t('staff.login.submit')}
        </button>
      </form>
    </main>
  )
}
