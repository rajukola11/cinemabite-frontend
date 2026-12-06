import { ApiError, apiUrl, request } from '../api/client'

const auth = (token) => ({ Authorization: `Bearer ${token}` })

export const staffApi = {
  login: (email, password) => request('/staff/auth/login', { method: 'POST', body: { email, password } }),
  logout: (token) => request('/staff/auth/logout', { method: 'POST', headers: auth(token) }).catch(() => {}),
  me: (token) => request('/staff/me', { headers: auth(token) }),
  setStatus: (token, orderId, status, expectedStatus, cancelReason) =>
    request(`/staff/orders/${orderId}/status`, {
      method: 'POST',
      headers: auth(token),
      body: { status, expected_status: expectedStatus, cancel_reason: cancelReason ?? null },
    }),
  resolveIssue: (token, issueId) => request(`/staff/issues/${issueId}/resolve`, { method: 'POST', headers: auth(token) }),
}

/**
 * Server-sent events over fetch(), because EventSource can't send an Authorization header.
 * Calls onEvent(name, data) per message. Resolves when the stream ends; rejects on errors.
 */
export async function streamEvents(token, onEvent, signal) {
  const res = await fetch(apiUrl('/staff/orders/events'), {
    headers: { ...auth(token), Accept: 'text/event-stream' },
    signal,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new ApiError(res.status, body?.error?.code || 'http_error', body?.error?.message || res.statusText)
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) return
    buffer += value
    let sep
    while ((sep = buffer.indexOf('\n\n')) !== -1) {
      const block = buffer.slice(0, sep)
      buffer = buffer.slice(sep + 2)
      let event = 'message'
      const data = []
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim()
        else if (line.startsWith('data:')) data.push(line.slice(5).trimStart())
      }
      if (data.length) onEvent(event, JSON.parse(data.join('\n')))
    }
  }
}
