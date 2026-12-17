import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from '../components/AppLayout.jsx'
import DashboardPage from '../features/dashboard/DashboardPage.jsx'
import LandingPage from '../features/landing/LandingPage.jsx'
import LoginPage from '../features/auth/LoginPage.jsx'
import RegisterPage from '../features/auth/RegisterPage.jsx'

export default function App() {
  return <Routes><Route element={<AppLayout />}>
    <Route path="/" element={<LandingPage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/dashboard" element={<DashboardPage />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Route></Routes>
}
