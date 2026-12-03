import { useEffect, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { orderToken, rememberOrder } from './storage'

/**
 * The order token arrives as ?token=… (status link) or is already stored from checkout.
 * A token from the URL is saved, then removed from the address bar so it isn't
 * shared by accident in a screenshot.
 */
export function useOrderToken(orderId) {
  const location = useLocation()
  const navigate = useNavigate()
  const fromUrl = new URLSearchParams(location.search).get('token')
  const token = useMemo(() => fromUrl || orderToken(orderId), [fromUrl, orderId])

  useEffect(() => {
    if (fromUrl) {
      rememberOrder(orderId, fromUrl)
      navigate(location.pathname, { replace: true })
    }
  }, [fromUrl, orderId, location.pathname, navigate])

  return token
}
