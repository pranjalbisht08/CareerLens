export function AuthInput({ label, type = 'text', autoComplete, ...props }) {
  return <label className="block text-sm font-medium text-slate-700">{label}<input type={type} autoComplete={autoComplete} required className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50" {...props} /></label>
}

export function FormMessage({ children }) {
  return children ? <p role="alert" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{children}</p> : null
}
