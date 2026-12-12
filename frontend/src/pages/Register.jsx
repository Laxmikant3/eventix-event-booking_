import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertCircle, ArrowRight, Loader2, Lock, Mail, UserRound } from 'lucide-react'

import AuthLayout from '../components/AuthLayout'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function Register() {
  const { register, isAuthenticated, loading } = useAuth()
  const { push } = useToast()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const next = searchParams.get('next')
  const safeNext = next && next.startsWith('/') ? next : '/'

  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!loading && isAuthenticated) navigate(safeNext, { replace: true })
  }, [loading, isAuthenticated, navigate, safeNext])

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (form.password !== form.confirm) {
      setError('Passwords do not match.')
      return
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }
    setSubmitting(true)
    try {
      const user = await register({
        name: form.name,
        email: form.email,
        password: form.password,
      })
      push(`Welcome to Eventix, ${user.name.split(' ')[0]}!`, 'success')
      navigate(safeNext, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass =
    'h-11 w-full rounded-lg border border-white/10 bg-ink-raised/80 pl-10 pr-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-brand/60 focus:ring-2 focus:ring-brand/15'
  const labelClass =
    'mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-white/45'

  return (
    <AuthLayout
      title="Create your account"
      subtitle="One account for every ticket, cancellation and sold-out save."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`}
            className="font-semibold text-brand-bright transition hover:text-brand"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-3.5">
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2.5 text-xs text-red-300">
            <AlertCircle className="mt-0.5 size-4 shrink-0" /> {error}
          </div>
        )}

        <label className="block">
          <span className={labelClass}>Full name</span>
          <div className="relative">
            <UserRound className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/30" />
            <input
              required
              minLength={2}
              autoComplete="name"
              value={form.name}
              onChange={(e) => setForm((current) => ({ ...current, name: e.target.value }))}
              placeholder="Ada Lovelace"
              className={inputClass}
            />
          </div>
        </label>

        <label className="block">
          <span className={labelClass}>Email address</span>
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

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className={labelClass}>Password</span>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/30" />
              <input
                required
                minLength={6}
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => setForm((current) => ({ ...current, password: e.target.value }))}
                placeholder="Min. 6 chars"
                className={inputClass}
              />
            </div>
          </label>
          <label className="block">
            <span className={labelClass}>Confirm</span>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/30" />
              <input
                required
                minLength={6}
                type="password"
                autoComplete="new-password"
                value={form.confirm}
                onChange={(e) => setForm((current) => ({ ...current, confirm: e.target.value }))}
                placeholder="Repeat password"
                className={inputClass}
              />
            </div>
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-1 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand text-sm font-bold text-brand-ink shadow-lg shadow-brand/20 transition hover:bg-brand-bright disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <>
              Create account <ArrowRight className="size-4" />
            </>
          )}
        </button>

        <p className="text-center text-[10px] leading-relaxed text-white/30">
          By creating an account you agree to keep your ticket count honest and your seat
          cancellations early.
        </p>
      </form>
    </AuthLayout>
  )
}
