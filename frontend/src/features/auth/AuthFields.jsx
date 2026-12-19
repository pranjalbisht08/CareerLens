export function AuthInput({ label, type = 'text', autoComplete, ...props }) {
  return <label className="block text-sm font-medium text-slate-700">{label}<input type={type} autoComplete={autoComplete} required className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50" {...props} /></label>
}

export function FormMessage({ children, variant = 'error' }) {
  const classes = variant === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
  return children ? <p role={variant === 'success' ? 'status' : 'alert'} className={`rounded-xl px-4 py-3 text-sm ${classes}`}>{children}</p> : null
}
