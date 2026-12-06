import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { load, save } from '../lib/storage'
import { staffApi } from './api'

const KEY = 'cb.staff'
const StaffAuthContext = createContext(null)

function initial() {
  const stored = load(KEY)
  if (!stored || new Date(stored.expires_at) <= new Date()) return null
  return stored
}

export function StaffAuthProvider({ children }) {
  const [auth, setAuth] = useState(initial)

  const login = useCallback(async (email, password) => {
    const res = await staffApi.login(email, password)
    const value = { token: res.token, expires_at: res.expires_at, staff: res.staff }
    save(KEY, value)
    setAuth(value)
  }, [])

  const token = auth?.token
  const logout = useCallback(async () => {
    if (token) await staffApi.logout(token)
    save(KEY, null)
    setAuth(null)
  }, [token])

  // Called when the server says the token is no longer valid.
  const expire = useCallback(() => {
    save(KEY, null)
    setAuth(null)
  }, [])

  const value = useMemo(
    () => ({ token: auth?.token ?? null, staff: auth?.staff ?? null, login, logout, expire }),
    [auth, login, logout, expire],
  )
  return <StaffAuthContext.Provider value={value}>{children}</StaffAuthContext.Provider>
}

export function useStaffAuth() {
  return useContext(StaffAuthContext)
}
