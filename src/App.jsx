import { Navigate, Route, Routes } from 'react-router-dom'
import Checkout from './pages/Checkout.jsx'
import Help from './pages/Help.jsx'
import Landing from './pages/Landing.jsx'
import Menu from './pages/Menu.jsx'
import NoSession from './pages/NoSession.jsx'
import OrderStatus from './pages/OrderStatus.jsx'

/**
 * /s/:qrToken      QR code target: resolves the seat, then goes to the menu
 * /menu            menu + option sheet
 * /checkout        cart, tip, note, pay
 * /o/:orderId      live order status (?token=… on the first visit)
 * /o/:orderId/help report a problem
 */
export default function App() {
  return (
    <Routes>
      <Route path="/s/:qrToken" element={<Landing />} />
      <Route path="/menu" element={<Menu />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/o/:orderId" element={<OrderStatus />} />
      <Route path="/o/:orderId/help" element={<Help />} />
      <Route path="/" element={<NoSession />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
