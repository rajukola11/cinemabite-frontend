import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../../lib/i18n.jsx'
import s from './manage.module.css'
import { ErrorNote, Field, Modal, parseRows, Toggle } from './ui.jsx'
import { useLoad, useManageApi } from './useManageApi'

const MODES = ['seat', 'aisle', 'pickup']

function rowSort(a, b) {
  return a.length - b.length || a.localeCompare(b)
}

export default function ScreensPage() {
  const api = useManageApi()
  const { t } = useI18n()
  const screens = useLoad(() => api.get('/auditoriums'), [api])
  const [selectedId, setSelectedId] = useState(null)
  const [newName, setNewName] = useState('')
  const [error, setError] = useState(null)

  const selected = screens.data?.find((a) => a.id === selectedId) ?? screens.data?.[0] ?? null

  const run = async (fn) => {
    setError(null)
    try {
      const out = await fn()
      await screens.reload()
      return out
    } catch (err) {
      setError(err)
      return null
    }
  }

  const addScreen = async (e) => {
    e.preventDefault()
    const created = await run(() => api.post('/auditoriums', { name: newName.trim() }))
    if (created) {
      setNewName('')
      setSelectedId(created.id)
    }
  }

  return (
    <>
      <div className={s.titleRow}>
        <h1>{t('mgr.screens.title')}</h1>
        <form className={s.inline} onSubmit={addScreen}>
          <input
            className={s.input}
            style={{ width: 220 }}
            aria-label={t('mgr.screens.name')}
            placeholder={t('mgr.screens.name')}
            maxLength={60}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button type="submit" className={`${s.btn} ${s.primary}`} disabled={!newName.trim()}>
            {t('mgr.screens.add')}
          </button>
        </form>
      </div>
      <p className={s.lead}>{t('mgr.screens.lead')}</p>
      <ErrorNote error={error ?? screens.error} />

      <div className={s.chips} role="tablist">
        {(screens.data ?? []).map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={selected?.id === a.id}
            className={`${s.chip} ${selected?.id === a.id ? s.chipOn : ''}`}
            onClick={() => setSelectedId(a.id)}
          >
            {a.name} · {t('mgr.screens.seats', { n: a.active_seat_count })}
            {a.ordering_paused ? ' ⏸' : ''}
          </button>
        ))}
      </div>

      {selected ? <ScreenDetail key={selected.id} screen={selected} onChanged={screens.reload} onError={setError} /> : null}
    </>
  )
}

