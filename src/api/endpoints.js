import { apiUrl, request } from './client'

const bearer = (token) => ({ Authorization: `Bearer ${token}` })
const orderAuth = (token) => ({ 'X-Order-Token': token })

export const api = {
  startSession: (qrToken) => request('/sessions', { method: 'POST', body: { qr_token: qrToken } }),
  getSession: (sessionToken) => request('/session', { headers: bearer(sessionToken) }),

  getMenu: (cinemaId, signal) => request(`/cinemas/${cinemaId}/menu`, { signal }),

  createOrder: (sessionToken, idempotencyKey, body) =>
    request('/orders', {
      method: 'POST',
      body,
      headers: { ...bearer(sessionToken), 'Idempotency-Key': idempotencyKey },
    }),
  getOrder: (orderId, token, signal) => request(`/orders/${orderId}`, { headers: orderAuth(token), signal }),
  // Stripe client secret + publishable key for the pay page. Idempotent.
  getPayment: (orderId, token) => request(`/orders/${orderId}/payment`, { method: 'POST', headers: orderAuth(token) }),
  orderEventsUrl: (orderId, token) => apiUrl(`/orders/${orderId}/events?token=${encodeURIComponent(token)}`),
  reportIssue: (orderId, token, body) =>
    request(`/orders/${orderId}/issues`, { method: 'POST', body, headers: orderAuth(token) }),

  // Dev-only backend routes (disabled when the API runs with ENV=prod).
  devSimulatePayment: (orderId) => request(`/dev/orders/${orderId}/simulate-payment`, { method: 'POST' }),
}
