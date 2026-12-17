import { Link } from 'react-router-dom'
import Button from '../../components/Button.jsx'
import { AuthInput, FormMessage } from './AuthFields.jsx'
import AuthLayout from './AuthLayout.jsx'

export default function RegisterPage() {
  return <AuthLayout title="Create your account" subtitle="Start building a clearer picture of your career options." footer={<>Already have an account? <Link to="/login" className="font-semibold text-blue-600">Sign in</Link></>}>
    <form className="space-y-4" onSubmit={(event) => event.preventDefault()}><AuthInput label="Full name" autoComplete="name" placeholder="Your name" /><AuthInput label="Email address" type="email" autoComplete="email" placeholder="you@example.com" /><AuthInput label="Password" type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" /><p className="text-xs leading-5 text-slate-500">Use at least 8 characters. Keep your password private and unique.</p><FormMessage>Account creation will be available when account APIs are implemented.</FormMessage><Button className="w-full" type="submit">Create account</Button></form>
  </AuthLayout>
}
