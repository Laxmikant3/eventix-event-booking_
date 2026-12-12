import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Ticket,
  UserRound,
  X,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import Logo from './Logo'

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/search', label: 'Explore' },
  { to: '/bookings', label: 'My Bookings', protected: true },
]

function navClass({ isActive }) {
  return [
    'relative text-sm transition-colors',
    isActive ? 'text-white' : 'text-white/65 hover:text-white',
    'after:absolute after:-bottom-1.5 after:left-0 after:h-0.5 after:rounded-full after:bg-brand after:transition-all',
    isActive ? 'after:w-full' : 'after:w-0',
  ].join(' ')
}

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const profileRef = useRef(null)

  const isHome = location.pathname === '/'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
    setProfileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const solid = scrolled || !isHome || menuOpen
  const signOut = () => {
    logout()
    setProfileOpen(false)
    navigate('/')
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        solid
          ? 'border-b border-white/5 bg-ink/90 shadow-lg shadow-black/30 backdrop-blur-xl'
          : 'bg-gradient-to-b from-black/85 via-black/35 to-transparent'
      }`}
    >
      <div className="mx-auto flex h-[68px] max-w-[1600px] items-center gap-3 px-4 sm:gap-7 sm:px-6 lg:px-10">
        <button
          type="button"
          className="grid size-9 place-items-center rounded-md text-white/80 transition hover:bg-white/10 hover:text-white md:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>

        <Logo />

        <nav className="hidden items-center gap-7 md:flex">
          {LINKS.filter((link) => !link.protected || isAuthenticated).map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={navClass}>
              {link.label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink to="/admin" className={navClass}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
          <Link
            to="/search"
            className="grid size-9 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-brand-bright"
            aria-label="Search events"
          >
            <Search className="size-[19px]" />
          </Link>

          {isAuthenticated ? (
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                className="flex items-center gap-2 rounded-full p-0.5 pr-1 transition hover:bg-white/10"
                aria-haspopup="menu"
                aria-expanded={profileOpen}
              >
                <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-brand-bright to-brand-deep text-sm font-bold text-brand-ink ring-2 ring-brand/40">
                  {user.name?.charAt(0)?.toUpperCase() ?? <UserRound className="size-4" />}
                </span>
                <ChevronDown
                  className={`size-4 text-white/60 transition-transform ${profileOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {profileOpen && (
                <div className="animate-zoom-in absolute right-0 top-12 w-60 origin-top-right rounded-xl border border-white/10 bg-ink-raised/98 p-2 shadow-2xl backdrop-blur-xl">
                  <div className="border-b border-white/10 px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                    <p className="truncate text-xs text-smoke">{user.email}</p>
                    {isAdmin && (
                      <span className="mt-2 inline-block rounded bg-brand/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-bright">
                        Admin
                      </span>
                    )}
                  </div>
                  <Link
                    to="/bookings"
                    className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-white/80 transition hover:bg-white/5 hover:text-white"
                  >
                    <Ticket className="size-4 text-brand" /> My Bookings
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-white/80 transition hover:bg-white/5 hover:text-white"
                    >
                      <LayoutDashboard className="size-4 text-brand" /> Admin Studio
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={signOut}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-white/80 transition hover:bg-white/5 hover:text-white"
                  >
                    <LogOut className="size-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="rounded-md bg-brand px-4 py-1.5 text-sm font-semibold text-brand-ink shadow-lg shadow-brand/20 transition hover:bg-brand-bright sm:px-5 sm:py-2"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {menuOpen && (
        <div className="animate-fade-in border-t border-white/10 bg-ink/95 px-4 pb-5 pt-2 md:hidden">
          {LINKS.filter((link) => !link.protected || isAuthenticated).map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                  isActive ? 'bg-brand/10 text-brand-bright' : 'text-white/75 hover:bg-white/5'
                }`
              }
            >
              <CalendarDays className="size-4" />
              {link.label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink
              to="/admin"
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-white/75 transition hover:bg-white/5"
            >
              <LayoutDashboard className="size-4" /> Admin Studio
            </NavLink>
          )}
        </div>
      )}
    </header>
  )
}
