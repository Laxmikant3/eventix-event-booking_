import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, MapPin, Ticket, TicketX, TrendingUp, X } from 'lucide-react'

import { api } from '../api/client'
import Footer from '../components/Footer'
import Poster from '../components/Poster'
import { useToast } from '../context/ToastContext'
import {
  bookingDate,
  categoryLabel,
  eventDateTime,
  money,
  pluralize,
} from '../utils/format'

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'cancelled', label: 'Cancelled' },
]

function StatusBadge({ booking }) {
  if (booking.status === 'cancelled') {
    return (
      <span className="rounded-full bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/40 ring-1 ring-white/10">
        Cancelled
      </span>
    )
  }
  if (booking.event.is_past) {
    return (
      <span className="rounded-full bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/50 ring-1 ring-white/10">
        Attended
      </span>
    )
  }
  return (
    <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-500/25">
      Confirmed
    </span>
  )
}

export default function MyBookings() {
  const { push } = useToast()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('all')
  const [confirmId, setConfirmId] = useState(null)
  const [cancelling, setCancelling] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api.bookings.mine()
      setBookings(data.bookings)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const visible = useMemo(
    () => bookings.filter((booking) => tab === 'all' || booking.status === tab),
    [bookings, tab],
  )

  const stats = useMemo(() => {
    const confirmed = bookings.filter((booking) => booking.status === 'confirmed')
    const tickets = confirmed.reduce((sum, booking) => sum + booking.tickets, 0)
    const spend = confirmed.reduce((sum, booking) => sum + booking.total_price, 0)
    const upcoming = confirmed.filter((booking) => !booking.event.is_past).length
    return { upcoming, tickets, spend }
  }, [bookings])

  const cancel = async (booking) => {
    setCancelling(booking.id)
    try {
      await api.bookings.cancel(booking.id)
      push('Booking cancelled — your seats are back on sale.', 'success')
      setConfirmId(null)
      await load()
    } catch (err) {
      push(err.message, 'error')
    } finally {
      setCancelling(null)
    }
  }

  return (
    <div className="min-h-screen pt-24 sm:pt-28">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-brand">
              Your tickets
            </p>
            <h1 className="font-display mt-2 text-4xl uppercase tracking-wide text-white sm:text-5xl">
              My Bookings
            </h1>
            <p className="mt-3 max-w-xl text-sm text-smoke">
              Every night you&apos;ve locked in. Cancel before the event starts and the seats go
              straight back to the pool.
            </p>
          </div>
          <Link
            to="/search"
            className="inline-flex shrink-0 items-center gap-2 rounded-md bg-brand px-5 py-2.5 text-sm font-bold text-brand-ink transition hover:bg-brand-bright"
          >
            <Ticket className="size-4" /> Find more events
          </Link>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            { icon: CalendarDays, label: 'Upcoming nights', value: stats.upcoming },
            { icon: Ticket, label: 'Tickets booked', value: stats.tickets },
            { icon: TrendingUp, label: 'Total spent', value: money(stats.spend) },
          ].map((stat) => (
            <div
              key={stat.label}
              className="flex items-center gap-4 rounded-xl border border-white/5 bg-ink-raised/70 p-4"
            >
              <div className="grid size-10 place-items-center rounded-lg bg-brand/10 text-brand ring-1 ring-brand/20">
                <stat.icon className="size-5" />
              </div>
              <div>
                <p className="text-xl font-bold leading-none text-white">{stat.value}</p>
                <p className="mt-1.5 text-[11px] uppercase tracking-wider text-smoke">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex items-center gap-1 border-b border-white/10">
          {TABS.map((item) => {
            const count =
              item.key === 'all'
                ? bookings.length
                : bookings.filter((booking) => booking.status === item.key).length
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`relative px-4 py-3 text-sm font-semibold transition ${
                  tab === item.key ? 'text-white' : 'text-white/45 hover:text-white/75'
                }`}
              >
                {item.label}
                <span className="ml-1.5 text-xs text-white/30">{count}</span>
                {tab === item.key && (
                  <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-brand" />
                )}
              </button>
            )
          })}
        </div>

        <div className="pb-16 pt-5">
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((item) => (
                <div key={item} className="skeleton h-40 rounded-xl sm:h-36" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-6">
              <p className="text-sm text-red-300">{error}</p>
              <button
                type="button"
                onClick={load}
                className="mt-3 text-xs font-semibold text-white underline"
              >
                Try again
              </button>
            </div>
          ) : visible.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-ink-raised/50 px-6 py-20 text-center">
              <TicketX className="mx-auto size-10 text-white/20" />
              <h2 className="mt-4 text-lg font-semibold text-white">
                {bookings.length === 0 ? 'No bookings yet' : `No ${tab} bookings`}
              </h2>
              <p className="mx-auto mt-1.5 max-w-sm text-sm text-smoke">
                {bookings.length === 0
                  ? 'Your future great nights will show up here. Go find something worth leaving the house for.'
                  : 'Try another tab to see the rest of your bookings.'}
              </p>
              {bookings.length === 0 && (
                <Link
                  to="/search"
                  className="mt-6 inline-flex items-center gap-2 rounded-md bg-brand px-5 py-2.5 text-sm font-bold text-brand-ink transition hover:bg-brand-bright"
                >
                  <Ticket className="size-4" /> Browse events
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {visible.map((booking) => {
                const cancelled = booking.status === 'cancelled'
                return (
                  <article
                    key={booking.id}
                    className={`overflow-hidden rounded-xl border transition ${
                      cancelled
                        ? 'border-white/5 bg-ink-soft/50 opacity-70'
                        : 'border-white/10 bg-ink-raised/80 hover:border-white/20'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row">
                      <Poster
                        event={booking.event}
                        className="h-40 w-full shrink-0 sm:h-auto sm:w-52"
                      >
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent sm:bg-gradient-to-r" />
                        <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5 rounded bg-black/60 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/80 backdrop-blur">
                          {categoryLabel(booking.event.category)}
                        </div>
                      </Poster>

                      <div className="flex flex-1 flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge booking={booking} />
                            <span className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-white/35">
                              #{booking.id}
                            </span>
                            <span className="text-[10px] text-white/30">
                              booked {bookingDate(booking.booked_at)}
                            </span>
                          </div>

                          <h3 className="mt-2 truncate text-lg font-bold text-white">
                            {booking.event.name}
                          </h3>

                          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-smoke">
                            <span className="inline-flex items-center gap-1.5">
                              <CalendarDays className="size-3.5 text-brand" />
                              {eventDateTime(booking.event.starts_at)}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="size-3.5 text-brand" />
                              {booking.event.venue}
                            </span>
                          </div>

                          {cancelled && booking.cancelled_at && (
                            <p className="mt-2 text-[11px] text-white/35">
                              Cancelled on {bookingDate(booking.cancelled_at)}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-end justify-between gap-6 border-t border-white/5 pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                          <div className="text-right">
                            <p className="text-sm font-semibold text-white">
                              {pluralize(booking.tickets, 'ticket')}
                            </p>
                            <p className="mt-0.5 text-lg font-bold text-brand-bright">
                              {money(booking.total_price)}
                            </p>
                          </div>

                          {booking.can_cancel && (
                            <div className="text-right">
                              {confirmId === booking.id ? (
                                <div className="animate-fade-in">
                                  <p className="text-[11px] text-white/60">Cancel this booking?</p>
                                  <div className="mt-1.5 flex justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => cancel(booking)}
                                      disabled={cancelling === booking.id}
                                      className="rounded bg-red-500 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-red-400 disabled:opacity-60"
                                    >
                                      {cancelling === booking.id ? 'Cancelling...' : 'Yes, cancel'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmId(null)}
                                      className="rounded bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/70 transition hover:bg-white/15"
                                    >
                                      Keep
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmId(booking.id)}
                                  className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-white/70 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
                                >
                                  <X className="size-3.5" /> Cancel booking
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  )
}
