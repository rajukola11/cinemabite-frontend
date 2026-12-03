const BASE = (import.meta.env.VITE_API_URL || '') + '/api/v1'

/** Mirrors the backend error shape: {"error": {"code", "message", "details"}}. Switch on `code`. */
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

export function apiUrl(path) {
  return BASE + path
}

export async function request(path, { method = 'GET', body, headers = {}, signal } = {}) {
  let res
  try {
    res = await fetch(apiUrl(path), {
      method,
      signal,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new ApiError(0, 'network_error', 'No connection')
  }

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const e = data?.error
    throw new ApiError(res.status, e?.code || 'http_error', e?.message || res.statusText, e?.details)
  }
  return data
}
