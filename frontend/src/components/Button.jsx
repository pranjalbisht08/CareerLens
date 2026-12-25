import { Link } from 'react-router-dom'

export default function Button({ children, to, variant = 'primary', className = '', ...props }) {
  const variants = {
    primary: 'bg-blue-600 text-white shadow-sm hover:bg-blue-700 active:bg-blue-800 focus-visible:ring-blue-300 focus-visible:ring-offset-white disabled:bg-blue-100 disabled:text-blue-900 disabled:shadow-none',
    secondary: 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 active:bg-slate-100 focus-visible:ring-slate-300 focus-visible:ring-offset-white disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-600',
    light: 'bg-white text-slate-900 shadow-sm hover:bg-blue-50 hover:text-slate-950 active:bg-blue-100 focus-visible:ring-blue-200 focus-visible:ring-offset-[#132343] disabled:bg-slate-200 disabled:text-slate-700 disabled:shadow-none',
  }
  const style = variants[variant] || variants.primary
  const classes = `inline-flex items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-offset-2 active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-100 ${style} ${className}`
  return to ? <Link to={to} className={classes}>{children}</Link> : <button className={classes} {...props}>{children}</button>
}
