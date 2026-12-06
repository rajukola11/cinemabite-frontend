import { useCallback, useEffect, useRef, useState } from 'react'
import { streamEvents } from './api'

/**
 * Live list of the cinema's orders. The stream starts with a full snapshot, then sends one
 * order per change, so there's no gap between "load list" and "listen". Reconnects with
 * backoff; every reconnect gets a fresh snapshot.
 */
export function useBoard(token, { onUnauthorized, onNewOrder, onNewIssue }) {
  const [orders, setOrders] = useState(() => new Map())
  const [connected, setConnected] = useState(false)
  const [clockOffset, setClockOffset] = useState(0) // server time - local time, ms
  const callbacks = useRef({ onUnauthorized, onNewOrder, onNewIssue })
  useEffect(() => {
    callbacks.current = { onUnauthorized, onNewOrder, onNewIssue }
  })

  useEffect(() => {
    if (!token) return undefined
    const ctrl = new AbortController()
    let attempt = 0
    // Order ids this board has seen, to tell "new paid order" apart from an update.
    const known = new Set()
    // Issue ids this board has seen, to alert once per new problem report.
    const knownIssues = new Set()

    const onEvent = (name, data) => {
      if (name === 'snapshot') {
        data.orders.forEach((o) => {
          known.add(o.id)
          o.open_issues.forEach((i) => knownIssues.add(i.id))
        })
        setOrders(new Map(data.orders.map((o) => [o.id, o])))
        setClockOffset(new Date(data.server_time).getTime() - Date.now())
        setConnected(true)
        attempt = 0
      } else if (name === 'order') {
        if (!known.has(data.id)) {
          known.add(data.id)
          if (data.status === 'paid') callbacks.current.onNewOrder?.(data)
        }
        const fresh = data.open_issues.filter((i) => !knownIssues.has(i.id))
        fresh.forEach((i) => knownIssues.add(i.id))
        if (fresh.length) callbacks.current.onNewIssue?.(data)
        setOrders((prev) => new Map(prev).set(data.id, data))
      }
    }

    ;(async () => {
      while (!ctrl.signal.aborted) {
        try {
          await streamEvents(token, onEvent, ctrl.signal)
        } catch (err) {
          if (ctrl.signal.aborted) return
          if (err.status === 401) {
            callbacks.current.onUnauthorized?.()
            return
          }
        }
        setConnected(false)
        attempt += 1
        const delay = Math.min(10_000, 1000 * 2 ** Math.min(attempt, 4))
        await new Promise((r) => setTimeout(r, delay))
      }
    })()

    return () => ctrl.abort()
  }, [token])

  /** Apply a server response right away instead of waiting for the event. */
  const upsert = useCallback((order) => {
    setOrders((prev) => new Map(prev).set(order.id, order))
  }, [])

  return { orders, connected, clockOffset, upsert }
}

/** Re-render every `ms` so "waiting 6 min" timers move. */
export function useTick(ms = 15_000) {
  const [, setN] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setN((n) => n + 1), ms)
    return () => clearInterval(id)
  }, [ms])
}