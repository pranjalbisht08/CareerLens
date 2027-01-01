import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from '../components/AppLayout.jsx'
import DashboardPage from '../features/dashboard/DashboardPage.jsx'
import LandingPage from '../features/landing/LandingPage.jsx'
import LoginPage from '../features/auth/LoginPage.jsx'
import RegisterPage from '../features/auth/RegisterPage.jsx'
import ResumePage from '../features/resumes/ResumePage.jsx'
import RoleMatchesPage from '../features/matching/RoleMatchesPage.jsx'
import ProtectedRoute from '../features/auth/ProtectedRoute.jsx'
import GuestRoute from '../features/auth/GuestRoute.jsx'
import { AuthProvider } from '../features/auth/AuthContext.jsx'

export default function App() {
  return <AuthProvider><Routes><Route element={<AppLayout />}>
    <Route path="/" element={<LandingPage />} />
    <Route element={<GuestRoute />}>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
    </Route>
    <Route element={<ProtectedRoute />}>
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/resumes" element={<ResumePage />} />
      <Route path="/matches" element={<RoleMatchesPage />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Route></Routes></AuthProvider>
}
