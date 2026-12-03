import { formatTime } from './format'

/** Text for `ordering.reason` from the backend when ordering is closed. */
export function closedMessage(t, ordering, lang, timeZone) {
  if (!ordering || ordering.open) return null
  const time = ordering.opens_at ? formatTime(ordering.opens_at, lang, timeZone) : ''
  return t(`closed.${ordering.reason}`, { time })
}
