import { Link } from 'react-router-dom'

export default function Logo({ className = '', to = '/' }) {
  return (
    <Link
      to={to}
      aria-label="Eventix home"
      className={`font-display text-[26px] leading-none tracking-[0.08em] text-brand transition hover:text-brand-bright sm:text-[30px] ${className}`}
    >
      EVENTIX
    </Link>
  )
}
