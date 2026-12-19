import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'

export default function GuestRoute() {
  const { user, loading } = useAuth()
  if (loading) return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Checking your session…</div>
  return user ? <Navigate to="/dashboard" replace /> : <Outlet />
}