function ScreenDetail({ screen, onChanged, onError }) {
  const api = useManageApi()
  const { t } = useI18n()
  const seats = useLoad(() => api.get(`/auditoriums/${screen.id}/seats`), [api, screen.id])
  const [gen, setGen] = useState({ rows: '', per_row: 12, first: 1 })
  const [notice, setNotice] = useState(null)
  const [seatOpen, setSeatOpen] = useState(null)

  const rows = parseRows(gen.rows)
  const patchScreen = async (patch) => {
    try {
      await api.patch(`/auditoriums/${screen.id}`, patch)
      onChanged()
    } catch (err) {
      onError(err)
    }
  }

  const addSeats = async (e) => {
    e.preventDefault()
    if (!rows) return
    setNotice(null)
    try {
      const res = await api.post(`/auditoriums/${screen.id}/seats`, {
        rows,
        seats_per_row: Number(gen.per_row),
        first_number: Number(gen.first),
      })
      setNotice(t('mgr.screens.seats_added', { created: res.created, skipped: res.skipped_existing }))
      seats.setData(res.seats)
      onChanged()
    } catch (err) {
      onError(err)
    }
  }

  const byRow = {}
  for (const seat of seats.data ?? []) (byRow[seat.row_label] ??= []).push(seat)
  const rowLabels = Object.keys(byRow).sort(rowSort)

  return (
    <>
      <section className={s.section}>
        <div className={s.sectionHead}>
          <h2>{screen.name}</h2>
          <Toggle
            checked={!screen.ordering_paused}
            onChange={(on) => patchScreen({ ordering_paused: !on })}
            label={screen.ordering_paused ? t('mgr.screens.paused') : t('mgr.screens.ordering')}
          />
          <label className={s.toggle}>
            {t('mgr.screens.mode')}
            <select
              className={s.input}
              style={{ width: 'auto' }}
              value={screen.delivery_mode}
              onChange={(e) => patchScreen({ delivery_mode: e.target.value })}
            >
              {MODES.map((m) => (
                <option key={m} value={m}>
                  {t(`mgr.mode.${m}`)}
                </option>
              ))}
            </select>
          </label>
          <Link to={`/staff/manage/screens/${screen.id}/qr`} className={`${s.btn} ${s.primary}`}>
            {t('mgr.screens.print')}
          </Link>
        </div>

        <form className={s.inline} onSubmit={addSeats}>
          <Field label={t('mgr.screens.rows')} hint={t('mgr.screens.rows_hint')} error={gen.rows && !rows ? t('mgr.screens.bad_rows') : null}>
            {(id) => <input id={id} placeholder="A-H" value={gen.rows} onChange={(e) => setGen({ ...gen, rows: e.target.value })} />}
          </Field>
          <Field label={t('mgr.screens.per_row')}>
            {(id) => (
              <input id={id} type="number" min={1} max={80} value={gen.per_row} onChange={(e) => setGen({ ...gen, per_row: e.target.value })} />
            )}
          </Field>
          <Field label={t('mgr.screens.first')}>
            {(id) => <input id={id} type="number" min={1} max={500} value={gen.first} onChange={(e) => setGen({ ...gen, first: e.target.value })} />}
          </Field>
          <button type="submit" className={`${s.btn} ${s.primary}`} disabled={!rows}>
            {t('mgr.screens.add_seats')}
          </button>
        </form>
        {notice ? <p className={s.success}>{notice}</p> : null}
      </section>

      <section className={s.section}>
        {rowLabels.length === 0 ? (
          <p className="muted">{t('mgr.screens.no_seats')}</p>
        ) : (
          <>
            <p className={s.rowSub}>{t('mgr.screens.click_seat')}</p>
            <div className={s.seatMap}>
              <div className={s.screenBar}>{t('mgr.screens.screen')}</div>
              {rowLabels.map((row) => (
                <div key={row} className={s.seatRow}>
                  <span className={s.rowLabel}>{row}</span>
                  {byRow[row].map((seat) => (
                    <button
                      key={seat.id}
                      type="button"
                      title={seat.label}
                      aria-label={t('mgr.seat.title', { label: seat.label })}
                      className={[
                        s.seat,
                        !seat.is_active && s.seatOff,
                        seat.delivery_mode === 'aisle' && s.seatAisle,
                        seat.delivery_mode === 'pickup' && s.seatPickup,
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => setSeatOpen(seat)}
                    >
                      {seat.number}
                    </button>
                  ))}
                  <span className={s.rowLabel}>{row}</span>
                </div>
              ))}
            </div>
            <div className={s.legend}>
              <span>
                <i /> {t('mgr.mode.default')}
              </span>
              <span>
                <i className={s.lAisle} /> {t('mgr.mode.aisle')}
              </span>
              <span>
                <i className={s.lPickup} /> {t('mgr.mode.pickup')}
              </span>
              <span>
                <i className={s.lOff} /> {t('mgr.screens.legend_off')}
              </span>
            </div>
          </>
        )}
      </section>

      {seatOpen ? (
        <SeatDialog
          seat={seatOpen}
          screenId={screen.id}
          onClose={() => setSeatOpen(null)}
          onChanged={(updated) => {
            seats.setData(seats.data.map((x) => (x.id === updated.id ? updated : x)))
            setSeatOpen(updated)
            onChanged()
          }}
        />
      ) : null}
    </>
  )
}

function SeatDialog({ seat, screenId, onClose, onChanged }) {
  const api = useManageApi()
  const { t } = useI18n()
  const [error, setError] = useState(null)
  const [newQr, setNewQr] = useState(null)

  const patch = async (body) => {
    setError(null)
    try {
      onChanged(await api.patch(`/seats/${seat.id}`, body))
    } catch (err) {
      setError(err)
    }
  }

  const rotate = async () => {
    setError(null)
    try {
      setNewQr(await api.post(`/seats/${seat.id}/qr/rotate`))
    } catch (err) {
      setError(err)
    }
  }

  return (
    <Modal title={t('mgr.seat.title', { label: seat.label })} onClose={onClose}>
      <Toggle checked={seat.is_active} onChange={(on) => patch({ is_active: on })} label={t('mgr.seat.active')} />
      <Field label={t('mgr.screens.mode')}>
        {(id) => (
          <select id={id} value={seat.delivery_mode ?? ''} onChange={(e) => patch({ delivery_mode: e.target.value || null })}>
            <option value="">{t('mgr.mode.default')}</option>
            {MODES.map((m) => (
              <option key={m} value={m}>
                {t(`mgr.mode.${m}`)}
              </option>
            ))}
          </select>
        )}
      </Field>
      <div className={s.field}>
        <button type="button" className={`${s.btn} ${s.danger}`} onClick={rotate}>
          {t('mgr.seat.new_qr')}
        </button>
        <small className={s.hint}>{t('mgr.seat.new_qr_hint')}</small>
      </div>
      {newQr ? (
        <div className={s.field}>
          <p className={s.success}>{t('mgr.seat.qr_done')}</p>
          <Link to={`/staff/manage/screens/${screenId}/qr?seat=${seat.id}`} className={`${s.btn} ${s.primary}`}>
            {t('mgr.seat.print_one')}
          </Link>
        </div>
      ) : null}
      <ErrorNote error={error} />
      <div className={s.actions}>
        <button type="button" className={s.btn} onClick={onClose}>
          OK
        </button>
      </div>
    </Modal>
  )
}
