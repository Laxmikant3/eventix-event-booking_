import { Link } from 'react-router-dom'
import Logo from './Logo'

const YEAR = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-white/5 bg-ink px-4 pb-10 pt-12 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-[1500px]">
        <div className="flex flex-col justify-between gap-8 md:flex-row">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-smoke">
              Your next great night, one tap away. Concerts, sports, conferences and theatre —
              all in one place.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-10 gap-y-3 text-sm sm:grid-cols-3">
            <Link to="/" className="text-smoke transition hover:text-white">
              Home
            </Link>
            <Link to="/search" className="text-smoke transition hover:text-white">
              Explore
            </Link>
            <Link to="/bookings" className="text-smoke transition hover:text-white">
              My Bookings
            </Link>
            <Link to="/login" className="text-smoke transition hover:text-white">
              Sign In
            </Link>
            <Link to="/register" className="text-smoke transition hover:text-white">
              Create Account
            </Link>
            <a href="/api/health" className="text-smoke transition hover:text-white">
              API Status
            </a>
          </div>
        </div>
        <div className="mt-10 flex flex-col justify-between gap-3 border-t border-white/5 pt-6 text-xs text-white/35 sm:flex-row">
          <p>© {YEAR} Eventix. Built for the Incubyte TDD kata.</p>
          <p>Made with React, Tailwind CSS & FastAPI.</p>
        </div>
      </div>
    </footer>
  )
}
