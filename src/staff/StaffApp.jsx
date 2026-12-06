import { Navigate, Route, Routes } from 'react-router-dom'
import ManageLayout from './manage/ManageLayout.jsx'
import MenuPage from './manage/MenuPage.jsx'
import QrPrintPage from './manage/QrPrintPage.jsx'
import ScreensPage from './manage/ScreensPage.jsx'
import SettingsPage from './manage/SettingsPage.jsx'
import ShowtimesPage from './manage/ShowtimesPage.jsx'
import './manage/strings.js'
import TeamPage from './manage/TeamPage.jsx'
import Board from './pages/Board.jsx'
import Login from './pages/Login.jsx'
import { StaffAuthProvider, useStaffAuth } from './StaffAuth.jsx'
import './strings.js'

/** Everything under /staff. Loaded lazily, so customers never download it. */
export default function StaffApp() {
  return (
    <StaffAuthProvider>
      <Routes>
        <Route path="login" element={<Login />} />
        <Route index element={<Board />} />
        <Route path="manage" element={<ManageLayout />}>
          <Route index element={<Navigate to="menu" replace />} />
          <Route path="menu" element={<MenuPage />} />
          <Route path="showtimes" element={<ShowtimesPage />} />
          <Route path="screens" element={<ScreensPage />} />
          <Route path="team" element={<TeamPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        {/* Full-page print view, outside the layout. */}
        <Route path="manage/screens/:auditoriumId/qr" element={<ManagerOnly><QrPrintPage /></ManagerOnly>} />
        <Route path="*" element={<Navigate to="/staff" replace />} />
      </Routes>
    </StaffAuthProvider>
  )
}

function ManagerOnly({ children }) {
  const { token, staff } = useStaffAuth()
  if (!token) return <Navigate to="/staff/login" replace />
  if (staff.role !== 'manager') return <Navigate to="/staff" replace />
  return children
}
