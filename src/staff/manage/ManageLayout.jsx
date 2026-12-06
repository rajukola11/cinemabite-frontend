import { Navigate, Outlet } from 'react-router-dom'
import StaffHeader from '../components/StaffHeader.jsx'
import { useStaffAuth } from '../StaffAuth.jsx'
import s from './manage.module.css'

/** Guard + frame for /staff/manage/*. The backend enforces the manager role too. */
export default function ManageLayout() {
  const { token, staff } = useStaffAuth()
  if (!token) return <Navigate to="/staff/login" replace />
  if (staff.role !== 'manager') return <Navigate to="/staff" replace />
  return (
    <div className={s.shell}>
      <StaffHeader />
      <main className={s.page}>
        <Outlet />
      </main>
    </div>
  )
}
