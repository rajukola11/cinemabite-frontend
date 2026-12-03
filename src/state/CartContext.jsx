import { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import { KEYS, load, save } from '../lib/storage'
import { useSession } from './SessionContext'

/**
 * Cart lines: { key, productId, variantId, name, variantName, unitPriceCents, quantity }.
 * Prices here are for display only; the backend recalculates everything.
 * The cart belongs to one seat + screening, so scanning another seat starts a new one.
 */
const CartContext = createContext(null)

export const MAX_QTY = 20

const lineKey = (productId, variantId) => `${productId}:${variantId ?? ''}`

function reducer(state, action) {
  switch (action.type) {
    case 'add': {
      const { item, quantity } = action
      const key = lineKey(item.productId, item.variantId)
      const existing = state.lines.find((l) => l.key === key)
      const lines = existing
        ? state.lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + quantity) } : l))
        : [...state.lines, { ...item, key, quantity: Math.min(MAX_QTY, quantity) }]
      return { ...state, lines }
    }
    case 'setQty': {
      const lines = state.lines
        .map((l) => (l.key === action.key ? { ...l, quantity: Math.min(MAX_QTY, action.quantity) } : l))
        .filter((l) => l.quantity > 0)
      return { ...state, lines }
    }
    case 'remove':
      return { ...state, lines: state.lines.filter((l) => l.key !== action.key) }
    case 'clear':
      return { ...state, lines: [] }
    case 'reset':
      return { owner: action.owner, lines: [] }
    default:
      return state
  }
}

function ownerOf(info) {
  return info ? `${info.seat.id}:${info.showtime?.id ?? ''}` : null
}

export function CartProvider({ children }) {
  const { info } = useSession()
  const owner = ownerOf(info)
  const [state, dispatch] = useReducer(reducer, null, () => load(KEYS.cart, { owner: null, lines: [] }))

  useEffect(() => {
    if (owner && state.owner !== owner) dispatch({ type: 'reset', owner })
  }, [owner, state.owner])

  useEffect(() => save(KEYS.cart, state), [state])

  const value = useMemo(() => {
    const lines = state.owner === owner ? state.lines : []
    return {
      lines,
      count: lines.reduce((n, l) => n + l.quantity, 0),
      subtotalCents: lines.reduce((n, l) => n + l.quantity * l.unitPriceCents, 0),
      quantityOf: (productId) => lines.filter((l) => l.productId === productId).reduce((n, l) => n + l.quantity, 0),
      add: (item, quantity = 1) => dispatch({ type: 'add', item, quantity }),
      setQty: (key, quantity) => dispatch({ type: 'setQty', key, quantity }),
      remove: (key) => dispatch({ type: 'remove', key }),
      clear: () => dispatch({ type: 'clear' }),
    }
  }, [state, owner])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  return useContext(CartContext)
}
