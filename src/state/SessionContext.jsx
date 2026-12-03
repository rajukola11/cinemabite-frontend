import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../api/endpoints'
import { KEYS, load, save } from '../lib/storage'

/**
 * The ordering session from POST /sessions: which cinema, screen, seat and screening,
 * plus whether ordering is open. Persisted so a locked phone or reload doesn't lose it.
 */
const SessionContext = createContext(null)

function isExpired(info) {
  return info?.expires_at && new Date(info.expires_at) <= new Date()
}

export function SessionProvider({ children }) {
  const [state, setState] = useState(() => {
    const stored = load(KEYS.session)
    return stored && !isExpired(stored.info) ? stored : null
  })

  useEffect(() => save(KEYS.session, state), [state])

  const start = useCallback(async (qrToken) => {
    const res = await api.startSession(qrToken)
    const { session_token: token, ...info } = res
    // Only a real session (token) replaces the stored one. A "closed" answer is shown, not kept.
    if (token) setState({ token, info })
    return res
  }, [])

  const clear = useCallback(() => setState(null), [])

  // Re-check ordering status (paused, closing soon) without a rescan.
  const sessionToken = state?.token
  const refresh = useCallback(async () => {
    if (!sessionToken) return
    try {
      const info = await api.getSession(sessionToken)
      setState((s) => (s ? { ...s, info } : s))
    } catch (err) {
      if (err.status === 401) setState(null)
    }
  }, [sessionToken])

  // Phones suspend background tabs: refresh when the customer comes back.
  useEffect(() => {
    if (!state?.token) return undefined
    const onVisible = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVisible)
    const timer = setInterval(refresh, 60_000)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      clearInterval(timer)
    }
  }, [state?.token, refresh])

  const value = useMemo(
    () => ({ token: state?.token ?? null, info: state?.info ?? null, start, refresh, clear }),
    [state, start, refresh, clear],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  return useContext(SessionContext)
}
