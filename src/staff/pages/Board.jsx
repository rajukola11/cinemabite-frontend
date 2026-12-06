import { useCallback, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useI18n } from '../../lib/i18n.jsx'
import { staffApi } from '../api'
import CancelDialog from '../components/CancelDialog.jsx'
import OrderCard from '../components/OrderCard.jsx'
import { disableSound, enableSound, chime, soundReady } from '../sound'
import { useStaffAuth } from '../StaffAuth.jsx'
import { useBoard, useTick } from '../useBoard'
import styles from './Board.module.css'

// What each role sees. "done" = delivered or cancelled in the last 3 hours.
const COLUMNS = {
  kitchen: ['paid', 'preparing', 'ready'],
  runner: ['ready', 'delivering', 'done'],
  manager: ['paid', 'preparing', 'ready', 'delivering', 'done'],
}

export default function Board() {
  const { token, staff, logout, expire } = useStaffAuth()
  const { t, lang, setLang } = useI18n()
  const [busy, setBusy] = useState(() => new Set())
  const [toast, setToast] = useState(null)
  const [cancelling, setCancelling] = useState(null)
  const [sound, setSound] = useState(soundReady())

  const showToast = useCallback((text, kind = 'info') => {
    setToast({ text, kind, id: Date.now() })
    setTimeout(() => setToast((cur) => (cur && Date.now() - cur.id >= 3900 ? null : cur)), 4000)
  }, [])

  const onNewOrder = useCallback(
    (order) => {
      chime()
      showToast(t('staff.new_order', { code: order.code }))
    },
    [showToast, t],
  )

  const { orders, connected, clockOffset, upsert } = useBoard(token, { onUnauthorized: expire, onNewOrder })
  useTick(15_000)
  const now = Date.now() + clockOffset

  const columns = useMemo(() => {
    const byStatus = {}
    for (const o of orders.values()) {
      const key = o.status === 'delivered' || o.status === 'cancelled' ? 'done' : o.status
      ;(byStatus[key] ??= []).push(o)
    }
    // Oldest first in work columns; newest first in "done".
    for (const [key, list] of Object.entries(byStatus)) {
      list.sort((a, b) => {
        const d = new Date(a.status_changed_at) - new Date(b.status_changed_at)
        return key === 'done' ? -d : d
      })
    }
    return byStatus
  }, [orders])

  if (!token) return <Navigate to="/staff/login" replace />

  const setBusyFor = (id, on) =>
    setBusy((prev) => {
      const next = new Set(prev)
      if (on) next.add(id)
      else next.delete(id)
      return next
    })

  const handleError = (err, order) => {
    if (err.status === 401) return expire()
    if (err.code === 'status_conflict') return showToast(t('staff.err.conflict', { code: order.code }), 'warn')
    if (err.code === 'action_not_allowed') return showToast(t('staff.err.not_allowed'), 'error')
    showToast(t('staff.err.generic'), 'error')
  }

  const act = async (order, status, cancelReason) => {
    setBusyFor(order.id, true)
    try {
      upsert(await staffApi.setStatus(token, order.id, status, order.status, cancelReason))
    } catch (err) {
      handleError(err, order)
    } finally {
      setBusyFor(order.id, false)
    }
  }

  const resolveIssue = async (order, issueId) => {
    try {
      upsert(await staffApi.resolveIssue(token, issueId))
    } catch (err) {
      handleError(err, order)
    }
  }

  const toggleSound = async () => {
    if (sound) {
      disableSound()
      setSound(false)
    } else {
      setSound(await enableSound())
    }
  }

  const visible = COLUMNS[staff.role] ?? COLUMNS.manager

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.who}>
          <strong>{staff.cinema.name}</strong>
          <span className="muted">
            {staff.name} · {t(`staff.role.${staff.role}`)}
          </span>
        </div>
        <span className={`${styles.conn} ${connected ? styles.connOn : ''}`}>
          {connected ? t('staff.live') : t('staff.offline')}
        </span>
        <button type="button" className={`${styles.hbtn} ${sound ? styles.hbtnOn : ''}`} onClick={toggleSound}>
          {sound ? t('staff.sound.on') : t('staff.sound.off')}
        </button>
        <button type="button" className={styles.hbtn} onClick={() => setLang(lang === 'de' ? 'en' : 'de')}>
          {lang === 'de' ? 'EN' : 'DE'}
        </button>
        <button type="button" className={styles.hbtn} onClick={logout}>
          {t('staff.logout')}
        </button>
      </header>

      <main className={styles.board} style={{ '--cols': visible.length }}>
        {visible.map((key) => {
          const list = columns[key] ?? []
          return (
            <section key={key} className={styles.column} aria-label={t(`staff.col.${key}`)}>
              <h2 className={styles.colTitle}>
                {t(`staff.col.${key}`)}
                <span className={styles.count}>{list.length}</span>
              </h2>
              <div className={styles.cards}>
                {list.length === 0 ? <p className={styles.empty}>{t('staff.col.empty')}</p> : null}
                {list.map((o) => (
                  <OrderCard
                    key={o.id}
                    order={o}
                    now={now}
                    busy={busy.has(o.id)}
                    timeZone={staff.cinema.timezone}
                    onAction={(order, status) => act(order, status)}
                    onCancel={setCancelling}
                    onResolveIssue={(issueId) => resolveIssue(o, issueId)}
                  />
                ))}
              </div>
            </section>
          )
        })}
      </main>

      {toast ? (
        <div key={toast.id} className={`${styles.toast} ${styles[`toast_${toast.kind}`]}`} role="status">
          {toast.text}
        </div>
      ) : null}

      {cancelling ? (
        <CancelDialog
          order={cancelling}
          onClose={() => setCancelling(null)}
          onConfirm={(reason) => {
            const order = cancelling
            setCancelling(null)
            act(order, 'cancelled', reason)
          }}
        />
      ) : null}
    </div>
  )
}
