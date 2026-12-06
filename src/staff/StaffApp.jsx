import { Navigate, Route, Routes } from 'react-router-dom'
import Board from './pages/Board.jsx'
import Login from './pages/Login.jsx'
import { StaffAuthProvider } from './StaffAuth.jsx'
import './strings.js'

/** Everything under /staff. Loaded lazily, so customers never download it. */
export default function StaffApp() {
  return (
    <StaffAuthProvider>
      <Routes>
        <Route path="login" element={<Login />} />
        <Route index element={<Board />} />
        <Route path="*" element={<Navigate to="/staff" replace />} />
      </Routes>
    </StaffAuthProvider>
  )
}
