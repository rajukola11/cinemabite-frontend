import { useState } from 'react'
import { formatTime } from '../../lib/format'
import { useI18n } from '../../lib/i18n.jsx'
import { useStaffAuth } from '../StaffAuth.jsx'
import s from './manage.module.css'
import { ErrorNote, Field, Modal, Toggle } from './ui.jsx'
import { useLoad, useManageApi } from './useManageApi'

const ROLES = ['kitchen', 'runner', 'manager']

/** Readable random password without look-alike characters. */
function generatePassword() {
  const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(14))
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join('')
}

export default function TeamPage() {
  const api = useManageApi()
  const { staff: me } = useStaffAuth()
  const { t, lang } = useI18n()
  const team = useLoad(() => api.get('/staff'), [api])
  const [form, setForm] = useState({ name: '', email: '', role: 'kitchen', password: '' })
  const [error, setError] = useState(null)
  const [passwordFor, setPasswordFor] = useState(null)

  const run = async (fn) => {
    setError(null)
    try {
      await fn()
      await team.reload()
      return true
    } catch (err) {
      setError(err)
      return false
    }
  }

  const add = async (e) => {
    e.preventDefault()
    const ok = await run(() => api.post('/staff', { ...form, name: form.name.trim(), email: form.email.trim() }))
    if (ok) setForm({ name: '', email: '', role: 'kitchen', password: '' })
  }

  const lastLogin = (iso) => {
    if (!iso) return t('mgr.team.never')
    const d = new Date(iso)
    const date = d.toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', { timeZone: me.cinema.timezone })
    return `${date} ${formatTime(iso, lang, me.cinema.timezone)}`
  }

  return (
    <>
      <div className={s.titleRow}>
        <h1>{t('mgr.team.title')}</h1>
      </div>
      <p className={s.lead}>{t('mgr.team.lead')}</p>
      <ErrorNote error={error ?? team.error} />

      <section className={s.section}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>{t('mgr.team.name')}</th>
              <th>{t('mgr.team.role')}</th>
              <th>{t('mgr.team.last_login')}</th>
              <th>{t('mgr.team.active')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(team.data ?? []).map((u) => {
              const isMe = u.id === me.id
              return (
                <tr key={u.id} className={u.is_active ? '' : s.hidden}>
                  <td>
                    <div className={s.rowTitle}>
                      {u.name} {isMe ? <span className={s.badge}>{t('mgr.team.you')}</span> : null}
                    </div>
                    <div className={s.rowSub}>{u.email}</div>
                  </td>
                  <td>
                    <select
                      className={s.input}
                      aria-label={`${t('mgr.team.role')}: ${u.name}`}
                      value={u.role}
                      disabled={isMe}
                      onChange={(e) => run(() => api.patch(`/staff/${u.id}`, { role: e.target.value }))}
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {t(`staff.role.${r}`)}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className={s.rowSub}>{lastLogin(u.last_login_at)}</td>
                  <td>
                    <Toggle
                      checked={u.is_active}
                      disabled={isMe}
                      onChange={(on) => run(() => api.patch(`/staff/${u.id}`, { is_active: on }))}
                      label={`${t('mgr.team.active')}: ${u.name}`}
                    />
                  </td>
                  <td>
                    <button type="button" className={s.btn} onClick={() => setPasswordFor(u)}>
                      {t('mgr.team.set_password')}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      <section className={s.section}>
        <h2>{t('mgr.team.add')}</h2>
        <form className={s.form} onSubmit={add}>
          <div className={s.grid2}>
            <Field label={t('mgr.team.name')}>
              {(id) => <input id={id} required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}
            </Field>
            <Field label={t('mgr.team.email')}>
              {(id) => (
                <input
                  id={id}
                  type="email"
                  required
                  autoComplete="off"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              )}
            </Field>
            <Field label={t('mgr.team.role')}>
              {(id) => (
                <select id={id} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {t(`staff.role.${r}`)}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label={t('mgr.team.password')} hint={t('mgr.team.password_hint')}>
              {(id) => (
                <div className={s.inline}>
                  <input
                    id={id}
                    className={s.input}
                    style={{ flex: 1 }}
                    required
                    minLength={10}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                  <button type="button" className={s.btn} onClick={() => setForm({ ...form, password: generatePassword() })}>
                    {t('mgr.team.generate')}
                  </button>
                </div>
              )}
            </Field>
          </div>
          <div className={s.actions}>
            <button type="submit" className={`${s.btn} ${s.primary}`} disabled={form.password.length < 10}>
              {t('mgr.team.add')}
            </button>
          </div>
        </form>
      </section>

      {passwordFor ? <PasswordDialog user={passwordFor} onClose={() => setPasswordFor(null)} /> : null}
    </>
  )
}

function PasswordDialog({ user, onClose }) {
  const api = useManageApi()
  const { t } = useI18n()
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    setError(null)
    try {
      await api.post(`/staff/${user.id}/password`, { password })
      setDone(true)
    } catch (err) {
      setError(err)
    }
  }

  return (
    <Modal title={t('mgr.team.set_password_for', { name: user.name })} onClose={onClose}>
      {done ? (
        <p className={s.success}>{t('mgr.team.password_set')}</p>
      ) : (
        <form className={s.form} onSubmit={save}>
          <Field label={t('mgr.team.password')} hint={t('mgr.team.set_password_hint')}>
            {(id) => (
              <div className={s.inline}>
                <input
                  id={id}
                  className={s.input}
                  style={{ flex: 1 }}
                  minLength={10}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button type="button" className={s.btn} onClick={() => setPassword(generatePassword())}>
                  {t('mgr.team.generate')}
                </button>
              </div>
            )}
          </Field>
          <ErrorNote error={error} />
          <div className={s.actions}>
            <button type="button" className={s.btn} onClick={onClose}>
              {t('mgr.cancel')}
            </button>
            <button type="submit" className={`${s.btn} ${s.primary}`} disabled={password.length < 10}>
              {t('mgr.save')}
            </button>
          </div>
        </form>
      )}
      {done ? (
        <div className={s.actions}>
          <button type="button" className={s.btn} onClick={onClose}>
            OK
          </button>
        </div>
      ) : null}
    </Modal>
  )
}
