import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Minus,
  Plus,
  Ticket,
  X,
} from 'lucide-react'

import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import {
  categoryLabel,
  categoryTheme,
  eventLongDay,
  eventTime,
  money,
  pluralize,
} from '../utils/format'
import Poster from './Poster'

export default function BookingModal({ event, onClose, onBooked }) {
  const { isAuthenticated } = useAuth()
  const { push } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [quantity, setQuantity] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [booking, setBooking] = useState(null)

  useEffect(() => {
    setQuantity(1)
    setBooking(null)
  }, [event?.id])

  useEffect(() => {
    if (!event) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [event, onClose])

  if (!event) return null

  const theme = categoryTheme(event.category)
  const max = Math.max(1, event.seats_available)
  const blocked = event.is_past || event.is_sold_out
  const total = event.price * quantity

  const changeQuantity = (next) => {
    setQuantity(Math.min(max, Math.max(1, Number(next) || 1)))
  }

  const handleBook = async () => {
    if (!isAuthenticated) {
      push('Sign in to lock in your seats.', 'info')
      onClose()
      navigate(`/login?next=${encodeURIComponent(location.pathname)}`)
      return
    }
    setSubmitting(true)
    try {
      const data = await api.events.book(event.id, quantity)
      setBooking(data.booking)
      push('Booking confirmed. See you there!', 'success')
      onBooked?.(data.booking)
    } catch (error) {
      push(error.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[90] overflow-y-auto bg-black/75 px-3 py-6 backdrop-blur-[3px] sm:px-6 sm:py-10"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-label={event.name}
    >
      <div className="animate-zoom-in mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-white/10 bg-ink-soft shadow-[0_40px_120px_-20px_rgba(0,0,0,1)]">
        <div className="relative">
          <Poster event={event} className="aspect-[16/9] w-full sm:aspect-[2.4/1]">
            <div className="absolute inset-0 bg-gradient-to-t from-ink-soft via-ink-soft/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
              <span className="inline-block rounded bg-brand/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-brand-ink">
                {categoryLabel(event.category)}
              </span>
              <h2 className="font-display mt-2 text-3xl uppercase leading-none tracking-wide text-white drop-shadow-lg sm:text-4xl">
                {event.name}
              </h2>
            </div>
          </Poster>
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-ink/80 text-white ring-1 ring-white/20 transition hover:bg-brand hover:text-brand-ink"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        {booking ? (
          <div className="animate-fade-in px-6 py-9 text-center sm:px-10">
            <div className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-500/15 ring-2 ring-emerald-500/40">
              <CheckCircle2 className="size-8 text-emerald-400" />
            </div>
            <h3 className="mt-4 text-2xl font-bold text-white">You&apos;re going!</h3>
            <p className="mt-1 text-sm text-smoke">
              Booking <span className="text-white">#{booking.id}</span> is confirmed for{' '}
              <span className="text-white">{event.name}</span>.
            </p>

            <div className="mx-auto mt-6 max-w-md divide-y divide-white/10 rounded-xl border border-white/10 bg-ink-raised px-5 text-sm">
              <div className="flex items-center justify-between py-3">
                <span className="text-smoke">Tickets</span>
                <span className="font-semibold text-white">
                  {pluralize(booking.tickets, 'ticket')}
                </span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="text-smoke">Total paid</span>
                <span className="font-semibold text-brand-bright">{money(booking.total_price)}</span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="text-smoke">When</span>
                <span className="font-medium text-white">
                  {eventLongDay(event.starts_at)} · {eventTime(event.starts_at)}
                </span>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                to="/bookings"
                onClick={onClose}
                className="rounded-md bg-brand px-5 py-2.5 text-sm font-bold text-brand-ink transition hover:bg-brand-bright"
              >
                View my bookings
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="rounded-md bg-white/10 px-5 py-2.5 text-sm font-semibold text-white ring-1 ring-white/10 transition hover:bg-white/15"
              >
                Keep browsing
              </button>
            </div>
          </div>
        ) : (
          <div className="px-5 py-6 sm:px-7 sm:py-7">
            <div className="grid gap-6 md:grid-cols-[1fr_260px]">
              <div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-smoke">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-3.5 text-brand" />
                    {eventLongDay(event.starts_at)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="size-3.5 text-brand" />
                    {eventTime(event.starts_at)}
                  </span>
                  <span className="rounded border border-white/15 px-1.5 py-0.5 text-[10px] font-bold tracking-widest text-white/60">
                    {event.code}
                  </span>
                </div>

                <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-white/70">
                  <MapPin className="size-3.5 text-brand" /> {event.venue}
                </p>

                <p className="mt-4 text-sm leading-relaxed text-white/75">{event.description}</p>

                <div className="mt-5 flex flex-wrap gap-2 text-[11px]">
                  <span className={`rounded-full bg-gradient-to-r ${theme.gradient} px-2.5 py-1 font-semibold text-white/90`}>
                    {categoryLabel(event.category)}
                  </span>
                  <span className="rounded-full bg-white/5 px-2.5 py-1 text-white/65 ring-1 ring-white/10">
                    {event.is_sold_out ? 'Sold out' : `${event.seats_available} seats available`}
                  </span>
                  <span className="rounded-full bg-white/5 px-2.5 py-1 text-brand-bright ring-1 ring-brand/20">
                    {money(event.price)} per ticket
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-ink-raised p-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-smoke">
                  Choose tickets
                </p>
                <div className="mt-3 flex items-center justify-between rounded-lg border border-white/10 bg-ink p-1.5">
                  <button
                    type="button"
                    onClick={() => changeQuantity(quantity - 1)}
                    disabled={quantity <= 1}
                    className="grid size-8 place-items-center rounded-md text-white transition hover:bg-white/10 disabled:opacity-30"
                    aria-label="Remove a ticket"
                  >
                    <Minus className="size-4" />
                  </button>
                  <span className="text-lg font-bold text-white">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => changeQuantity(quantity + 1)}
                    disabled={quantity >= max}
                    className="grid size-8 place-items-center rounded-md text-white transition hover:bg-white/10 disabled:opacity-30"
                    aria-label="Add a ticket"
                  >
                    <Plus className="size-4" />
                  </button>
                </div>

                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-smoke">Total</span>
                  <span className="text-xl font-bold text-white">{money(total)}</span>
                </div>

                {blocked ? (
                  <div className="mt-4 rounded-md bg-white/5 px-3 py-2 text-center text-xs text-white/60">
                    {event.is_past
                      ? 'This event has already started.'
                      : 'This event is sold out.'}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleBook}
                    disabled={submitting}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-brand px-4 py-2.5 text-sm font-bold text-brand-ink transition hover:bg-brand-bright disabled:opacity-60"
                  >
                    {submitting ? (
                      <span className="size-4 animate-spin rounded-full border-2 border-brand-ink/40 border-t-brand-ink" />
                    ) : (
                      <Ticket className="size-4" />
                    )}
                    {isAuthenticated ? 'Confirm booking' : 'Sign in to book'}
                  </button>
                )}

                <p className="mt-3 text-center text-[10px] leading-relaxed text-white/35">
                  Seats are held only after confirmation. Cancellations are free until the event
                  starts.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
