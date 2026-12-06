import { useEffect, useId, useState } from 'react'
import { useI18n } from '../../lib/i18n.jsx'
import styles from './CancelDialog.module.css'

const PRESETS = ['sold_out', 'guest_left', 'duplicate']

export default function CancelDialog({ order, onConfirm, onClose }) {
  const { t } = useI18n()
  const titleId = useId()
  const [reason, setReason] = useState('')

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={titleId}>{t('staff.cancel.title', { code: order.code })}</h2>
        <div className={styles.presets}>
          {PRESETS.map((p) => {
            const text = t(`staff.cancel.${p}`)
            return (
              <button
                key={p}
                type="button"
                className={`${styles.preset} ${reason === text ? styles.on : ''}`}
                onClick={() => setReason(text)}
              >
                {text}
              </button>
            )
          })}
        </div>
        <label className={styles.label} htmlFor="cancel-reason">
          {t('staff.cancel.reason')}
        </label>
        <input
          id="cancel-reason"
          className={styles.input}
          maxLength={200}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          autoFocus
        />
        <p className={styles.note}>{t('staff.cancel.refund_note')}</p>
        <div className={styles.buttons}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t('staff.cancel.keep')}
          </button>
          <button
            type="button"
            className={`btn ${styles.danger}`}
            disabled={!reason.trim()}
            onClick={() => onConfirm(reason.trim())}
          >
            {t('staff.cancel.confirm')}
          </button>
        </div>
      </div>
    </div>
  )
}
