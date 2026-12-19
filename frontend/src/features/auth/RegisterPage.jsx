import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/Button.jsx'
import { AuthInput, FormMessage } from './AuthFields.jsx'
import AuthLayout from './AuthLayout.jsx'
import { useAuth } from './AuthContext.jsx'
import { getApiError } from '../../lib/apiErrors.js'

export default function RegisterPage() {
  const { register } = useAuth()
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const password = form.get('password')
    if (password !== form.get('password_confirmation')) {
      setError('The passwords do not match.')
      setSuccess('')
      return
    }
    setSubmitting(true)
    setError('')
    setSuccess('')
    try {
      await register({ full_name: form.get('full_name'), email: form.get('email'), password })
      setSuccess('Your account is ready. Sign in to continue.')
      formElement.reset()
    } catch (requestError) {
      setError(getApiError(requestError, 'Unable to create your account.'))
    } finally {
      setSubmitting(false)
    }
  }

  return <AuthLayout title="Create your account" subtitle="Start building a clearer picture of your career options." footer={<>Already have an account? <Link to="/login" className="font-semibold text-blue-600">Sign in</Link></>}>
    <form className="space-y-4" onSubmit={handleSubmit}>
      <AuthInput label="Full name" name="full_name" autoComplete="name" maxLength={150} placeholder="Your name" />
      <AuthInput label="Email address" name="email" type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" />
      <AuthInput label="Password" name="password" type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" />
      <AuthInput label="Confirm password" name="password_confirmation" type="password" autoComplete="new-password" minLength={8} placeholder="Enter your password again" />
      <p className="text-xs leading-5 text-slate-500">Choose a unique password. We’ll validate it securely when creating your account.</p>
      <FormMessage>{error}</FormMessage>
      <FormMessage variant="success">{success}</FormMessage>
      <Button className="w-full" type="submit" disabled={submitting}>{submitting ? 'Creating account…' : 'Create account'}</Button>
    </form>
  </AuthLayout>
}
