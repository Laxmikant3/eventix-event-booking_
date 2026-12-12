import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertCircle, ArrowRight, Loader2, Lock, Mail, Sparkles } from 'lucide-react'

import AuthLayout from '../components/AuthLayout'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const DEMOS = [
  { label: 'Attendee', email: 'demo@eventix.dev', password: 'Demo@123' },
  { label: 'Admin', email: 'admin@eventix.dev', password: 'Admin@123' },
]

export default function Login() {
  const { login, isAuthenticated, loading } = useAuth()
  const { push } = useToast()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const next = searchParams.get('next')
  const safeNext = next && next.startsWith('/') ? next : '/'

  const [form, setForm] = useState({ email: '', password: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!loading && isAuthenticated) navigate(safeNext, { replace: true })
  }, [loading, isAuthenticated, navigate, safeNext])

  const submit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const user = await login(form)
      push(`Welcome back, ${user.name.split(' ')[0]}.`, 'success')
      navigate(safeNext, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass =
    'h-11 w-full rounded-lg border border-white/10 bg-ink-raised/80 pl-10 pr-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-brand/60 focus:ring-2 focus:ring-brand/15'

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Your seats are waiting. Let's get you back to the good stuff."
      footer={
        <>
          New to Eventix?{' '}
          <Link
            to={`/register${next ? `?next=${encodeURIComponent(next)}` : ''}`}
            className="font-semibold text-brand-bright transition hover:text-brand"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2.5 text-xs text-red-300">
            <AlertCircle className="mt-0.5 size-4 shrink-0" /> {error}
          </div>
        )}

        <label className="block">
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-white/45">
            Email address
          </span>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/30" />
            <input
              required
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm((current) => ({ ...current, email: e.target.value }))}
              placeholder="you@example.com"
              className={inputClass}
            />
          </div>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-white/45">
            Password
          </span>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/30" />
            <input
              required
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm((current) => ({ ...current, password: e.target.value }))}
              placeholder="••••••••"
              className={inputClass}
            />
          </div>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand text-sm font-bold text-brand-ink shadow-lg shadow-brand/20 transition hover:bg-brand-bright disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <>
              Sign in <ArrowRight className="size-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">
          <Sparkles className="size-3 text-brand" /> Try the demo accounts
        </p>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {DEMOS.map((demo) => (
            <button
              key={demo.label}
              type="button"
              onClick={() => setForm({ email: demo.email, password: demo.password })}
              className="rounded-lg border border-white/10 bg-ink px-2.5 py-2 text-left transition hover:border-brand/40 hover:bg-brand/5"
            >
              <span className="block text-xs font-semibold text-white">{demo.label}</span>
              <span className="mt-0.5 block truncate text-[10px] text-white/35">{demo.email}</span>
            </button>
          ))}
        </div>
      </div>
    </AuthLayout>
  )
}
