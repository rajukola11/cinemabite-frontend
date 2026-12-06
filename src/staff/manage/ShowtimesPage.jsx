import { useState } from 'react'
import { useI18n } from '../../lib/i18n.jsx'
import { useStaffAuth } from '../StaffAuth.jsx'
import s from './manage.module.css'
import { ErrorNote, Field } from './ui.jsx'
import { useLoad, useManageApi } from './useManageApi'

/** YYYY-MM-DD for "today" in the cinema's time zone. */
function todayIn(timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}

function shiftDay(day, delta) {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + delta)
  return d.toISOString().slice(0, 10)
}

/**
 * Local date + time in the cinema's zone -> ISO string with the right UTC offset.
 * Works out the offset for that exact date, so it's right on both sides of a DST change.
 */
function zonedIso(day, time, timeZone) {
  const asUtc = new Date(`${day}T${time}:00Z`)
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
      .formatToParts(asUtc)
      .map((p) => [p.type, p.value]),
  )
  const shown = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute)
  const offsetMin = Math.round((shown - asUtc.getTime()) / 60000)
  const sign = offsetMin >= 0 ? '+' : '-'
  const abs = Math.abs(offsetMin)
  return `${day}T${time}:00${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`
}

export default function ShowtimesPage() {
  const api = useManageApi()
  const { staff } = useStaffAuth()
  const { t, lang } = useI18n()
  const tz = staff.cinema.timezone
  const [day, setDay] = useState(() => todayIn(tz))
  const screens = useLoad(() => api.get('/auditoriums'), [api])
  const list = useLoad(() => api.get(`/showtimes?day=${day}&days=1`), [api, day])
  const [form, setForm] = useState({ auditorium_id: '', movie_title: '', time: '20:00', duration: 120, repeat_days: 0 })
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [saving, setSaving] = useState(false)

  const fmtTime = (iso) => new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz }).format(new Date(iso))
  const fmtDay = new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${day}T12:00:00Z`))

  const screenId = form.auditorium_id || screens.data?.[0]?.id || ''

  const add = async (e) => {
    e.preventDefault()
    setError(null)
    setNotice(null)
    setSaving(true)
    const startsAt = zonedIso(day, form.time, tz)
    const endsAt = new Date(new Date(startsAt).getTime() + Number(form.duration) * 60000).toISOString()
    try {
      const created = await api.post('/showtimes', {
        auditorium_id: screenId,
        movie_title: form.movie_title.trim(),
        starts_at: startsAt,
        ends_at: endsAt,
        repeat_days: Number(form.repeat_days),
      })
      setNotice(t('mgr.show.created', { n: created.length }))
      setForm((f) => ({ ...f, movie_title: '' }))
      list.reload()
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  const remove = async (st) => {
    if (!window.confirm(t('mgr.confirm_delete', { name: `${st.movie_title} ${fmtTime(st.starts_at)}` }))) return
    setError(null)
    try {
      await api.del(`/showtimes/${st.id}`)
      list.reload()
    } catch (err) {
      setError(err)
    }
  }

  const byScreen = {}
  for (const st of list.data ?? []) (byScreen[st.auditorium_name] ??= []).push(st)

  return (
    <>
      <div className={s.titleRow}>
        <h1>{t('mgr.show.title')}</h1>
      </div>
      <p className={s.lead}>{t('mgr.show.lead')}</p>

      <section className={s.section}>
        <h2>{t('mgr.show.add')}</h2>
        {screens.data && screens.data.length === 0 ? (
          <p className="muted">{t('mgr.show.need_screen')}</p>
        ) : (
          <form className={s.form} onSubmit={add}>
            <div className={s.grid2}>
              <Field label={t('mgr.show.screen')}>
                {(id) => (
                  <select id={id} value={screenId} onChange={(e) => setForm({ ...form, auditorium_id: e.target.value })}>
                    {(screens.data ?? []).map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label={t('mgr.show.movie')}>
                {(id) => (
                  <input
                    id={id}
                    required
                    maxLength={200}
                    value={form.movie_title}
                    onChange={(e) => setForm({ ...form, movie_title: e.target.value })}
                  />
                )}
              </Field>
            </div>
            <div className={s.grid2}>
              <Field label={t('mgr.show.date')}>
                {(id) => <input id={id} type="date" required value={day} onChange={(e) => e.target.value && setDay(e.target.value)} />}
              </Field>
              <Field label={t('mgr.show.start')}>
                {(id) => <input id={id} type="time" required value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />}
              </Field>
              <Field label={t('mgr.show.duration')} hint={t('mgr.show.duration_hint')}>
                {(id) => (
                  <input
                    id={id}
                    type="number"
                    min={30}
                    max={360}
                    required
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  />
                )}
              </Field>
              <Field label={t('mgr.show.repeat')} hint={t('mgr.show.repeat_hint')}>
                {(id) => (
                  <input
                    id={id}
                    type="number"
                    min={0}
                    max={13}
                    value={form.repeat_days}
                    onChange={(e) => setForm({ ...form, repeat_days: e.target.value })}
                  />
                )}
              </Field>
            </div>
            <ErrorNote error={error} />
            {notice ? <p className={s.success}>{notice}</p> : null}
            <div className={s.actions}>
              <button type="submit" className={`${s.btn} ${s.primary}`} disabled={saving || !form.movie_title.trim() || !screenId}>
                {t('mgr.show.add')}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className={s.section}>
        <div className={s.sectionHead}>
          <h2>{fmtDay}</h2>
          <button type="button" className={s.btn} onClick={() => setDay(shiftDay(day, -1))}>
            {t('mgr.show.prev')}
          </button>
          <button type="button" className={s.btn} onClick={() => setDay(todayIn(tz))}>
            {t('mgr.show.today')}
          </button>
          <button type="button" className={s.btn} onClick={() => setDay(shiftDay(day, 1))}>
            {t('mgr.show.next')}
          </button>
        </div>
        {list.data && list.data.length === 0 ? <p className="muted">{t('mgr.show.none')}</p> : null}
        {Object.entries(byScreen).map(([screen, shows]) => (
          <div key={screen}>
            <p className={s.rowSub} style={{ marginTop: 8 }}>
              {screen}
            </p>
            <ul className={s.rows}>
              {shows.map((st) => (
                <li key={st.id} className={s.row}>
                  <span className="tabular" style={{ width: 120, fontWeight: 700 }}>
                    {fmtTime(st.starts_at)}–{fmtTime(st.ends_at)}
                  </span>
                  <div className={s.rowMain}>
                    <p className={s.rowTitle}>{st.movie_title}</p>
                  </div>
                  {st.order_count ? <span className={s.badge}>{t('mgr.show.orders', { n: st.order_count })}</span> : null}
                  <button type="button" className={`${s.btn} ${s.danger}`} disabled={st.order_count > 0} onClick={() => remove(st)}>
                    {t('mgr.delete')}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </>
  )
}
