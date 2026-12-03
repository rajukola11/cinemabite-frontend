import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api/endpoints'

const TERMINAL = new Set(['delivered', 'cancelled'])

/**
 * Loads an order and keeps it live over server-sent events.
 * EventSource reconnects by itself; we also refetch when the tab becomes visible,
 * because phones pause background tabs and can miss events.
 */
export function useOrder(orderId, token) {
  const [order, setOrder] = useState(null)
  const [error, setError] = useState(null)
  const [live, setLive] = useState(false)
  const esRef = useRef(null)

  const fetchOrder = useCallback(async () => {
    if (!token) return
    try {
      setOrder(await api.getOrder(orderId, token))
      setError(null)
    } catch (err) {
      setError(err)
    }
  }, [orderId, token])

  const status = order?.status
  const done = status ? TERMINAL.has(status) : false

  useEffect(() => {
    fetchOrder()
  }, [fetchOrder])

  useEffect(() => {
    if (!token || done || typeof EventSource === 'undefined') return undefined
    const es = new EventSource(api.orderEventsUrl(orderId, token))
    esRef.current = es
    es.addEventListener('order', (e) => {
      setOrder(JSON.parse(e.data))
      setLive(true)
    })
    es.onopen = () => setLive(true)
    es.onerror = () => setLive(false)
    return () => {
      es.close()
      esRef.current = null
      setLive(false)
    }
  }, [orderId, token, done])

  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && fetchOrder()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [fetchOrder])

  return { order, error, live, done, refetch: fetchOrder }
}
