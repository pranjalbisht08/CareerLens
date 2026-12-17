import { Link } from 'react-router-dom'
import Button from '../../components/Button.jsx'
import { AuthInput, FormMessage } from './AuthFields.jsx'
import AuthLayout from './AuthLayout.jsx'

export default function LoginPage() {
  return <AuthLayout title="Welcome back" subtitle="Sign in to continue exploring your career journey." footer={<>New to CareerLens? <Link to="/register" className="font-semibold text-blue-600">Create an account</Link></>}>
    <form className="space-y-5" onSubmit={(event) => event.preventDefault()}><AuthInput label="Email address" type="email" autoComplete="email" placeholder="you@example.com" /><AuthInput label="Password" type="password" autoComplete="current-password" placeholder="Enter your password" /><div className="flex justify-end"><button type="button" className="text-sm font-medium text-blue-600">Forgot password?</button></div><FormMessage>Sign-in will be available when account APIs are implemented.</FormMessage><Button className="w-full" type="submit">Sign in</Button></form>
  </AuthLayout>
}
