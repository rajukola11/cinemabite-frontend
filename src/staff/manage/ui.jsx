import { useEffect, useId } from 'react'
import { useI18n } from '../../lib/i18n.jsx'
import s from './manage.module.css'

export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <label className={`${s.toggle} ${disabled ? s.disabled : ''}`}>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className={s.track} aria-hidden="true" />
      {label ? <span>{label}</span> : null}
    </label>
  )
}

export function Field({ label, hint, children, error }) {
  const id = useId()
  const child = typeof children === 'function' ? children(id) : children
  return (
    <div className={s.field}>
      <label htmlFor={id}>{label}</label>
      {child}
      {hint ? <small className={s.hint}>{hint}</small> : null}
      {error ? <small className={s.fieldError}>{error}</small> : null}
    </div>
  )
}

export function Modal({ title, onClose, children, wide }) {
  const titleId = useId()
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className={s.backdrop} onMouseDown={onClose}>
      <div
        className={`${s.modal} ${wide ? s.wide : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 id={titleId}>{title}</h2>
        {children}
      </div>
    </div>
  )
}

export function ErrorNote({ error }) {
  const { t } = useI18n()
  if (!error) return null
  const text = error.code === 'network_error' ? t('common.network_error') : error.message || t('common.generic_error')
  return (
    <p className={s.error} role="alert">
      {text}
    </p>
  )
}

/** "4,50" / "4.50" / "4" -> 450. Returns null when it isn't a price. */
export function parseEuros(text) {
  const clean = String(text).trim().replace(/\s|€/g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null
  return Math.round(parseFloat(clean) * 100)
}

export function centsToInput(cents, lang) {
  const v = (cents / 100).toFixed(2)
  return lang === 'de' ? v.replace('.', ',') : v
}

/** "A-H" -> [A..H], "A,B,D" -> [A,B,D], "AA-AC" -> [AA,AB,AC]. Returns null when it can't be read. */
export function parseRows(text) {
  const parts = text
    .toUpperCase()
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
  const rows = []
  for (const part of parts) {
    const range = part.match(/^([A-Z]+)\s*-\s*([A-Z]+)$/)
    if (range) {
      const [from, to] = [range[1], range[2]]
      if (from.length !== to.length || from.length > 2) return null
      const toNum = (r) => [...r].reduce((n, ch) => n * 26 + (ch.charCodeAt(0) - 64), 0)
      const fromNum = (n, len) => {
        let out = ''
        for (let i = 0; i < len; i++) {
          out = String.fromCharCode(65 + ((n - 1) % 26)) + out
          n = Math.floor((n - 1) / 26)
        }
        return out
      }
      const a = toNum(from)
      const b = toNum(to)
      if (b < a || b - a > 40) return null
      for (let n = a; n <= b; n++) rows.push(fromNum(n, from.length))
    } else if (/^[A-Z0-9]{1,4}$/.test(part)) {
      rows.push(part)
    } else {
      return null
    }
  }
  return rows.length ? [...new Set(rows)] : null
}
