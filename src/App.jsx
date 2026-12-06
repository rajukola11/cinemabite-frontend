import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import StateScreen from './components/StateScreen.jsx'
import Checkout from './pages/Checkout.jsx'
import Help from './pages/Help.jsx'
import Landing from './pages/Landing.jsx'
import Menu from './pages/Menu.jsx'
import NoSession from './pages/NoSession.jsx'
import OrderStatus from './pages/OrderStatus.jsx'

// Staff board is a separate chunk: customers on mobile data never download it.
const StaffApp = lazy(() => import('./staff/StaffApp.jsx'))

/**
 * /s/:qrToken      QR code target: resolves the seat, then goes to the menu
 * /menu            menu + option sheet
 * /checkout        cart, tip, note, pay
 * /o/:orderId      live order status (?token=… on the first visit)
 * /o/:orderId/help report a problem
 * /staff/*         staff login + live order board (lazy loaded)
 */
export default function App() {
  return (
    <Routes>
      <Route path="/s/:qrToken" element={<Landing />} />
      <Route path="/menu" element={<Menu />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/o/:orderId" element={<OrderStatus />} />
      <Route path="/o/:orderId/help" element={<Help />} />
      <Route
        path="/staff/*"
        element={
          <Suspense fallback={<StateScreen icon="loading" />}>
            <StaffApp />
          </Suspense>
        }
      />
      <Route path="/" element={<NoSession />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
