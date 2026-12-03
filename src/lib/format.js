const moneyFormatters = new Map()

/** Cents → "5,50 €" (de) or "€5.50" (en). Amounts from the API are integer cents, VAT included. */
export function formatMoney(cents, currency = 'EUR', lang = 'de') {
  const key = `${lang}:${currency}`
  if (!moneyFormatters.has(key)) {
    moneyFormatters.set(key, new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-GB', { style: 'currency', currency }))
  }
  return moneyFormatters.get(key).format(cents / 100)
}

export function formatTime(iso, lang = 'de', timeZone = 'Europe/Berlin') {
  return new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-GB', { hour: '2-digit', minute: '2-digit', timeZone }).format(
    new Date(iso),
  )
}
