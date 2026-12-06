import { useState } from 'react'
import { useI18n } from '../../lib/i18n.jsx'
import s from './manage.module.css'
import { ErrorNote, Field, Toggle } from './ui.jsx'
import { useLoad, useManageApi } from './useManageApi'

export default function SettingsPage() {
  const api = useManageApi()
  const { t } = useI18n()
  const cinema = useLoad(() => api.get('/cinema'), [api])
  const screens = useLoad(() => api.get('/auditoriums'), [api])
  const [draft, setDraft] = useState(null)
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(false)

  if (!cinema.data) return cinema.error ? <ErrorNote error={cinema.error} /> : <p className="muted">{t('mgr.loading')}</p>
  const c = cinema.data
  const form = draft ?? {
    name: c.name,
    order_open_minutes_before_start: c.order_open_minutes_before_start,
    order_close_minutes_before_end: c.order_close_minutes_before_end,
  }

  const patch = async (body) => {
    setError(null)
    setSaved(false)
    try {
      cinema.setData(await api.patch('/cinema', body))
      return true
    } catch (err) {
      setError(err)
      return false
    }
  }

  const save = async (e) => {
    e.preventDefault()
    const ok = await patch({
      name: form.name.trim(),
      order_open_minutes_before_start: Number(form.order_open_minutes_before_start),
      order_close_minutes_before_end: Number(form.order_close_minutes_before_end),
    })
    if (ok) {
      setDraft(null)
      setSaved(true)
    }
  }

  const pauseScreen = async (screen, paused) => {
    setError(null)
    try {
      await api.patch(`/auditoriums/${screen.id}`, { ordering_paused: paused })
      screens.reload()
    } catch (err) {
      setError(err)
    }
  }

  return (
    <>
      <div className={s.titleRow}>
        <h1>{t('mgr.set.title')}</h1>
      </div>
      <ErrorNote error={error} />

      <div className={`${s.bigSwitch} ${c.ordering_enabled ? '' : s.bigSwitchOff}`}>
        <Toggle checked={c.ordering_enabled} onChange={(on) => patch({ ordering_enabled: on })} />
        <div>
          <strong>{c.ordering_enabled ? t('mgr.set.kitchen_open') : t('mgr.set.kitchen_closed')}</strong>
          <span className="muted">{c.ordering_enabled ? t('mgr.set.kitchen_open_body') : t('mgr.set.kitchen_closed_body')}</span>
        </div>
      </div>

      <section className={s.section}>
        <h2>{t('mgr.set.pause_screens')}</h2>
        <ul className={s.rows}>
          {(screens.data ?? []).map((a) => (
            <li key={a.id} className={s.row}>
              <span className={s.rowMain}>{a.name}</span>
              <Toggle
                checked={!a.ordering_paused}
                onChange={(on) => pauseScreen(a, !on)}
                label={a.ordering_paused ? t('mgr.screens.paused') : t('mgr.screens.ordering')}
              />
            </li>
          ))}
        </ul>
      </section>

      <section className={s.section}>
        <h2>{t('mgr.set.window')}</h2>
        <form className={s.form} onSubmit={save}>
          <div className={s.grid2}>
            <Field label={t('mgr.set.cinema_name')}>
              {(id) => <input id={id} maxLength={120} required value={form.name} onChange={(e) => setDraft({ ...form, name: e.target.value })} />}
            </Field>
            <Field label={t('mgr.set.open_before')}>
              {(id) => (
                <input
                  id={id}
                  type="number"
                  min={0}
                  max={180}
                  value={form.order_open_minutes_before_start}
                  onChange={(e) => setDraft({ ...form, order_open_minutes_before_start: e.target.value })}
                />
              )}
            </Field>
            <Field label={t('mgr.set.close_before')}>
              {(id) => (
                <input
                  id={id}
                  type="number"
                  min={0}
                  max={180}
                  value={form.order_close_minutes_before_end}
                  onChange={(e) => setDraft({ ...form, order_close_minutes_before_end: e.target.value })}
                />
              )}
            </Field>
          </div>
          {saved ? <p className={s.success}>{t('mgr.saved')}</p> : null}
          <div className={s.actions}>
            <button type="submit" className={`${s.btn} ${s.primary}`} disabled={!draft}>
              {t('mgr.save')}
            </button>
          </div>
        </form>
      </section>
    </>
  )
}
