import { Link } from 'react-router-dom'

export default function Button({ children, to, variant = 'primary', className = '', ...props }) {
  const style = variant === 'secondary' ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50' : 'bg-blue-600 text-white shadow-sm hover:bg-blue-700'
  const classes = `inline-flex items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold transition focus:outline-none focus:ring-4 focus:ring-blue-100 ${style} ${className}`
  return to ? <Link to={to} className={classes}>{children}</Link> : <button className={classes} {...props}>{children}</button>
}
