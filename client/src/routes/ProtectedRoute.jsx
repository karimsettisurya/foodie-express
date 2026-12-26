import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
export function ProtectedRoute({ role = 'customer' }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <p role="status">Restoring session…</p>
  if (!user)
    return <Navigate replace to="/login" state={{ from: location.pathname }} />
  return role.split(',').includes(user.role) ? (
    <Outlet />
  ) : (
    <Navigate replace to={user.role === 'admin' ? '/admin' : '/'} />
  )
}
