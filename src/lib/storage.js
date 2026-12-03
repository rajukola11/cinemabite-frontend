// localStorage can throw (private mode, storage full, blocked). Never let that break ordering.

export function load(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function save(key, value) {
  try {
    if (value == null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* keep working in memory */
  }
}

export const KEYS = {
  session: 'cb.session',
  cart: 'cb.cart',
  orders: 'cb.orders',
  lang: 'cb.lang',
  checkoutKey: 'cb.checkoutKey',
}

/** Order access tokens, so the status page survives a closed tab. Keeps the latest 10. */
export function rememberOrder(id, token) {
  const orders = load(KEYS.orders, []).filter((o) => o.id !== id)
  save(KEYS.orders, [{ id, token, at: Date.now() }, ...orders].slice(0, 10))
}

export function orderToken(id) {
  return load(KEYS.orders, []).find((o) => o.id === id)?.token ?? null
}
