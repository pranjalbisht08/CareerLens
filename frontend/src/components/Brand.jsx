import { Link } from 'react-router-dom'

export default function Brand({ light = false }) {
  return <Link to="/" className={`inline-flex items-center gap-2.5 font-semibold tracking-tight ${light ? 'text-white' : 'text-slate-950'}`}>
    <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-600 text-sm font-bold text-white shadow-sm">C</span>
    <span className="text-lg">CareerLens</span>
  </Link>
}
