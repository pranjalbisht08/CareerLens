import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/Button.jsx'
import { AuthInput, FormMessage } from './AuthFields.jsx'
import AuthLayout from './AuthLayout.jsx'
import { useAuth } from './AuthContext.jsx'
import { getApiError } from '../../lib/apiErrors.js'

export default function LoginPage() {
  const { login } = useAuth()
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      await login({ email: form.get('email'), password: form.get('password') })
    } catch (requestError) {
      setError(getApiError(requestError, 'Unable to sign in with those details.'))
    } finally {
      setSubmitting(false)
    }
  }

  return <AuthLayout title="Welcome back" subtitle="Sign in to continue exploring your career journey." footer={<>New to CareerLens? <Link to="/register" className="font-semibold text-blue-600">Create an account</Link></>}>
    <form className="space-y-5" onSubmit={handleSubmit}>
      <AuthInput label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" />
      <AuthInput label="Password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" />
      <FormMessage>{error}</FormMessage>
      <Button className="w-full" type="submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'}</Button>
    </form>
  </AuthLayout>
}
