import { useCallback, useEffect, useMemo, useState } from 'react'
import { request } from '../../api/client'
import { useStaffAuth } from '../StaffAuth.jsx'

/**
 * Authenticated calls to /manager/*. A 401 (signed out, deactivated) sends the
 * person back to the login screen.
 */
export function useManageApi() {
  const { token, expire } = useStaffAuth()

  return useMemo(() => {
    const call = async (method, path, body) => {
      try {
        return await request(`/manager${path}`, { method, body, headers: { Authorization: `Bearer ${token}` } })
      } catch (err) {
        if (err.status === 401) expire()
        throw err
      }
    }
    return {
      get: (path) => call('GET', path),
      post: (path, body) => call('POST', path, body),
      put: (path, body) => call('PUT', path, body),
      patch: (path, body) => call('PATCH', path, body),
      del: (path) => call('DELETE', path),
    }
  }, [token, expire])
}

/** Load something once, with reload(). */
export function useLoad(loader, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(loader, deps)

  const reload = useCallback(async () => {
    try {
      const data = await run()
      setState({ data, error: null, loading: false })
    } catch (error) {
      setState((s) => ({ ...s, error, loading: false }))
    }
  }, [run])

  useEffect(() => {
    reload()
  }, [reload])

  return { ...state, reload, setData: (data) => setState((s) => ({ ...s, data })) }
}
