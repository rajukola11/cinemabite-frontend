import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/endpoints'

// One fetch per cinema per page load; menu and checkout share it.
const cache = new Map()

export function useMenu(cinemaId) {
  const [state, setState] = useState(() => ({ menu: cache.get(cinemaId) ?? null, error: null }))

  const load = useCallback(
    async (signal) => {
      if (!cinemaId) return
      try {
        const menu = await api.getMenu(cinemaId, signal)
        cache.set(cinemaId, menu)
        setState({ menu, error: null })
      } catch (err) {
        if (err.name !== 'AbortError') setState((s) => ({ ...s, error: err }))
      }
    },
    [cinemaId],
  )

  useEffect(() => {
    const ctrl = new AbortController()
    load(ctrl.signal)
    return () => ctrl.abort()
  }, [load])

  return { menu: state.menu, error: state.error, reload: () => load() }
}

/** productId -> { product, variants by id } for quick lookups. */
export function indexMenu(menu) {
  const products = new Map()
  for (const c of menu?.categories ?? []) for (const p of c.products) products.set(p.id, p)
  return products
}
